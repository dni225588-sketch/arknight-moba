using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using UnityEngine;

// The canopy's mesh coordinates are already in world space. Both channels
// store visibility, so an unoccluded sample has the value one.
public static class TideCanopyShadows
{
    const int Sky = 28, Sun = 16;
    const float SunRadius = .205f;  // tangent of the angular radius
    const float Bias = .027f;     // distance along the light ray in world units

    public static void Bake(Mesh mesh)
    {
        if (!mesh) throw new ArgumentNullException(nameof(mesh));
        var timer = System.Diagnostics.Stopwatch.StartNew();
        var p = mesh.vertices;
        var colors = mesh.colors32;
        var uv = new List<Vector4>(p.Length);
        mesh.GetUVs(0, uv);
        if (p.Length == 0) return;

        var decal = new bool[p.Length];
        if (uv.Count == p.Length && colors.Length == p.Length)
            for (int i = 0; i < p.Length; ++i)
                decal[i] = uv[i].z == 3f && colors[i].a < 230;
        var faces = mesh.triangles;
        int used = 0;
        for (int k = 0; k < faces.Length; k += 3)
        {
            int a = faces[k], b = faces[k+1], c = faces[k+2];
            if (decal[a] || decal[b] || decal[c]) continue;
            faces[used++] = a; faces[used++] = b; faces[used++] = c;
        }

        // Equal solid-angle strata above the horizon. The softer key light
        // uses an equal-area spiral on a disk perpendicular to its axis.
        var axis = new Vector3(-.68f, 1, .32f).normalized;
        var side = Vector3.Cross(axis, Vector3.up).normalized;
        var rise = Vector3.Cross(side, axis);
        var dir = new Vector3[Sky + Sun];
        for (int i = 0; i < dir.Length; ++i)
        {
            float angle = i * 2.39996323f;
            float x = Mathf.Cos(angle), z = Mathf.Sin(angle);
            if (i < Sky)
            {
                float y = (i + .5f) / Sky, r = Mathf.Sqrt(1 - y*y);
                dir[i] = new Vector3(x*r, y, z*r);
            }
            else
            {
                float r = SunRadius * Mathf.Sqrt((i-Sky+.5f) / Sun);
                dir[i] = (axis + (side*x + rise*z)*r).normalized;
            }
        }

        int jobs = Math.Min(6, Math.Max(1, Environment.ProcessorCount-1));
        var counts = new byte[jobs][];
        // Mesh access and upload stay on the main thread. Each worker reuses
        // one spatial index for all of its directions and owns its sums.
        Parallel.For(0, jobs, j =>
        {
            var pass = new Raster(p.Length);
            var sums = counts[j] = new byte[2*p.Length];
            for (int d = j; d < dir.Length; d += jobs)
                pass.Draw(p, faces, used, dir[d], sums, d < Sky ? 0 : p.Length);
        });
        var result = new List<Vector2>(p.Length);
        for (int i = 0; i < p.Length; ++i)
        {
            int sky = 0, sun = 0;
            foreach (var sums in counts)
            {
                sky += sums[i];
                sun += sums[i+p.Length];
            }
            result.Add(new Vector2(sky/(float)Sky, sun/(float)Sun));
        }
        mesh.SetUVs(1, result);
        Debug.Log($"CANOPY_SHADOWS verts={p.Length} casters={used/3} sky={Sky} key={Sun} ms={timer.ElapsedMilliseconds}");
    }

    // Sparse orthographic depth map. Only vertex locations are queried, so
    // keep a linked list of exact receiver samples per cell. The cell size
    // only affects work, not the shadow resolution or the bias.
    sealed class Raster
    {
        const int Size = 1536;
        readonly int[] head = new int[Size*Size];
        readonly int[] next;
        readonly Vector3[] projected;
        readonly float[] depth;

        public Raster(int n)
        {
            next = new int[n];
            projected = new Vector3[n];
            depth = new float[n];
        }

        public void Draw(Vector3[] p, int[] faces, int used, Vector3 light, byte[] sums, int offset)
        {
            var side = Vector3.Cross(light, Vector3.up).normalized;
            var up = Vector3.Cross(side, light);
            float xmin = float.MaxValue, xmax = float.MinValue;
            float ymin = float.MaxValue, ymax = float.MinValue;
            for (int i = 0; i < p.Length; ++i)
            {
                float x = Vector3.Dot(side, p[i]), y = Vector3.Dot(up, p[i]);
                float z = Vector3.Dot(light, p[i]);
                projected[i] = new Vector3(x, y, z);
                depth[i] = z;
                if (x < xmin) xmin = x;
                if (x > xmax) xmax = x;
                if (y < ymin) ymin = y;
                if (y > ymax) ymax = y;
            }
            float scale = (Size-3) / Math.Max(1f, Math.Max(xmax-xmin, ymax-ymin));
            Array.Clear(head, 0, head.Length);
            for (int i = 0; i < p.Length; ++i)
            {
                var s = projected[i];
                s.x = 1 + (s.x-xmin)*scale;
                s.y = 1 + (s.y-ymin)*scale;
                projected[i] = s;
                int cell = (int)s.y * Size + (int)s.x;
                next[i] = head[cell];
                head[cell] = i+1;
            }
            for (int k = 0; k < used; k += 3)
            {
                var a = projected[faces[k]];
                var b = projected[faces[k+1]];
                var c = projected[faces[k+2]];
                float bx = b.x-a.x, by = b.y-a.y, cx = c.x-a.x, cy = c.y-a.y;
                float determinant = bx*cy - by*cx;
                if (Math.Abs(determinant) < .00001f) continue;
                // Signed reciprocal handles either triangle winding.
                float inv = 1f/determinant;
                float ux = cy*inv, uy = -cx*inv, vx = -by*inv, vy = bx*inv;
                float bz = b.z-a.z, cz = c.z-a.z;
                float front = Math.Max(a.z, Math.Max(b.z, c.z));
                int left = (int)Math.Min(a.x, Math.Min(b.x, c.x));
                int right = (int)Math.Max(a.x, Math.Max(b.x, c.x));
                int first = (int)Math.Min(a.y, Math.Min(b.y, c.y))*Size;
                int last = (int)Math.Max(a.y, Math.Max(b.y, c.y))*Size;
                for (int row = first; row <= last; row += Size)
                for (int cell = row+left; cell <= row+right; ++cell)
                for (int i = head[cell]-1; i >= 0; i = next[i]-1)
                {
                    if (front <= depth[i]) continue;
                    float x = projected[i].x-a.x, y = projected[i].y-a.y;
                    float u = x*ux+y*uy, v = x*vx+y*vy;
                    if (u < -.00001f || v < -.00001f || u+v > 1.00001f) continue;
                    float z = a.z + u*bz + v*cz;
                    if (z > depth[i]) depth[i] = z;
                }
            }
            for (int i = 0; i < p.Length; ++i)
                if (depth[i] <= projected[i].z + Bias) ++sums[i+offset];
        }
    }
}
