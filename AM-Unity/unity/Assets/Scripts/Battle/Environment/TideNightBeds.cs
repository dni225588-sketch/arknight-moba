using System.Collections.Generic;
using UnityEngine;

namespace AshLan
{
    internal static class TideNightBeds
    {
        // Work in the camera's ground projection, so a tall leaf need not extend
        // the silhouette beyond a narrow brush. Sort tufts before alpha blending.
        const float Cot = .6745085f;
        struct Tuft
        {
            public Vector2 p;
            public float room, water, size;
        }

        internal static Mesh Build(Brush[] brushes)
        {
            var rng = new System.Random(863512);
            float R(float lo,float hi) => lo+(hi-lo)*(float)rng.NextDouble();
            var beds = new List<Tuft>();
            if(brushes!=null) foreach(var brush in brushes)
            {
                var pts=brush?.points28;
                if(pts==null || pts.Length<3) continue;
                var lo=new Vector2(float.MaxValue,float.MaxValue);
                var hi=-lo;
                var border=new Vector2[pts.Length];
                float twiceArea=0;
                for(int i=0;i<pts.Length;i++)
                {
                    var a=pts[i]; var b=pts[(i+1)%pts.Length];
                    var q=border[i]=new Vector2(a.x,a.z);
                    lo=Vector2.Min(lo,q); hi=Vector2.Max(hi,q);
                    twiceArea+=a.x*b.z-a.z*b.x;
                }
                float water=1-Mathf.SmoothStep(0,1,Mathf.InverseLerp(12,42,Mathf.Abs(brush.x+brush.z)));
                if(Mathf.Abs(brush.x-brush.z)>185) water*=.28f;
                int count=Mathf.CeilToInt(Mathf.Abs(twiceArea)*.25f);
                int start=beds.Count;
                float phase=R(0,6.28f);
                for(int k=0;k<count*22 && beds.Count-start<count;k++)
                {
                    var p=new Vector2(R(lo.x,hi.x),R(lo.y,hi.y));
                    bool inside=false;
                    float d2=100;
                    for(int i=0;i<border.Length;i++)
                    {
                        var a=border[i]; var b=border[(i+1)%border.Length];
                        var e=b-a;
                        if((a.y>p.y)!=(b.y>p.y) && p.x<a.x+e.x*(p.y-a.y)/e.y) inside=!inside;
                        float t=Mathf.Clamp01(Vector2.Dot(p-a,e)/Mathf.Max(e.sqrMagnitude,.00001f));
                        d2=Mathf.Min(d2,(p-a-e*t).sqrMagnitude);
                    }
                    if(!inside || d2<.24f) continue;
                    float wave=.5f+.5f*Mathf.Sin(.95f*p.x+.67f*p.y+phase);
                    float gap=Mathf.Lerp(.99f,.67f,wave);
                    for(int i=start;i<beds.Count;i++)
                        if((beds[i].p-p).sqrMagnitude<gap*gap){inside=false;break;}
                    if(!inside) continue;
                    beds.Add(new Tuft {p=p,room=Mathf.Sqrt(d2)-.15f,water=water,
                        size=R(.8f,1.04f)*Mathf.Lerp(.77f,1,wave)});
                }
            }
            beds.Sort((a,b)=>b.p.y.CompareTo(a.p.y));
            var pos=new List<Vector3>(52000);
            var uv=new List<Vector2>(52000);
            var colors=new List<Color32>(52000);
            var indices=new List<int>(100000);
            void Tri(int a,int b,int c)
            {
                indices.Add(a);indices.Add(b);indices.Add(c);
            }
            void Quad(int a,int b,int c,int d)
            {
                Tri(a,b,c);Tri(c,b,d);
            }
            foreach(var tuft in beds)
            {
                if(pos.Count>59750) break;
                var p=tuft.p;
                float room=tuft.room;
                float h=Mathf.Min(2.56f*tuft.size,room*2.5f);
                float water=Mathf.Clamp01(tuft.water+R(-.13f,.13f));
                var shade=Color32.Lerp(new Color32(29,40,91,145),new Color32(13,55,88,155),water);
                var vein=Color32.Lerp(new Color32(77,104,175,183),new Color32(25,136,159,186),water);
                var tip=Color32.Lerp(new Color32(172,158,245,214),new Color32(93,225,232,220),water);
                var pearl=Color32.Lerp(new Color32(235,216,255,244),new Color32(176,255,249,245),water);
                // An inscribed disk is convex. Containing every vertex contains
                // the whole strip, even near re-entrant corners in the brush.
                int V(float x,float y,float z,Color32 color,float sway,float glow)
                {
                    var q=p+Vector2.ClampMagnitude(new Vector2(x,z),room);
                    int id=pos.Count;
                    pos.Add(new Vector3(q.x,y,q.y-Cot*y));
                    uv.Add(new Vector2(sway,glow));
                    colors.Add(color);
                    return id;
                }
                float drift=.18f*Mathf.Sin(p.x*.52f-p.y*.3f)+R(-.11f,.11f);
                int leaves=rng.Next(4,7);
                for(int j=0;j<leaves;j++)
                {
                    float side=(float)j/(leaves-1)*2-1;
                    float length=h*R(.67f,1.03f)*(1-.27f*Mathf.Abs(side));
                    float curl=side*R(.51f,.88f)+drift;
                    float phase=R(-.25f,.25f);
                    float root=R(-.15f,.15f);
                    float width=R(.081f,.153f)*tuft.size;
                    float slope=R(.54f,.89f);
                    var high=Color32.Lerp(vein,tip,R(.24f,1));
                    int first=pos.Count;
                    for(int n=0;n<=3;n++)
                    {
                        float t=n==1?.39f:n==2?.74f:n==3?1:0;
                        float x=root+curl*t*t+phase*Mathf.Sin(Mathf.PI*t);
                        float z=-h*.33f+length*t*slope;
                        float y=.008f+t*length;
                        var c=n==0?shade:n==1?vein:n==2?high:tip;
                        float w=width*(n==0?.38f:n==1?1:.62f);
                        if(n==3)
                        {
                            int top=V(x,y,z,c,.86f,.24f);
                            Tri(top-2,top-1,top);
                        }
                        else
                        {
                            int a=V(x-w,y,z+w*curl,c,t*t,.075f*t);
                            V(x+w,y,z-w*curl,Color32.Lerp(c,shade,.27f),t*t,.035f*t);
                            if(a>first) Quad(a-2,a-1,a,a+1);
                        }
                    }
                }
                if(room<.84f || R(0,1)>.31f) continue;
                float stem=Mathf.Min(h*1.07f,2.46f);
                float lean=R(-.29f,.29f);
                float rise=Mathf.Min(.91f,stem*.37f);
                void Twig(float x,float z,float u,float v,float y,float end)
                {
                    int a=V(x-.023f,y,z,vein,.26f,.1f);
                    V(x+.023f,y,z,vein,.26f,.1f);
                    V(u-.012f,end,v,tip,.8f,.38f);
                    V(u+.012f,end,v,tip,.8f,.38f);
                    Quad(a,a+1,a+2,a+3);
                }
                void Spark(float x,float z,float y,float s)
                {
                    var haze=tip;haze.a=0;
                    int a=V(x,y,z,pearl,.8f,1);
                    for(int i=0;i<8;i++)
                    {
                        float t=i*.78539816f,r=(i%2==0?2.8f:1.15f)*s;
                        V(x+Mathf.Cos(t)*r,y,z+Mathf.Sin(t)*r,haze,.8f,.65f);
                        Tri(a,a+1+i,a+1+(i+1)%8);
                    }
                    int b=V(x-s*.69f,y,z,tip,.8f,.85f);
                    V(x,y,z+s*1.2f,pearl,.8f,1);
                    V(x,y,z-s*1.2f,tip,.8f,.7f);
                    V(x+s*.69f,y,z,pearl,.8f,1);
                    Quad(b,b+1,b+2,b+3);
                }
                Twig(0,0,lean,rise,stem*.49f,stem);
                if(R(0,1)<.52f)
                {
                    float x=lean*.52f+(lean>0?-.26f:.26f);
                    Twig(lean*.4f,rise*.4f,x,rise*.72f,stem*.68f,stem*.87f);
                    Spark(x,rise*.72f,stem*.87f,.076f);
                }
                if(R(0,1)<.33f && room>1.18f)
                {
                    // Thin fluted bell with a luminous rim and hanging stamens.
                    var glass=tip;glass.a=91;
                    var rim=tip;rim.a=182;
                    float size=R(.17f,.25f);
                    int crown=V(lean,stem+.22f,rise+.2f,pearl,.8f,.87f);
                    for(int k=0;k<10;k++)
                    {
                        float angle=k*.62831853f;
                        float dx=Mathf.Cos(angle)*size,dz=Mathf.Sin(angle)*size;
                        int a=V(lean+dx*.74f,stem+.13f,rise+.09f+dz*.58f,glass,.8f,.48f);
                        V(lean+dx,stem,rise-.07f+dz*.78f-(k%2)*.045f,rim,.8f,.74f);
                        int next=crown+1+(k+1)%10*2;
                        Tri(crown,a,next);
                        Quad(a,a+1,next,next+1);
                    }
                    for(int i=-1;i<=1;i++)
                    {
                        float d=i*size*.55f;
                        Twig(lean+d,rise-.08f,lean+d*1.4f,rise-.31f+Mathf.Abs(d),stem,stem-.22f);
                    }
                }
                Spark(lean,rise,stem,.105f);
            }
            var mesh=new Mesh { name="Ash Tide / Noctilucent meadow",hideFlags=HideFlags.DontSave };
            mesh.SetVertices(pos);mesh.SetColors(colors);mesh.SetUVs(0,uv);
            mesh.SetTriangles(indices,0);
            var box=mesh.bounds;box.Expand(.5f);mesh.bounds=box;
            return mesh;
        }
    }
}
