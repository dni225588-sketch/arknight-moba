using System.Collections.Generic;
using UnityEngine;

namespace AshLan
{
    internal static class TideNightFans
    {
        internal static Mesh Build(bool largePlants=false)
        {
            var reef=new Reef();
            // Bearings are measured in the projected XZ plane. Each group fits
            // in a clear patch of masonry between the brush and the lane.
            // Middle avenue, including the two shoulders of the river crossing.
            reef.Bed(-78.7f,-57.7f,  32,1.49f,1);
            reef.Bed(-59.1f,-74.2f, 143,1.72f,0);
            reef.Bed(-59.7f,-37.1f, -24,1.35f,2);
            reef.Bed( -1.3f, 15.6f,  67,1.86f,0);
            reef.Bed(  1.8f,-18.7f, 125,1.57f,2);
            reef.Bed( 35.6f, 54.5f, -35,1.42f,1);
            reef.Bed( 57.3f, 36.4f, 158,1.52f,0);
            reef.Bed( 78.5f, 59.1f,  52,1.70f,2);
            // Broken side walls, alternating between cool and violet fans.
            reef.Bed(-111.3f,-5.6f, 137,1.48f,1);
            reef.Bed(-110.5f,56.4f,  68,1.78f,0);
            reef.Bed( -20.3f,113.5f,-53,1.63f,2);
            reef.Bed(  19.7f,-110.2f,61,1.75f,0);
            reef.Bed( 109.4f,-53.5f,158,1.57f,1);
            reef.Bed( 109.4f, 33.7f, 34,1.40f,2);
            // The two pit banks and the dry banks at the ends of the river.
            reef.Bed(-54,76.8f, 18,1.87f,2);
            reef.Bed(55.9f,-77.4f,126,1.57f,0);
            reef.Bed(-86.9f,135.8f,-36,1.95f,1);
            reef.Bed(82.1f,-136.9f,135,1.92f,2);
            reef.Bed(-139.5f,-53.1f,58,1.72f,0);
            reef.Bed(140.6f,56.1f,148,1.73f,1);
            if(!largePlants)
            {
                reef.Bed(-30.5f,44.4f, 37,2.16f,0);
                reef.Bed(30.5f,-44.4f,217,2.16f,1);
                reef.Bed(-68.4f,33.7f,118,1.57f,2);
                reef.Bed(68.4f,-33.7f,298,1.57f,0);
            }
            return reef.Finish();
        }

        sealed class Reef
        {
            readonly List<Vector3> vertices=new List<Vector3>();
            readonly List<Vector2> uv=new List<Vector2>();
            readonly List<Color32> colors=new List<Color32>();
            readonly List<int> faces=new List<int>();
            readonly System.Random rng=new System.Random(511223);
            Vector2 center;
            const float Pi=Mathf.PI;
            static readonly Color32 Gold=C(0xffdfa1,216), Ivory=C(0xfff5d5,241);
            static Color32 C(int rgb,byte a=255) =>
                new Color32((byte)(rgb>>16),(byte)(rgb>>8),(byte)rgb,a);
            float R(float a,float b) => a+(b-a)*(float)rng.NextDouble();
            static Vector2 Dir(float a) => new Vector2(Mathf.Cos(a),Mathf.Sin(a));
            static Vector2 Side(Vector2 n) => new Vector2(-n.y,n.x);

            // The plane below the orthographic camera has no height map. Use
            // relief relative to each shelf while preserving its projected edge.
            int V(Vector2 local,float y,Color32 c,float wind=0,float glow=0)
            {
                Vector2 p=center+Vector2.ClampMagnitude(local,2.67f);
                int n=vertices.Count;
                vertices.Add(new Vector3(p.x,y,p.y-.6745085f*y));
                colors.Add(c);
                uv.Add(new Vector2(wind,glow));
                return n;
            }
            void Tri(int a,int b,int c)
            {
                faces.Add(a);faces.Add(b);faces.Add(c);
            }
            void Quad(int a,int b,int c,int d)
            {
                Tri(a,b,c);Tri(c,b,d);
            }
            void Bead(Vector2 p,float y,float r,Color32 c,float wind)
            {
                int i=V(p+new Vector2(-.21f,.31f)*r,y+r*.5f,Ivory,wind,.82f);
                for(int k=0;k<6;k++)
                {
                    V(p+Dir(k*Pi/3)*r,y,c,wind,.43f);
                    Tri(i,i+k+1,i+1+(k+1)%6);
                }
            }
            void Stroke(Vector2 p,Vector2 q,float y,float z,float a,float b,
                        Color32 start,Color32 end,float wind,float sway,float glow)
            {
                var n=Side((q-p).normalized);
                int i=V(p-n*a,y,start,wind,glow);
                V(p+n*a,y,start,wind,glow);
                V(q-n*b,z,end,sway,glow);
                V(q+n*b,z,end,sway,glow);
                Quad(i,i+1,i+2,i+3);
            }

