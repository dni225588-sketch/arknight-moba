using System;
using System.Collections.Generic;
using System.IO;
using AshLan;
using UnityEditor;
using UnityEngine;
using Object = UnityEngine.Object;

public static class ReliefAuthoring
{
    public static readonly string[] Maps = { "sanctuary-forest-185" };
    const string Root = "Assets/Resources/Relief/";
    const int Cells = 128, Tiles = 4, TileCells = Cells / Tiles;

    [Serializable] class Layout { public Court[] courts; public Site[] flowers,olives; }
    [Serializable] class Court { public string id; public Site[] points,axis; }
    [Serializable] class Landmarks { public Site[] items; }
    [Serializable] class Site { public float x,z,size,angle; }

    static Transform Child(Transform parent, string name)
    {
        var child = parent.Find(name);
        if (child != null) return child;
        child = new GameObject(name).transform;
        child.SetParent(parent, false);
        return child;
    }

    static T Component<T>(Transform target) where T : Component
    {
        var existing = target.GetComponent<T>();
        return existing != null ? existing : target.gameObject.AddComponent<T>();
    }

    static Material MaterialFor(string folder,string name,Texture surface,ArenaRelief relief)
    {
        string path = folder + "/" + name + ".mat";
        var material = AssetDatabase.LoadAssetAtPath<Material>(path);
        if (material == null)
        {
            material = new Material(Shader.Find("Ash/Diffused terrain"));
            AssetDatabase.CreateAsset(material, path);
        }
        material.mainTexture = surface;
        material.SetVector("_Extent",new Vector4(relief.halfX,relief.halfZ,0,0));
        EditorUtility.SetDirty(material);
        return material;
    }

    sealed class Geometry
    {
        readonly List<Vector3> vertices = new List<Vector3>();
        readonly List<Color32> colors = new List<Color32>();
        public readonly List<Vector2> uv = new List<Vector2>();
        public readonly List<Vector3> normals = new List<Vector3>();
        public readonly List<int> indices = new List<int>();
        public int Vertex(Vector3 p, Color color)
        {
            int i = vertices.Count;
            vertices.Add(p);
            colors.Add(color);
            return i;
        }
        public void Tri(int a,int b,int c) { indices.Add(a); indices.Add(b); indices.Add(c); }
        public Mesh Save(Transform target,string folder,Material material)
        {
            string path = folder + "/" + target.name + ".asset";
            var mesh = AssetDatabase.LoadAssetAtPath<Mesh>(path);
            if (mesh == null)
            {
                mesh = new Mesh { name = target.name };
                AssetDatabase.CreateAsset(mesh,path);
            }
            mesh.Clear();
            mesh.SetVertices(vertices);
            mesh.SetColors(colors);
            mesh.SetTriangles(indices,0);
            if (uv.Count != 0) mesh.SetUVs(0,uv);
            if (normals.Count != 0) mesh.SetNormals(normals);
            else mesh.RecalculateNormals();
            mesh.RecalculateBounds();
            EditorUtility.SetDirty(mesh);
            Component<MeshFilter>(target).sharedMesh = mesh;
            var renderer = Component<MeshRenderer>(target);
            if (renderer.sharedMaterial == null) renderer.sharedMaterial = material;
            return mesh;
        }
    }

