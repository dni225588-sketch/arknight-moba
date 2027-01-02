using System.Collections.Generic;
using UnityEngine;

namespace AshLan
{
    internal static class TideNightProps
    {
        internal static Mesh Build(List<Vector2> lamps)
        {
            var b = new Shore(lamps);
            // The centres follow the solid, brush-free part of each bend in ash-tide-11.
            // Positive and negative bearings reverse the run of the mooring line.
            b.Pier(-37.3f, 48.9f, 157, true);
            b.Pier(37.4f, -47.5f, -19, true);
            b.Pier(-102.8f, 67.8f, 35, true);
            b.Pier(102.1f, -74.5f, 207, true);
            b.Pier(-40.1f, -62.9f, -29, true);
            b.Pier(39.7f, 65.3f, 149, true);
            b.Pier(-106.7f, -24.4f, 54, true);
            b.Pier(107.8f, 21.4f, 231, true);
            b.Pier(-71.5f, 104.5f, 167, false);
            b.Pier(81, -96.4f, 18, false);
            b.Pier(13.6f, 106.9f, 13, true);
            b.Pier(-12.7f, -106, 197, true);
            b.Pier(20.8f, 40, 223, false);
            b.Pier(-21.3f, -38.5f, 33, false);
            b.Pier(-99.7f, 9.9f, -10, false);
            b.Pier(101.4f, -9.1f, 198, false);
            return b.Finish();
        }

        sealed class Shore
        {
            readonly List<Vector2> lamps;
            public Shore(List<Vector2> positions) => lamps=positions;
            readonly List<Vector3> vertices = new List<Vector3>();
            readonly List<Color32> colors = new List<Color32>();
            readonly List<Vector2> uv = new List<Vector2>();
            readonly List<int> indices = new List<int>();
            readonly System.Random rng = new System.Random(16523);
            static readonly Vector3 Y = Vector3.up, X = Vector3.right;
            static readonly Vector3 view = new Vector3(0, .829f, -.559f);
            static readonly Vector3 vertical = new Vector3(0, .559f, .829f);
            static Color32 C(int c, byte a = 255) => new Color32((byte)(c >> 16), (byte)(c >> 8), (byte)c, a);
            float R(float a, float b) => Mathf.Lerp(a, b, (float)rng.NextDouble());
            static Color32 Tint(int hex, float f)
            {
                Color c = C(hex);
                return new Color(c.r*f, c.g*f, c.b*f, 1);
            }
            int V(Vector3 p, Color32 c, float glow = 0)
            {
                vertices.Add(p);
                colors.Add(c);
                uv.Add(new Vector2(0,glow));
                return vertices.Count - 1;
            }
            void Tri(int a,int b,int c)
            {
                indices.Add(a); indices.Add(b); indices.Add(c);
            }
            void Face(Vector3 a, Vector3 b, Vector3 c, Vector3 d, Color32 low, Color32 high, float glow = 0)
            {
                int i = V(a, low, glow);
                V(b, low, glow); V(c, high, glow); V(d, high, glow);
                Tri(i,i+1,i+2); Tri(i,i+2,i+3);
            }
            static Vector3 Circle(float angle) => new Vector3(Mathf.Cos(angle),0,Mathf.Sin(angle));

