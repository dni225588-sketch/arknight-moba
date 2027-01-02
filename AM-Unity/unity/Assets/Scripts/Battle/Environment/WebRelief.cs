#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
using System.Collections.Generic;
using UnityEngine;

namespace AshLan
{
    public sealed partial class Battlefield
    {
        // The 2.5.4 server and the newer sanctuary share an id but not their
        // footprints. Keep the old surface, plane picking and server shapes.
        bool boundWebCamera30;
        ArenaRelief webRelief30;
        List<Mesh> webMeshes30;

        // Rebuild native texture channels from the actual web geometry.
        // No colliders, fake heights or imported layout masks from the 67-wall map.
        const int Grid30=512;
        // Clearance for the top Hex bar and bottom dock at the two spawns.
        const float Rim30=14f;
        Texture2D webCourses30,webWater30,webCourt30;
        static Texture2D Channels30(Color32[] pixels,int size)
        {
            var image=new Texture2D(size,size,TextureFormat.RGBA32,false,true) {
                wrapMode=TextureWrapMode.Clamp,filterMode=FilterMode.Bilinear,hideFlags=HideFlags.DontSave};
            image.SetPixels32(pixels);
            image.Apply(false,true);
            return image;
        }

        static void Fill30(Point[] outline,float half,Color32[] data,int channel)
        {
            if(outline==null || outline.Length<3 || outline.Length>1024)return;
            const int n=Grid30;
            float lo=half,hi=-half,k=n/(half*2);
            foreach(var p in outline){lo=Mathf.Min(lo,p.z);hi=Mathf.Max(hi,p.z);}
            var xs=new List<float>();
            int start=Mathf.Max(0,Mathf.FloorToInt((lo+half)*k));
            int end=Mathf.Min(n,Mathf.CeilToInt((hi+half)*k));
            for(int y=start;y<end;y++)
            {
                xs.Clear();
                float z=(y+.5f)/k-half;
                for(int i=0,j=outline.Length-1;i<outline.Length;j=i++)
                {
                    var a=outline[i];var b=outline[j];
                    if((a.z>z)!=(b.z>z))xs.Add(a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z));
                }
                xs.Sort();
                for(int i=1;i<xs.Count;i+=2)
                {
                    int left=Mathf.Max(0,Mathf.CeilToInt((xs[i-1]+half)*k-.5f));
                    int right=Mathf.Min(n,Mathf.CeilToInt((xs[i]+half)*k-.5f));
                    for(int x=left;x<right;x++)
                    {
                        int key=y*n+x;
                        if(channel==0)data[key].a=255;      // plaza
                        else if(channel==1)data[key].g=255; // water
                        else data[key].r=199;              // wall shadow
                    }
                }
            }
        }

        void CourseMasks30(MapData map)
        {
            const int n=Grid30;
            float k=n/(2*halfX);
            var route=new Color32[n*n];
            var detail=new Color32[n*n];
            for(int i=0;i<route.Length;i++)
            {
                route[i]=new Color32(255,128,128,36);
                detail[i]=new Color32(0,0,128,255);
            }
            // RGB encodes distance and phase along the server lane. Limit work
            // to each segment's own 9 m band instead of testing the whole map.
            foreach(var lane in map.lanes)
            {
                float travel=0;
                for(int j=1;j<lane.points.Length;j++)
                {
                    var a=lane.points[j-1];var b=lane.points[j];
                    float dx=b.x-a.x,dz=b.z-a.z,length=Mathf.Sqrt(dx*dx+dz*dz);
                    if(length<.001f)continue;
                    dx/=length;dz/=length;
                    int x0=Mathf.Max(0,Mathf.FloorToInt((Mathf.Min(a.x,b.x)-9+halfX)*k));
                    int z0=Mathf.Max(0,Mathf.FloorToInt((Mathf.Min(a.z,b.z)-9+halfZ)*k));
                    int x1=Mathf.Min(n,Mathf.CeilToInt((Mathf.Max(a.x,b.x)+9+halfX)*k));
                    int z1=Mathf.Min(n,Mathf.CeilToInt((Mathf.Max(a.z,b.z)+9+halfZ)*k));
                    for(int z=z0;z<z1;z++)
                    for(int x=x0;x<x1;x++)
                    {
                        int key=z*n+x;
                        float u=(x+.5f)/k-halfX-a.x,v=(z+.5f)/k-halfZ-a.z;
                        float along=Mathf.Clamp(u*dx+v*dz,0,length);
                        u-=along*dx;v-=along*dz;
                        float d=Mathf.Sqrt(u*u+v*v)*255/9;
                        if(d>=route[key].r)continue;
                        float phase=(travel+along)*Mathf.PI*2/4.1f;
                        route[key]=new Color32((byte)d,(byte)(128+127*Mathf.Cos(phase)),(byte)(128+127*Mathf.Sin(phase)),20);
                    }
                    travel+=length;
                }
            }
            foreach(var zone in map.surfaces28)
                if(zone.kind=="base")Fill30(zone.points,halfX,route,0);
                else if(zone.kind=="river")Fill30(zone.points,halfX,detail,1);
            foreach(var wall in map.walls23)Fill30(wall.points,halfX,detail,2);
            // Open ground inside a court uses the same masonry as the base.
            // This keeps thin obstacle islands distinct from walkable lawns.
            for(int i=0;i<detail.Length;i++)
                if(detail[i].r>0 && route[i].a<128 && detail[i].g==0)route[i].a=128;
            webCourses30=Channels30(route,n);
            webWater30=Channels30(detail,n);
            webCourt30=Channels30(new[]{new Color32(0,0,0,0)},1);
        }