    static void BakeTiles(ArenaRelief relief,string folder,Material material)
    {
        var ground = Child(relief.transform,"Ground");
        relief.tiles = new MeshCollider[Tiles*Tiles];
        float sx = 2*relief.halfX/Cells, sz = 2*relief.halfZ/Cells;
        for (int tz=0;tz<Tiles;tz++)
        for (int tx=0;tx<Tiles;tx++)
        {
            var geo = new Geometry();
            for (int j=0;j<=TileCells;j++)
            for (int i=0;i<=TileCells;i++)
            {
                int gx = tx*TileCells+i, gz = tz*TileCells+j;
                float x = gx*sx-relief.halfX, z = gz*sz-relief.halfZ;
                geo.Vertex(new Vector3(x,relief.Height(x,z),z),Color.white);
                geo.uv.Add(new Vector2((float)gx/Cells,(float)gz/Cells));
                float dx = (relief.Height(x+sx,z)-relief.Height(x-sx,z))/(2*sx);
                float dz = (relief.Height(x,z+sz)-relief.Height(x,z-sz))/(2*sz);
                geo.normals.Add(new Vector3(-dx,1,-dz).normalized);
                if (i==TileCells || j==TileCells) continue;
                int a = j*(TileCells+1)+i, b = a+1, c = a+TileCells+1;
                geo.Tri(a,c,b);
                geo.Tri(b,c,c+1);
            }
            var tile = Child(ground,"Ground-"+tx+"-"+tz);
            var mesh = geo.Save(tile,folder,material);
            var collider = Component<MeshCollider>(tile);
            collider.sharedMesh = mesh;
            relief.tiles[tz*Tiles+tx] = collider;
        }
    }

    static Vector3 Radial(float angle,float radius) =>
        new Vector3(Mathf.Cos(angle)*radius,0,Mathf.Sin(angle)*radius);

    // All cut-stone profiles share the original project trim atlas. The front panel and
    // the coping sample different horizontal bands; repeat across, clamp within each band.
    static void Face(Geometry g,Vector3 a,Vector3 b,Vector3 c,Vector3 d,
        Color shade,float repeats=.36f,float bottom=.82f,float top=.98f)
    {
        int v=g.Vertex(a,shade);
        g.Vertex(b,shade); g.Vertex(c,shade); g.Vertex(d,shade);
        g.uv.Add(new Vector2(0,bottom)); g.uv.Add(new Vector2(repeats,bottom));
        g.uv.Add(new Vector2(0,top)); g.uv.Add(new Vector2(repeats,top));
        g.Tri(v,v+2,v+1); g.Tri(v+1,v+2,v+3);
    }

    static readonly Color Marble=new Color(.99f,.99f,1f), Gold=new Color(.85f,.74f,.52f);
    static readonly Color Recess=new Color(.67f,.73f,.78f);

    static void Rail(Geometry g,Vector3 a,Vector3 b,Vector3 side,float width,float lo,float hi,
        Color color,bool carving=false)
    {
        var across=side*width;
        var lower=Vector3.up*lo; var upper=Vector3.up*hi;
        float repeats=Vector3.Distance(a,b)/3.8f;
        Face(g,a+across+lower,b+across+lower,a+across+upper,b+across+upper,color,repeats,carving?.28f:.82f,carving?.54f:.98f);
        Face(g,b-across+lower,a-across+lower,b-across+upper,a-across+upper,color,repeats,carving?.28f:.82f,carving?.54f:.98f);
        Face(g,a+across+upper,b+across+upper,a-across+upper,b-across+upper,Marble,repeats);
    }

    static void Pier(Geometry g,Vector3 p,float bottom,float height,float lower,float upper,Color color)
    {
        for(int i=0;i<8;i++)
        {
            var a=Radial(i*Mathf.PI/4,1); var b=Radial((i+1)*Mathf.PI/4,1);
            var foot=p+Vector3.up*bottom; var cap=foot+Vector3.up*height;
            Face(g,foot+a*lower,foot+b*lower,cap+a*upper,cap+b*upper,color);
            int v=g.Vertex(cap,Marble); g.Vertex(cap+a*upper,Marble); g.Vertex(cap+b*upper,Marble);
            g.uv.Add(new Vector2(.10f,.94f)); g.uv.Add(new Vector2(.15f,.89f)); g.uv.Add(new Vector2(.19f,.93f)); g.Tri(v,v+2,v+1);
        }
    }

    static void Column(Geometry g,Vector3 p)
    {
        Pier(g,p,-.09f,.31f,.49f,.49f,Marble);
        Pier(g,p,.22f,.15f,.44f,.34f,Recess);
        Pier(g,p,.37f,.11f,.33f,.30f,new Color(.38f,.48f,.63f));
        Pier(g,p,.48f,.94f,.29f,.24f,Marble);
        Pier(g,p,1.42f,.09f,.28f,.31f,Gold);
        Pier(g,p,1.51f,.18f,.34f,.41f,Marble);
        Pier(g,p,1.69f,.16f,.41f,.26f,Marble);
    }

