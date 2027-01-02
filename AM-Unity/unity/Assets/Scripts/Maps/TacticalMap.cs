using System;
using UnityEngine;

namespace AshLan
{
    // Static lane and wall lines are rasterized once per map, in server X/Z coordinates.
    public sealed class TacticalMap
    {
        const int Size = 768;
        Texture2D terrain;
        bool sharedChart;
        public Texture2D Texture => terrain;
        float halfX, halfZ;
        static readonly Color Ally = new Color(.25f,.74f,.88f);
        static readonly Color Enemy = new Color(.96f,.39f,.28f);
        static readonly Color Self = new Color(.97f,.82f,.37f);
        static readonly Color Camp = new Color(.56f,.86f,.66f);
        static readonly Color Objective = new Color(1,.69f,.22f);

        public void Clear()
        {
            if (terrain != null && !sharedChart) UnityEngine.Object.Destroy(terrain);
            terrain = null;
            sharedChart = false;
        }

        public void Configure(MapData map, bool useChart=true)
        {
            Clear();
            halfX = map.halfX > 0 ? map.halfX : map.half;
            halfZ = map.halfZ > 0 ? map.halfZ : map.half;
            if (useChart && map.id==MapData.TideId)
            {
                // The battle and selection cards share this imported texture. Only generated terrain is disposable.
                terrain=Resources.Load<Texture2D>(MapData.TideChart);
                if (terrain!=null) { sharedChart=true; return; }
            }
            var pixels = new Color32[Size * Size];
            Color32 ground = Parse(map.theme?.groundColor,new Color32(69,94,66,255));
            Color32 road = Parse(map.theme?.roadColor,new Color32(151,138,110,255));
            Color32 river = Parse(map.theme?.riverColor,new Color32(64,110,128,255));
            for (int i = 0; i < pixels.Length; i++) pixels[i] = ground;
            foreach (var surface in map.surfaces28 ?? Array.Empty<PathLine>())
                Fill(pixels,surface.points,surface.kind=="river" ? river : road);
            if (map.surfaces28==null || map.surfaces28.Length==0)
                Paint(pixels,map.lanes,road,Mathf.Clamp(Mathf.RoundToInt(map.laneW*Size/(4*halfX)),2,25));
            foreach(var brush in map.brushes ?? Array.Empty<Brush>())
            {
                var points=brush.points28;
                if(points==null || points.Length<3)
                {
                    points=new Point[16];
                    for(int i=0;i<points.Length;i++)
                    {
                        float t=i*Mathf.PI/8, x=brush.rx*Mathf.Cos(t), z=brush.rz*Mathf.Sin(t);
                        points[i]=new Point {x=brush.x+x*Mathf.Cos(brush.a)-z*Mathf.Sin(brush.a),z=brush.z+x*Mathf.Sin(brush.a)+z*Mathf.Cos(brush.a)};
                    }
                }
                Fill(pixels,points,new Color32(43,88,57,255));
            }
            // Towers use live structure markers. Never paint their collision
            // polygons into the static terrain after the structure falls.
            var terrainWalls=Array.FindAll(map.walls23 ?? Array.Empty<PathLine>(),wall=>
                wall.kind!="towerFootprint" && (map.id!="summoners-rift-14-1" ||
                (wall.id!="sr-wall-005" && wall.id!="sr-wall-003" && wall.id!="sr-wall-084" && wall.id!="sr-wall-086")));
            foreach (var wall in terrainWalls)
                Fill(pixels,wall.points,Parse(map.theme?.wallCapColor,new Color32(79,86,85,255)));
            Paint(pixels, terrainWalls, new Color32(86, 103, 99, 255), 0);
            terrain = new Texture2D(Size, Size, TextureFormat.RGBA32, false);
            terrain.wrapMode = TextureWrapMode.Clamp;
            terrain.SetPixels32(pixels);
            terrain.Apply(false, true);
        }
        static Color32 Parse(string html,Color32 fallback) =>
            !string.IsNullOrEmpty(html) && ColorUtility.TryParseHtmlString(html,out var color) ? (Color32)color : fallback;