        sealed class WebGeometry30
        {
            readonly List<Vector3> vertices=new List<Vector3>();
            readonly List<Color32> colors=new List<Color32>();
            readonly List<Vector2> uv=new List<Vector2>();
            readonly List<int> triangles=new List<int>();
            internal void Face(Vector3 a,Vector3 b,Vector3 c,Vector3 d,Color32 color,
                float repeat=.36f,float low=.82f,float high=.98f,float start=0)
            {
                int v=vertices.Count;
                vertices.Add(a);vertices.Add(b);vertices.Add(c);vertices.Add(d);
                for(int n=0;n<4;n++)colors.Add(color);
                uv.Add(new Vector2(start,low));uv.Add(new Vector2(start+repeat,low));
                uv.Add(new Vector2(start,high));uv.Add(new Vector2(start+repeat,high));
                triangles.Add(v);triangles.Add(v+2);triangles.Add(v+1);
                triangles.Add(v+1);triangles.Add(v+2);triangles.Add(v+3);
            }

            internal void Commit(Battlefield field,string label,Material material,Texture surface=null)
            {
                if(vertices.Count==0)return;
                var target=new GameObject(label);
                target.transform.SetParent(field.webRelief30.transform,false);
                var mesh=new Mesh{name=label,hideFlags=HideFlags.DontSave};
                field.webMeshes30.Add(mesh);
                if(vertices.Count>65534)mesh.indexFormat=UnityEngine.Rendering.IndexFormat.UInt32;
                mesh.SetVertices(vertices);mesh.SetColors(colors);mesh.SetUVs(0,uv);
                mesh.SetTriangles(triangles,0);mesh.RecalculateNormals();
                mesh.UploadMeshData(true);
                target.AddComponent<MeshFilter>().sharedMesh=mesh;
                var renderer=target.AddComponent<MeshRenderer>();
                renderer.sharedMaterial=material;
                renderer.shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off;
                renderer.receiveShadows=false;
                if(surface==null)return;
                var block=new MaterialPropertyBlock();
                block.SetTexture("_MainTex",surface);
                block.SetTexture("_Courses",field.webCourses30);
                block.SetTexture("_GardenMask",field.webWater30);
                block.SetTexture("_CourtField",field.webCourt30);
                renderer.SetPropertyBlock(block);
            }

            // Reuse the native cloister trim's carved middle and limestone band.
            internal void Course(Vector3 a,Vector3 b,Vector3 side,float halfWidth,float lo,float hi,
                Color32 shade,bool carved=false)
            {
                Vector3 r=side*halfWidth,baseY=Vector3.up*lo,cap=Vector3.up*hi;
                float repeat=Vector3.Distance(a,b)/3.8f;
                float low=carved?.28f:.82f,high=carved?.54f:.98f;
                Face(a+r+baseY,b+r+baseY,a+r+cap,b+r+cap,shade,repeat,low,high);
                Face(b-r+baseY,a-r+baseY,b-r+cap,a-r+cap,shade,repeat,low,high);
                Face(a+r+cap,b+r+cap,a-r+cap,b-r+cap,shade,repeat);
            }