    static void Arch(Geometry g,Vector3 a,Vector3 b,Vector3 side)
    {
        // Two stone ribs spring from the capitals and meet at a pointed keystone.
        Vector3 prev=a;
        float previousHeight=1.28f;
        for(int i=1;i<=8;i++)
        {
            float t=i/8f;
            float k=1-Mathf.Abs(2*t-1);
            float y=1.28f+.69f*Mathf.Sqrt(k);
            Vector3 next=Vector3.Lerp(a,b,t);
            Vector3 p=prev+Vector3.up*previousHeight, q=next+Vector3.up*y;
            Rail(g,p,q,side,.113f,0,.17f,Marble);
            Rail(g,p,q,side,.118f,.065f,.105f,Gold);
            prev=next; previousHeight=y;
        }
    }

    // A single ruined arcade follows the collision spine. Leave broken
    // spans and clearings at the authored chapel and market footprints.
    static void RuinedArcade(Geometry g,Court court,ArenaRelief relief,Vector3 origin,Site[] sites)
    {
        var points=Array.ConvertAll(court.axis,p=>new Vector3(p.x,0,p.z));
        var distance=new float[points.Length];
        for(int i=1;i<points.Length;i++)
            distance[i]=distance[i-1]+Vector3.Distance(points[i-1],points[i]);
        float length=distance[distance.Length-1];
        var ivory=new Color(1f,.98f,.91f);
        var brass=new Color(1f,.71f,.29f);
        var shadow=new Color(.66f,.55f,.40f);
        int bays=Mathf.Max(2,Mathf.RoundToInt(length/5.2f));
        Vector3 Station(int index)
        {
            float d=length*index/bays;
            int j=1;
            while(j<distance.Length-1 && distance[j]<d)j++;
            var p=Vector3.Lerp(points[j-1],points[j],Mathf.InverseLerp(distance[j-1],distance[j],d));
            return new Vector3(p.x,relief.Height(p.x,p.z),p.z)-origin;
        }
        bool Reserved(Vector3 p)
        {
            p+=origin;
            foreach(var spot in sites)
            {
                float x=p.x-spot.x,z=p.z-spot.z;
                if(x*x+z*z<11.6f)return true;
            }
            return false;
        }
        int seed=Mathf.RoundToInt(Mathf.Abs(origin.x)*6+Mathf.Abs(origin.z)*3);
        for(int i=0;i<bays;i++)
        {
            var a=Station(i);
            var b=Station(i+1);
            var side=Vector3.Cross(Vector3.up,b-a).normalized;
            if(Reserved(a)||Reserved(b)||Reserved((a+b)*.5f))continue;
            Rail(g,a,b,side,.87f,-.36f,.30f,shadow);
            Rail(g,a,b,side,.73f,.30f,.50f,ivory);
            Rail(g,a,b,side,.68f,.50f,.59f,brass);
            if((seed+i)%7==2)
            {
                Rail(g,a,Vector3.Lerp(a,b,.46f),side,.54f,.59f,1.18f,ivory,true);
                continue;
            }
            Vector3 Arc(float t)
            {
                float curve=1f-Mathf.Abs(t*2-1);
                return Vector3.Lerp(a,b,t)+Vector3.up*(2.55f+1.36f*Mathf.Sqrt(curve));
            }
            for(int j=0;j<8;j++)
            {
                var p=Arc(j/8f); var q=Arc((j+1)/8f);
                Rail(g,p,q,side,.53f,-.13f,.31f,ivory);
                Rail(g,p,q,side,.56f,-.09f,.009f,brass);
            }
            Rail(g,a,b,side,.56f,4.08f,4.37f,ivory,true);
            Rail(g,a,b,side,.60f,4.37f,4.47f,brass);
            Rail(g,a,b,side,.69f,4.47f,4.62f,ivory);
        }
        for(int j=0;j<=bays;j++)
        {
            var p=Station(j);
            if(Reserved(p))continue;
            bool end=j==0 || j==bays;
            float r=end?.86f:.62f;
            Pier(g,p,-.33f,1.18f,r*1.18f,r,ivory);
            Pier(g,p,.85f,.17f,r,r*.78f,brass);
            Pier(g,p,1.02f,1.56f,r*.77f,r*.65f,ivory);
            Pier(g,p,2.58f,.21f,r*.83f,r,brass);
            Pier(g,p,2.79f,1.60f,r*.89f,r*.94f,ivory);
            Pier(g,p,4.39f,.23f,r*1.12f,r*1.16f,brass);
            Pier(g,p,4.62f,.21f,r*1.24f,r,ivory);
            if(end || (seed+j)%3==1)
            {
                Pier(g,p,4.83f,.44f,r*.64f,r*.43f,ivory);
                Pier(g,p,5.27f,.34f,r*.44f,0,brass);
            }
        }
    }