            // Slanted, faceted piles and lathed bronze details share horizontal cuts.
            void Lathe(Vector3 p, Vector3 q, float radius, float end, int color, int n = 7,
                       float light = 0, float angle = .15f, int cap = 0)
            {
                int center = cap != 0 ? V(q, C(cap), light) : -1;
                for (int j=0; j<n; j++)
                {
                    float step = Mathf.PI*2/n;
                    Vector3 a = Circle(angle+step*j), b = Circle(angle+step*(j+1));
                    float k = .79f - .17f*(a.x+b.x) - .09f*(a.z+b.z);
                    k = Mathf.Lerp(k,1,light);
                    Face(p+a*radius,p+b*radius,q+b*end,q+a*end,
                         Tint(color,k*(.69f+.19f*light)),Tint(color,k*1.12f),light);
                    if (center >= 0) Tri(center,vertices.Count-1,vertices.Count-2);
                }
            }
            void Line(Vector3 a, Vector3 b, float r, float tip, int low, int high, float glow = 0)
            {
                Vector3 side = Vector3.Cross(view,b-a).normalized;
                Face(a-r*side,a+r*side,b+tip*side,b-tip*side,C(low),C(high),glow);
            }
            void Halo(Vector3 p, float w, float h, int hex, byte alpha, bool rays = false)
            {
                int center = V(p,C(hex,alpha),1);
                int n = rays ? 8 : 16;
                for (int j=0;j<n;j++)
                {
                    float a = j*2*Mathf.PI/n;
                    float r = rays && j%2==1 ? .14f : 1;
                    V(p+r*(X*w*Mathf.Cos(a)+vertical*h*Mathf.Sin(a)),C(hex,0),1);
                }
                for (int j=0;j<n;j++) Tri(center,center+1+j,center+1+(j+1)%n);
            }
            void Rock(Vector3 p, float r, float height)
            {
                float a = R(0,6);
                Vector3 offset = Circle(a+.55f)*r*.25f;
                Vector3 peak = p + Y*height + offset;
                int stone = rng.Next(2)==0 ? 0x344961 : 0x2e4553;
                int center = V(peak,Tint(stone,1.4f));
                for (int j=0;j<5;j++)
                {
                    Vector3 A(int k) => Circle(a+k*Mathf.PI*.4f)*r;
                    Vector3 Top(int k) => p+offset+A(k)*.65f+Y*height*(.72f+.13f*Mathf.Cos(k*2.513274f));
                    Vector3 u = Top(j), v = Top(j+1);
                    float brightness = .8f-.28f*(A(j).x/r);
                    Face(p+A(j),p+A(j+1),v,u,Tint(0x101a2d,brightness),Tint(stone,brightness));
                    Tri(center,V(u,Tint(stone,brightness+ .27f)),V(v,Tint(stone,brightness+.4f)));
                }
            }