            internal void Ring(Vector3 center,float inner,float outer,Color32 shade,int sides=32)
            {
                Vector3 a=Vector3.right;
                for(int i=1;i<=sides;i++)
                {
                    float angle=2*Mathf.PI*i/sides;
                    var b=new Vector3(Mathf.Cos(angle),0,Mathf.Sin(angle));
                    Face(center+a*outer,center+b*outer,center+a*inner,center+b*inner,shade);
                    a=b;
                }
            }

            static readonly Color32 Gold=new Color32(200,161,96,255);
            static readonly Color32 Ivory=new Color32(251,249,237,255);
            static readonly Color32 Slate=new Color32(107,131,152,255);
            internal void Shrine(MapSite site,bool nexus)
            {
                if(site==null)return;
                var p=new Vector3(site.x,.014f,site.z);
                float radius=nexus?8:3.7f;
                Ring(p,radius-.94f,radius-.66f,Gold);
                Ring(p,radius-.66f,radius-.17f,Slate);
                Ring(p,radius-.17f,radius,Gold);
                if(nexus)Ring(p,radius+.55f,radius+.68f,Gold);
                for(int i=0;i<8;i++)
                {
                    float angle=Mathf.PI*i/4;
                    var axis=new Vector3(Mathf.Cos(angle),0,Mathf.Sin(angle));
                    var offset=Vector3.Cross(axis,Vector3.up)*(nexus?.52f:.27f);
                    var hub=p+axis*(radius-.39f)+Vector3.up*.011f;
                    Face(hub-axis*.61f,hub+offset,hub-offset,hub+axis*(nexus?1.03f:.61f),Ivory);
                }
            }

            internal void Cloister(Point[] points)
            {
                for(int i=0;i<points.Length;i++)
                {
                    var p=points[i];var q=points[(i+1)%points.Length];
                    Vector3 a=new Vector3(p.x,0,p.z),b=new Vector3(q.x,0,q.z);
                    float length=(b-a).magnitude;
                    if(length<.04f)continue;
                    var axis=(b-a)/length;
                    var side=Vector3.Cross(Vector3.up,axis);
                    // Short joint overlaps avoid cracks on the server's stepped contours.
                    a-=axis*.09f;b+=axis*.09f;
                    Course(a,b,side,.28f,0,.23f,Slate);
                    Course(a,b,side,.21f,.23f,.87f,Ivory,true);
                    Course(a,b,side,.24f,.87f,.94f,Gold);
                    Course(a,b,side,.27f,.94f,1.05f,Ivory);
                    if(length<4)continue;
                    int count=Mathf.CeilToInt(length/5.7f);
                    for(int j=0;j<count;j++)
                    {
                        Vector3 mid=Vector3.Lerp(a,b,(j+.5f)/count),half=axis*.33f;
                        Course(mid-half,mid+half,side,.38f,.98f,1.49f,Ivory);
                        Course(mid-half,mid+half,side,.41f,1.49f,1.59f,Gold);
                        Course(mid-side*.39f,mid+side*.39f,axis,.32f,.12f,1.52f,Slate);
                    }
                }
            }
        }