    static void CourtMesh(Geometry g,Court court,ArenaRelief relief,Vector3 origin)
    {
        var corners=Array.ConvertAll(court.points,p=>new Vector3(p.x,relief.Height(p.x,p.z),p.z)-origin);
        for(int i=0;i<corners.Length;i++)
        {
            var a=corners[i]; var b=corners[(i+1)%corners.Length];
            Vector3 delta=b-a; delta.y=0;
            float length=delta.magnitude;
            if(length<.1f) continue;
            var side=Vector3.Cross(Vector3.up,delta/length);
            Rail(g,a,b,side,.42f,-.13f,.15f,Recess);
            Rail(g,a,b,side,.32f,.15f,.60f,Marble,true);
            Rail(g,a,b,side,.36f,.60f,.66f,Gold);
            Rail(g,a,b,side,.40f,.66f,.79f,Marble);
            if(length<3.6f) continue;
            int bays=Mathf.Max(1,Mathf.RoundToInt(length/4.3f));
            for(int j=0;j<bays;j++)
            {
                var start=Vector3.Lerp(a,b,(float)j/bays);
                var end=Vector3.Lerp(a,b,(float)(j+1)/bays);
                Column(g,start);
                Arch(g,start,end,side);
            }
            Column(g,b);
        }
    }

    static void PitFace(Geometry g,Vector3 a,Vector3 b,Vector3 c,Vector3 d,
        Vector3 outward,Color tint,bool carved=false)
    {
        if(Vector3.Dot(Vector3.Cross(c-a,b-a),outward)<0)
        {
            var swap=a; a=b; b=swap;
            swap=c; c=d; d=swap;
        }
        Face(g,a,b,c,d,tint,.6f,carved?.28f:.82f,carved?.54f:.98f);
    }

    static void PitCourse(Geometry g,Vector3 innerA,Vector3 innerB,Vector3 outerA,Vector3 outerB,
        float width,float bottom,float top,Color stone,Color cap,bool carved=false)
    {
        var a=Vector3.Lerp(innerA,outerA,(1-width)*.5f);
        var b=Vector3.Lerp(innerB,outerB,(1-width)*.5f);
        var c=Vector3.Lerp(innerA,outerA,(1+width)*.5f);
        var d=Vector3.Lerp(innerB,outerB,(1+width)*.5f);
        var lo=Vector3.up*bottom; var hi=Vector3.up*top;
        PitFace(g,a+lo,b+lo,a+hi,b+hi,a-c,stone,carved);
        PitFace(g,c+lo,d+lo,c+hi,d+hi,c-a,stone,carved);
        PitFace(g,a+lo,c+lo,a+hi,c+hi,a-b,stone);
        PitFace(g,b+lo,d+lo,b+hi,d+hi,b-a,stone);
        PitFace(g,a+hi,b+hi,c+hi,d+hi,Vector3.up,cap);
    }