        void Fill(Color32[] pixels,Point[] points,Color32 color)
        {
            if(points==null || points.Length<3) return;
            var poly=Array.ConvertAll(points,ToPixel);
            float low=Size, high=0;
            foreach(var v in poly){low=Mathf.Min(low,v.y);high=Mathf.Max(high,v.y);}
            var cuts=new float[poly.Length];
            for(int y=Mathf.Max(0,Mathf.CeilToInt(low));y<=Mathf.Min(Size-1,high);y++)
            {
                int count=0;
                for(int i=0,j=poly.Length-1;i<poly.Length;j=i++)
                {
                    var a=poly[i]; var b=poly[j];
                    if((a.y>y)!=(b.y>y)) cuts[count++]=a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y);
                }
                Array.Sort(cuts,0,count);
                for(int i=1;i<count;i+=2)
                    for(int x=Mathf.Max(0,Mathf.CeilToInt(cuts[i-1]));x<=Mathf.Min(Size-1,cuts[i]);x++)
                        pixels[y*Size+x]=color;
            }
        }

        void Paint(Color32[] pixels, PathLine[] paths, Color32 ink, int radius)
        {
            if (paths == null) return;
            foreach (var path in paths)
            {
                if (path.points == null) continue;
                for (int i = 1; i < path.points.Length; i++)
                {
                    var a = ToPixel(path.points[i-1]);
                    var b = ToPixel(path.points[i]);
                    int steps = Mathf.Max(1, Mathf.CeilToInt(Vector2.Distance(a,b)));
                    for (int j = 0; j <= steps; j++)
                    {
                        var p = Vector2.Lerp(a,b,(float)j / steps);
                        for (int dx = -radius; dx <= radius; dx++)
                            for (int dy = -radius; dy <= radius; dy++)
                            {
                                int x = Mathf.RoundToInt(p.x) + dx, y = Mathf.RoundToInt(p.y) + dy;
                                if (x >= 0 && x < Size && y >= 0 && y < Size) pixels[y * Size + x] = ink;
                            }
                    }
                }
            }
        }
        Vector2 ToPixel(Point p) => new Vector2((1+p.x/halfX)*.5f*(Size-1), (1+p.z/halfZ)*.5f*(Size-1));

        static void Block(Rect rect, Color color)
        {
            GUI.color = color;
            GUI.DrawTexture(rect, Texture2D.whiteTexture);
            GUI.color = Color.white;
        }

        public void Draw(Rect area, Unit[] units, string id, string team, string selected,
            bool active, Action<Point, Unit> issue)
        {
            if (terrain == null) return;
            float scale = Mathf.Min(area.width / (2*halfX), area.height / (2*halfZ));
            var center = area.center;
            var map = new Rect(center.x-halfX*scale,center.y-halfZ*scale,2*halfX*scale,2*halfZ*scale);
            GUI.DrawTexture(map, terrain);
            var mouse = Event.current.mousePosition;
            Unit nearest = null;
            float closest = 12;
            foreach (var u in units)
            {
                if (!u.alive) continue;
                var pos = new Vector2(center.x + u.x * scale, center.y - u.z * scale);
                bool neutral = u.kind=="camp" || u.kind=="crab";
                bool objective = neutral && !string.IsNullOrEmpty(u.epic163);
                float size = objective ? 14 : u.kind == "hero" ? 12 : (u.kind == "minion" ? 5 : 8);
                var marker = new Rect(pos.x-size/2, pos.y-size/2, size, size);
                if (u.id == selected) Block(new Rect(marker.x-2,marker.y-2,size+4,size+4), Color.white);
                Block(marker, objective ? Objective : neutral ? Camp : u.id == id ? Self : u.team == team ? Ally : Enemy);
                if (u.maxHp > 0)
                {
                    Block(new Rect(marker.x,marker.y-4,size,2), Color.black);
                    Block(new Rect(marker.x,marker.y-4,size*Mathf.Clamp01(u.hp/u.maxHp),2), Color.green);
                }
                if (u.kind == "hero") GUI.Label(new Rect(pos.x+8,pos.y-10,135,22),
                    (u.id == id ? "YOU " : "") + u.hero + " " + Mathf.CeilToInt(u.hp));
                if (objective || (neutral && marker.Contains(mouse)))
                    GUI.Label(new Rect(pos.x+10,pos.y-10,180,22),NeutralMotion.DisplayName(u));
                float d = Vector2.Distance(mouse,pos);
                if (u.team != team && d < closest) { nearest = u; closest = d; }
            }
            if (active && Event.current.type == EventType.MouseDown && Event.current.button <= 1 && map.Contains(mouse))
            {
                issue(new Point { x = (mouse.x-center.x)/scale, z = (center.y-mouse.y)/scale }, nearest);
                Event.current.Use();
            }
        }
    }
}
