using System.Collections.Generic;
using UnityEngine;

namespace AshLan
{
    // Two small drifts of moon jellies. Draw back to front in one transparent pass.
    internal static class TideNightJellies
    {
        internal static Mesh Build()
        {
            var drift = new Drift();
            foreach (int side in new[] { 1, -1 })
            {
                drift.Jelly(-52.1f * side, 42.2f * side, .61f, -.28f, side, 2.1f);
                drift.Jelly(-57.2f * side, 38.1f * side, .72f, .41f, side, 4.7f);
                drift.Jelly(-54.3f * side, 39.5f * side, 1.39f, .23f, side, .3f);
            }
            return drift.Finish();
        }

        sealed class Drift
        {
            const float Tau = Mathf.PI * 2;
            const int Steps = 48;
            readonly List<Vector3> points = new List<Vector3>();
            readonly List<Color32> colors = new List<Color32>();
            readonly List<Vector2> uv = new List<Vector2>();
            readonly List<int> triangles = new List<int>();
            static readonly Vector3 screenUp = new Vector3(0, .55919f, .82904f);
            static readonly Vector3 eye = new Vector3(0, .82904f, -.55919f);
            Vector3 center, right, up;
            float radius, phase;
            static Color32 Ink(int rgb, float opacity)
            {
                return new Color32((byte)(rgb >> 16), (byte)(rgb >> 8), (byte)rgb,
                    (byte)Mathf.RoundToInt(255 * Mathf.Clamp01(opacity)));
            }
            int Add(float x, float y, float depth, Color32 color, float glow = .7f)
            {
                Vector3 p = center + (x * right + y * up + depth * eye) * radius;
                // Keep the ribbon tips clear of the floor without changing their projection.
                if (p.y < .09f) p += eye * ((.09f - p.y) / eye.y);
                points.Add(p);
                colors.Add(color);
                uv.Add(new Vector2(-.48f - .52f * Mathf.Clamp01(-y * .62f), glow));
                return points.Count - 1;
            }
            void Tri(int a, int b, int c)
            {
                triangles.Add(a); triangles.Add(b); triangles.Add(c);
            }
            void Stitch(int left, int right)
            {
                Tri(left, left + 1, right);
                Tri(right, left + 1, right + 1);
            }
            void Spark(float x, float y, float depth, float rx, float ry, int rgb, float alpha, bool star = false)
            {
                int n = star ? 8 : 20;
                int root = Add(x, y, depth, Ink(rgb, alpha), 1);
                for (int j = 0; j < n; j++)
                {
                    float a = Tau * j / n, r = star && j % 2 == 1 ? .18f : 1;
                    Add(x + rx * r * Mathf.Cos(a), y + ry * r * Mathf.Sin(a), depth, Ink(rgb, 0), 1);
                    Tri(root, root + 1 + j, root + 1 + (j + 1) % n);
                }
            }
            void Fronds()
            {
                for (int k = -4; k <= 4; k++)
                {
                    bool veil = k == -1 || k == 1;
                    float start = k * .19f, len = 1.67f - .14f * Mathf.Abs(k) + .25f * Mathf.Cos(k * 2.7f + phase);
                    int last = 0;
                    for (int i = 0; i <= 22; i++)
                    {
                        float t = i / 22f, curl = phase + k * 2.1f + t * 7.9f;
                        float x = start + t * (.2f * Mathf.Sin(curl) + .12f * Mathf.Cos(phase)) - .14f * t * t;
                        float y = -.03f - t * len;
                        float w = (veil ? .082f + .049f * Mathf.Sin(curl * 2) : .021f) * (1 - .78f * t);
                        float a = (.34f + .47f * Mathf.Sin(Mathf.PI * t)) * (1 - t * t);
                        int next = Add(x - w, y, -.03f, Ink(veil ? 0xc69dff : 0x86dcff, a * .65f));
                        Add(x + w, y, -.03f, Ink(veil ? 0x8cfff6 : 0xe5faff, a));
                        if (i > 0) Stitch(last, next);
                        last = next;
                        if (i == 15 && (k & 1) == 0)
                            Spark(x, y, .02f, .052f, .068f, 0xafffff, .76f);
                    }
                }
            }
            void Bell()
            {
                // Tilt the bell toward the camera. The scallop fades away at its crown.
                const float tilt = .48f, facing = .87727f;
                int previous = 0;
                for (int row = 0; row <= 11; row++)
                {
                    float lat = row * Mathf.PI / 22f;
                    float height = Mathf.Sin(lat), ring = Mathf.Cos(lat);
                    int start = points.Count;
                    for (int j = 0; j <= Steps; j++)
                    {
                        float a = Tau * j / Steps;
                        float edge = Mathf.Cos(12 * a + phase);
                        float band = ring * ring * ring * ring;
                        float r = ring * (1 - .023f * edge * band);
                        float h = .91f * height + .041f * edge * band;
                        float x = r * Mathf.Cos(a), z = r * Mathf.Sin(a);
                        float y = h * facing + z * tilt, depth = h * tilt - z * facing;
                        float highlight = Mathf.Clamp01(.35f + y * .62f - x * .36f);
                        float alpha = .23f + .22f * highlight + .09f * band;
                        Color32 shade = Color32.Lerp(Ink(0x6859ce,alpha), Ink(0x6ce6ff,alpha), highlight);
                        Add(x, y, depth, shade, .48f);
                        if (row > 0 && j > 0) Stitch(previous + j - 1, start + j - 1);
                    }
                    previous = start;
                }
                // A narrow opalescent lip and a second, softer line under the skirt.
                for (int band = 0; band < 2; band++)
                {
                    int last = 0;
                    for (int j = 0; j <= Steps; j++)
                    {
                        float a = Tau * j / Steps;
                        float scallop = Mathf.Cos(12 * a + phase);
                        float r = 1 - .023f * scallop - band * .064f;
                        float x = r * Mathf.Cos(a), z = r * Mathf.Sin(a);
                        float y = z * tilt + .036f * scallop - band * .092f;
                        float w = band == 0 ? .037f : .021f;
                        float alpha = (z < 0 ? .91f : .46f) * (band == 0 ? 1 : .68f);
                        Color32 tint = Color32.Lerp(Ink(0x72fff9,alpha), Ink(0xffabd9,alpha),
                            .5f + .5f * Mathf.Sin(a * 2 + phase));
                        int next = Add(x - w * Mathf.Cos(a), y - w * Mathf.Sin(a), -z * facing + .06f, tint, 1);
                        Add(x + w * Mathf.Cos(a), y + w * Mathf.Sin(a), -z * facing + .06f, tint, 1);
                        if (j > 0) Stitch(last, next);
                        last = next;
                        if (band == 0 && j % 4 == 2)
                            Spark(x, y, -z * facing + .08f, .07f, .075f, 0xfff1fa, alpha);
                    }
                }
            }
            void Petals()
            {
                Spark(0, .27f, .97f, .59f, .44f, 0xaceeff, .35f);
                for (int k = 0; k < 4; k++)
                {
                    float turn = k * Tau / 4f + .59f + .16f * phase;
                    float c = Mathf.Cos(turn), s = Mathf.Sin(turn);
                    int last = 0;
                    for (int i = 0; i <= 16; i++)
                    {
                        float a = i * Tau / 16;
                        float x = Mathf.Cos(a), y = Mathf.Sin(a);
                        int next = points.Count;
                        for (int j = 0; j < 2; j++)
                        {
                            float u = .259f + x * (.147f + j * .056f);
                            float v = y * (.108f + j * .056f) * (1 + x * .32f);
                            Add(u * c - v * s, .27f + (u * s + v * c) * .75f, 1,
                                Ink(j == 0 ? 0xffbfe8 : 0xfffaff, .69f + .16f * x), 1);
                        }
                        if (i > 0) Stitch(last, next);
                        last = next;
                    }
                }
                Spark(-.48f,.62f,1.04f,.23f,.073f,0xf3fffd,.93f);
                Spark(-.63f,.48f,1.04f,.085f,.079f,0xeaffff,.88f);
                Spark(.76f,.31f,1.04f,.15f,.2f,0xfffaf7,.97f,true);
            }
            public void Jelly(float x, float z, float scale, float angle, int side, float offset)
            {
                radius = scale;
                phase = offset;
                float y = 1.33f * radius + .14f;
                center = new Vector3(x, y, z - .6745f * y);
                right = Vector3.right * (side * Mathf.Cos(angle)) - screenUp * Mathf.Sin(angle);
                up = Vector3.right * (side * Mathf.Sin(angle)) + screenUp * Mathf.Cos(angle);
                Spark(0,0,-.98f,1.73f,1.64f,0x50bcff,.19f);
                Spark(0,-.09f,-.96f,1.21f,1.05f,0xb582ff,.16f);
                Fronds();
                Bell();
                Petals();
                for (int i = 0; i < 6; i++)
                {
                    float t = i * 2.4f + phase;
                    float r = 1.24f + .24f * Mathf.Sin(2.5f * t);
                    float w = i == 1 ? .12f : .058f;
                    Spark(r * Mathf.Cos(t), -.22f + r * Mathf.Sin(t), 0, w, w * 1.24f,
                          i % 3 == 0 ? 0xfbdafa : 0xbcffff, .88f, i == 1);
                }
            }
            public Mesh Finish()
            {
                var mesh = new Mesh { name = "Tide / Moon jellies", hideFlags = HideFlags.DontSave };
                mesh.SetVertices(points);
                mesh.SetColors(colors);
                mesh.SetUVs(0,uv);
                mesh.SetTriangles(triangles,0);
                mesh.RecalculateBounds();
                return mesh;
            }
        }
    }
}