    static void BakeGuardianWalls(ArenaRelief relief,string folder,Material material)
    {
        // These two server wall polygons contain an outer arc followed by its
        // reversed inner arc. Pair them across the masonry and leave both ends open.
        var rules=AshRules.RuleCatalog.Parse(Resources.Load<TextAsset>("Match/Config").text);
        var map=rules.GetMap("sanctuary-forest-185")["map"];
        var walls=map["walls23"];
        foreach(var gate in map["pitEntrances163"])
        {
            string id=(string)gate["wall"];
            var wall=System.Linq.Enumerable.First(walls,w=>(string)w["id"]==id);
            var points=wall["points"].ToObject<Point[]>();
            if(points.Length<6 || points.Length%2!=0)
                throw new InvalidDataException("Invalid sanctuary guardian wall "+id);
            int rim=points.Length/2;
            var g=new Geometry();
            var inner=new Vector3[rim];
            var outer=new Vector3[rim];
            for(int i=0;i<rim;i++)
            {
                var l=points[points.Length-i-1]; var r=points[i];
                inner[i]=new Vector3(l.x,relief.Height(l.x,l.z),l.z);
                outer[i]=new Vector3(r.x,relief.Height(r.x,r.z),r.z);
            }
            var enamel=id=="sr-wall-025" ? new Color(.65f,.46f,.29f) : new Color(.47f,.66f,.67f);
            for(int i=0;i<rim-1;i++)
            {
                var a=inner[i]; var b=inner[i+1];
                var c=outer[i]; var d=outer[i+1];
                // A continuous plinth and recessed ashlar divide the wall into
                // legible voussoirs. Narrow joints let each cap read from above.
                PitCourse(g,a,b,c,d,1,-.18f,.36f,Recess,Marble);
                PitCourse(g,a,b,c,d,.82f,.35f,1.42f,Marble,Marble,true);
                PitCourse(g,a,b,c,d,.88f,1.42f,1.53f,enamel,Gold);
                PitCourse(g,Vector3.Lerp(a,b,.018f),Vector3.Lerp(b,a,.018f),
                    Vector3.Lerp(c,d,.018f),Vector3.Lerp(d,c,.018f),.98f,1.53f,1.80f,Marble,Marble);
            }
            // Both arcades and their paired gate piers are baked by SanctuaryDragonCourt.
            g.Save(Child(Child(relief.transform,"Guardian walls"),id),folder,material);
        }
    }

    static void Flowers(Geometry g,Vector3 p,float size,float angle)
    {
        var leaf=new Color(.43f,.56f,.48f);
        for(int i=0;i<7;i++)
        {
            float a=angle+i*2.40f;
            var start=p+Radial(a,.24f*size)-Vector3.up*.09f;
            var end=start+(Radial(a,.36f)+Vector3.up*(.42f+.1f*Mathf.Cos(a)))*size;
            var side=Radial(a+Mathf.PI*.5f,.11f*size);
            int v=g.Vertex(start,leaf); g.Vertex((start+end)*.5f+side,leaf); g.Vertex(end,Marble);
            g.Vertex((start+end)*.5f-side,leaf);
            g.Tri(v,v+1,v+2); g.Tri(v,v+2,v+3);
            if(i%2!=0) continue;
            for(int j=0;j<4;j++)
            {
                var petal=Radial(j*Mathf.PI*.5f+a,.13f*size);
                int tip=g.Vertex(end,Gold);
                g.Vertex(end+petal+side*.44f+Vector3.up*.04f,Marble);
                g.Vertex(end+petal-side*.44f+Vector3.up*.04f,Marble);
                g.Tri(tip,tip+1,tip+2);
            }
        }
    }

