using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace AshLan
{
    // Six selected collision silhouettes. Coordinates here are in the painted
    // ground projection at 56 degrees. Each vertex has real depth on the view ray.
    public sealed class TideCanopy
    {
        const float Tau=2*Mathf.PI, Cot=.6745085f;
        readonly List<Vector3> v=new List<Vector3>(56000);
        readonly List<Color32> color=new List<Color32>(56000);
        readonly List<Vector4> st=new List<Vector4>(56000);
        readonly List<int> f=new List<int>(240000);
        readonly System.Random rand=new System.Random(7360155);
        readonly MapData map;
        Vector2[] fence;
        Vector2 anchor;
        readonly HashSet<int> wallIds=new HashSet<int>();
        int firstIndex;
        bool groupFit;
        float R(float lo,float hi)=>Mathf.Lerp(lo,hi,(float)rand.NextDouble());
        static Vector2 D(float a)=>new Vector2(Mathf.Cos(a),Mathf.Sin(a));
        static Vector2 Perp(Vector2 a)=>new Vector2(-a.y,a.x);
        static Color Ink(int c,float a=1f)=>new Color((c>>16)/255f,((c>>8)&255)/255f,(c&255)/255f,a);
        static Vector2 P(float x,float z)=>new Vector2(x,z);
        static float Cross(Vector2 a,Vector2 b)=>a.x*b.y-a.y*b.x;
        static readonly Vector4 Stalk=new Vector4(0,0,3,0);
        TideCanopy(MapData map){this.map=map;}

        void Wall(int id)
        {
            FinishSection();
            string key="at-wall-"+id.ToString("000");
            Point[] pts=System.Array.Find(map.walls23,w=>w.id==key)?.points;
            if(pts==null)throw new System.InvalidOperationException(key);
            fence=System.Array.ConvertAll(pts,p=>P(p.x,p.z));
            wallIds.Add(id);
        }
        Vector2 Project(int index)
        {
            var p=v[index];
            return new Vector2(p.x,p.z+Cot*p.y);
        }
        // The walls are concave. Even with the endpoints on the wall, a chord
        // across a notch can sit over the path. Discard these fringe faces.
        void FinishSection()
        {
            int next=firstIndex;
            for(int i=firstIndex;i<f.Count;i+=3)
            {
                Vector2 a=Project(f[i]),b=Project(f[i+1]),c=Project(f[i+2]);
                bool crosses=false;
                float x0=Mathf.Min(a.x,Mathf.Min(b.x,c.x)),x1=Mathf.Max(a.x,Mathf.Max(b.x,c.x));
                float y0=Mathf.Min(a.y,Mathf.Min(b.y,c.y)),y1=Mathf.Max(a.y,Mathf.Max(b.y,c.y));
                for(int k=0,j=fence.Length-1;k<fence.Length;j=k++)
                {
                    var p=fence[j];var q=fence[k];
                    if(Mathf.Max(p.x,q.x)<x0 || Mathf.Min(p.x,q.x)>x1 ||
                       Mathf.Max(p.y,q.y)<y0 || Mathf.Min(p.y,q.y)>y1)continue;
                    if(Cuts(a,b,p,q)||Cuts(b,c,p,q)||Cuts(c,a,p,q)){crosses=true;break;}
                }
                if(crosses)continue;
                f[next++]=f[i];f[next++]=f[i+1];f[next++]=f[i+2];
            }
            f.RemoveRange(next,f.Count-next);
            firstIndex=next;
        }
        static bool Cuts(Vector2 a,Vector2 b,Vector2 p,Vector2 q)
        {
            return Cross(b-a,p-a)*Cross(b-a,q-a)<0 && Cross(q-p,a-p)*Cross(q-p,b-p)<0;
        }
        bool Inside(Vector2 p)
        {
            bool inside=false;
            for(int i=0,j=fence.Length-1;i<fence.Length;j=i++)
            {
                Vector2 a=fence[i],b=fence[j];
                if((a.y>p.y)!=(b.y>p.y)&&p.x<a.x+(b.x-a.x)*(p.y-a.y)/(b.y-a.y)) inside=!inside;
            }
            return inside;
        }
        void Base(Vector2 p)
        {
            anchor=p;
            if(!Inside(p))throw new System.InvalidOperationException("Canopy root outside wall at "+p);
        }
        // Maximal extension of a ray inside this wall. The reserve also covers
        // a vertex's tiny displacement by the tide shader.
        Vector2 Fit(Vector2 origin,Vector2 delta)
        {
            float t=1e5f;
            for(int i=0,j=fence.Length-1;i<fence.Length;j=i++)
            {
                Vector2 e=fence[i]-fence[j], off=fence[j]-origin;
                float det=Cross(delta,e);
                if(Mathf.Abs(det)<.00001f)continue;
                float a=Cross(off,e)/det,b=Cross(off,delta)/det;
                if(a>0 && b>=0 && b<=1)t=Mathf.Min(t,a);
            }
            float radius=delta.magnitude;
            float maxLen=t*radius;
            if(radius<.001f || maxLen>radius+.38f)return delta;
            float compressed=Mathf.Max(0,maxLen-.23f);
            return delta*(Mathf.Min(compressed,radius)/radius);
        }
        int V(Vector2 p,float h,Color c,Vector4 uv)
        {
            if(!groupFit && !Inside(p))p=anchor+Fit(anchor,p-anchor);
            v.Add(new Vector3(p.x,h,p.y-h*Cot));color.Add(c);st.Add(uv);
            return v.Count-1;
        }
        void Triangle(int a,int b,int c){f.Add(a);f.Add(b);f.Add(c);}
        void Strip(int a,int b){Triangle(a,b,a+1);Triangle(a+1,b,b+1);}
        void Shade(Vector2 center,Vector2 axis,float rx,float rz,float opacity)
        {
            var side=Perp(axis);
            var umbra=Ink(0x020819,opacity);
            int k=V(center,.015f,umbra,Stalk);
            for(int j=0;j<=44;j++)
            {
                var dir=D(j*Tau/44);
                var ray=Fit(center,axis*(rx*dir.x)+side*(rz*dir.y)+P(.42f,-.54f));
                int ix=V(center+.685f*ray,.015f,Ink(0x050c1d,.72f*opacity),Stalk);
                V(center+ray,.015f,Ink(0x041122,0),Stalk);
                if(j==0)continue;
                Triangle(k,ix-2,ix);Strip(ix-2,ix);
            }
        }

        // Grow each colony in an orthonormal frame, turn the entire colony to
        // face the water, then fit it at a SINGLE uniform scale. No per-ray
        // remapping of the leaf surface, not even on the narrow walls.
        int Raw(Vector3 p,Color c,Vector4 param)
        { v.Add(p); color.Add(c);st.Add(param);return v.Count-1; }
        Vector3 Place(Vector2 p,float h)=>new Vector3(p.x,h,p.y-h*Cot);
        static float Sin(float t)=>Mathf.Sin(t);
        static float Cos(float t)=>Mathf.Cos(t);
        static float Noise(float x,float y)=>Mathf.PerlinNoise(8+x,21+y)-.5f;
        static float Sat(float t)=>Mathf.Clamp01(t);
        static float Ease(float t)=>Mathf.SmoothStep(0,1,Sat(t));
        void FitPlant(int start,Vector2 root,float h)
        {
            float size=1;
            float lo=0;
            for(int i=start;i<v.Count;i++)
            {
                var r=Project(i)-root;
                if(r.sqrMagnitude>.002f)size=Mathf.Min(size,Fit(root,r).magnitude/r.magnitude);
                lo=Mathf.Min(lo,v[i].y);
            }
            var origin=Place(root,h);
            var shift=Place(Vector2.zero,lo<0?.09f-lo:0);
            for(int i=start;i<v.Count;i++)v[i]=origin+size*(v[i]-origin)+shift;
        }

        void Plate(Vector2 center,float rx,float rz,float bearing,float height,int form,float tint)
        {
            Base(center);
            bool cup=form==0,tree=form==2;
            float phase=R(.2f,6.1f);
            int lobes=rand.Next(6,10);
            int slices=rx>4?112:72;
            float a=bearing*Mathf.Deg2Rad;
            float tilt=Mathf.Acos(Mathf.Clamp(rz/rx,.6f,.92f)/1.206f)-.594f;
            Vector3 right=new Vector3(Cos(a),0,Sin(a));
            Vector3 back=new Vector3(-Sin(a)*Cos(tilt),-Sin(tilt),Cos(a)*Cos(tilt));
            Vector3 up=Vector3.Cross(back,right).normalized;
            Vector3 origin=Place(center,height);
            Shade(center,D(a),rx*1.16f,rz*1.42f,.88f);
            int start=v.Count;
            // The upper lamina, rolled lip and underside are continuous.
            float[] radial={0,.118f,.219f,.318f,.404f,.478f,.55f,.62f,.69f,.75f,.811f,.87f,.919f,.959f,.983f,1,1,.978f,.929f,.812f,.59f,.28f,.0f};
            int rows=radial.Length;
            float seed=phase*2.16f;
            float reach=cup?.91f:tree?.93f:.90f;
            for(int j=0;j<slices;j++)
            {
                float u=Tau*j/slices;
                float f1=Sin(u*2+seed),f2=Sin(3*u+phase);
                float shift=.32f*f1+.18f*Sin(u*5+.22f)+phase;
                float curl=Sin(lobes*u+shift);
                float crimp=Sin((lobes*2+1)*u+phase+f1*.84f);
                float flounce=Sin(u*29+phase+crimp*.82f);
                float peak=Mathf.Pow(Sat(.5f+.5f*Cos(3*u+phase+f1*.6f)),9);
                float lip=(.056f*curl+.029f*crimp+.012f*flounce)*(tree?.52f:cup?.82f:.67f);
                float cleft=Mathf.Pow(Sat(Cos(u-phase)),42);
                float outline=1+.058f*f1+.045f*f2-.06f*peak-(cup?.12f:.066f)*cleft;
                for(int k=0;k<rows;k++)
                {
                    bool ventral=k>15;
                    float s=radial[k];
                    float frill=Ease((s-.53f)/.47f);
                    float rim=Ease((s-.78f)/.22f);
                    float angle=u+(.157f*Sin(phase)+.059f*f1)*(1-s*s)+.034f*f2*s;
                    float r=reach*s*(1+(outline-1)*s+frill*lip);
                    var plane=right*(Cos(angle)*r)+back*(Sin(angle)*r*.972f);
                    float rough=Noise(phase+plane.x*2.53f,plane.z*2.97f+.29f*seed);
                    float swell=.029f*f2+.028f*curl+.014f*crimp;
                    // A broad floor, a rising wall, and an outward roll ending
                    // in a bead. Phase and radius control real surface height.
                    float depth=cup?-.187f+.27f*Ease((s-.17f)/.84f):
                               tree?.214f-.215f*s*s:.035f+.079f*Ease(s)-.044f*s;
                    depth+=(cup?.83f:tree?.28f:.49f)*(s*swell+frill*(lip*.75f+.028f*Sin(5*u+seed+1.6f*s)))
                         +rough*.051f*s+.009f*s*s*Sin(37*u+.9f*Sin(s*4)+phase);
                    depth-=(tree?.037f:.078f)*rim*cleft;
                    if(cup)depth+=.043f*Sin(u-.24f)*s-.041f*rim;
                    if(k>16)depth-=k==17?.034f:.054f+.085f*(1-s);
                    Vector3 pt=origin+(plane+up*depth)*rx;
                    float g=.50f+.25f*curl+.12f*crimp+.087f*Sin(u*29+shift);
                    var attr=new Vector4(Sin(26*u+3.74f*s+2.47f*Sin(4*u+seed)+.76f*curl),s,ventral?2:tree?4:form,phase);
                    var data=new Color(.5f+.5f*Sin(angle),tint,Mathf.Lerp(.5f,g,s),1);
                    int ix=Raw(pt,data,attr);
                    if(k>0 && k!=16 && j>0)Strip(ix-rows-1,ix-1);
                    if(k>0 && k!=16 && j==slices-1)Strip(ix-1,start+k-1);
                }
            }
            FitPlant(start,center,height);
        }


        // Tubular growth. Build in 3D on the curve tangent, with irregular
        // cross sections and a locally transported frame for the bark ridges.
        void Stem(Vector2 a,Vector2 m,Vector2 b,float h0,float h1,float w0,float w1,
                  Color baseC,Color endC,int seg=7)
        {
            Vector3 u=Place(a,h0),v0=Place(b,h1),mid=Place(m,(h0+h1)*.5f);
            Vector3 eye=new Vector3(0,.82904f,-.55919f);
            int n=w0>.25f || w1>.25f ? 9 : w0>.055f?5:3;
            float phase=a.x*3.41f+a.y*1.77f;
            for(int i=0;i<=seg;i++)
            {
                float t=i/(float)seg;
                Vector3 x=Vector3.Lerp(u,mid,t),y=Vector3.Lerp(mid,v0,t);
                Vector3 p=Vector3.Lerp(x,y,t);
                Vector3 dir=(y-x).normalized;
                Vector3 side=Vector3.Cross(dir,eye).normalized, up=Vector3.Cross(side,dir);
                float width=Mathf.Lerp(w0,w1,t)*(.966f+.082f*Sin(t*8+phase));
                for(int j=0;j<n;j++)
                {
                    float angle=Tau*j/n;
                    float bend=angle+.57f*t;
                    float r=width*(.91f+.11f*Sin(3*angle+phase+t*2.14f));
                    Vector3 delta=(side*Cos(bend)+up*Sin(bend))*r;
                    Vector3 pos=p+delta;
                    Color c=Color.Lerp(baseC,endC,t);
                    float key=.92f+.10f*Sin(angle*2+phase+t);
                    int ix=V(P(pos.x,pos.z+pos.y*Cot),Mathf.Max(.035f,pos.y),
                        new Color(c.r*key,c.g*key,c.b*key),new Vector4(0,t,3,phase));
                    if(i>0 && j>0)Strip(ix-n-1,ix-1);
                    if(i>0 && j==n-1)
                    {
                        Triangle(ix-n,ix,ix-2*n+1);Triangle(ix-2*n+1,ix,ix-n+1);
                    }
                }
                if(i==seg||i==0)for(int j=1;j<n-1;j++)Triangle(v.Count-n,v.Count-n+j,v.Count-n+j+1);
            }
        }

        // Small colonies of oscula at the roots. Each chimney is hollow and
        // the lip has its own turns, highlights and a darker internal wall.
        void Sponges(Vector2 p,float h,float scale,int count,float hue)
        {
            Base(p);
            int start=v.Count;
            float seed=p.x*.6f+p.y;
            var root=Place(p,h);
            for(int j=0;j<count;j++)
            {
                float a=seed+2.39996f*j;
                float k=Mathf.Sqrt(j/(float)count);
                Vector3 d=new Vector3(Cos(a),0,Sin(a));
                Vector3 basis=Vector3.Cross(d,Vector3.up);
                Vector3 axis=(Vector3.up+d*(.12f+.51f*k)).normalized;
                var other=Vector3.Cross(axis,basis);
                Vector3 pos=root+d*(scale*k);
                float L=scale*(1.18f-.52f*k+.37f*Sin(1.81f*j));
                float g=scale*(.169f+.046f*Sin(seed+3*j)+.052f*(1-k));
                int slices=10;
                var col=Color.Lerp(Ink(0x477577),Ink(0xd47845),hue);
                Color tip=Color.Lerp(Ink(0x92dcdb),Ink(0xffc58c),hue);
                for(int i=0;i<slices;i++)
                {
                    float ang=Tau*i/slices;
                    var n=other*Cos(ang)+basis*Sin(ang);
                    float w=g*(1+.061f*Sin(3*ang+a));
                    Vector3 mouth=pos+axis*(L+w*.14f*Sin(2*ang+a));
                    int q=Raw(pos+n*w*.61f,Ink(0x172b41),Stalk);
                    Raw(pos+axis*L*.55f+n*w*.9f,col,Stalk);
                    Raw(mouth-axis*w*.4f+n*w,col,Stalk);
                    Raw(mouth+n*w*1.11f,tip,Stalk);
                    Raw(mouth+n*w*.71f,tip,Stalk);
                    Raw(mouth-axis*w*.7f+n*w*.66f,Ink(0x202039),Stalk);
                    Raw(mouth-axis*w*1.08f,Ink(0x0b1224),Stalk);
                    for(int m=0;m<6;m++)
                    {
                        if(i>0)Strip(q-7+m,q+m);
                        if(i==slices-1)Strip(q+m,q-7*i+m);
                    }
                }
            }
            FitPlant(start,p,h);
        }
        void Twig(Vector2 p,float h,float angle,float length,int depth,Color c)
        {
            Vector2 d=D(angle);
            var tilt=Perp(d)*R(-.42f,.42f);
            var b=p+length*(d+.37f*tilt);
            Color bright=Color.Lerp(c,Ink(0xe99863),.29f);
            Stem(p,p+(d+tilt)*length*.65f,b,h,h+length*.32f,
                length*.093f+.024f,depth>0?.052f:.019f,c,bright,4);
            if(depth<=0)return;
            for(int i=-1;i<=1;i++) {
                if(i==0&&depth==1&&R(0,1)<.5f)continue;
                var q=i==0?b:Vector2.Lerp(p,b,R(.51f,.91f));
                Twig(q,h+length*.25f,angle+i*R(.32f,.88f)+R(-.23f,.23f),length*R(.51f,.86f),depth-1,bright);
            }
        }
        void Coral(Vector2 p,float h,float scale,float degrees)
        {
            Base(p);
            int first=v.Count;
            groupFit=true;
            for(int j=0;j<5;j++)
            {
                Vector2 d=D(Tau*j/5+.2f)*(scale*(.28f+.18f*Mathf.Sin(j*4)));
                Stem(p,p+.34f*d+P(0,.27f),p+d,h+.09f,h+.08f,.16f,.026f,Ink(0x0a1d30),Ink(0x43707b),4);
            }
            for(int i=-1;i<=1;i++)Twig(p,h,degrees*Mathf.Deg2Rad+i*.57f,scale*R(.56f,.83f),3,
                Ink(i==0?0xa74334:0x76283f));
            groupFit=false;
            FitPlant(first,p,h);
        }
        void Kelp(Vector2 p,float scale,float h,float degrees,int count)
        {
            Base(p);
            for(int j=0;j<count;j++)
            {
                float a=degrees*Mathf.Deg2Rad+R(-1.26f,1.26f);
                float phase=R(0,Tau),w=scale*R(.046f,.145f);
                Vector2 d=D(a),n=Perp(d);
                float dist=scale*R(.52f,1.24f);
                Color tip=Color.Lerp(Ink(0x235077),Ink(0x4b9280),R(0,1));
                for(int i=0;i<=12;i++)
                {
                    float t=i/12f;
                    float x=Mathf.Sin(t*5+phase)*.173f*t;
                    Vector2 pos=p+dist*(d*t+n*x);
                    float y=h+dist*.29f*Mathf.Sin(t*2.33f);
                    float width=w*Mathf.Pow(Mathf.Max(.011f,Mathf.Sin(t*3.11f)),.54f)*(1+.26f*Mathf.Sin(11*t+phase));
                    Color c=Color.Lerp(Ink(0x0b1930),tip,t);
                    Color back=Color.Lerp(Ink(0x0c142c),Ink(0x31425b),t);
                    int ix=V(pos-n*width,y,c,Stalk);
                    V(pos,y+width*.67f,Color.Lerp(c,Ink(0x639aa1),.25f),Stalk);
                    V(pos+n*width,y+width*.21f*Mathf.Sin(11*t+phase),back,Stalk);
                    if(i>0){Strip(ix-3,ix);Strip(ix-2,ix+1);}
                }
            }
        }


        // Curled, alternating leafy sprays. Small clumps conceal the joins in
        // the buttresses and hang under the ledge as in a shallow-water grove.
        void Frond(Vector2 p,float h,float angle,float length,float twist)
        {
            if(!Inside(p))return;
            Base(p);
            var d=D(angle);
            var side=Perp(d);
            var prev=p;
            for(int j=1;j<=9;j++)
            {
                float f0=j/9f;
                var center=p+length*(d*f0+side*(.145f*Sin(twist+4*f0)*f0));
                Stem(prev,Vector2.Lerp(prev,center,.5f),center,h,h+.028f,.039f,.024f,Ink(0x28575e),Ink(0x1f3c4e),2);
                prev=center;
                Vector2 leaf=D(angle+(j%2==0?1:-1)*(.89f+.29f*Sin(j*3+twist)));
                Vector2 perp=Perp(leaf);
                float extent=length*(.36f-.18f*f0)*(.85f+.19f*Cos(j+twist));
                for(int k=0;k<=5;k++)
                {
                    float t=k*.2f;
                    Vector2 s=center+extent*(t*leaf+t*t*perp*.221f);
                    float width=extent*(.015f+.247f*Sin(2.98f*t));
                    float y=h+.05f+.11f*Sin(t*4.2f+twist);
                    var c=Color.Lerp(Ink(0x123245),Ink(0x487f7a),t);
                    int ii=V(s-perp*width,y-.07f,c,Stalk);
                    V(s,y+width*.46f,Color.Lerp(c,Ink(0x91cdb6),.32f),Stalk);
                    V(s+perp*width,y,Color.Lerp(c,Ink(0x325377),.66f),Stalk);
                    if(k>0){ Strip(ii-3,ii);Strip(ii-2,ii+1); }
                }
            }
        }
        void Tree(Vector2 root,Vector2 crown,float span,float depth,float bearing)
        {
            Base(root);
            float scale=span/6f;
            Vector2 trunk=crown-root;
            Vector2 side=D(bearing*Mathf.Deg2Rad);
            for(int j=-3;j<=3;j++){
                float off=j*scale;
                float theta=j*2.33f+.13f;
                Vector2 basepoint=root+side*(off*.87f)+trunk*(.14f*Mathf.Sin(theta));
                Vector2 mid=root+trunk*(.41f+.08f*Mathf.Cos(theta))+P(Mathf.Sin(theta)*.66f,0);
                Color bark=Color.Lerp(Ink(0x20334c),Ink(0x487780),.45f+.42f*Mathf.Sin(theta));
                Stem(basepoint,mid-trunk*.21f+side*(1.18f*Mathf.Cos(theta)),mid,
                    .16f,2.22f,.075f*scale,.46f*scale,Ink(0x0e1c36),bark);
                Stem(mid,mid+trunk*.27f-side*(off*.58f),crown+side*(off*.21f),
                    2.22f,4.34f,.48f*scale,.34f*scale,bark,Ink(0x507675));
                Stem(mid,mid+trunk*.31f+side*(off*.51f),crown+side*off*1.52f,
                    2.16f,4.7f,.29f*scale,.155f*scale,Ink(0x152c4c),Ink(0x437678));
                Stem(mid,mid-trunk*.11f+side*(off*.32f),basepoint+P(Mathf.Cos(j),.33f),
                    2.43f,.085f,.119f,.046f,Ink(0x375674),Ink(0x68877b),11);
                // Curled kelp streamers under the canopy.
                if(j!=0)
                {
                    Vector2 b=crown+side*off*1.34f;
                    for(int k=0;k<3;k++)
                    {
                        float z=theta+k*2.31f;
                        Vector2 last=b+P(Mathf.Sin(z)*.44f,-1);
                        for(int q=0;q<6;q++){
                            Vector2 tip=last+P(.25f*Mathf.Sin(z+q*1.4f),-.5f-.16f*Mathf.Sin(z));
                            Stem(last,(last+tip)*.5f+P(.14f*Mathf.Cos(q),0),tip,
                                4.9f-q*.23f,4.67f-q*.23f,.083f,.058f,Ink(0x17374e),Ink(0x315762),2);
                            Vector2 dir=D(z+q*1.6f);
                            Stem(tip,tip+.45f*dir+P(.04f,.27f),tip+.7f*dir,
                                4.69f-q*.23f,4.72f-q*.23f,.169f,.032f,Ink(0x11414e),Ink(0x407778),3);
                            last=tip;
                        }
                    }
                }
            }
            Kelp(root+trunk*.18f,span*.23f,.73f,49,12);
            Kelp(root+trunk*.47f,span*.31f,2.49f,141,15);
            Kelp(root+trunk*.55f,span*.25f,2.73f,14,14);
            for(int j=0;j<13;j++)
            {
                float a=j*2.399f;
                float frac=.245f+.42f*(j/13f);
                var p=root+trunk*frac+side*(Sin(a)*span*.234f);
                Frond(p,1.2f+frac*5.19f,a*.94f,1.18f+.57f*Cos(a),a);
            }
            Plate(crown,span,depth,bearing,5.37f,2,.2f);
        }

        void Grow()
        {
            Wall(49);
            Kelp(P(-33,45.4f),4.3f,.26f,175,11);
            Kelp(P(-41,47.2f),3.6f,.16f,136,8);
            Plate(P(-40.45f,48.1f),4.21f,2.9f,7,1.46f,1,.24f);
            Plate(P(-44.33f,47.6f),4.2f,2.84f,-8,3.17f,0,.84f);
            Plate(P(-34.28f,53.14f),3.23f,2.44f,26,1.88f,1,.59f);
            Plate(P(-31.39f,44.02f),4.26f,3.31f,-3,1.16f,1,.7f);
            Plate(P(-32.5f,46.16f),6.48f,4.19f,-8,3.96f,0,.17f);
            Plate(P(-40.18f,45.04f),2.82f,2.04f,11,3.26f,1,.42f);
            Plate(P(-38.04f,44.67f),2.23f,1.59f,-4,4.17f,1,.35f);
            Coral(P(-27.93f,46.8f),3.77f,1.49f,78);
            Coral(P(-41.4f,49.1f),2.55f,1.61f,84);
            Sponges(P(-36.5f,44.29f),3.88f,.69f,8,.91f);
            Sponges(P(-40.34f,45.46f),3.25f,.71f,6,.09f);
            Sponges(P(-44.23f,49.1f),3.22f,.79f,7,.42f);
            Kelp(P(-35.1f,43.6f),2.01f,1.56f,-123,9);
            Kelp(P(-31.9f,50.3f),2.64f,1.41f,99,11);
            Kelp(P(-41,49.5f),2.18f,1.29f,110,10);
            Kelp(P(-29.7f,42.5f),1.83f,1.12f,176,6);

            Wall(19);
            Kelp(P(33,-46),3.91f,.44f,5,13);
            Kelp(P(42,-47),3.2f,.29f,12,12);
            Plate(P(33.17f,-46.81f),5.41f,3.66f,7,.72f,1,.5f);
            Plate(P(30.79f,-44.72f),5.15f,3.73f,-12,3.89f,0,.29f);
            Plate(P(35.32f,-50.36f),3.24f,2.5f,32,2.75f,1,.64f);
            Plate(P(41.89f,-47.45f),5.31f,3.34f,-5,3.08f,0,.67f);
            Plate(P(45.85f,-46.72f),3.12f,2.01f,-6,3.74f,1,.59f);
            Plate(P(35.92f,-42.95f),3.41f,2.36f,-12,3.4f,1,.37f);
            Plate(P(37.52f,-43.18f),1.74f,1.34f,16,3.91f,1,.16f);
            Coral(P(40.43f,-45.52f),1.76f,1.66f,109);
            Coral(P(29.9f,-47.83f),3.86f,1.34f,205);
            Kelp(P(35,-50.6f),1.94f,1.43f,-62,11);
            Sponges(P(38.82f,-46.5f),2.11f,1.12f,9,.45f);
            Sponges(P(34.36f,-48.67f),2.69f,.82f,9,.9f);
            Sponges(P(43.23f,-45),2.13f,.83f,6,.06f);

            Wall(48);
            Kelp(P(-71,34),4.26f,.41f,112,14);
            Plate(P(-73.1f,36.79f),4.08f,3.37f,-34,1.87f,1,.57f);
            Plate(P(-68.1f,32.34f),3.68f,2.82f,-12,1.49f,1,.12f);
            Plate(P(-71.45f,34.72f),5.42f,3.8f,-37,3.88f,0,.33f);
            Plate(P(-74.35f,33.86f),2.28f,1.94f,12,4.39f,1,.72f);
            Coral(P(-67.31f,32.3f),2.19f,1.35f,65);
            Sponges(P(-67.52f,31.47f),1.73f,.84f,9,.87f);
            Kelp(P(-72.1f,31.36f),2.56f,.9f,26,10);

            Wall(26);
            Kelp(P(78,-37),4.42f,.36f,-82,13);
            Plate(P(81.71f,-44.48f),4.65f,3.41f,-46,1.63f,1,.62f);
            Plate(P(80.2f,-40.5f),5.17f,3.72f,-68,3.09f,0,.89f);
            Plate(P(77.01f,-35.31f),4.91f,3.23f,-27,3.77f,0,.05f);
            Plate(P(70.32f,-31.16f),3.23f,2.21f,-23,2.45f,1,.46f);
            Plate(P(66.92f,-29.54f),2.42f,1.58f,-12,1.64f,1,.22f);
            Plate(P(78.51f,-37.15f),2.48f,1.93f,-28,4.54f,1,.23f);
            Coral(P(80.43f,-36.89f),3.14f,1.46f,88);
            Sponges(P(73.42f,-33.46f),1.36f,1.16f,11,.78f);
            Sponges(P(82.61f,-45.89f),1.59f,.95f,7,.18f);
            Kelp(P(76.6f,-39),2.15f,1.32f,-56,9);
            Kelp(P(81.7f,-44.9f),2.25f,1.86f,-75,13);

            Wall(51);
            Tree(P(-106.2f,59.3f),P(-105.63f,73.78f),6.19f,3.84f,-6);
            Plate(P(-108.02f,59.71f),3.87f,2.88f,-16,2.21f,1,.19f);
            Plate(P(-106.24f,58.51f),2.31f,1.75f,4,3.15f,1,.41f);
            Plate(P(-95.48f,67.26f),5.84f,4.42f,17,3.82f,0,.26f);
            Plate(P(-91.26f,65.4f),3.49f,2.51f,14,2.39f,1,.69f);
            Kelp(P(-98.7f,64.9f),2.15f,.27f,176,9);
            Coral(P(-99.92f,66.89f),4.94f,1.83f,94);
            Coral(P(-108.7f,61.53f),2.18f,1.42f,112);
            Sponges(P(-99.1f,64.51f),1.83f,1.1f,8,.84f);
            Sponges(P(-103.62f,62.05f),.91f,.9f,10,.14f);
            Kelp(P(-104.8f,61.7f),2.41f,1.46f,-14,11);
            Frond(P(-103.83f,66.92f),3.9f,-1.41f,2.2f,2.72f);
            Wall(18);
            Tree(P(99.9f,-77.9f),P(98.73f,-68.24f),5.61f,3.78f,14);
            Kelp(P(102,-77.4f),3.66f,.31f,220,13);
            Plate(P(101.82f,-79.59f),4.72f,3.39f,-17,3.51f,0,.13f);
            Plate(P(105.55f,-75.53f),3.95f,2.44f,18,1.87f,1,.71f);
            Plate(P(96.62f,-72.12f),3.02f,2.11f,9,2.81f,1,.32f);
            Coral(P(104.46f,-75.81f),2.18f,1.78f,32);
            Sponges(P(103.26f,-76.24f),1.91f,.91f,8,.95f);
            Kelp(P(99.8f,-76.8f),1.22f,1.13f,74,12);
        }
        public static Mesh Build(MapData map)
        {
            var b=new TideCanopy(map);
            b.Grow();
            b.FinishSection();
            var mesh=new Mesh{name="Tide / Giant marine flora",hideFlags=HideFlags.DontSave};
            if(b.v.Count>=65535)mesh.indexFormat=IndexFormat.UInt32;
            mesh.SetVertices(b.v);mesh.SetColors(b.color);mesh.SetUVs(0,b.st);
            mesh.SetTriangles(b.f,0);
            mesh.RecalculateNormals();
            var bounds=mesh.bounds;bounds.Expand(.44f);mesh.bounds=bounds;
#if UNITY_EDITOR
            Debug.Log("CANOPY_MESH walls="+b.wallIds.Count+" vertices="+b.v.Count+" tris="+b.f.Count/3);
#endif
            return mesh;
        }
    }
}