            void Shale(Vector2 p,float length,float angle)
            {
                var axis=Dir(angle);
                var side=Side(axis);
                float height=length*R(.33f,.71f);
                Vector2 Corner(int k)
                {
                    var d=Dir((k%6+.15f)*Pi/3);
                    return p+(axis*d.x+side*(d.y*.61f))*length;
                }
                Vector2 Top(int k) => p+(Corner(k)-p)*.77f+new Vector2(-.1f,.19f)*length;
                float H(int k) => height*(.78f+.21f*Mathf.Cos(k*Pi/3));
                var crown=p+side*(length*.17f);
                for(int j=0;j<6;j++)
                {
                    var a=Top(j);var b=Top(j+1);
                    float u=H(j),v=H(j+1);
                    var dark=C(0x0d1633,239);
                    var facet=Color32.Lerp(C(0x202a48),C(0x46617c),R(.12f,.92f));
                    int i=V(Corner(j),.012f,dark);
                    V(Corner(j+1),.012f,dark);V(a,u,facet);V(b,v,facet);
                    Quad(i,i+1,i+2,i+3);
                    Tri(V(crown,height,C(0x405679)),V(a,u,facet),V(b,v,C(0x28395b)));
                    if(a.y+b.y>2*p.y+.16f && length>.47f)
                        Stroke(a,b,u,v,.023f,.012f,C(0x85bcce,164),C(0x557ba4,90),0,0,.12f);
                }
            }

            // Successively forked, tapered staghorn with a blush at each bud.
            void Coral(Vector2 foot,float y,float angle,float length,int depth,float wind)
            {
                Vector2 tip=foot+Dir(angle)*length;
                float top=y+length*.63f;
                float sway=wind+.09f;
                Color32 low=depth==2?C(0x85455a):depth==1?C(0xd27276):C(0xec8f83);
                Color32 high=depth==2?C(0xd27276):depth==1?C(0xec8f83):C(0xffbf95);
                float width=.032f+depth*.022f;
                Stroke(foot,tip,y,top,width,width*.71f,low,high,wind,sway,.24f);
                if(depth==0)
                {
                    Bead(tip,top,.052f,C(0xffaf93,222),sway);
                    return;
                }
                float k=R(.56f,.79f);
                float s=rng.Next(2)==0?-1:1;
                Coral(tip,top,angle+s*R(.09f,.38f),length*R(.63f,.88f),depth-1,sway);
                Coral(foot+(tip-foot)*k,y+(top-y)*k,angle-s*R(.49f,.91f),
                    length*R(.67f,.86f),depth-1,wind+(sway-wind)*k);
            }