    static void BakeDetails(ArenaRelief relief,string folder,Material material,string source,string id)
    {
        var data=JsonUtility.FromJson<Layout>(File.ReadAllText(Path.Combine(source,"art-source/terrain5v5",id,"layout.json")));
        var landmarks=id=="sanctuary-forest-185" ?
            JsonUtility.FromJson<Landmarks>(File.ReadAllText(Path.Combine(source,"art-source/terrain5v5",id,"landmarks.json"))).items :
            Array.Empty<Site>();
        var cloisters=Child(relief.transform,"Cloisters");
        var used=new HashSet<string>();
        foreach(var court in data.courts)
        {
            var geo=new Geometry();
            var origin=Vector3.zero;
            foreach(var p in court.points) origin+=new Vector3(p.x,0,p.z);
            origin/=court.points.Length;
            var target=Child(cloisters,court.id);
            target.localPosition=origin;
            if(court.axis!=null && court.axis.Length>=2)RuinedArcade(geo,court,relief,origin,landmarks);
            else CourtMesh(geo,court,relief,origin);
            geo.Save(target,folder,material);
            used.Add(court.id);
        }
        // Remove generated islands erased from the mask while preserving other authored children.
        for(int i=cloisters.childCount-1;i>=0;i--)
        {
            var child=cloisters.GetChild(i);
            if(!child.name.StartsWith("Court-") || used.Contains(child.name)) continue;
            AssetDatabase.DeleteAsset(folder+"/"+child.name+".asset");
            Object.DestroyImmediate(child.gameObject);
        }
        if(data.olives!=null && id=="sanctuary-forest-185")
        {
            BakeGuardianWalls(relief,folder,material);
            var olive=SanctuaryWildlife.Bake(out var cypress);
            var garden=Child(relief.transform,"Olives");
            for(int i=0;i<data.olives.Length;i++)
            {
                var site=data.olives[i];
                string name="Olive-"+i;
                var item=garden.Find(name);
                // The narrower cypress punctuates the broader olive silhouettes.
                var tree=(i%9==2 || i%9==6) ? cypress : olive;
                if(item!=null && PrefabUtility.GetCorrespondingObjectFromSource(item.gameObject)!=tree)
                {
                    Object.DestroyImmediate(item.gameObject);
                    item=null;
                }
                if(item==null)item=((GameObject)PrefabUtility.InstantiatePrefab(tree,garden)).transform;
                item.name=name;
                item.localPosition=new Vector3(site.x,relief.Height(site.x,site.z),site.z);
                item.localRotation=Quaternion.Euler(0,site.angle*Mathf.Rad2Deg,0);
                item.localScale=Vector3.one*site.size;
                PrefabUtility.RecordPrefabInstancePropertyModifications(item.gameObject);
                PrefabUtility.RecordPrefabInstancePropertyModifications(item);
            }
            for(int i=garden.childCount-1;i>=0;i--)
            {
                var item=garden.GetChild(i);
                if(item.name.StartsWith("Olive-") && int.TryParse(item.name.Substring(6),out int k) && k>=data.olives.Length)
                    Object.DestroyImmediate(item.gameObject);
            }
        }
        var beds=Child(relief.transform,"Flowerbeds");
        var plants=MaterialFor(folder,"Altar flowers",null,relief);
        var groups=new[]{new Geometry(),new Geometry(),new Geometry(),new Geometry()};
        foreach(var site in data.flowers)
        {
            var geo=groups[(site.x<0?0:1)+(site.z<0?0:2)];
            Flowers(geo,new Vector3(site.x,relief.Height(site.x,site.z),site.z),site.size,site.angle);
        }
        for(int i=0;i<4;i++) groups[i].Save(Child(beds,"Flowers-"+i),folder,plants);
    }

    public static string Argument(string key,string fallback)
    {
        var args=Environment.GetCommandLineArgs();
        int i=Array.IndexOf(args,key);
        return i>=0 && i+1<args.Length?args[i+1]:fallback;
    }