            Vector3 Pile(Vector3 p, Vector3 lean, float h, float r)
            {
                Vector3 axis = Y*h+lean;
                Lathe(p,p+axis,r,r*.88f,0x624943,7,0,.3f,0x987561);
                Lathe(p+axis,p+axis+.012f*Y,r*.55f,r*.58f,0x513733,7,0,.3f,0x614c42);
                Lathe(p+axis*.28f,p+axis*.36f,r*1.05f,r*1.05f,0x2f4046);
                for (int i=0;i<3;i++)
                {
                    Vector3 wrap = p+axis*.7f+i*.095f*Y;
                    Lathe(wrap,wrap+.083f*Y,r*1.07f,r*1.05f,i==0?0x8a6144:0xc69761);
                }
                return p+axis;
            }
            void Beacon(Vector3 p)
            {
                lamps.Add(new Vector2(p.x,p.z));
                // Lift the two estuary lights over the hanging kelp along the
                // camera ray, keeping the ground reflection at its anchor.
                if(Mathf.Abs(p.x)>99&&Mathf.Abs(p.z)>60)p+=view*3.6f;
                void Band(float y, float y2, float r, float r2, int c, float glow=0, int lid=0)
                    => Lathe(p+Y*y,p+Y*y2,r,r2,c,8,glow,.3927f,lid);
                Band(0,.21f,.38f,.63f,0x416168);
                Band(.21f,.34f,.66f,.61f,0xd79450,0,0x81532d);
                Band(.34f,.47f,.53f,.39f,0x60352b);
                Band(.45f,1.19f,.39f,.48f,0xffc35e,.97f);
                for (int i=0;i<4;i++)
                {
                    Vector3 d = Circle(.7854f+1.5708f*i);
                    Lathe(p+Y*.4f+d*.42f,p+Y*1.21f+d*.52f,.045f,.058f,0x633e2d,4);
                }
                Band(1.18f,1.28f,.71f,.74f,0xf1ae67);
                Band(1.28f,1.38f,.76f,.68f,0x183235);
                Band(1.38f,1.77f,.68f,.19f,0x497074,0,0x6e412a);
                Band(1.76f,1.9f,.22f,.16f,0xcd9857,0,0xf4bc7e);
                Band(1.9f,2.18f,.1f,.015f,0xfed898);
                Vector3 lens = p + Y*.83f - Vector3.forward*.45f;
                Halo(lens+view*.02f,3.15f,2.6f,0xff8a47,45);
                Halo(lens+view*.04f,1.35f,1.12f,0xff963f,123);
                Halo(lens+view*.07f,.86f,.73f,0xffda78,186);
                Halo(lens+view*.1f,.72f,.54f,0xfffbe0,255,true);
                Halo(lens+view*.12f,2.77f,.14f,0xffefaa,159);
            }
            void Fan(Vector3 p, float scale, bool violet)
            {
                int baseColor = violet ? 0x574263 : 0x194856;
                int tipColor = violet ? 0xb78baf : 0x53a6a4;
                Vector3 root = p + .45f*scale*Y;
                Line(p,root,.13f,.10f,baseColor,baseColor);
                for (int j=-2;j<=2;j++)
                {
                    Vector3 middle = root+scale*(X*(.34f*j)+vertical*R(.25f,.51f));
                    Vector3 branch = middle+scale*(vertical*R(.28f,.63f)+X*R(-.19f,.18f));
                    Line(root,middle,.083f,.055f,baseColor,tipColor);
                    Line(middle,branch,.055f,.022f,tipColor,tipColor);
                    Line(middle,branch+scale*X*.24f,.045f,.012f,tipColor,tipColor);
                    if(j%2==0)
                        Halo(branch+view*.02f,.12f,.125f,violet?0xffc2df:0x7affeb,234);
                }
            }
            public void Pier(float x, float z, float bearing, bool lit)
            {
                Vector3 p = new Vector3(x,-.06f,z);
                Vector3 d = Circle(bearing*Mathf.Deg2Rad);
                Vector3 a = p-d*1.38f, b = p+d*1.45f;
                for (int j=0;j<7;j++)
                {
                    float angle = j*.8976f;
                    Vector3 r = p + d*(1.82f*Mathf.Cos(angle)) + Vector3.Cross(d,Y)*Mathf.Sin(angle)*.74f;
                    Rock(r, R(.57f,1.09f), R(.51f,1.24f));
                }
                Vector3 t = Pile(a,-d*.18f,lit?R(1.83f,2.28f):2.4f,.4f);
                Vector3 u = Pile(b,d*.28f,R(1.41f,2.03f),.34f);
                Vector3 v = Vector3.Lerp(a,t,.74f), w = Vector3.Lerp(b,u,.75f);
                Vector3 last = v;
                for (int j=1;j<=9;j++)
                {
                    float s = j/9f;
                    Vector3 next = Vector3.Lerp(v,w,s)-Y*(1.93f*s*(1-s));
                    Line(last,next,.064f,.064f,0x755438,0xa68359);
                    Line(last+.135f*Y,next+.135f*Y,.031f,.031f,0xc69e6e,0x845940);
                    last = next;
                }
                if (lit) Beacon(t);
                else
                {
                    Vector3 rail = v-.23f*Y;
                    Line(rail,rail+d*1.76f-.28f*Y,.18f,.145f,0x866456,0x554339);
                    Line(w,w-d*.98f-.33f*Y,.16f,.07f,0x7f6453,0x443434);
                    Line(rail+.14f*Y,rail+d*1.92f-.12f*Y,.03f,.01f,0xd2a476,0xa67c5c);
                }
                Fan(b+d*.72f-Vector3.forward*.58f,R(.92f,1.28f),!lit);
                Fan(a-d*.79f-Vector3.forward*.81f,R(.62f,.87f),lit);
                for (int j=0;j<6;j++)
                {
                    Vector3 bud = Vector3.Lerp(u,b,.13f+j*.107f)-Vector3.forward*.41f+X*(.21f*Mathf.Sin(j*1.27f));
                    Line(bud,bud+.22f*Y,.05f,.015f,0x32767b,0x204753);
                    Halo(bud+view*.04f,.138f,.14f,0x68f9de,235);
                }
            }
            public Mesh Finish()
            {
                var mesh = new Mesh {name="Tide / Moorings",hideFlags=HideFlags.DontSave};
                mesh.SetVertices(vertices);
                mesh.SetColors(colors);
                mesh.SetUVs(0,uv);
                mesh.SetTriangles(indices,0);
                mesh.RecalculateBounds();
                return mesh;
            }
        }
    }
}