            // A shallow, cupped lamina. Each scallop has one bifurcating vein.
            // The last two radial strips form the narrow iridescent lip.
            void Fan(Vector2 foot,float azimuth,float radius,int tint,float baseY)
            {
                int lobes=radius>1.3f?8:6;
                int columns=lobes*5;
                float sweep=R(1.26f,1.62f);
                float twist=R(-.12f,.12f);
                float phase=R(0,6.28f);
                Vector2 axis=Dir(azimuth),side=Side(axis);
                Color32 root=C(0x151f4a,250);
                Color32 silk=tint==0?C(0x236486,236):tint==1?C(0x524388,233):C(0x314d90,237);
                Color32 high=tint==0?C(0x51cabc,228):tint==1?C(0xb696e3,222):C(0x64b6e7,222);
                Color32 rim=tint==0?C(0x95edcf,227):tint==1?C(0xd6b7f7,224):C(0x9fd3fa,224);
                float Fold(float u) => Mathf.Cos(u*lobes*2*Pi);
                Vector2 At(float t,float u)
                {
                    float a=(u*2-1)*sweep+twist*t;
                    float r=radius*t*(1-.055f*Fold(u)*t+.056f*Mathf.Sin(7*u+phase));
                    return foot+(axis*(Mathf.Cos(a)*.82f)+side*Mathf.Sin(a))*r;
                }
                float Height(float t,float u) => baseY+radius*t*(.46f+.19f*t-.056f*Fold(u));
                float Wind(float t) => .24f*t*t;
                int hub=V(foot,baseY,root);
                const int bands=6;
                for(int j=0;j<=columns;j++)
                {
                    float u=(float)j/columns;
                    float ridge=.5f-.5f*Fold(u);
                    var deep=Color32.Lerp(root,silk,.41f+.22f*ridge);
                    var shallow=Color32.Lerp(silk,high,.23f+.44f*ridge);
                    var edge=Color32.Lerp(high,rim,.74f*ridge);
                    for(int k=0;k<bands;k++)
                    {
                        float t=k==0?.26f:k==1?.58f:k==2?.85f:k==3?.94f:k==4?.972f:1;
                        var c=k==0?deep:k==1?shallow:k==2?edge:k==3?silk:k==4?rim:Gold;
                        int a=V(At(t,u),Height(t,u),c,Wind(t),k==5?.52f:.04f+k*.044f);
                        if(j==0) continue;
                        if(k==0) Tri(hub,a-bands,a);
                        else Quad(a-bands-1,a-1,a-bands,a);
                    }
                }
                var vein=Color32.Lerp(rim,Gold,.37f);vein.a=144;
                void Trace(float a,float u,float b,float v,float width)
                {
                    Stroke(At(a,u),At(b,v),Height(a,u),Height(b,v),width,width*.55f,
                        vein,vein,Wind(a),Wind(b),.27f);
                }
                for(int i=0;i<lobes;i++)
                {
                    float u=(i+.5f)/lobes;
                    float delta=.28f/lobes;
                    Trace(.13f,u,.61f,u,.017f*radius);
                    Trace(.61f,u,.94f,u-delta,.009f*radius);
                    Trace(.61f,u,.94f,u+delta,.009f*radius);
                    if(i%3==1) Bead(At(.986f,u),Height(.986f,u),.034f*radius,Gold,Wind(1));
                }
            }

            public void Bed(float x,float z,float bearing,float radius,int tint)
            {
                center=new Vector2(x,z);
                float angle=bearing*Pi/180;
                var axis=Dir(angle);var side=Side(axis);
                // Soft contact shadow below the chipped basalt shelf.
                int shadow=V(new Vector2(0,0),.002f,C(0x090d27,164));
                for(int j=0;j<16;j++)
                {
                    var d=Dir(j*Pi*.125f);
                    V((axis*d.x+side*(d.y*1.22f))*radius,.003f,C(0x0d1131,0));
                    Tri(shadow,shadow+1+j,shadow+1+(j+1)%16);
                }
                for(int j=0;j<6;j++)
                {
                    var p=Dir(angle+j*2.4f)*(j==0?0:radius*R(.61f,.99f));
                    Shale(p,j==0?radius*.81f:R(.26f,.61f),angle+R(-.62f,.62f));
                }
                var foot=axis*(-radius*.18f);
                Fan(foot,angle,radius,tint,.31f);
                float flip=rng.Next(2)==0?-1:1;
                Fan(foot+side*(radius*.34f*flip),angle+flip*1.73f,radius*.62f,(tint+1)%3,.36f);
                Fan(foot-side*(radius*.17f*flip),angle-flip*2.42f,radius*.48f,tint,.39f);
                var coral=foot-side*(radius*.71f*flip);
                Coral(coral,.18f,angle-flip*1.34f,R(.37f,.52f),2,0);
                Coral(coral,.18f,angle-flip*2.17f,R(.25f,.41f),2,0);
            }

            public Mesh Finish()
            {
                var m=new Mesh{name="Ash Tide / Pearl fans",hideFlags=HideFlags.DontSave};
                m.SetVertices(vertices);m.SetColors(colors);m.SetUVs(0,uv);
                m.SetTriangles(faces,0);
                var bounds=m.bounds;bounds.Expand(.4f);m.bounds=bounds;
                return m;
            }
        }
    }
}