    [MenuItem("LAN/Rebuild 5v5 terrain meshes")]
    public static void Bake()
    {
        string source=Argument("-reliefSourceRoot",Path.GetFullPath(Path.Combine(Application.dataPath,"../..")));
        AssetDatabase.Refresh();
        MatchResources.Sync();
        using var match=new EmbeddedMatch();
        foreach (var id in Maps)
        {
            if(Argument("-reliefMap",id)!=id) continue;
            string folder=Root+id, path="Assets/Resources/Battlefields/"+id+".prefab";
            var root=PrefabUtility.LoadPrefabContents(path);
            try
            {
                var art=root.GetComponent<ArenaArt>();
                // Markers drive both the scene preview and the baked foundation rings.
                var map=match.Map(id);
                foreach(string team in new[]{"A","E"})
                {
                    var nexus=team=="A"?map.allyBase:map.enemyBase;
                    var marker=art.Structure("base"+team);
                    marker.transform.localPosition=new Vector3(nexus.x,0,nexus.z);
                    marker.sortingOrder=5000-Mathf.RoundToInt(nexus.z*10);
                    var towers=team=="A"?map.towersA:map.towersE;
                    for(int i=0;i<towers.Length;i++)
                    {
                        var image=art.Structure("tower"+team+i);
                        var site=towers[i];
                        image.transform.localPosition=new Vector3(site.x,0,site.z);
                        image.sortingOrder=5000-Mathf.RoundToInt(site.z*10);
                    }
                }
                foreach(var lane in map.lanes)
                {
                    var route=root.transform.Find("Lanes/"+lane.id).GetComponent<ArenaLane>();
                    route.waypoints=Array.ConvertAll(lane.points,p=>new Vector3(p.x,.15f,p.z));
                }
                var ground=art.ground;
                var relief=Component<ArenaRelief>(Child(root.transform,"Relief"));
                relief.halfX=ground.sprite.bounds.size.x*ground.transform.localScale.x*.5f;
                relief.halfZ=ground.sprite.bounds.size.y*ground.transform.localScale.y*.5f;
                relief.heights=AssetDatabase.LoadAssetAtPath<TextAsset>(folder+"/Height.bytes");
                if (relief.heights==null || relief.heights.bytes.Length!=2*(Cells+1)*(Cells+1)) throw new InvalidDataException(id+" height grid");
                string surfacePath=folder+"/Surface.png";
                var importer=(TextureImporter)AssetImporter.GetAtPath(surfacePath);
                if(importer.npotScale!=TextureImporterNPOTScale.None || importer.wrapMode!=TextureWrapMode.Clamp)
                {
                    importer.npotScale=TextureImporterNPOTScale.None;
                    importer.wrapMode=TextureWrapMode.Clamp;
                    importer.SaveAndReimport();
                }
                relief.surface=AssetDatabase.LoadAssetAtPath<Texture2D>(surfacePath);
                if (relief.surface==null) throw new FileNotFoundException(surfacePath);
                string meshFolder=folder+"/Meshes";
                if (!AssetDatabase.IsValidFolder(meshFolder)) AssetDatabase.CreateFolder(folder,"Meshes");
                BakeTiles(relief,meshFolder,MaterialFor(meshFolder,"Surface",relief.surface,relief));
                BakeDetails(relief,meshFolder,MaterialFor(meshFolder,"Cloister marble",AssetDatabase.LoadAssetAtPath<Texture2D>(Root+"CloisterTrim.png"),relief),source,id);
                if(id=="sanctuary-forest-185")SanctuaryDistricts.Populate(relief,source);
                ground.enabled=false;
                foreach (Transform marker in art.structures)
                {
                    var p=marker.localPosition;
                    marker.localPosition=new Vector3(p.x,relief.Height(p.x,p.z),p.z);
                }
                foreach (var lane in root.GetComponentsInChildren<ArenaLane>())
                    for (int i=0;i<lane.waypoints.Length;i++)
                    {
                        var p=lane.waypoints[i];
                        lane.waypoints[i]=new Vector3(p.x,relief.Height(p.x,p.z)+.15f,p.z);
                    }
                if (PrefabUtility.SaveAsPrefabAsset(root,path)==null) throw new IOException(path);
                Debug.Log("RELIEF_BAKED "+id+" extents "+relief.halfX+" x "+relief.halfZ);
            }
            finally { PrefabUtility.UnloadPrefabContents(root); }
        }
        AssetDatabase.SaveAssets();
    }
}