        bool BuildWebRelief30(MapData map)
        {
            if(Mathf.Abs(halfX-147.2f)>.01f || Mathf.Abs(halfZ-147.2f)>.01f ||
               map.towersA==null || map.towersE==null || map.lanes?.Length!=3 || map.surfaces28?.Length!=7 || map.walls23?.Length!=94 || map.brushes?.Length!=39 || floorSprite==null)return false;
            int total=0;
            foreach(var wall in map.walls23)
            {
                if(wall?.points==null || wall.points.Length<3 || (total+=wall.points.Length)>5000)return false;
                foreach(var p in wall.points)
                    if(p==null || !(Mathf.Abs(p.x)<=halfX+.01f && Mathf.Abs(p.z)<=halfZ+.01f))return false;
            }
            foreach(var line in map.lanes)
                if(line?.points==null || line.points.Length>128)return false;
            const string root="Relief/WebShared/";
            var terrain=Resources.Load<Material>("Relief/sanctuary-forest-185/Meshes/Surface");
            var stone=Resources.Load<Material>(root+"Cloister marble");
            var leaves=Resources.Load<Material>(root+"Altar flowers");
            if(terrain==null || stone==null || leaves==null)return false;
            var holder=new GameObject("Web 2.5.4 relief");
            holder.transform.SetParent(scene.transform,false);
            webRelief30=holder.AddComponent<ArenaRelief>();
            webRelief30.halfX=halfX;webRelief30.halfZ=halfZ;
            webRelief30.surface=floorSprite.texture;
            webRelief30.tiles=System.Array.Empty<MeshCollider>();
            webMeshes30=new List<Mesh>(3);
            CourseMasks30(map);
            var floor=new WebGeometry30();
            // Reuse the native sea beyond the board. Extending one quad keeps
            // overview letterboxing out of the picture without extending picks.
            float apron=4*halfX;
            floor.Face(new Vector3(-apron,0,-apron),new Vector3(apron,0,-apron),
                new Vector3(-apron,0,apron),new Vector3(apron,0,apron),Color.white,4,-1.5f,2.5f,-1.5f);
            floor.Commit(this,"Server surface",terrain,floorSprite.texture);
            var stonework=new WebGeometry30();
            foreach(var wall in map.walls23)stonework.Cloister(wall.points);
            stonework.Shrine(map.allyBase,true);stonework.Shrine(map.enemyBase,true);
            foreach(var site in map.towersA)stonework.Shrine(site,false);
            foreach(var site in map.towersE)stonework.Shrine(site,false);
            stonework.Commit(this,"Web cloisters",stone);
            var plants=new WebGeometry30();
            foreach(var bed in map.brushes)WebBed30(plants,bed);
            plants.Commit(this,"Mapped brush",leaves);
            webRelief30.BindFog(fog,map);
            ordinaryGround.enabled=false;
            return true;
        }

        // Deterministic placement inside the existing concealment shapes only.
        static void WebBed30(WebGeometry30 leaves,Brush bed)
        {
            if(bed?.points28==null || bed.points28.Length<3)return;
            float left=147.2f,right=-147.2f,bottom=147.2f,top=-147.2f;
            foreach(var p in bed.points28)
            {
                left=Mathf.Min(left,p.x);right=Mathf.Max(right,p.x);
                bottom=Mathf.Min(bottom,p.z);top=Mathf.Max(top,p.z);
            }
            if(!(right-left<=42 && top-bottom<=42))return;
            int key=0;
            for(float z=bottom+.23f;z<top;z+=.39f)
            for(float x=left+.23f;x<right;x+=.34f)
            {
                float px=x+.14f*Mathf.Sin(++key*2.3f),pz=z+.13f*Mathf.Sin(key*4.3f);
                if(!InsideBrush(bed,px,pz))continue;
                var p=new Vector3(px,.02f,pz);
                float angle=key*2.39996f;
                var radial=new Vector3(Mathf.Cos(angle),0,Mathf.Sin(angle));
                var across=Vector3.Cross(radial,Vector3.up);
                var tip=p+radial*.32f+Vector3.up*(.96f+.42f*Mathf.Cos(key*1.1f));
                Color32 shade=key%3==0?new Color32(155,185,89,255):new Color32(74,133,82,255);
                leaves.Face(p-across*.27f,p+across*.27f,tip-across*.035f,tip,shade);
                var second=p+across*.36f+Vector3.up*(1.1f-.19f*Mathf.Sin(angle));
                leaves.Face(p-radial*.24f,p+radial*.24f,second-radial*.035f,second,shade);
                if(key%5==0)leaves.Face(tip,tip+across*.08f,tip+Vector3.up*.2f,tip+Vector3.up*.3f,
                    new Color32(241,218,159,255));
            }
        }

        void ReleaseWebRelief30()
        {
            DestroyOwned(webCourses30);DestroyOwned(webWater30);DestroyOwned(webCourt30);
            if(webRelief30!=null)webRelief30.ReleaseFog();
            if(webMeshes30==null)return;
            foreach(var mesh in webMeshes30)DestroyOwned(mesh);
            webMeshes30.Clear();
        }
    }
}
#endif
