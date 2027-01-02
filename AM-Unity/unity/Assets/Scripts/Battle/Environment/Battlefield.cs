using System;
using System.Collections.Generic;
using UnityEngine;

namespace AshLan
{
    // A negative state means inside brush, never a guarantee of invisibility.
    public partial class Snapshot
    {
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
        public LateGold29[] lateIncome29;
#endif
        public int brush34;
        internal static string BrushHint34(int state,bool inside)
        {
            if(!inside || state==0)return null;
            return state<0?"草丛中":state==1?"攻击暴露 1 秒":state==2?"攻击暴露 2 秒":"攻击暴露 "+state+" 秒";
        }
    }

    // A Unity scene in server X/Z space. Character sheets use the poses exported
    // from the project's own active skeleton/atlas bindings.
    public sealed partial class Battlefield : IDisposable
    {
        [Serializable] class Clip { public string name; public float duration,pivotX,pivotY,scale,stride; public int sourceRow,cycles; }
        [Serializable] class Clips { public Clip[] clips; public float attackPoint,span,bodyWidth,bodyHeight; public int rows,columns,cellSize; }
        sealed class Sheet
        {
            public Sprite[] frames; public float[] sourceDurations; public float attackPoint;
            public OperatorArt prefab; public Clip[] clips; public bool hasHit,hasStun; public int columns;
            public float span,bodyWidth,bodyHeight;
            public string[] names;
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            public EpicSet258 epic258;
#endif
            public Texture2D neutralAtlas;
            public Texture2D atlas;
            public Vector2[] pivots;
            public int cellWidth,cellHeight;
            public readonly int[] rows={0,1,2,3,4,5,6,7};

            public Sprite Frame(int row,int column)
            {
                int index=row*columns+column;
                if(frames[index]==null)
                {
                    var rect=new Rect(column*cellWidth,(pivots.Length-1-row)*cellHeight,cellWidth,cellHeight);
                    frames[index]=Sprite.Create(atlas,rect,pivots[row],cellHeight,0,SpriteMeshType.FullRect);
                }
                return frames[index];
            }
        }
        sealed class Actor
        {
            public GameObject root;
            public SpriteRenderer image;
            public NorthRig north;
            public RedPose red;
#if (UNITY_STANDALONE_WIN || UNITY_ANDROID) && !UNITY_EDITOR
            public IdleBody257 idle257;
            public bool idleSkip257;
            public float bank258,epicAt258;
            public bool epicLeft258;
#endif
            public SpriteRenderer shadow;
            public string art;
            public readonly OperatorMotion motion=new OperatorMotion();
            public SummonPose companion;
            public NeutralMotion neutral;
            public int spawnVersion;
            public Unit unit;
            public Sheet sheet;
            public OperatorMotion.Pose pose;
            public Vector3 baseScale;
            public float towerHeight;
            public GameObject standing,ruin;
            public bool hudStacked;
            public float healthBeforeHit,healthLostAt=float.NegativeInfinity;
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
            public StunOrbit orbit;
#endif
            public Color baseColor;
            public int lastDrawnRow=-1;
            public int lastDrawnFrame=-1;
            public int solarFace;
            public float solarCast;
            public SpriteRenderer airBody;
            public Transform liftedRig;
            public float drawnScale=float.NaN;
            public Color drawnColor;
            public int sortOrder=int.MinValue;
            public ConfirmedMotion path;
            public RemoteTrack remote;
            public OperatorStride stride;
            public float walkDistance;
            public float blendDuration;
            public bool shadowAlive=true,stunTilt;
            public float troopDeathAt=float.NegativeInfinity;
            public float heroDeathAt=float.NegativeInfinity;
            public bool observedLivingHero;
        }
        [Serializable] class StructureSize { public float span,pivot; }
        readonly Dictionary<string,Sprite> buildings=new Dictionary<string,Sprite>();
        readonly string artMap;
        readonly Brush[] brushes;
        readonly Camera camera;
        Camera background;
        readonly GameObject scene;
        readonly Sprite floorSprite;
        readonly bool ownsFloor;
        readonly ArenaArt layout;
        readonly Transform defences;
        readonly ArenaRelief relief;
        readonly ArenaAtmosphere atmosphere;
        readonly Dictionary<string,Sheet> sheets=new Dictionary<string,Sheet>();
        // A live match and a replay may own distinct sprites over the same imported atlas.
        static readonly Dictionary<Texture2D,int> neutralAtlasUsers=new Dictionary<Texture2D,int>();
        readonly Dictionary<string,Actor> actors=new Dictionary<string,Actor>();
        readonly HashSet<string> seen=new HashSet<string>();
        readonly List<string> removed=new List<string>();
        readonly Quaternion viewAngle=Quaternion.Euler(56,0,0);
        Vector3 followPoint;
        Actor followedActor;
        float firstFrame;
        int movementFrame=-1;
        public bool SmoothMovement { get; set; }
        bool followAlive;
        readonly Vector3 previousPos;
        readonly Quaternion previousRot;
        readonly bool previousOrtho,previousHDR,previousMSAA;
        readonly Rect previousRect;
        readonly Color previousColor;
        readonly CameraClearFlags previousClearFlags;
        readonly float previousSize;
        readonly float extent;
        readonly float halfX,halfZ;
#if UNITY_ANDROID && !UNITY_EDITOR
        // Visual feathering only. The host still determines visibility.
        const int DefaultFogSize=144;
#else
        const int DefaultFogSize=192;
#endif
        int FogSize { get; }
        readonly TerrainVision terrainVision;
        internal Func<float,float,WorldEffect[],bool> TerrainVisible=>skills.TerrainVisible;
        readonly Texture2D fog;
        readonly Sprite fogSprite;
        Sprite contactShadow;
        readonly Color32[] fogPixels;
        readonly float[] fogDistanceX;
        readonly float[] fogLight;
        bool fogUploaded,fogClear;
        float nextFog;
        Vector2 fogOrigin;
        bool selfInBrush;
#if (UNITY_STANDALONE_WIN || UNITY_ANDROID) && !UNITY_EDITOR
        // The PC simulation projects enemy ground activations as a visible minion point.
        // Keep that condition for the rest of the effect, including polygon brush.
        bool GearGroundVisible119(float x,float z,WorldEffect[] sources)
        {
            if(sources==null||sources.Length==0)return false;
            if(terrainVision!=null)return terrainVision.Visible(x,z,sources);
            Brush hide=null;
            foreach(var brush in brushes)
                if(brush!=null&&InsidePlayableBrush(brush,x,z)){hide=brush;break;}
            if(hide==null)return true;
            foreach(var src in sources)
            {
                if(src==null || !(src.r>=0&&src.r<1024))continue;
                double dx=(double)src.x-x,dz=(double)src.z-z;
                double d=dx*dx+dz*dz;
                if(d<=(double)src.r*src.r && (InsidePlayableBrush(hide,src.x,src.z)||
                    src.detectR>0 && d<=(double)src.detectR*src.detectR))return true;
            }
            return false;
        }
#endif
        internal string BrushCaption34=>Snapshot.BrushHint34(current?.brush34??0,selfInBrush);
        float attackRangeUntil;
        float lastCursorShot=float.NegativeInfinity;
        string lastCursorTarget;
        Snapshot current;
        internal float SnapshotTime=>current?.time??0;
        string lastTeam;
        readonly VivianaPresentation effects;
        readonly SkillPresentation skills;
        internal bool ReduceFlashes
        {
            get=>skills.ReduceFlashes;
            set
            {
                skills.ReduceFlashes=value;
                lastAnimatedElapsed=-1;
            }
        }
        readonly BattleEffectPool impacts;
        readonly List<(CombatEvent hit,float angle)> hits=new List<(CombatEvent,float)>();
        readonly HashSet<int> hitIds=new HashSet<int>();
        readonly HashSet<string> recentVictims=new HashSet<string>();

        static bool IsLegacySanctuary(MapData map)=>map.id=="sanctuary-forest-185" &&
            map.unityJungle!=MapData.SanctuaryLayout && !map.GrandSanctuary;

        internal static ArenaArt AuthoredArena(MapData map)
        {
            if(string.IsNullOrEmpty(map.id) || IsLegacySanctuary(map))return null;
            var asset=Resources.Load<GameObject>("Battlefields/"+map.id);
            return asset==null?null:asset.GetComponent<ArenaArt>();
        }

        public Battlefield(Camera camera,MapData map,Texture2D floor) : this(camera,map,floor,null) {}

        public Battlefield(Camera camera,MapData map,Texture2D floor,bool training) : this(camera,map,floor,null,false,training) {}

        internal Battlefield(Camera camera,MapData map,Texture2D floor,ArenaArt prepared,bool webRoom=false,bool training=false)
        {
            this.camera=camera;artMap=map.id;
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
            stunGlyphs=MakeStunGlyphs();
#endif
            brushes=map.brushes??Array.Empty<Brush>();
            campSites=map.camps??Array.Empty<CampSite>();
            pitSites=map.objectives??Array.Empty<CampSite>();
            riverSites=map.crabs??Array.Empty<CampSite>();
            previousPos=camera.transform.position; previousRot=camera.transform.rotation;
            previousOrtho=camera.orthographic;previousSize=camera.orthographicSize;
            previousRect=camera.rect;previousColor=camera.backgroundColor;previousClearFlags=camera.clearFlags;
            previousHDR=camera.allowHDR;previousMSAA=camera.allowMSAA;
            // The battle uses an unlit SDR palette and has no HDR post-processing.
            // Avoid a full-size floating-point target and multisample resolve.
            camera.orthographic=true;camera.clearFlags=CameraClearFlags.SolidColor;
            camera.allowHDR=false;camera.allowMSAA=false;
            scene=new GameObject("Battlefield");
            var light=new GameObject("Daylight").AddComponent<Light>();
            light.transform.SetParent(scene.transform,false);light.transform.rotation=Quaternion.Euler(50,-30,0);
            light.type=LightType.Directional;light.intensity=.95f;
            UpdateBackground(previousRect);
            float hx=map.halfX>0?map.halfX:map.half, hz=map.halfZ>0?map.halfZ:map.half;
            extent=Mathf.Max(hx,hz);
            halfX=hx;halfZ=hz;
            if(MapData.SupportsJungle(map.id) && map.walls23!=null)
                foreach(var wall in map.walls23)
                    if(wall.points?.Length>=3)skillWalls.Add(new SkillWall(wall));
            SpriteRenderer ground;
            // Web matches and earlier replays share this id with different geometry.
            bool sanctuary=map.id=="sanctuary-forest-185";
            bool legacySanctuary=IsLegacySanctuary(map);
            var prefab=AuthoredArena(map);
            if(prefab!=null)
            {
                if(prepared!=null && prepared.mapId==map.id)
                {
                    layout=prepared;
                    layout.transform.SetParent(scene.transform,false);
                }
                else layout=UnityEngine.Object.Instantiate(prefab,scene.transform,false);
                relief=layout.GetComponentInChildren<ArenaRelief>(true);
                // Earlier 5v5 recordings and LAN rooms carry the previous lane
                // coordinates. Keep their floor markings under the recorded towers.
                if(map.GrandSanctuary && relief!=null)
                {
                    float factor=hx/relief.halfX;
                    layout.transform.localScale*=factor;
                    relief.ScaleTerrain(factor);
                    // Structure markers move with the terrain. The sentinels keep
                    // their combat silhouette and the original screen-space size.
                    foreach(Transform marker in layout.structures)marker.localScale/=factor;
                    // Preserve the pavilion footprints only in layout 5 recordings.
                    var kit=Resources.Load<GameObject>(map.DistrictPath);
                    if(kit!=null)
                    {
                        var details=UnityEngine.Object.Instantiate(kit,relief.transform,false);
                        details.transform.localScale=Vector3.one/factor;
                        if(map.Tideworks)defences=details.transform.Find("Defences");
                    }
                    if(map.ReedFord)
                    {
                        foreach(var bed in brushes)
                            if(bed.id?.StartsWith("bank-reeds-",StringComparison.Ordinal)==true)riverReeds.Add(bed);
                    }
                    else foreach(var wall in map.walls23)
                    {
                        if(wall.kind!="bridgePier" && wall.kind!="riverCourt")continue;
                        Vector2 center=Vector2.zero;
                        foreach(var pt in wall.points)center+=new Vector2(pt.x,pt.z);
                        sundialMarkers.Add(center/wall.points.Length);
                    }
                }
                else if(relief!=null && map.towersA?.Length>0 && layout.Structure("towerA0") is SpriteRenderer first)
                {
                    var site=map.towersA[0];
                    var marker=first.transform.localPosition;
                    if(Mathf.Abs(site.x-marker.x)>.1f || Mathf.Abs(site.z-marker.z)>.1f)
                        relief.UseLegacyTowerSurface(map.id);
                }
                ground=layout.ground;floorSprite=ground.sprite;
                foreach(Transform marker in layout.structures)marker.gameObject.SetActive(false);
            }
            else
            {
                // The authored layout may already be gone when OnDestroy runs.
                // Only the procedural fallback creates a disposable sprite.
                ownsFloor=true;
                ground=new GameObject("Terrain").AddComponent<SpriteRenderer>();
                ground.transform.SetParent(scene.transform,false);
                // The old Arenas export predates the river pit changes. Use the
                // matching baked surface for both the ground and the minimap.
                if(map.id==MapData.TideId)
                    floor=Resources.Load<Texture2D>(MapData.TideChart)??floor;
                else if(sanctuary)
                {
                    string surface=map.unityJungle==3 ? "Legacy/Ivory" :
                        map.unityJungle==2 ? "Legacy/TwinMoon" :
                        map.unityJungle==1 ? "Legacy/SanctuaryCourtyards" :
                        legacySanctuary ? "Legacy/Sanctuary185" : "Relief/"+map.id+"/Surface";
                    // Layout 1 was also shipped before lane offsets. The old
                    // first gate marker identifies recordings from that build.
                    if(map.unityJungle==1 && map.towersA?.Length>0 &&
                       Mathf.Abs(map.towersA[0].x+125.59946f)<.01f && Mathf.Abs(map.towersA[0].z+73.3996f)<.01f)
                        surface="Legacy/sanctuary-forest-185-towers";
                    floor=Resources.Load<Texture2D>(surface)??floor;
                }
                else if(!string.IsNullOrEmpty(map.id))floor=Resources.Load<Texture2D>("Arenas/"+map.id)??floor;
                floorSprite=Sprite.Create(floor,new Rect(0,0,floor.width,floor.height),Vector2.one*.5f,1,0,SpriteMeshType.FullRect);
                ground.sprite=floorSprite;
                ground.transform.rotation=Quaternion.Euler(90,0,0);
                ground.transform.localScale=new Vector3(2*hx/floor.width,2*hz/floor.height,1);
                ground.sortingOrder=-30000;
            }
            ordinaryGround=ground;
#if UNITY_STANDALONE_WIN
            if(ExpandedDuel(map,hx,hz))
            {
                duelStyle=DuelArt220.Choice;
                pendingDuelPlates=duelStyle==DuelArt220.Steel;
            }
#endif
            effects=new VivianaPresentation(scene.transform,camera,Height);
            skills=new SkillPresentation(scene.transform,camera,Height,brushes);
#if (UNITY_STANDALONE_WIN || UNITY_ANDROID) && !UNITY_EDITOR
            skills.bladeField257D=this;
#endif
#if (UNITY_STANDALONE_WIN || UNITY_ANDROID) && !UNITY_EDITOR
            skills.ItemGroundVisible119=GearGroundVisible119;
#endif
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
            skills.laserHeight51=LaserHeight51;
#endif
            impacts=new BattleEffectPool(scene.transform,"Hit sparks",overlay:true);
            leashPool=new BattleEffectPool(scene.transform,"Camp boundary",overlay:true);
            leashHeight=Height;
            bool terrain=map.sightWalls?.Length>0 && map.walls23!=null && hx>0 && hz>0;
            FogSize=terrain ? DefaultFogSize*2 : DefaultFogSize;
            if(terrain)
            {
                terrainVision=new TerrainVision(this,map,FogSize);
                skills.TerrainVisible=terrainVision.Visible;
            }
            fogPixels=new Color32[FogSize*FogSize];
            fogDistanceX=new float[FogSize];
            fogLight=new float[FogSize*FogSize];
            fog=new Texture2D(FogSize,FogSize,TextureFormat.RGBA32,false);
            fog.wrapMode=TextureWrapMode.Clamp;
            Camera.onPreRender+=PrepareHeroClearance;
            Camera.onPostRender+=ClearHeroClearance;
            if(map.id==MapData.TideId)
            {
                minimapChart=floorSprite.texture;
                defences=BindTideField(map);
                if(training)BindTidePracticeSites();
                return;
            }
            if(layout!=null)
                atmosphere=ArenaAtmosphere.Create(scene.transform,map,layout,relief,fog);
            if(relief!=null)
            {
                if(sanctuary && !legacySanctuary)
                    minimapChart=Resources.Load<Texture2D>((map.WideMid?map.DistrictPath:"Relief/"+map.id)+"/Minimap");
                relief.BindFog(fog,map);
                if(sanctuary && !training)HideSanctuarySites();
                return;
            }
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            if(webRoom && legacySanctuary && map.unityJungle==0)
            {
                boundWebCamera30=true;
                if(BuildWebRelief30(map))return;
            }
#endif
            fogSprite=Sprite.Create(fog,new Rect(0,0,FogSize,FogSize),Vector2.one*.5f,1,0,SpriteMeshType.FullRect);
            var mist=new GameObject("Team vision").AddComponent<SpriteRenderer>();
            mist.transform.SetParent(scene.transform,false);
            mist.transform.rotation=ground.transform.rotation;mist.sprite=fogSprite;mist.sortingOrder=-29000;
            mist.transform.localScale=new Vector3(2*hx/FogSize,2*hz/FogSize,1);
        }

        // Blend the soft edges before mapping them to opacity. Nearby allied
        // sources form a continuous neck. The server still decides unit visibility.
        void Fog(WorldEffect[] sources,bool interpolate)
        {
            bool revealAll=sources==null || sources.Length==0;
            if(revealAll && fogUploaded && fogClear)return;
            bool full=!fogUploaded || fogClear || revealAll;
            if(terrainVision!=null && !revealAll)terrainVision.BeginLight(sources,fogLight);
            else Array.Clear(fogLight,0,fogLight.Length);
            foreach(var s in sources??Array.Empty<WorldEffect>())
            {
                if(s==null || terrainVision!=null && (s.kind=="tower" || s.kind=="base"))continue;
                LightEye(s,fogLight);
            }
            if(!revealAll)terrainVision?.ChangedRows(fogLight,full);
            fogChanges.Clear();
            byte opacity=terrainVision==null ? (byte)164 : (byte)188;
            bool changed=!fogUploaded;
            for(int z=0;z<FogSize;z++)
            {
                int start=z*FogSize,end=start+FogSize;
                if(!revealAll && terrainVision!=null)terrainVision.Span(z,out start,out end);
                for(int i=start;i<end;i++)
                {
                    float t=revealAll || terrainVision==null ? fogLight[i] : terrainVision.Feather(i,z);
                    byte alpha=revealAll || t>=1 ? (byte)0 : t<=0 ? opacity :
                        (byte)(opacity*(1-t*t*(3-2*t))+.5f);
#if UNITY_STANDALONE_WIN
                    if(skyVisible && alpha!=0)alpha=(byte)((alpha*deckMask[i]+127)/255);
#endif
                    if(!fogUploaded)fogPixels[i]=terrainVision==null ? new Color32(10,17,30,alpha) : new Color32(8,13,31,alpha);
                    else if(fogPixels[i].a!=alpha)
                    {
                        if(interpolate)fogChanges.Add((i,fogPixels[i].a,alpha));
                        else fogPixels[i].a=alpha;
                        changed=true;
                    }
                }
            }
            fogClear=revealAll;
            if(!changed)return;
            if(fogChanges.Count==0)UploadFog();
            else
            {
                fogFadeFrame=Time.frameCount;
                fogFadeStart=Time.unscaledTime-Mathf.Min(.025f,Time.unscaledDeltaTime);
                AdvanceFog(Time.unscaledTime);
            }
        }

        void LightEye(WorldEffect s,float[] lightMap)
        {
            float stepX=2*halfX/FogSize, stepZ=2*halfZ/FogSize;
            if(!(s.r>0))return;
            float feather=Mathf.Min(10,s.r*.65f);
            float outer=s.r+.65f*feather, inner=s.r-.35f*feather;
            int[] contour=terrainVision!=null && s.sightRadii?.Length==32 ? s.sightRadii : null;
            if(terrainVision!=null)
            {
                // Keep small road openings legible through the spatial blur.
                feather=Mathf.Min(contour==null ? 7.8f : 4.5f,s.r*.55f);
                outer=s.r+.5f*feather;
                inner=outer-feather;
                if(contour!=null)
                {
                    // These circles only bound the work. The visible edge
                    // between them follows the host's terrain contour.
                    int shortest=contour[0],longest=shortest;
                    foreach(int radius in contour)
                    {
                        shortest=Math.Min(shortest,radius);
                        longest=Math.Max(longest,radius);
                    }
                    outer=longest*.1f+.5f*feather;
                    inner=Mathf.Max(0,shortest*.1f-.5f*feather);
                }
            }
            float outer2=outer*outer,inner2=inner*inner,detect2=s.detectR*s.detectR;
            float cx=(s.x+halfX)/stepX-.5f,cy=(s.z+halfZ)/stepZ-.5f;
            int x0=Mathf.Max(0,Mathf.CeilToInt(cx-outer/stepX)),x1=Mathf.Min(FogSize-1,Mathf.FloorToInt(cx+outer/stepX));
            int y0=Mathf.Max(0,Mathf.CeilToInt(cy-outer/stepZ)),y1=Mathf.Min(FogSize-1,Mathf.FloorToInt(cy+outer/stepZ));
            if(x0>x1 || y0>y1)return;
            terrainVision?.Cast(s,outer,x0,y0,x1,y1);
            for(int x=x0;x<=x1;x++)
            {
                float dx=(x-cx)*stepX;
                fogDistanceX[x]=dx*dx;
            }
            for(int y=y0;y<=y1;y++)
            {
                float dy=(y-cy)*stepZ,dy2=dy*dy;
                int i=y*FogSize+x0;
                for(int x=x0;x<=x1;x++,i++)
                {
                    if(lightMap[i]>=1)continue;
                    float d2=fogDistanceX[x]+dy2;
                    if(d2>=outer2 || terrainVision!=null && terrainVision.Blocked(i,d2,detect2))continue;
                    if(d2<=inner2){lightMap[i]=1;continue;}
                    float edge=contour==null ? outer : SightRadius(contour,(x-cx)*stepX,dy)+.5f*feather;
                    float light=Mathf.Min(1,(edge-Mathf.Sqrt(d2))/feather);
                    if(terrainVision!=null)lightMap[i]=Mathf.Max(lightMap[i],light);
                    else lightMap[i]+=light*light;
                }
            }
        }

        Sheet Load(string key,bool neutral=false)
        {
            if(neutral)key="Neutrals/"+key;
            if(sheets.TryGetValue(key,out var sheet))return sheet;
            bool compactSheet=neutral || key.StartsWith("Units/",StringComparison.Ordinal) || key.StartsWith("Neutrals/",StringComparison.Ordinal);
            string path=compactSheet?key:"Actors/"+key;
            var prefab=compactSheet?null:Resources.Load<GameObject>("Operators/"+key);
            var rig=prefab==null?null:prefab.GetComponent<OperatorArt>();
            var data=Resources.Load<TextAsset>(path);
            Clips info=null;
            if(data!=null)
            {
                try {info=JsonUtility.FromJson<Clips>(data.text);}
                catch(ArgumentException) {Debug.LogWarning("Invalid animation sheet metadata: "+path);}
            }
            sheet=new Sheet {attackPoint=info!=null && info.attackPoint>0?info.attackPoint:.35f};
            if(info?.clips!=null && info.clips.Length==8 && Array.TrueForAll(info.clips,c=>c!=null))
            {
                sheet.clips=info.clips;
                sheet.sourceDurations=Array.ConvertAll(info.clips,clip=>Mathf.Max(.01f,clip.duration));
                // Older atlases baked missing skills as a duplicate idle. Use that
                // operator's own attack silhouette for those three event-driven rows.
                for(int i=3;i<=5;i++)
                    if(!compactSheet && key!="kaltsit" && key!="magallan" && key!="skadi" && info.clips[i].name==info.clips[0].name && info.clips[2].name!=info.clips[0].name)
                    {sheet.rows[i]=2;sheet.sourceDurations[i]=sheet.sourceDurations[2];}
                string reaction=(info.clips[7].name??"").ToLowerInvariant();
                sheet.hasHit=reaction.Contains("hurt") || reaction.Contains("hit") || reaction.Contains("damage");
                sheet.hasStun=reaction.Contains("stun");
                if(compactSheet)
                {
                    sheet.names=Array.ConvertAll(info.clips,c=>c.name);
                    sheet.span=info.span>0?info.span:4;
                    sheet.bodyWidth=info.bodyWidth;
                    sheet.bodyHeight=info.bodyHeight;
                }
            }
            if(rig!=null && rig.motions!=null && rig.motions.Length==8 && rig.GetComponent<Animator>()!=null &&
                Array.TrueForAll(rig.motions,clip=>clip!=null && !clip.legacy))
            {
                sheet.prefab=rig;
                var firstFrame=rig.GetComponent<SpriteRenderer>().sprite;
                if(firstFrame!=null && !firstFrame.packed)
                    sheet.columns=Mathf.Max(1,Mathf.RoundToInt(firstFrame.texture.width/firstFrame.rect.width));
                if(sheet.sourceDurations==null)sheet.sourceDurations=Array.ConvertAll(rig.motions,clip=>clip.length);
                sheets[key]=sheet;return sheet;
            }
            if(sheet.sourceDurations==null){sheets[key]=null;return null;}
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(neutral && AttachEpic258(key,sheet.clips,sheet))
            {
                sheets[key]=sheet;
                return sheet;
            }
#endif
            var tex=Resources.Load<Texture2D>(path);
            if(tex==null){sheets[key]=null;return null;}
            int rows=compactSheet && info.rows>0?info.rows:8;
            if(rows>8 || tex.height<rows || tex.height%rows!=0){sheets[key]=null;return null;}
            int h=tex.height/rows;
            sheet.columns=compactSheet && info.columns>0?info.columns:Mathf.Max(1,tex.width/h);
            if(tex.width%sheet.columns!=0){sheets[key]=null;return null;}
            bool compact=compactSheet && info.rows>0;
            if(compact && Array.Exists(info.clips,c=>c.sourceRow<0 || c.sourceRow>=rows)){sheets[key]=null;return null;}
            sheet.frames=new Sprite[rows*sheet.columns];
            sheet.atlas=tex;sheet.cellWidth=tex.width/sheet.columns;sheet.cellHeight=h;
            sheet.pivots=new Vector2[rows];
            // A logical fallback can alias another physical row. Match the pivot
            // of its first logical clip, as when rows were sliced eagerly.
            for(int row=7;row>=0;row--)
            {
                var clip=sheet.clips[row];
                int physical=compact?clip.sourceRow:row;
                sheet.pivots[physical]=clip.scale>0?new Vector2(clip.pivotX,clip.pivotY):new Vector2(.5f,.03f);
            }
            if(compact)for(int i=0;i<8;i++)sheet.rows[i]=info.clips[i].sourceRow;
            if(compactSheet)
            {
                sheet.neutralAtlas=tex;
                neutralAtlasUsers.TryGetValue(tex,out int users);neutralAtlasUsers[tex]=users+1;
            }
            sheets[key]=sheet;return sheet;
        }

        static string Art(Unit u)
        {
            if(u.northGuard)return "North/guard";
            if(u.hero=="patriot" && u.kind=="hero")return "North/chieftain";
            if(u.hexKnight206)return TideKnightArt;
            var special=TrialArt(u);if(special!=null)return special;
            if(NeutralMotion.IsNeutral(u))return NeutralMotion.Key(u);
            return UnitArt(u);
        }

        Sprite Building(Unit u)
        {
            if(u.kind!="tower" && u.kind!="base" || string.IsNullOrEmpty(artMap))return null;
            string key="Arenas/"+artMap+"-"+(u.inner?"inner":u.kind)+u.team;
            // Reuse the imported, tightly cropped tower in legacy rooms too.
            // Only sprites created below belong to the battle's disposal cache.
            if(u.kind=="tower" && Resources.Load<Sprite>(key) is Sprite tower)return tower;
            if(buildings.TryGetValue(key,out var image))return image;
            var tex=Resources.Load<Texture2D>(key);
            var metadata=Resources.Load<TextAsset>(key);
            if(tex!=null && metadata!=null)
            {
                var size=JsonUtility.FromJson<StructureSize>(metadata.text);
                if(u.kind=="tower")size.span*=ArenaArt.TowerSpanMultiplier;
                image=Sprite.Create(tex,new Rect(0,0,tex.width,tex.height),new Vector2(.5f,size.pivot),tex.height/size.span,0,SpriteMeshType.FullRect);
            }
            buildings[key]=image;return image;
        }

        SpriteRenderer HeroShadow(Transform parent)
        {
            if(contactShadow==null)
            {
                var texture=new Texture2D(64,32,TextureFormat.RGBA32,false) {wrapMode=TextureWrapMode.Clamp};
                var pixels=new Color32[64*32];
                for(int y=0;y<32;y++)
                for(int x=0;x<64;x++)
                {
                    float dx=(x-31.5f)/32,dz=(y-15.5f)/16;
                    float shade=Mathf.Clamp01(1-dx*dx-dz*dz);
                    pixels[y*64+x]=new Color32(29,34,44,(byte)(108*shade*shade));
                }
                texture.SetPixels32(pixels);
                texture.Apply(false,true);
                contactShadow=Sprite.Create(texture,new Rect(0,0,64,32),Vector2.one*.5f,13,0,SpriteMeshType.FullRect);
            }
            var shadow=new GameObject("Foot shadow").AddComponent<SpriteRenderer>();
            shadow.transform.SetParent(parent,false);
            shadow.transform.localRotation=Quaternion.Inverse(viewAngle)*Quaternion.Euler(90,0,0);
            shadow.sprite=contactShadow;
            return shadow;
        }

        Dictionary<string,float> operatorHeights;
        float OperatorScale(string art)
        {
            if(operatorHeights==null)
            {
                var data=Resources.Load<TextAsset>("OperatorHeights");
                operatorHeights=data==null?new Dictionary<string,float>():
                    Newtonsoft.Json.JsonConvert.DeserializeObject<Dictionary<string,float>>(data.text);
            }
            if(!operatorHeights.TryGetValue(art,out float fraction) || !(fraction>=.4f && fraction<=1))return 1;
            return OperatorArt.BodyHeight/(OperatorArt.DefaultSpan*fraction);
        }

        Actor Spawn(Unit u,string team)
        {
            string art=Art(u);
            if(art=="North/chieftain" || art=="North/guard")return SpawnNorth(u,art);
            if(PoolVisible(u))return SpawnPool(u,"Court254/Pool");
            string rig=RedRig(u);
            if(rig!=null)return SpawnRed(u,art,rig);
            bool neutral=NeutralMotion.IsNeutral(u);
            Sheet sheet=art==null?null:Load(art,neutral);
            string fallback=null;
            if(sheet==null && !neutral)
            {
                fallback=SubstituteArt(u);
                if(fallback!=null)sheet=Load(fallback);
            }
            var a=new Actor {art=art,sheet=sheet,neutral=neutral?new NeutralMotion():null,spawnVersion=u.spawnVersion163};
            if(u.kind=="hero" && sheet!=null)
            {
                var move=sheet.clips?[1];
                a.walkDistance=OperatorStride.ClipDistance(move?.stride??0,move?.cycles??1);
            }
            if((layout!=null || defences!=null) && (u.kind=="tower" || u.kind=="base"))
            {
                var model=defences!=null?defences.Find(u.id):null;
                if(model!=null)
                {
                    a.root=model.gameObject;
                    a.standing=model.Find("Standing").gameObject;
                    a.ruin=model.Find("Ruin").gameObject;
                    // The marker records the crown projected along the fixed game camera.
                    a.towerHeight=model.Find("Plate").localPosition.y;
                    a.sheet=null;
                    return a;
                }
                var authored=layout==null?null:layout.Structure(u.id);
#if UNITY_STANDALONE_WIN
                // The authored nexus returns before the optical offset in the fallback path.
                // The two raised courts write depth across its pivot. Keep the same root,
                // sprite, hit point and actor sorting. Reuse the battle-owned sprite pass.
                if(authored!=null && u.kind=="base" && artMap==DuelArt220.Id && (skyRoom || courtRoom))
                    AttachVisibleSprite(authored);
#endif
                if(authored!=null){a.root=authored.gameObject;a.image=authored;return a;}
            }
            var building=Building(u);
            if(building!=null)
            {
                a.root=new GameObject(u.id);
                var painted=a.root;
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
                // The flat legacy nexus artwork extends below its centre pivot.
                // Lift only the billboard along the optical axis, never its anchor.
                if(u.kind=="base" && (webRelief30!=null || artMap==DuelArt220.Id))
                {
                    painted=new GameObject("Nexus sprite");
                    painted.transform.SetParent(a.root.transform,false);
                    painted.transform.localPosition=Vector3.back*10;
                }
#endif
                a.image=painted.AddComponent<SpriteRenderer>();a.image.sprite=building;
            }
            else if(sheet!=null)
            {
                if(sheet.prefab!=null)
                {
                    a.root=UnityEngine.Object.Instantiate(sheet.prefab.gameObject);
                    a.root.name=u.id;a.image=a.root.GetComponent<SpriteRenderer>();
                }
                else
                {
                    a.root=new GameObject(u.id);a.image=a.root.AddComponent<SpriteRenderer>();
                    a.root.transform.localScale=Vector3.one*(sheet.span>0?sheet.span:u.kind=="hero"?OperatorArt.DefaultSpan:4);
                }
                // Normalize the body once, before DrawPose compensates for the
                // different framing of each clip. Keep the original foot pivots.
                if(u.kind=="hero" && fallback==null)
                    a.root.transform.localScale*=OperatorScale(art);
                else if(u.kind=="minion" && sheet.bodyHeight>0)
                    a.root.transform.localScale*=Mathf.Min(1,(u.role=="siege"?4.25f:3.45f)/sheet.bodyHeight);
                else if(fallback!=null && fallback.StartsWith("Neutrals/",StringComparison.Ordinal))
                    a.root.transform.localScale*=Mathf.Min(1,5.2f/Mathf.Max(1,sheet.bodyHeight));
                a.image.color=UnitColor(u);
            }
            else
            {
                a.root=new GameObject(u.id);
                if(art=="Units/inesSentry" && SentryBlade()!=null)a.image=AttachSentryBlade(a.root,inesBlade);
                else
                {
                    a.image=a.root.AddComponent<SpriteRenderer>();
                    if(!u.hexMirror206)a.image.sprite=FieldPiece(u);
                }
                if(u.kind=="tower")a.root.transform.localScale=Vector3.one*1.6875f;
            }
            a.root.transform.SetParent(scene.transform,false);
            if(u.hexKnight206 || u.hexMirror206 || ((layout!=null || tideGround!=null) && u.kind=="hero" && sheet!=null))
                AttachVisibleSprite(a.image);
            if(sheet!=null && (neutral || u.kind=="hero" || u.hexKnight206))a.shadow=HeroShadow(a.root.transform);
            a.baseScale=a.root.transform.localScale;
            if(a.image!=null)a.drawnColor=a.baseColor=a.image.color;
            return a;
        }
        // An S04 decoy borrows only a currently visible owner's sprite. It
        // owns no atlas or animation rig, and never repeats a skill effect.
        // Use the existing crystal marker for a hidden owner or a mesh rig.
        void SyncHexMirror(Actor copy)
        {
            var u=copy.unit;
            var image=copy.image;
            if(!u.alive || image==null)return;
            var tint=u.team==lastTeam?new Color(.44f,.82f,1f,.61f):new Color(1,.51f,.79f,.61f);
            if(!string.IsNullOrEmpty(u.owner) && seen.Contains(u.owner) && actors.TryGetValue(u.owner,out var owner) &&
                owner.unit.kind=="hero" && owner.unit.alive && owner.unit.team==u.team &&
                owner.image!=null && owner.image.sprite!=null)
            {
                var source=owner.image;
                if(image.sprite!=source.sprite)image.sprite=source.sprite;
                image.flipX=source.flipX;
                copy.root.transform.localScale=owner.root.transform.localScale*.86f;
                // Keep the true body on top even if the mirror is closer to the camera.
                image.sortingOrder=Mathf.Min(copy.sortOrder,owner.sortOrder-1);
                float distance=(copy.root.transform.position-owner.root.transform.position).magnitude;
                tint.a=Mathf.SmoothStep(.27f,.71f,Mathf.Clamp01(distance/3.1f));
            }
            else
            {
                image.sprite=PaintedPiece("Units/reconstruction24",false);
                image.flipX=false;
                image.sortingOrder=copy.sortOrder;
                copy.root.transform.localScale=Vector3.one*.72f;
            }
            image.color=tint;
        }

        internal static void DestroyOwned(UnityEngine.Object item)
        {
            if(item==null)return;
            if(Application.isPlaying)UnityEngine.Object.Destroy(item);
            else UnityEngine.Object.DestroyImmediate(item);
        }

        void RemoveActor(Actor a)
        {
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
            if(a.red!=null)ParkRedModel(a.red);
#else
            a.red?.Dispose();
#endif
#if (UNITY_STANDALONE_WIN || UNITY_ANDROID) && !UNITY_EDITOR
            a.idle257?.Release();
#endif
            a.root.SetActive(false);
            if(a.standing==null && (layout==null || a.root.transform.parent!=layout.structures))DestroyOwned(a.root);
        }

        bool FinishObservedDeath(Actor actor,Snapshot view,float previousTime)
        {
            if(actor.sheet==null || float.IsNegativeInfinity(previousTime))return false;
            if(actor.art==TideKnightArt)return FinishTideKnight(actor,view,previousTime);
            if(actor.art==PetArt && actor.companion!=null)return FinishPetDeath(actor,view,previousTime);
            if(actor.unit.kind=="minion")return FinishTroopDeath(actor,view,previousTime);
            if(actor.unit.kind=="hero")return FinishHeroDeath(actor,view,previousTime);
            if(actor.neutral==null)return false;
            var u=actor.unit;
            if(u.alive)
            {
                // Vision can vanish in the same tick as a confirmed kill. Animate only
                // an already visible actor at its last known position. Never spawn a
                // body, or use coordinates supplied by an event outside vision.
                var reward=Array.Find(view.events??Array.Empty<CombatEvent>(),e=>e.type=="combatReward1517" &&
                    e.killedId==u.id && e.time>=previousTime && e.time<=view.time);
                if(reward==null)return false;
                actor.unit=new Unit {id=u.id,kind=u.kind,x=u.x,z=u.z};
            }
            actor.pose=actor.neutral.Sample(actor.unit,view.events,view.time,actor.sheet.sourceDurations,actor.sheet.names,actor.sheet.hasHit);
            if(!actor.neutral.Visible(view.time,actor.sheet.sourceDurations[6]))return false;
            DrawPose(actor,0);return true;
        }

        public void ResetPresentation()
        {
            ResetLances();
            portraits=null;
            ResetGuestMotion();
            remoteClock=null;
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            trial70=null;
#endif
            ClearCompanions();
#if UNITY_STANDALONE_WIN
            foreach(var w in watchmen)Rest(w,true);
#endif
            motionSequence=0;
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            goldPayouts.Clear();
#endif
#if UNITY_STANDALONE_WIN
            heroDepths.Clear();
#endif
            ResetRed();
            ClearHover();HeroesOnly=false;
            aimingSpear=null;aimLens=returnLens=0;
            hudPlates.Clear();current=null;nextFog=0;lastTeam=null;followedActor=null;attackRangeUntil=0;lastCursorShot=float.NegativeInfinity;lastCursorTarget=null;
            hits.Clear();shieldBreaks.Clear();hitIds.Clear();hudHitsDirty=true;minimapDirty=true;effects.Reset();skills.Reset();impacts.Reset();leashPool.Reset();
            mapDeaths.Clear();
            mapPortraits.Clear();
            mapPings.Clear();
            CancelMapPing();
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            ResetEpicFx258();
#endif
            ClearCommandFeedback();
            foreach(var actor in actors.Values)
            {
                actor.motion.Reset();actor.neutral?.Reset();actor.companion=null;actor.red?.Reset();
                actor.remote=null;actor.path=default;actor.stride=default;actor.blendDuration=0;
                actor.troopDeathAt=actor.heroDeathAt=float.NegativeInfinity;
                actor.healthLostAt=float.NegativeInfinity;
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
                actor.orbit=default;
#endif
                actor.observedLivingHero=false;
                actor.hudStacked=false;
            }
        }

        const float ShatterDuration=.46f;
        readonly List<CombatEvent> shieldBreaks=new List<CombatEvent>();

        int motionSequence;
        void SyncHits(Snapshot view)
        {
            recentVictims.Clear();
            ExpireMapDeaths(view);
            var jungle=view.jungle163;
            hasNeutralEffects=jungle!=null && (jungle.shots?.Length>0 || jungle.zones?.Length>0);
            for(int i=shieldBreaks.Count-1;i>=0;i--)
            {
                if(view.time-shieldBreaks[i].time<ShatterDuration)continue;
                hitIds.Remove(shieldBreaks[i].id);
                shieldBreaks.RemoveAt(i);
            }
            for(int i=hits.Count-1;i>=0;i--)
            {
                if(view.time-hits[i].hit.time<=.7f)continue;
                hitIds.Remove(hits[i].hit.id);hits.RemoveAt(i);hudHitsDirty=true;
            }
            foreach(var hit in view.events??Array.Empty<CombatEvent>())
            {
                float age=view.time-hit.time;
                if(age>=0 && hit.id>motionSequence)motionSequence=hit.id;
                if(hit.type=="heroKill36" && age>=0 && age<MapDeathDuration)RecordMapDeath(view,hit);
                if(!hasNeutralEffects && jungle!=null && age>=0 && age<=.32f &&
                   (hit.type=="neutralImpact163" || hit.type=="neutralChain163" && hit.ids!=null && age<.18f))
                    hasNeutralEffects=true;
                if(hit.type=="combatReward1517" && age>=0 && !string.IsNullOrEmpty(hit.killedId))recentVictims.Add(hit.killedId);
                if(hit.type=="shieldBreak" && age>=0 && age<ShatterDuration && !string.IsNullOrEmpty(hit.to) && hitIds.Add(hit.id))
                    shieldBreaks.Add(hit);
                if(hit.type=="hit" && age>=0 && age<=.7f && (hit.n>0 || hit.absorbed171>0) && !string.IsNullOrEmpty(hit.to) && hitIds.Add(hit.id))
                {
                    hits.Add((hit,ContactAngle(hit)));
                    hudHitsDirty=true;
                }
            }
            // Replay seeks can include a last hit without a kill reward.
            foreach(var entry in hits)recentVictims.Add(entry.hit.to);
        }

        // The loading screen may span several frames. Avoid rendering the
        // entire level behind it or putting actors at the origin before Sync.
        internal void PrepareCamera(Snapshot view,string self)
        {
            foreach(var unit in view.units)
                if(unit.id==self)
                {
                    followPoint=new Vector3(unit.x,Height(unit.x,unit.z),unit.z);
                    FrameCamera();
                    break;
                }
        }

        internal void PrepareEffects() => skills.PrepareRenderer(followPoint);

        // Cache public art and clips only. Enemy transforms and visibility
        // still come exclusively from units in the authoritative snapshot.
        internal bool HasArt(string key)=>sheets.ContainsKey(key);

        internal void PrepareOpeningCues(string hero,SkillLibrary.OpeningData early=null) => skills.PrepareOpening(hero,early);

        internal void PrepareHeroArt(string hero)
        {
            var loaded=Load(hero);
#if (UNITY_STANDALONE_WIN || UNITY_ANDROID) && !UNITY_EDITOR
            if(livePresentation257)LoadIdle257(hero,loaded);
#endif
            skills.Prepare(hero,prime:current==null);
            if(current==null && hero=="eyja"){PrepareUnitArt("Units/costLamb");PrepareRide125();}
            if(hero=="saria")PrepareCalcium();
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
            if(current==null && hero=="duke234")PrepareMist();
            // QueueCompanions requests the atlas, but the first clone still needs its Sprite.
            if(current==null && hero=="theresis" && AutumnEffects.PrimeEnabled)PrepareUnitArt(ShadeArt);
            if(current==null && hero=="ulpian")skills.PrimeTide(followPoint);
#endif
        }

        internal System.Collections.IEnumerator PrepareCommonFrames(string path)
        {
            PrepareUnitArt(path);
            if(!sheets.TryGetValue(path,out var sheet) || sheet?.frames==null)yield break;
            double start=Time.realtimeSinceStartupAsDouble;
            // Idle, walk and attack. Other rows can stay lazy.
            for(int pose=0;pose<3;pose++)
            for(int column=0;column<sheet.columns;column++)
            {
                sheet.Frame(sheet.rows[pose],column);
                if(Time.realtimeSinceStartupAsDouble-start<.001)continue;
                yield return null;
                start=Time.realtimeSinceStartupAsDouble;
            }
        }

        static void MeasureTowerSprite(Actor a)
        {
            if(a.image==null || a.image.sprite==null)return;
            // Transparent sprite margins do not count towards tower health bar height.
            foreach(var v in a.image.sprite.vertices)a.towerHeight=Mathf.Max(a.towerHeight,v.y);
            a.towerHeight*=a.image.transform.lossyScale.y;
        }

#if UNITY_STANDALONE_WIN
        internal void PrepareTrialHall()
        {
            if(current!=null || courtRoom || artMap!="prts-duel149h")return;
            LoadCourt();
            // Keep the authored floor and both teams' visibility unchanged until SyncCourt.
            courtRoom.SetActive(false);
            poolTower.SetActive(false);
        }

        internal void PrepareTrialStructure(Unit u,string team)
        {
            // Only structures in the first, team-filtered snapshot. The pool requires
            // the live SyncCourt flag and remains on its normal activation path.
            if(current!=null || (!courtRoom && !skyRoom) || !u.alive || u.dukePool234 ||
               (u.kind!="base" && u.kind!="tower") || actors.ContainsKey(u.id))return;
            var actor=Spawn(u,team);
            if(u.kind=="tower")
            {
                MeasureTowerSprite(actor);
                DressSpire(actor,u);
            }
            actor.root.SetActive(false);
            actor.unit=u;
            actor.healthLostAt=float.NegativeInfinity;
            actors.Add(u.id,actor);
        }

        internal void PrepareDefence(Unit u,string team)
        {
            if(current!=null || defences==null || actors.ContainsKey(u.id) || !defences.Find(u.id))return;
            var actor=Spawn(u,team);
            DressSpire(actor,u);
            actor.root.SetActive(false);
            actor.unit=u;
            actor.healthLostAt=float.NegativeInfinity;
            actors.Add(u.id,actor);
        }
#endif
        internal void PrepareHero(Unit u,string team)
        {
            if(current!=null || actors.ContainsKey(u.id))return;
            skills.Prepare(u.hero);
            var actor=Spawn(u,team);
            actor.root.SetActive(false);
            actor.unit=u;
            actors.Add(u.id,actor);
        }

#if UNITY_STANDALONE_WIN
        // Equal depth is otherwise decided by material or renderer creation order.
        // Resolve once per snapshot for both sprite operators and the Duke mesh.
        readonly List<(Unit hero,int order)> heroDepths=new List<(Unit,int)>(10);

        static bool InFront(Unit a,Unit b,string self)
        {
            if(a.z!=b.z)return a.z<b.z;
            if(a.alive!=b.alive)return a.alive;
            if(a.id==self || b.id==self)return a.id==self;
            return string.CompareOrdinal(a.id,b.id)<0;
        }

        void PrepareHeroDepths(Unit[] units,string self)
        {
            heroDepths.Clear();
            foreach(var u in units)
            {
                if(u.kind!="hero")continue;
                int at=heroDepths.Count;
                while(at>0 && InFront(u,heroDepths[at-1].hero,self))--at;
                heroDepths.Insert(at,(u,5000-Mathf.RoundToInt(u.z*10)));
            }
            // Frontmost keeps the original layer. Push only collisions back by
            // one slot, carrying through adjacent rows until the next gap.
            for(int i=1;i<heroDepths.Count;++i)
            {
                var row=heroDepths[i];
                int ceiling=heroDepths[i-1].order-1;
                if(row.order>ceiling)heroDepths[i]=(row.hero,ceiling);
            }
        }
#endif

        int BodyOrder(Unit u)
        {
#if UNITY_STANDALONE_WIN
            if(u.kind=="hero")
                foreach(var row in heroDepths)
                    if(row.hero==u)return row.order;
#endif
            return 5000-Mathf.RoundToInt(u.z*10);
        }

#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
        // Only a new, offline court can leave a continuation. Never cache
        // positions outside the public snapshot, nor dispatch gameplay here.
        sealed class TrialTail70
        {
            internal Snapshot view;
            internal string team,self;
            internal Unit me;
            internal float previous,span;
            internal int skip;
        }
        TrialTail70 trial70;

        internal bool StageTrial70(Snapshot view,string team,string self)
        {
            if(current!=null || trial70!=null || view==null || view.time!=0 ||
               view.dukeChests234?.version!=1 || artMap!="prts-duel149h" ||
               view.units==null || !string.IsNullOrEmpty(view.winner))return false;
            trial70=new TrialTail70{view=view,team=team,self=self};
            SyncProjected57(view,team,self,null);
            return true;
        }

        internal bool FinishTrial70(Snapshot view,string team,string self)
        {
            var slice=trial70;
            if(slice==null)return false;
            if(!ReferenceEquals(current,view) || !ReferenceEquals(view,slice.view) ||
                team!=slice.team || self!=slice.self)
                throw new InvalidOperationException("Mismatched trial opening");
            trial70=null;
            poseReceivedAt=Time.unscaledTime;
            SyncLayers70(view,team,self,slice.me,slice.skip,slice.previous,slice.span);
            return true;
        }
#endif

        public void Sync(Snapshot view,string team,string self) => SyncProjected57(view,team,self,null);

#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
        bool offlinePresentation257;
#endif
        internal void SyncProjected57(Snapshot view,string team,string self,string replayPerspective,bool liveEffects117=false,bool offline=false)
        {
            #if (UNITY_STANDALONE_WIN || UNITY_ANDROID) && !UNITY_EDITOR
            livePresentation257=liveEffects117;
#endif
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            offlinePresentation257=offline;
#endif
            radiantActors.Clear();
            bool teamChanged=lastTeam!=team;
            if(current!=null && (teamChanged || view.time<current.time))ResetPresentation();
            lastTeam=team;
            SyncCourt(view);
#if UNITY_STANDALONE_WIN
            if(pendingDuelPlates && !courtVisible)
            {
                pendingDuelPlates=false;
                alignedDuelFloor=AlignDuelPlates(floorSprite);
                ordinaryGround.sprite=alignedDuelFloor;
                AlignedPlateChart();
            }
#endif
            // Consecutive frames repeat a tail of older combat events. Compute
            // its prefix once, including for reordered snapshots, then let only
            // actors that have seen the whole prefix skip it.
            int priorSequence=motionSequence,skip=0;
            if(view.events!=null)while(skip<view.events.Length && view.events[skip].id<=priorSequence)skip++;
            SyncHits(view);
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            goldPayouts.SyncView57(view,team,self,skip,replayPerspective,
                string.IsNullOrEmpty(view.winner)?view.lateIncome29:null);
#endif
            RefreshDamageBursts(self);
            Unit me=null;
            foreach(var unit in view.units)if(unit.id==self){me=unit;break;}
            var origin=me==null?Vector2.zero:new Vector2(me.x,me.z);
            // Don't leave a dark frame at the destination of a recall or blink.
            bool resetFog=current==null || teamChanged || view.time<current.time || view.time-current.time>.25f ||
                fogClear!=(view.vision==null || view.vision.Length==0) || (origin-fogOrigin).sqrMagnitude>16;
            atmosphere?.SetTime(view.time);
            if(tideGround)SetTideTime(view.time);
            if(current==null || current.time!=view.time)poseReceivedAt=Time.unscaledTime;
            float previousTime=current==null?float.NegativeInfinity:current.time;
            var previousUnits=current?.units;
            current=view;
            SyncArenaCoverP0(view);
            chestPrefix123=TrialChestPrefix123(view,team,self,replayPerspective,offline);
            SetSpearCamera(me,view,!string.IsNullOrEmpty(replayPerspective),previousTime);
            selfDead=me?.kind=="hero" && !me.alive;
            UpdateDeathView();
            minimapDirty=true;
            followAlive=me!=null && me.alive && me.kind=="hero";
            bool wasInBrush=selfInBrush;
            selfInBrush=false;
            if(followAlive && me.team==team)
                foreach(var brush in brushes)
                    if(InsidePlayableBrush(brush,me.x,me.z)){selfInBrush=true;break;}
            if(resetFog || view.time>=nextFog || terrainVision!=null && selfInBrush!=wasInBrush)
            {
                Fog(view.vision,terrainVision!=null && SmoothMovement && !resetFog);
                fogOrigin=origin;
                nextFog=view.time+(terrainVision==null ? .15f : TerrainFogStep-.001f);
            }
            followPoint=me==null?Vector3.zero:new Vector3(me.x,Height(me.x,me.z),me.z);
            followedActor=null;
            readyRifle=false;
            float span=view.time-previousTime;
            if(span!=0)
            {
                firstFrame=SmoothMovement && movementFrame!=Time.frameCount?Mathf.Min(.15f,Time.unscaledDeltaTime):0;
                movementFrame=Time.frameCount;
            }
#if UNITY_STANDALONE_WIN
            PrepareHeroDepths(view.units,self);
#endif
            seen.Clear();
            foreach(var u in view.DisplayUnits())
            {
                if(!hasNeutralEffects && view.jungle163!=null && u.alive && u.nativeCast170!=null)
                    hasNeutralEffects=true;
                seen.Add(u.id);
                actors.TryGetValue(u.id,out var a);
                bool changed=a!=null && (a.unit.kind!=u.kind || a.art!=(PoolVisible(u)?"Court254/Pool":Art(u)));
                if(changed)
                {
                    RemoveActor(a);
                    actors.Remove(u.id);a=null;
                }
                if(a==null)
                {
                    // Joining before an encounter spawns must not load an invisible
                    // atlas. A recorded kill can still introduce its death pose.
                    if(!u.alive && NeutralMotion.IsNeutral(u) && !recentVictims.Contains(u.id))continue;
                    if(u.kind=="hero")skills.Prepare(u.hero);
                    actors.Add(u.id,a=Spawn(u,team));
                    if(u.kind=="tower")MeasureTowerSprite(a);
#if UNITY_STANDALONE_WIN
                    if(u.kind=="tower")DressSpire(a,u);
#endif
                    if(changed)a.neutral?.Reset(previousTime);
                    else if(a.neutral!=null && u.alive && previousUnits!=null)
                    {
                        // An unsummoned neutral has no renderer or motion object.
                        // Discard its previous life's attacks on the first live view.
                        foreach(var old in previousUnits)
                        {
                            if(old.id!=u.id || old.alive)continue;
                            bool sameLife=old.spawnVersion163==u.spawnVersion163 && Art(old)==a.art;
                            a.neutral.Reset(sameLife?view.time-.0001f:previousTime);break;
                        }
                    }
                }
                else if(a.neutral!=null && a.spawnVersion!=u.spawnVersion163)a.neutral.Reset(previousTime);
                // A delayed loss segment uses observed HP, never the nominal damage before shields.
                if(a.unit==null || !a.unit.alive || a.spawnVersion!=u.spawnVersion163 || a.unit.maxHp!=u.maxHp)
                    a.healthLostAt=float.NegativeInfinity;
                else if(u.hp<a.unit.hp && hudHits.TryGetValue(u.id,out var recent) && recent.personal && recent.last>previousTime)
                {
                    a.healthBeforeHit=Mathf.Max(a.unit.hp,TrailingHealth(a,view.time));
                    a.healthLostAt=view.time;
                }
                a.spawnVersion=u.spawnVersion163;
                if(u.kind=="hero")TrackHeroDeath(a,u,view,previousTime);
                if(u.kind=="hero" && !u.alive && !float.IsNegativeInfinity(a.heroDeathAt)){a.remote=null;a.blendDuration=0;}
                else PlaceActor(a,u,span,followAlive && u.id==self);
                if(followAlive && u.id==self){followedActor=a;followPoint=a.root.transform.position;}
                bool hero=a.walkDistance>0;
                bool travelling=hero && a.stride.Observe(a.unit,u,span);
                if(a.red!=null && u.kind=="hero")a.red.travelling=a.stride.Observe(a.unit,u,span);
                if(u.Rider125 && a.unit?.Rider125!=true)a.stride.ActionFacing(u.face<0);
                if(u.hexKnight206 && u.alive && a.unit!=null && u.anim=="idle" && Mathf.Abs(u.x-a.unit.x)>.02f)
                    a.image.flipX=u.x<a.unit.x;
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
                if(a.sheet?.epic258!=null)
                {
                    a.epicLeft258=EpicFacing258(a,u);
                    if(u.alive && u.nativeCast170==null && a.unit?.nativeCast170?.epic258==true &&
                        a.unit.nativeCast170.end>view.time+.002f)a.neutral.Reset(view.time);
                }
#endif
                a.unit=u;
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
                a.orbit.Sample(u,view.time,!string.IsNullOrEmpty(view.winner));
#endif
                if(a.standing!=null)
                {
                    // Authoritative life state also handles replay seeking and rematches.
                    if(a.standing.activeSelf!=u.alive)a.standing.SetActive(u.alive);
                    if(a.ruin.activeSelf==u.alive)a.ruin.SetActive(!u.alive);
                    if(!a.root.activeSelf)a.root.SetActive(true);
                    continue;
                }
                if(a.neutral==null || a.sheet==null)
                {
                    bool visible=u.alive || (u.kind=="hero" && HeroDeathVisible(a,view.time));
                    if(a.root.activeSelf!=visible)a.root.SetActive(visible);
                }
                if(a.image==null)continue;
                var billboard=a.art=="Units/inesSentry" && inesBlade!=null?viewAngle*Quaternion.Euler(0,0,-90):viewAngle;
                if(a.root.transform.rotation!=billboard)a.root.transform.rotation=billboard;
                int sortOrder=BodyOrder(u);
                if(a.sortOrder!=sortOrder)
                {
                    a.sortOrder=a.image.sortingOrder=sortOrder;
                    if(a.shadow!=null)a.shadow.sortingOrder=sortOrder-1;
                }
                if(a.north!=null){a.north.Sync(u,view,viewAngle,sortOrder);continue;}
                if(a.sheet==null)continue;
                var sheet=a.sheet;
                if(u.kind=="minion" && !u.alive){FinishTroopDeath(a,view,previousTime);continue;}
                if(u.hexKnight206 && !u.alive){FinishTideKnight(a,view,previousTime);continue;}
                a.troopDeathAt=float.NegativeInfinity;
                if(a.neutral!=null)
                {
                    a.pose=a.neutral.Sample(u,view.events,view.time,sheet.sourceDurations,sheet.names,sheet.hasHit);
                    bool visible=a.neutral.Visible(view.time,sheet.sourceDurations[6]);
                    if(a.root.activeSelf!=visible)a.root.SetActive(visible);
                }
                else if(u.hexKnight206)SampleTideKnight(a,view);
                else if(a.art==PetArt)SamplePet(a,view,previousTime);
                else if(a.art==ShadeArt)SampleShade(a,view,previousTime);
                else if(u.Ram125)PoseRam125(a,view);
#if (UNITY_STANDALONE_WIN || UNITY_ANDROID) && !UNITY_EDITOR
                else if(hero && (SkillPresentation.IsVolley257(u.hero) || u.hero=="chen" || u.hero=="swire2" ||
                    u.hero=="bagpipe" || u.hero=="schwarz" || u.hero=="nearl2" || u.hero=="ceobe"))
                {
                    a.motion.tuned257=liveEffects117;
                    a.pose=a.motion.Sample(u,view.events,view.time,sheet.sourceDurations,sheet.attackPoint,sheet.hasHit,sheet.hasStun,travelling,skip,priorSequence);
                }
#endif
                else a.pose=a.motion.Sample(u,view.events,view.time,sheet.sourceDurations,sheet.attackPoint,sheet.hasHit,sheet.hasStun,travelling,skip,priorSequence);
                a.solarCast=0;
                bool solar=hero && a.art=="nearl2" && !u.hexMirror206 && u.alive;
                if(solar)
                {
                    radiantActors.Add(a);
                    Daybreak.ReadPose(a,view);
                }
                DrawPose(a,0);
                if(hero && a.pose.row==2)a.motion.RecoverAim(u,view.units);
                if(hero && a.pose.row>1)
                {
                    bool facing=a.pose.row==2?a.motion.AttackLeft(u):u.face<0;
#if (UNITY_STANDALONE_WIN || UNITY_ANDROID) && !UNITY_EDITOR
                    if(liveEffects117 && a.motion.tuned257)facing=a.motion.Facing257(a.pose.row,facing);
#endif
                    if(solar && a.solarFace!=0)facing=a.solarFace<0;
                    var calcium=CalciumState.Read(u);
                    if(calcium!=null && calcium.Posing)facing=calcium.FacingLeft(camera);
                    a.stride.ActionFacing(facing);
                }
                bool left=u.hexKnight206?a.image.flipX:hero?a.stride.Left:u.face<0;
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
                if(a.sheet?.epic258!=null)left=a.epicLeft258;
#endif
                if(a.image.flipX!=left)
                {
                    a.image.flipX=left;
#if (UNITY_STANDALONE_WIN || UNITY_ANDROID) && !UNITY_EDITOR
                    a.idle257?.Face(left);
#endif
                    if(u.Rider125)DrawPose(a,0);
                }
            }
            removed.Clear();
            foreach(var pair in actors)
            {
                if(!seen.Contains(pair.Key))
                {
                    if(!FinishObservedDeath(pair.Value,view,previousTime))removed.Add(pair.Key);
                }
                else if(view.hexMode && pair.Value.unit.hexMirror206)SyncHexMirror(pair.Value);
            }
            foreach(var id in removed)
            {
                if(!RetireShield(actors[id],view,team))RemoveActor(actors[id]);
                actors.Remove(id);
            }
            portraits?.Sync(this,view,team);
            FrameCamera();
            effects.Sync(view,team);
            DrawLances(view,0);
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(trial70!=null)
            {
                trial70.me=me;
                trial70.skip=skip;
                trial70.previous=previousTime;
                trial70.span=span;
                return;
            }
            SyncLayers70(view,team,self,me,skip,previousTime,span,liveEffects117);
        }

        void SyncLayers70(Snapshot view,string team,string self,Unit me,int skip,float previousTime,float span,bool liveEffects117=false)
        {
#endif
#if UNITY_STANDALONE_WIN
            SyncWatchmen(view,skip);
#endif
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
            // The first skill draw needs the current visible sprite and its animation phase.
            SyncCompanions(view,previousTime,span);
#endif
            skills.Sync(view,team,self,liveEffects117);
            SyncRed(view,previousTime);
#if !UNITY_STANDALONE_WIN && !UNITY_ANDROID
            SyncCompanions(view,previousTime,span);
#endif
            SyncLeashes(view,me);
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            SyncEpicFx258(view);
#endif
#if UNITY_STANDALONE_WIN
            if(spireMaterial)spireMaterial.SetFloat(SpireClock,view.time);
#endif
            DrawImpacts(view.time);
            lastAnimatedElapsed=0;
            spellsPending=true;
        }

        // Positions used by abilities and orders always remain authoritative.
        // Only blend short continuous moves; never slide across a teleport,
        // spawn, fog reveal, death or a discontinuous time jump.
        void PlaceActor(Actor a,Unit u,float span,bool player)
        {
            if(player && guestMotion?.Active==true)return;
            var t=a.root.transform;
            var target=new Vector3(u.x,Height(u.x,u.z)+(a.image==null && a.standing==null && a.red==null?t.localScale.y:0),u.z);
            if(u.skadi210?.channelRemaining>0)
            {
                // Interpolate only the telegraphed jump. Target selection still uses the server unit.
                var leap=u.skadi210;
                float progress=Mathf.Clamp01(1-leap.channelRemaining/.55f);
                target.x=Mathf.Lerp(u.x,leap.landingX,progress);
                target.z=Mathf.Lerp(u.z,leap.landingZ,progress);
                target.y+=Mathf.Sin(progress*Mathf.PI)*2.8f;
                a.remote=null;a.blendDuration=0;t.position=target;
                return;
            }
            if(!player && PlaceRemote(a,u,span,target))return;
            a.remote=null;
            if(SmoothMovement && span>=0 && span<=.151f && u.alive && a.unit!=null && a.unit.alive
                && a.unit.spawnVersion163==u.spawnVersion163 && a.unit.team==u.team && u.kind!="base" && u.kind!="tower")
            {
                float dx=u.x-a.unit.x,dz=u.z-a.unit.z;
                float distance=dx*dx+dz*dz;
                if(span==0 && distance==0)return;
                float limit=Mathf.Clamp(u.speed*span*2.5f,1.5f,4);
                // The 39 u/s rush exceeds the normal walking threshold. Only
                // blend its confirmed, continuous segments and landing sample.
                // Keep ordinary teleports and thin-wall skips instantaneous.
                bool rush=u.PatriotState?.action=="dash" ||
                    (a.unit.PatriotState?.action=="dash" && u.PatriotState?.action=="shift");
                if(rush)limit=Mathf.Max(limit,span*39f+.26f);
                float catchup=rush?limit+.94f:limit;
                if(span>0 && ConfirmedMotion.HasIntermediateFrame(Time.unscaledDeltaTime,span) &&
                    distance>.0000001f && distance<limit*limit && (target-t.position).sqrMagnitude<catchup*catchup)
                {
                    a.path.Begin(t.position,target,span,firstFrame,player);
                    a.blendDuration=span;
                    BlendActor(a,firstFrame);
                    return;
                }
            }
            a.path=default;
            a.blendDuration=0;
            if(!t.position.Equals(target))t.position=target;
        }

        static void BlendActor(Actor a,float time)
        {
            a.root.transform.position=a.path.Sample(time);
            if(a.path.AtEnd)a.blendDuration=0;
        }

        float poseReceivedAt;
        float lastAnimatedElapsed;
        bool spellsPending;
        public void AnimateOperators(float? replayTime)
        {
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(trial70!=null)return;
#endif
            if(current==null)return;
            if(fogChanges.Count>0 && Time.frameCount!=fogFadeFrame)
                AdvanceFog(Time.unscaledTime);
            if(!replayTime.HasValue)RenderGuestMotion();
            remoteClock?.Advance(Time.unscaledTime);
            // Animate only the current pose between authoritative samples. Hold on
            // a stalled feed. Replays use their own clock, including pause and seek.
            float elapsed=replayTime.HasValue?replayTime.Value-current.time:Time.unscaledTime-poseReceivedAt;
            // At most the remainder of one preceding segment and one current
            // segment are pending. Let them reach their endpoint on a lost feed.
            elapsed=Mathf.Clamp(elapsed,0,.31f);
            // A new authoritative tick may land at exactly the rendered clock
            // (20 Hz, replay step, or a slow frame). Present its cast immediately,
            // without advancing other animations or re-submitting a paused frame.
            if(elapsed==lastAnimatedElapsed)
            {
                if(guestMotion?.Active==true && followedActor?.sheet!=null)DrawPose(followedActor,elapsed);
                if(spellsPending)skills.DrawSpells(current.time+elapsed,this);
                spellsPending=false;
                return;
            }
            spellsPending=false;
            float poseElapsed=Mathf.Min(elapsed,.15f);
            lastAnimatedElapsed=elapsed;
            atmosphere?.SetTime(current.time+poseElapsed);
            if(tideGround)SetTideTime(current.time+poseElapsed);
#if UNITY_STANDALONE_WIN
            AnimateWatchmen(current.time+poseElapsed);
#endif
            skills.Animate(poseElapsed);
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(epicCount258>0)PaintEpicFx258(current.time+poseElapsed);
#endif
            bool lensMoved=AdvanceSpearCamera(current.time+poseElapsed);
            if(followedActor!=null && followedActor.blendDuration>0)
            {
                float sample=elapsed+firstFrame;
                // Stop on the last confirmed footfall. Reclaim at most the
                // interpolation reserve when a rifle command is waiting.
                if(readyRifle && sample>=followedActor.blendDuration-.0001f)
                    sample+=Mathf.Min(Time.unscaledDeltaTime,1f/60);
                BlendActor(followedActor,sample);
                followPoint=followedActor.root.transform.position;
                if(CameraLocked)lensMoved=true;
            }
            if(lensMoved && !Overview)FrameCamera();
            foreach(var a in actors.Values)
            {
                if(a.remote!=null)a.root.transform.position=a.remote.At(remoteClock.Cursor);
                else if(a!=followedActor && a.blendDuration>0)BlendActor(a,elapsed+firstFrame);
                if(a.north!=null)a.north.Animate(current.time+poseElapsed);
                else if(a.sheet!=null)DrawPose(a,poseElapsed);
            }
            DrawLances(current,poseElapsed);
            PaintDepartures(current.time+poseElapsed);
            DrawNorthEffects(current.time+poseElapsed);
            skills.DrawSpells(current.time+poseElapsed,this);
            DrawRed(current.time+poseElapsed);
            AnimateCompanions(elapsed,poseElapsed);
            DrawImpacts(current.time+poseElapsed);
        }

        // OperatorAuthoring writes a final hold key at duration. Unity adds
        // one sample after that key to length, which shifts short motions.
        static float SpriteSampleTime(AnimationClip clip,float phase)
        {
            return phase*Mathf.Max(0f,clip.length-1f/clip.frameRate);
        }

        void DrawPose(Actor actor,float elapsed)
        {
            var sheet=actor.sheet;
            if(actor.neutral!=null && !actor.neutral.Visible(current.time+elapsed,sheet.sourceDurations[6]) ||
                actor.unit.kind=="hero" && !actor.unit.alive && !HeroDeathVisible(actor,current.time+elapsed))
            {
                if(actor.root.activeSelf)actor.root.SetActive(false);
                return;
            }
            int poseRow=actor.pose.row;
            if(actor==followedActor && guestMotion?.Active==true && poseRow<=1)
                poseRow=guestMotion.Direction.sqrMagnitude>0?1:0;
            float phase=actor.solarCast>0 ? Daybreak.ChannelPhase(actor.solarCast-elapsed) : actor.pose.At(elapsed);
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(sheet.epic258!=null)phase=EpicPhase258(actor,phase,current.time+elapsed);
#endif
            if(actor==followedActor)
            {
                DrawRifleAim(actor,ref poseRow,ref phase);
                previewCast.Draw(guestAck,Time.unscaledTime,ref poseRow,ref phase);
            }
            int row=sheet.rows[poseRow];
            if(actor.walkDistance>0)
            {
                bool walking=poseRow==1;
                if(walking || elapsed==0)
                {
                    float step=actor.stride.Sample(actor.root.transform.position,actor.walkDistance,walking);
                    if(walking)phase=step;
                }
            }
            int frame=Mathf.Min(sheet.columns-1,Mathf.FloorToInt(phase*sheet.columns));
            bool differentFrame=actor.lastDrawnRow!=row || actor.lastDrawnFrame!=frame;
            int rideFrame=RideFrame125(actor,current.time+elapsed);
            int calciumFrame=CalciumFrame(actor,elapsed);
            if(calciumFrame>=0)
            {
                row=-3;frame=calciumFrame;
                if(actor.lastDrawnRow!=row || actor.lastDrawnFrame!=frame)actor.image.sprite=calciumPoses[frame];
            }
            else if(rideFrame>=0)
            {
                row=-2;frame=rideFrame;
                if(actor.lastDrawnRow!=row||actor.lastDrawnFrame!=frame)actor.image.sprite=poses125[frame];
            }
            else
            if(sheet.prefab!=null)
            {
                var clip=sheet.prefab.motions[row];
                if(sheet.columns==0 || differentFrame)
                {
                    // Sample inside the discrete key's interval. Rounding at its
                    // leading edge can otherwise leave the preceding sprite cached.
                    float sample=sheet.columns>0?(frame+.5f)/sheet.columns:Mathf.Min(phase,.999999f);
                    clip.SampleAnimation(actor.root,sheet.columns>0?SpriteSampleTime(clip,sample):sample*clip.length);
                }
            }
            else if(differentFrame && sheet.frames!=null)
            {
                actor.image.sprite=sheet.Frame(row,frame);
            }
            int metadataRow=actor.neutral!=null?actor.pose.row:Mathf.Max(0,row);
            float scale=sheet.clips!=null?sheet.clips[metadataRow].scale:1;
            scale=scale>0?scale:1;
            if(rideFrame>=0)scale=RideSpan125/actor.baseScale.x;
            else if(calciumFrame>=0)scale=1.5917358f;
            if(actor.unit?.skadi210?.tideRemaining>elapsed)scale*=1.10f;
            if(actor.drawnScale!=scale)
            {
                actor.drawnScale=scale;
                actor.root.transform.localScale=actor.baseScale*scale;
                if(actor.shadow!=null)
                {
                    float inverse=1/Mathf.Max(.01f,actor.baseScale.x*scale);
                    float width=actor.neutral!=null?Mathf.Clamp(sheet.bodyWidth*.5f,.95f,6f)/4.92f:1;
                    actor.shadow.transform.localScale=Vector3.one*(inverse*width);
                    actor.shadow.transform.localPosition=Quaternion.Inverse(viewAngle)*new Vector3(.16f,.085f,.08f)*inverse;
                }
            }
            // Sprite and idle mesh share this foot pivot. Keep the ground
            // shadow horizontal and independent of the body's roll.
            bool sway=actor.motion.Stunned && actor.unit.kind=="hero" && !sheet.hasStun;
            if(sway || actor.stunTilt)
            {
                actor.stunTilt=sway;
                var rotation=viewAngle;
                if(sway)rotation*=StunFeedback.Sway(current.time+elapsed-actor.motion.StunStart,
                    actor.unit.stun-elapsed,actor.stride.Left);
                actor.root.transform.rotation=rotation;
                if(actor.shadow!=null)
                {
                    var inverse=Quaternion.Inverse(rotation);
                    actor.shadow.transform.localRotation=inverse*Quaternion.Euler(90,0,0);
                    actor.shadow.transform.localPosition=inverse*new Vector3(.16f,.085f,.08f)/Mathf.Max(.01f,actor.baseScale.x*scale);
                }
            }
            if(actor.shadow!=null && actor.shadowAlive!=actor.unit.alive)
                actor.shadow.enabled=actor.shadowAlive=actor.unit.alive;
            actor.lastDrawnRow=row;actor.lastDrawnFrame=frame;
#if (UNITY_STANDALONE_WIN || UNITY_ANDROID) && !UNITY_EDITOR
            var rider=actor.unit;
            if(rideFrame>=0||rider.Ram125)
            {
                rider.ramDraw125=actor.root.transform.position;
                rider.drawReady125=true;
                if(rideFrame>=0)
                {
                    Vector2 tip=SkillPresentation.Tips125[rideFrame];
                    if(actor.image.flipX)tip.x=-tip.x;
                    rider.wandDraw125=rider.ramDraw125+actor.root.transform.rotation*new Vector3(tip.x,tip.y,0);
                }
            }
#endif
            float hit=actor.neutral!=null?actor.neutral.Hit(current.time+elapsed):actor.motion.HitIntensity(current.time+elapsed);
            var tint=actor.baseColor;
            if(hit>0 && hudHits.TryGetValue(actor.unit.id,out var flash) && flash.personal)
            {
                float pulse=flash.outgoing && flash.basic?hit*(2-hit):Mathf.Min(1,hit*1.85f);
                if(ReduceFlashes)pulse*=.55f;
                tint.g*=1-.71f*pulse;tint.b*=1-.83f*pulse;
            }
            else {tint.g*=1-.38f*hit;tint.b*=1-.48f*hit;}
            if(actor.unit.hero=="ines" && actor.unit.alive && actor.unit.buffs?.ines1?.t>0)
            {
                // Reflect the empowered window without suggesting invisibility.
                float shade=Mathf.Clamp01(actor.unit.buffs.ines1.t*4);
                tint.r*=1-.32f*shade;tint.g*=1-.30f*shade;tint.b*=1-.14f*shade;
            }
            if(actor==followedActor && selfInBrush && current.brush34<=0)tint.a*=.55f;
            // Only soften a foreground boss overlapping the local operator.
            // Use the idle body, since a wide attack effect is mostly transparent.
            if(actor.neutral!=null && followAlive && NeutralMotion.IsEpic(actor.unit))
            {
                var delta=followPoint-actor.root.transform.position;
                if(delta.z>0)
                {
                    float center=Vector3.Dot(delta,viewAngle*Vector3.up)+2.8f;
                    float across=sheet.bodyWidth*.5f-Mathf.Abs(delta.x);
                    float above=sheet.bodyHeight-center;
                    float overlap=Mathf.Clamp01((Mathf.Min(across,above)+1.2f)/3f);
                    tint.a*=Mathf.SmoothStep(1,.45f,overlap);
                }
            }
            if(actor.unit.hexKnight206 && followAlive && (actor.root.transform.position-followPoint).sqrMagnitude<12)
            {
                // The local hero sorts in front. Keep the dark armor legible at
                // the standard two-unit following distance.
                float distance=(actor.root.transform.position-followPoint).magnitude;
                tint.a*=Mathf.SmoothStep(.63f,1,Mathf.Clamp01(distance/2.4f));
                actor.image.sortingOrder=Mathf.Min(actor.sortOrder,followedActor!=null?followedActor.sortOrder-1:actor.sortOrder);
            }
            else if(actor.unit.hexKnight206)actor.image.sortingOrder=actor.sortOrder;
            if(actor.pose.row==6)
            {
                float tone=tint.grayscale*.68f;
                tint=Color.Lerp(tint,new Color(tone,tone,tone,tint.a),phase);
            }
            if(actor.liftedRig!=null || actor.airBody!=null && actor.airBody.enabled)
                Daybreak.GroundBody(actor);
            if(!actor.drawnColor.Equals(tint))actor.image.color=actor.drawnColor=tint;
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(sheet.epic258!=null)ShowEpic258(actor,phase,tint,current.time+elapsed);
#endif
#if (UNITY_STANDALONE_WIN || UNITY_ANDROID) && !UNITY_EDITOR
            if(actor.unit.kind=="hero"||actor.idle257!=null)ShowIdle257(actor,row,phase,tint);
#endif
            if(actor.solarCast>0)Daybreak.LiftBody(actor,actor.solarCast-elapsed,camera.transform.up);
        }

        internal Vector2 MinimapGround(Rect rect,Vector2 pixel)=>new Vector2(
            ((pixel.x-rect.x)/rect.width*2-1)*halfX,(1-(pixel.y-rect.y)/rect.height*2)*halfZ);

        public Point MinimapPoint(Rect rect,Vector2 pixel)
        {
            var p=MinimapGround(rect,pixel);
            return new Point{x=p.x,z=p.y};
        }
        struct MinimapMarker
        {
            public Rect bounds,uv;
            public Color color;
        }
        readonly Texture2D minimapChart;
        Texture2D minimapSymbols;
        // Draw waves, buildings and camps under the operator portraits.
        readonly List<MinimapMarker>[] minimapLayers={
            new List<MinimapMarker>(64),new List<MinimapMarker>(48)
        };
        bool minimapDirty=true,hasNeutralEffects;
        Rect minimapBounds;
        string minimapSelf,minimapTeam;

        readonly List<Brush> riverReeds=new List<Brush>(2);
        readonly List<Vector2> sundialMarkers=new List<Vector2>(6);
        readonly CampSite[] campSites,pitSites,riverSites;
        enum Symbol { Circle, Square, Diamond, Player, Ring, Pit, Gem, Boss }
        const int SymbolCount=8;
        static Rect SymbolUV(Symbol shape)=>new Rect((int)shape/(float)SymbolCount,0,1f/SymbolCount,1);
        static readonly Color32 BlueCamp=new Color32(85,169,255,255), RedCamp=new Color32(255,109,54,255),
            DragonCamp=new Color32(255,197,79,255), BossCamp=new Color32(211,147,255,255),
            RiverCamp=new Color32(100,246,186,255);

        static Color CampColor(string kind,string epic,bool river)
        {
            if(epic=="dragon")return DragonCamp;
            if(epic=="baron")return BossCamp;
            if(kind=="red")return RedCamp;
            if(kind=="blue")return BlueCamp;
            return river?RiverCamp:HudNeutral;
        }

        void AddSiteMarkers(Rect rect,CampSite[] sites,bool pit=false,bool river=false)
        {
            // Hollow rings mark public spawn locations. Only the team snapshot
            // can supply a filled marker at a monster's current position.
            foreach(var site in sites)
            {
                float size=pit?9:river?5:site.kind=="red" || site.kind=="blue"?7:5;
                float x=rect.center.x+site.x/halfX*rect.width*.5f;
                float y=rect.center.y-site.z/halfZ*rect.height*.5f;
                var color=CampColor(site.kind,site.epic163,river);
                color.a=pit?.98f:.83f;
                minimapLayers[0].Add(new MinimapMarker{bounds=new Rect(x-size*.5f,y-size*.5f,size,size),
                    uv=SymbolUV(pit?Symbol.Pit:Symbol.Ring),color=color});
            }
        }

        struct PitCaption
        {
            int seconds;
            string text;
            public string Read(ObjectiveClock clock)
            {
                int left=clock.alive?-1:Mathf.CeilToInt(clock.remaining);
                if(text==null || left!=seconds)
                {
                    seconds=left;
                    text=left<0?"在场":(left/60)+":"+(left%60).ToString("00");
                }
                return text;
            }
        }
        PitCaption dragonClock,bossClock;
        GUIStyle clockStyle;
        bool ShowClocks => current?.jungle163?.timers?.Length>0 && current.training176?.controls?.jungle!=false;
        void DrawPitTimers(Rect rect)
        {
            if(!ShowClocks || rect.width<98)return;
            if(clockStyle==null){clockStyle=HudStyle(TextAnchor.MiddleCenter);clockStyle.fontSize=10;}
            foreach(var clock in current.jungle163.timers)
            {
                bool dragon=clock.epic=="dragon";
                if(!dragon && clock.epic!="baron")continue;
                float width=(rect.width+3)*.5f;
                var slot=new Rect(rect.x-2+(dragon?0:width+1),rect.yMax+3,width,14);
                HudRect(slot,HudInk);
                var tint=dragon?DragonCamp:BossCamp;
                HudLabel(new Rect(slot.x+1,slot.y,22,14),dragon?"小龙":"首领",clockStyle,tint);
                var value=dragon?dragonClock.Read(clock):bossClock.Read(clock);
                HudLabel(new Rect(slot.x+22,slot.y,width-22,14),value,clockStyle,
                    clock.alive || clock.remaining<=30?tint:HudText);
            }
        }

        // Bake the dark keyline into the same glyph to keep one draw per unit.
        static Texture2D MinimapSymbols()
        {
            const int side=16,width=side*SymbolCount;
            var atlas=new Texture2D(width,side,TextureFormat.RGBA32,false){wrapMode=TextureWrapMode.Clamp};
            var pixels=new Color32[width*side];
            for(int k=0;k<SymbolCount;k++)
            for(int j=0;j<side;j++)
            for(int i=0;i<side;i++)
            {
                float x=Mathf.Abs(i-7.5f),y=Mathf.Abs(j-7.5f);
                var shape=(Symbol)k;
                float d=shape==Symbol.Square ? Mathf.Max(x,y) :
                    shape==Symbol.Diamond || shape==Symbol.Pit || shape==Symbol.Boss ? (x+y)*.91f : Mathf.Sqrt(x*x+y*y);
                if((shape==Symbol.Ring || shape==Symbol.Pit) && d<3.3f)continue;
                bool ring=k==(int)Symbol.Player && d>2.6f && d<4.2f;
                byte tone=(byte)(d>6 || ring || ((shape==Symbol.Ring || shape==Symbol.Pit) && d<4) ? 24 : 255);
                if((shape==Symbol.Gem || shape==Symbol.Boss) && d<2)tone=85;
                pixels[j*width+k*side+i]=new Color32(tone,tone,tone,(byte)(255*Mathf.Clamp01(7.8f-d)));
            }
            atlas.SetPixels32(pixels);
            atlas.Apply(false,true);
            return atlas;
        }

        public void DrawMinimap(Rect rect,string team,string self)
        {
            if(Event.current.type!=EventType.Repaint || current?.units==null)return;
            if(minimapSymbols==null)minimapSymbols=MinimapSymbols();
            var previous=GUI.color;
            GUI.color=new Color(.06f,.13f,.16f,.95f);
            GUI.DrawTexture(new Rect(rect.x-2,rect.y-2,rect.width+4,rect.height+4),Texture2D.whiteTexture);
            var chart=courtVisible && courtChart!=null?courtChart:minimapChart;
#if UNITY_STANDALONE_WIN
            if(skyVisible)chart=skyChart;
#endif
            GUI.color=chart!=null?Color.white:new Color(.79f,.79f,.79f,1);
            var surface=relief==null?floorSprite.texture:relief.surface;
            Texture image=chart!=null?chart:surface;
#if UNITY_STANDALONE_WIN
            if(chart==null && playerCamera && alignedDuelFloor)
            {
                var plate=AlignedPlateChart();
                if(plate)image=plate;
            }
#endif
            GUI.DrawTexture(rect,image);
            if(coverEnabledP0 && coverTextureP0!=null)
            {
                GUI.color=Color.white;
                GUI.DrawTexture(rect,coverTextureP0);
            }
            GUI.color=new Color(1,1,1,terrainVision==null ? .38f : .66f);
            GUI.DrawTexture(rect,fog);
            DrawCameraBounds(rect);
            if(minimapDirty || !rect.Equals(minimapBounds) || team!=minimapTeam || self!=minimapSelf)
                RefreshMinimapMarkers(rect,team,self);
            var tint=GUI.color;
            foreach(var layer in minimapLayers)
            foreach(var marker in layer)
            {
                if(!tint.Equals(marker.color))GUI.color=tint=marker.color;
                GUI.DrawTextureWithTexCoords(marker.bounds,minimapSymbols,marker.uv);
            }
            DrawCampTimers();
            DrawWardsP0(rect,team,true);
            DrawMapPortraits();
            DrawMinimapPings(rect);
            DrawPitTimers(rect);
            GUI.color=previous;
        }

        void RefreshMinimapMarkers(Rect rect,string team,string self)
        {
            minimapDirty=false;minimapBounds=rect;minimapTeam=team;minimapSelf=self;
            foreach(var layer in minimapLayers)layer.Clear();
            // Match the elongated brush footprint on both minimap scales.
            foreach(var bed in riverReeds)
            {
                float size=Mathf.Max(2,rect.width*bed.rz/halfX);
                for(int step=-2;step<=2;step++)
                {
                    float along=(bed.rx-bed.rz)*step*.5f;
                    float x=bed.x+along*Mathf.Cos(bed.a),z=bed.z+along*Mathf.Sin(bed.a);
                    var center=rect.center+new Vector2(x/halfX*rect.width,-z/halfZ*rect.height)*.5f;
                    minimapLayers[0].Add(new MinimapMarker{bounds=new Rect(center.x-size*.5f,center.y-size*.5f,size,size),
                        uv=SymbolUV(Symbol.Circle),color=new Color32(43,91,61,255)});
                }
            }
            foreach(var site in sundialMarkers)
            {
                float size=Mathf.Max(2.5f,rect.width*.015f);
                var center=rect.center+new Vector2(site.x/halfX*rect.width,-site.y/halfZ*rect.height)*.5f;
                minimapLayers[0].Add(new MinimapMarker{bounds=new Rect(center.x-size*.5f,center.y-size*.5f,size,size),
                    uv=SymbolUV(Symbol.Diamond),color=new Color32(247,211,130,255)});
            }
            if(current.training176?.controls?.jungle!=false)
            {
                AddSiteMarkers(rect,campSites);
                AddSiteMarkers(rect,pitSites,pit:true);
                AddSiteMarkers(rect,riverSites,river:true);
            }
            mapPortraits.Clear();
            foreach(var u in current.units)
            {
                if(!u.alive)continue;
                if(IsMapHero(u))
                {
                    AddMapHero(rect,u,team,!string.IsNullOrEmpty(self) && u.id==self);
                    continue;
                }
                bool neutral=NeutralMotion.IsNeutral(u);
                int layer=1;
                var shape=Symbol.Circle;
                var color=u.team==team ? new Color(.22f,.91f,1) : new Color(1,.37f,.31f);
                float size;
                if(u.kind=="hero"){shape=Symbol.Player;size=7;}
                else if(u.kind=="tower"){shape=Symbol.Square;size=4.6f;}
                else if(u.kind=="base"){shape=Symbol.Diamond;size=8;}
                else if(neutral && NeutralMotion.IsEpic(u))
                {
                    shape=Symbol.Boss;size=9;color=CampColor(u.camp,u.epic163,false);
                }
                else if(neutral)
                {
                    color=CampColor(u.camp,null,u.kind=="crab");
                    bool buff=u.camp=="red" || u.camp=="blue";
                    shape=buff?Symbol.Gem:Symbol.Circle;
                    size=buff?7:5;
                }
                else {layer=0;size=2.7f;}
                // Keep team colours and dim locked objectives. They are still
                // visible threats, even when an attack cannot select them.
                if(u.structureLockP0>0)color=Color.Lerp(color,new Color(.39f,.42f,.48f),.57f);
                float r=size*.5f;
                float x=Mathf.Clamp(rect.center.x+u.x/halfX*rect.width*.5f,rect.x+r,rect.xMax-r);
                float y=Mathf.Clamp(rect.center.y-u.z/halfZ*rect.height*.5f,rect.y+r,rect.yMax-r);
                minimapLayers[layer].Add(new MinimapMarker{bounds=new Rect(x-r,y-r,size,size),
                    uv=SymbolUV(shape),color=color});
            }
            LayoutMapPortraits(rect,team);
            LayoutCampTimers(rect);
        }

        struct TimerBadge
        {
            public Rect bounds;
            public Vector2 anchor;
            public Color color;
            public string label;
            public bool soon;
        }
        readonly List<TimerBadge> campBadges=new List<TimerBadge>(16);
        readonly List<Rect> timerSpace=new List<Rect>(26);
        readonly Dictionary<int,string> timerLabels=new Dictionary<int,string>();
        GUIStyle campClockStyle;

        void LayoutCampTimers(Rect rect)
        {
            campBadges.Clear();
            if(current.training176?.controls?.jungle==false || current.campTimers163==null)return;
            timerSpace.Clear();
            // Keep all heroes legible, especially the player standing on a kill.
            foreach(var marker in mapPortraits)timerSpace.Add(marker.bounds);
            foreach(var clock in current.campTimers163)
            {
                int left=clock.seconds;
                if(left<=0)continue;
                var at=new Vector2(rect.center.x+clock.x/halfX*rect.width*.5f,rect.center.y-clock.z/halfZ*rect.height*.5f);
                if(!rect.Contains(at))continue;
                if(!timerLabels.TryGetValue(left,out var text))
                    timerLabels[left]=text=left<60?left.ToString():(left/60)+":"+(left%60).ToString("00");
                float width=left<60?11:19;
                var wanted=new Rect(at.x-width*.5f,at.y-4.5f,width,9);
                if(!FindHudSpace(rect,wanted,.5f,timerSpace,out var bounds))continue;
                timerSpace.Add(bounds);
                campBadges.Add(new TimerBadge{anchor=at,bounds=bounds,label=text,soon=left<=10,
                    color=CampColor(clock.kind,clock.kind,clock.kind=="crab")});
            }
        }

        void DrawCampTimers()
        {
            if(campBadges.Count==0)return;
            if(campClockStyle==null)
            {
                campClockStyle=HudStyle(TextAnchor.MiddleCenter);
                campClockStyle.fontSize=7;
                campClockStyle.fontStyle=FontStyle.Bold;
            }
            foreach(var item in campBadges)
            {
                var r=item.bounds;
                if(!r.Contains(item.anchor))
                {
                    var end=new Vector2(Mathf.Clamp(item.anchor.x,r.xMin,r.xMax),Mathf.Clamp(item.anchor.y,r.yMin,r.yMax));
                    Outline(item.anchor,end,item.color,.75f);
                }
                HudRect(r,new Color32(9,20,29,245));
                HudRect(new Rect(r.x,r.yMax-1,r.width,1),item.color);
                HudLabel(new Rect(r.x,r.y-.5f,r.width,r.height),item.label,campClockStyle,
                    item.soon?new Color32(255,226,95,255):Color.white);
            }
        }

        public void TouchPoint(Rect area,Vector2 pixel,string team,bool targetAll,Action<Point,Unit> command,bool groundOnly=false)
        {
            IssuePoint(area,pixel,team,targetAll,command,false,groundOnly);
        }

        public bool IssuePoint(Rect area,Vector2 pixel,string team,bool targetAll,Action<Point,Unit> command,bool desktop,bool groundOnly,
            string caster=null,int skillSlot=-1,AimShape guide=null)
        {
            Unit best=null;
            if(skillSlot>=0 && caster!=null && actors.TryGetValue(caster,out var source))
                best=SkillBody(area,pixel,source.unit,skillSlot,desktop,guide);
            if(best==null && !groundOnly && !targetAll && caster!=null && actors.TryGetValue(caster,out var active))
                best=PickHealTarget(area,pixel,active.unit,desktop);
            if(best==null && !groundOnly)best=PickTarget(area,pixel,team,targetAll,desktop);
            if(best!=null){command(new Point{x=best.x,z=best.z},best);return true;}
            if(!TryGroundPoint(area,pixel,out var p))return false;
            command(new Point{x=p.x,z=p.z},null);
            return true;
        }

        internal bool TryGroundPoint(Rect area,Vector2 pixel,out Vector3 point)
        {
            var ray=camera.ViewportPointToRay(new Vector3((pixel.x-area.x)/area.width,1-(pixel.y-area.y)/area.height));
            return GroundPoint(ray,out point);
        }

        string chestPrefix123;
        // Only live solo frames carry the trial attempt for this seat.
        static string TrialChestPrefix123(Snapshot view,string team,string self,string replay,bool offline)
        {
            if(!offline || replay!=null || team!="A" || self!="local" ||
               string.IsNullOrEmpty(view.trialMatch29) || !string.IsNullOrEmpty(view.winner))return null;
            return view.dukeChests234?.version==1 ? "duke-trial-chest-" :
                   view.theresisTrial!=null ? "theresis-trial-chest-" : null;
        }
        bool BasicEnemy123(Unit u,string team,bool heroesOnly)
        {
            // Callers still require a live, visible actor. Leave spells and neutral AI alone.
            if(u.kind=="trialChest")
                return !heroesOnly && team=="A" && u.team=="N" && !u.chess23 &&
                       !u.protectedObjective && current!=null && chestPrefix123!=null &&
                       u.id?.StartsWith(chestPrefix123,StringComparison.Ordinal)==true;
            return EnemyTarget(u,team,heroesOnly);
        }

        internal const float CursorBuffer=.4f;
        // Use confirmed positions for attack reach, but the drawn body for cursor distance.
        // Unlike a click, A has no pixel cutoff and never falls back to a chase order.
        internal Unit CursorAttack(Rect area,Vector2 cursor,string self,bool repeat,out bool waiting,bool bufferedHeroesOnly=false,
            string requiredTarget=null,bool capture=false,string steeringTarget=null)
        {
            waiting=false;
            if(!area.Contains(cursor) || !actors.TryGetValue(self,out var player))return null;
            var me=player.unit;
            if(!me.alive || me.stun>0 || me.range<=0 || !seen.Contains(self))return null;
            attackRangeUntil=Time.unscaledTime+.6f;
            waiting=me.basicAttackCd199>1e-8f || me.attack188?.phase=="windup";
            if(waiting)
            {
                lastCursorShot=float.NegativeInfinity;
                // A held key polls again. A single tap should never fire a
                // full attack interval later, after the player has moved on.
                if(me.basicAttackCd199>CursorBuffer){waiting=false;return null;}
                if(!capture)return null;
            }
            // Several render frames may share one snapshot. Re-arm on an
            // observed cooldown or a later server frame after a rejected order.
            if(repeat && current.time-lastCursorShot<.075f)return null;
            // Match the red outline first. If it is beyond attack range, keep
            // the usual nearest-to-cursor search among valid in-range targets.
            var pointed=requiredTarget==null?PickTarget(area,cursor,me.team,false,true):null;
            float bestDistance=float.PositiveInfinity;
            Unit best=null,steered=null;
            foreach(var actor in actors.Values)
            {
                var u=actor.unit;
                if(requiredTarget!=null && u.id!=requiredTarget)continue;
                if(!u.alive || !CanCatchCamp(me,u) || !BasicEnemy123(u,me.team,HeroesOnly || bufferedHeroesOnly) ||
                    !actor.root.activeSelf || !seen.Contains(u.id))continue;
                float dx=u.x-me.x,dz=u.z-me.z;
                float reach=AttackReach(me,u);
                if(dx*dx+dz*dz>reach*reach)continue;
                if(u==pointed){best=u;steered=null;break;}
                var feet=ActorPoint(area,actor,0);
                var top=ActorPoint(area,actor,1);
                if(feet.x<area.xMin || feet.x>=area.xMax || feet.y<area.yMin || top.y>=area.yMax)continue;
                if(u.id==steeringTarget)steered=u;
                // Use the visible body, including the feet. A tall enemy under
                // the mouse should not lose to a minion beside its head.
                float height=Mathf.Max(0,feet.y-top.y);
                float offset=cursor.y-Mathf.Clamp(cursor.y,top.y+.08f*height,feet.y-.08f*height);
                float side=cursor.x-feet.x;
                float distance=side*side+offset*offset;
                // Only break near ties while holding A. An explicit hover above
                // always wins, and the stickiness never extends attack reach.
                if(repeat && u.id==lastCursorTarget)
                {
                    float adjusted=Mathf.Max(0,Mathf.Sqrt(distance)-10);
                    distance=adjusted*adjusted;
                }
                if(distance>bestDistance || (distance==bestDistance && best!=null &&
                    string.CompareOrdinal(u.id,best.id)>=0))continue;
                bestDistance=distance;
                best=u;
            }
            // Steering into open ground follows the existing fight. A direct
            // hover, including a health plate, can still switch targets.
            best=steered??best;
            if(best!=null && !waiting){lastCursorShot=current.time;lastCursorTarget=best.id;}
            return best;
        }

        // Match.attack and Kal'tsit's pet orders require their exact range.
        float AttackReach(Unit me,Unit target=null)
        {
            if(me.rayMarkedReachP0>0 && target!=null && OperatorTargeting.Spotted(current,me,target))
                return me.rayMarkedReachP0;
            return me.attackReachP0>0?me.attackReachP0:
                me.hero=="mon3tr" || me.hero=="kaltsit"?me.range:me.range+1;
        }

        // Interpolate the marker between confirmations, but reserve a full
        // ring for a ready snapshot. This clock never authorizes an order.
        internal static float AttackProgress(Unit me,float elapsed)
        {
            var swing=me.attack188;
            if(me.basicAttackCd199<=1e-8f && swing?.phase!="windup")return 1;
            float duration=swing==null?0:swing.endAt-swing.startedAt;
            if(duration<=0)return 0;
            float remaining=me.basicAttackCd199-Mathf.Clamp(elapsed,0,.05f);
            return Mathf.Clamp(1-remaining/duration,0,.98f);
        }

        void DrawAttackRange(Rect area,string self)
        {
            if(attackRangeUntil<=0)return;
            if(!actors.TryGetValue(self,out var actor) || !actor.unit.alive || actor.unit.range<=0)
            { attackRangeUntil=0;return; }
            if(Input.GetKey(KeyCode.A))attackRangeUntil=Mathf.Max(attackRangeUntil,Time.unscaledTime+.2f);
            float fade=Mathf.Clamp01((attackRangeUntil-Time.unscaledTime)*5);
            if(fade<=0){attackRangeUntil=0;return;}
            float reach=AttackReach(actor.unit);
            var center=actor.root.transform.position;
            float progress=AttackProgress(actor.unit,lastAnimatedElapsed);
            bool ready=progress>=1;
            var edge=Opacity(HitBlue,(ready?.65f:.59f)*fade);
            var dim=Opacity(AimBlue,.28f*fade);
            int lit=Mathf.FloorToInt(72*progress);
            // Batch the projected perimeter, including the moving leading
            // edge, instead of issuing a separate GUI draw for every segment.
            BeginIndicator();
            try
            {
                Vector2 At(float a)=>GroundScreen(area,center.x+reach*Mathf.Cos(a),center.z+reach*Mathf.Sin(a));
                var last=At(Mathf.PI*.5f);
                for(int i=1;i<=72;i++)
                {
                    var next=At(Mathf.PI*.5f-i*Mathf.PI/36);
                    if(area.Contains(last) && area.Contains(next))
                        Stroke(last,next,!ready && i==lit?2.8f:ready?1.55f:1.35f,i<=lit?edge:dim);
                    last=next;
                }
                // Only the part of the companion's detection disc inside
                // Ray's long reach extends the normal attack perimeter.
                var me=actor.unit;
                float outer=me.rayMarkedReachP0;
                if(outer>reach && current?.trioSummons209!=null)
                {
                    const float radius=OperatorTargeting.BeastRadius209;
                    var origin=new Vector2(center.x,center.z);
                    var highlight=Opacity(AimAmber,.8f*fade);
                    foreach(var beast in current.trioSummons209)
                    {
                        if(beast==null || beast.owner!=me.id || beast.returning)continue;
                        var spot=origin+SkillPosition(beast)-SkillPosition(me);
                        void Part(Vector2 pivot,float distance,bool rim)
                        {
                            var previous=pivot+Vector2.right*distance;
                            for(int i=1;i<=96;i++)
                            {
                                float a=i*Mathf.PI/48;
                                var next=pivot+new Vector2(Mathf.Cos(a),Mathf.Sin(a))*distance;
                                var mid=(previous+next)*.5f;
                                float d=(mid-origin).sqrMagnitude;
                                if(rim?(mid-spot).sqrMagnitude<=radius*radius:d>reach*reach && d<=outer*outer)
                                {
                                    var start=GroundScreen(area,previous.x,previous.y);
                                    var end=GroundScreen(area,next.x,next.y);
                                    if(area.Contains(start) && area.Contains(end))Stroke(start,end,1.55f,highlight);
                                }
                                previous=next;
                            }
                        }
                        Part(origin,outer,true);
                        Part(spot,radius,false);
                    }
                }
            }
            finally { GL.End();GL.PopMatrix(); }
        }

        static bool CanCatchCamp(Unit me,Unit target)
        {
            var leash=target.leash170;
            if(leash?.returning!=true)return true;
            float dx=me.x-leash.x,dz=me.z-leash.z;
            return dx*dx+dz*dz<=leash.r*leash.r;
        }

        // Use the final, collision-adjusted health bar that was actually drawn.
        Actor PointedPlate(Vector2 pixel)
        {
            foreach(var plate in hudPlates)
                if(plate.bounds.width>0 && plate.bounds.Contains(pixel))return plate.actor;
            return null;
        }

        internal Unit PickHealTarget(Rect area,Vector2 pixel,Unit me,bool desktop)
        {
            if(me==null || HeroesOnly)return null;
            bool patient=!desktop && current?.balanceP0==true && me.hero=="silence2" && me.alive && me.healing128;
            if(me.hero!="kaltsit" && !patient)return null;
            var u=PickTarget(area,pixel,me.team,true,desktop);
            if(u==null || !u.alive || u.team!=me.team || u.hp>=u.maxHp)return null;
            if(patient)
            {
                float reach=me.attackReachP0>0?me.attackReachP0:me.range;
                return u.kind=="hero" && !u.trainingDummy176 && reach>0 &&
                    (SkillPosition(u)-SkillPosition(me)).sqrMagnitude<=reach*reach?u:null;
            }
            return u.kind=="hero" || u.role=="kaltsit-mon3tr" && u.owner==me.id?u:null;
        }

        // Both trial chests are wider than the normal humanoid capsule. Use
        // their drawn lid and shell only for the live basic-attack pick.
        // Eligibility, fog, explicit plate priority and attack reach stay separate.
        float ChestDistance257E(Rect area,Vector2 pixel,Actor a,float prior)
        {
            var image=a.image;
            if(image==null || !image.enabled || image.sprite==null)return prior;
            var bottom=ActorPoint(area,a,0);
            float pixelsPerUnit=area.height/(2f*camera.orthographicSize);
            float span=image.sprite.bounds.size.y*Mathf.Abs(image.transform.lossyScale.y)*pixelsPerUnit;
            if(span<=0)return prior;
            // PaintedPiece.Chest spans 16..83 by 12..78 on a 100-unit tile,
            // pivot .50/.05. The blood chest uses 148 by 112 of 160 pixels.
            bool painted=a.sheet==null;
            float x=(pixel.x-bottom.x)/span, y=(bottom.y-pixel.y)/span;
            float dx=Mathf.Abs(x)/(painted?.34f:.475f);
            float dy=Mathf.Abs(y-(painted?.40f:.37f))/(painted?.34f:.36f);
            float edge=Mathf.Max(dx,dy);
            return edge<=1 ? Mathf.Min(prior,edge*5f) : prior;
        }

        internal Unit PickTarget(Rect area,Vector2 pixel,string team,bool targetAll,bool desktop)
        {
            var pointed=PointedPlate(pixel);
            Unit best=null;float distance=desktop?22:25;
            foreach(var a in actors.Values)
            {
                var u=a.unit;
                if(!u.alive || !seen.Contains(u.id) || !a.root.activeSelf)continue;
                if((HeroesOnly || !targetAll) && !BasicEnemy123(u,team,HeroesOnly))continue;
                if(a==pointed)return u;
                var top=ActorPoint(area,a,1);
                if(desktop && (top.y>=area.yMax || top.y<area.yMin && ActorPoint(area,a,0).y<area.yMin))continue;
                float d=TargetDistance(area,pixel,a,top);
                if(!targetAll && u.kind=="trialChest" && chestPrefix123!=null)
                    d=ChestDistance257E(area,pixel,a,d);
                // Favour the hero only on overlapping bodies. A precise click
                // on a separate minion, a health plate or a spell still wins.
                if(!targetAll && u.kind=="hero" && d<10)d-=2.5f*(1-d*.1f);
                if(d<distance || (d==distance && best!=null && string.CompareOrdinal(u.id,best.id)<0))
                {distance=d;best=u;}
            }
            return best;
        }

        // Keep the direction relative to the rendered feet when the actor is
        // midway between two confirmed positions. World targets stay absolute.
        internal void AlignDirection(Point ground,string self,AimShape shape)
        {
            if((shape?.shape!="cone" && shape?.shape!="line" && shape?.shape!="capsule" && shape?.shape!="dash") || self==null ||
                !actors.TryGetValue(self,out var actor))return;
            var shown=actor.root.transform.position;
            ground.x+=actor.unit.x-shown.x;
            ground.z+=actor.unit.z-shown.z;
        }

        static float BodyHeight(Actor a)
        {
            if(a.unit?.Rider125==true)return 9.78f;
            if(a.north!=null)return a.north.height;
            if(a.red!=null)return a.red.height;
            if(a.sheet!=null && a.sheet.bodyHeight>0)
            {
                if(a.neutral!=null)return a.sheet.bodyHeight;
                if(a.sheet.span>0)return a.sheet.bodyHeight*a.baseScale.x/a.sheet.span;
            }
            if(a.unit.hexMirror206)return 4.95f;
            return a.towerHeight>0?a.towerHeight:a.unit.kind=="hero"?OperatorArt.BodyHeight:2;
        }

        Vector2 ActorPoint(Rect area,Actor a,float heightFraction)
        {
            var point=a.root.transform.position+viewAngle*Vector3.up*(BodyHeight(a)*heightFraction);
            var p=camera.WorldToViewportPoint(point);
            return new Vector2(area.x+p.x*area.width,area.y+(1-p.y)*area.height);
        }

        float TargetDistance(Rect area,Vector2 pixel,Actor a,Vector2 top)
        {
            if(a.towerHeight>0)
            {
                // Keep the base selectable when the crown rises above the viewport.
                var bottom=ActorPoint(area,a,0);
                float height=Mathf.Max(1,bottom.y-top.y);
                float lateral=pixel.x-top.x;
                float beyond=pixel.y-Mathf.Clamp(pixel.y,top.y,bottom.y);
                // Scale the central hit strip at high resolutions. Give nearby
                // units priority over the tower behind them.
                return 4+new Vector2(lateral*Mathf.Min(1,48/height),beyond).magnitude;
            }
            // A vertical capsule reaches the feet even on tall sprites. Keep
            // a slight torso bias to separate units whose silhouettes overlap.
            var foot=ActorPoint(area,a,0);
            float heightPixels=Mathf.Max(1,foot.y-top.y);
            float halfWidth=heightPixels*(a.unit.kind=="hero"?.34f:.29f);
            if(a.neutral!=null && a.sheet!=null && a.sheet.bodyWidth>0)
                halfWidth=area.height*a.sheet.bodyWidth/(camera.orthographicSize*4);
            float reach=Mathf.Max(a.neutral!=null?25:22,halfWidth+5);
            float dx=Mathf.Abs(pixel.x-foot.x);
            float dy=pixel.y-Mathf.Clamp(pixel.y,top.y,foot.y);
            float edge=Mathf.Sqrt(dx*dx+dy*dy);
            float torso=Mathf.Abs(pixel.y-(foot.y+top.y)*.5f);
            return edge*(20/reach)+Mathf.Min(3,torso*.08f);
        }
        void Outline(Rect area,Vector3 p,Vector3 q,Color color)
        {
            Outline(ScreenPoint(area,p.x,.15f,p.z),ScreenPoint(area,q.x,.15f,q.z),color);
        }
        internal static void Outline(Vector2 a,Vector2 b,Color color,float stroke=1.8f)
        {
            var delta=b-a;
            float length=delta.magnitude;
            if(length<.22f)return;
            var matrix=GUI.matrix;
            var tint=GUI.color;
            try
            {
                // Resolve the unscaled origin of the current nested GUI group.
                // Apply the original HUD matrix to the line and group offset
                // together. Starting the quad inside the clip keeps reversed
                // and vertical segments visible before the rotation.
                GUI.matrix=Matrix4x4.identity;
                Vector3 offset=GUIUtility.GUIToScreenPoint(Vector2.zero);
                var angle=Quaternion.Euler(0,0,Mathf.Atan2(delta.y,delta.x)*Mathf.Rad2Deg);
                var place=offset+(Vector3)a-angle*new Vector3(.3f,stroke*.5f,0);
                GUI.matrix=matrix*Matrix4x4.TRS(place,angle,new Vector3(length+.6f,stroke,1))*
                    Matrix4x4.Translate(-offset);
                GUI.color=color;
                GUI.DrawTexture(new Rect(0,0,1,1),Texture2D.whiteTexture);
            }
            finally {GUI.matrix=matrix;GUI.color=tint;}
        }
        Vector3[] capsulePoints;
        Vector3[] AimCapsule(Vector3 origin,Vector3 ground,AimShape shape)
        {
            // Project short edges along the terrain and reuse the same buffer
            // while aiming. A click at the caster's feet leaves two half circles.
            const int cap=24,edge=8,half=cap+edge;
            var points=capsulePoints??=new Vector3[2*half];
            var axis=Vector3.ClampMagnitude(ground-origin,Mathf.Clamp(shape.range,0,90));
            var end=origin+axis;
            var side=Vector3.Cross(Vector3.up,axis==Vector3.zero?Vector3.right:axis.normalized)*shape.radius;
            for(int i=0;i<cap;i++)
            {
                var offset=Quaternion.AngleAxis(180f*i/cap,Vector3.up)*side;
                points[i]=origin+offset;
                points[half+i]=end-offset;
            }
            for(int i=0;i<edge;i++)
            {
                var step=axis*((float)i/edge);
                points[cap+i]=origin-side+step;
                points[half+cap+i]=end+side-step;
            }
            return points;
        }

        void AimGuide(Rect area,Actor actor,AimShape shape,Vector2 pointer)
        {
            var ray=camera.ViewportPointToRay(new Vector3((pointer.x-area.x)/area.width,1-(pointer.y-area.y)/area.height));
            if(!GroundPoint(ray,out var ground))return;
            ground.y=0;
            var origin=actor.root.transform.position;
            origin.y=0;
            var color=HitBlue;
            if(shape.shape=="capsule")
            {
                var shell=AimCapsule(origin,ground,shape);
                var previous=GroundScreen(area,shell[shell.Length-1].x,shell[shell.Length-1].z);
                foreach(var point in shell)
                {
                    var next=GroundScreen(area,point.x,point.z);
                    Outline(previous,next,color);
                    previous=next;
                }
                return;
            }
            var direction=(ground-origin).normalized;
            if(direction==Vector3.zero)direction=actor.unit.face<0?Vector3.left:Vector3.right;
            float range=Mathf.Clamp(shape.range,0,90);
            var end=origin+Vector3.ClampMagnitude(ground-origin,range);
            if(shape.shape=="rectangle")
            {
                // C# line sweeps have a fixed length and a full collision width.
                var far=origin+direction*range;
                var side=Vector3.Cross(Vector3.up,direction)*shape.radius;
                Outline(area,origin-side,origin+side,color);
                Outline(area,origin+side,far+side,color);
                Outline(area,far+side,far-side,color);
                Outline(area,far-side,origin-side,color);
                Outline(area,origin,far,new Color(color.r,color.g,color.b,.4f));
                return;
            }
            if(shape.shape=="line" || shape.shape=="target"){Outline(area,origin,origin+direction*range,AimBlue);return;}
            bool cone=shape.shape=="cone";
            var center=cone || shape.shape=="self"||shape.shape=="buff"||shape.shape=="selfCircle"?origin:end;
            float radius=cone?range:Mathf.Max(1,shape.radius>0?shape.radius:center==origin?range:2);
            if(shape.shape=="square")
            {
                var x=Vector3.right*radius;
                var z=Vector3.forward*radius;
                Outline(area,center-x-z,center+x-z,color);
                Outline(area,center+x-z,center+x+z,color);
                Outline(area,center+x+z,center-x+z,color);
                Outline(area,center-x+z,center-x-z,color);
                return;
            }
            float angle=shape.angle;
            if(shape.Parameters==null && angle>0 && angle<=Mathf.PI*2)angle*=Mathf.Rad2Deg;
            float arc=cone?Mathf.Clamp(angle==0?75:angle,5,360):360;
            var first=center+Quaternion.AngleAxis(-arc/2,Vector3.up)*direction*radius;
            var last=first;
            for(int i=1;i<=32;i++)
            {
                var next=center+Quaternion.AngleAxis(-arc/2+arc*i/32,Vector3.up)*direction*radius;
                Outline(area,last,next,color);last=next;
            }
            if(cone){Outline(area,origin,first,color);Outline(area,last,origin,color);}
        }
        public void Overlay(Rect area,string team,string self,string selected,bool targetAll,Action<Point,Unit> command,
            AimShape guide=null,bool groundOnly=false,Rect blocked=default,Rect minimap=default,Vector2? touchAim=null,int skillSlot=-1,string summon=null,
            bool touchControls=false,Vector2? attackStick=null,Unit suggestion=null,bool lostTarget=false,
            string wardKindP0=null,Vector2? wardTouchP0=null,Vector2? aimPointer=null,bool previewCalcium=false,AimShape calciumGuide=null)
        {
            touchControls|=Application.isMobilePlatform;
            var e=Event.current;
            if(e.type!=EventType.Repaint)
            {
                if(!touchControls && e.type==EventType.MouseDown && e.button<=1 && area.Contains(e.mousePosition) &&
                    !blocked.Contains(e.mousePosition) && !minimap.Contains(e.mousePosition) &&
                    IssuePoint(area,e.mousePosition,team,targetAll,command,true,groundOnly,e.button==0?self:null,e.button==0?skillSlot:-1,guide))e.Use();
                return;
            }
            if(current!=null)
            {
                if(hasNeutralEffects)DrawNeutralEffects(area,current);
                GUI.color=Color.white;
            }
            var cursor=aimPointer??e.mousePosition;
            bool preview=suggestion!=null || touchAim.HasValue || touchControls && summon!=null || (!touchControls && area.Contains(cursor) &&
                !blocked.Contains(cursor) && !minimap.Contains(cursor));
            IndicatorHint=null;
            skillPrimary=null;
            bool pulse=guide==null && !targetAll && Time.unscaledTime<skillPulseUntil;
            if(wardKindP0!=null && current?.balanceP0==true && actors.TryGetValue(self,out var scout))
                DrawWardAimP0(area,scout.unit,wardKindP0,touchControls?wardTouchP0:preview?e.mousePosition:(Vector2?)null);
            else if(lostTarget)
                IndicatorHint=LostAim;
            else if(previewCalcium && !targetAll && !pulse && !attackStick.HasValue &&
                actors.TryGetValue(self,out var medic) && CalciumState.PreviewArea(medic.unit))
            {
                // R2 casts in place on key down. Display it without synthesizing
                // an input, and never retain the pulse after it was interrupted.
                DrawSkillIndicator(area,medic,2,calciumGuide,default,true,null,false,touchControls,null);
            }
            else if((pulse || (guide!=null || summon!=null) && preview) && actors.TryGetValue(self,out var aimingActor) && aimingActor.unit.alive)
            {
                var pointer=suggestion==null?touchAim??cursor:GroundScreen(area,suggestion.x,suggestion.z);
                if(!DrawSkillIndicator(area,aimingActor,pulse?skillPulseSlot:skillSlot,pulse?skillPulseGuide:guide,pointer,pulse,
                    pulse?pulseSummoner:summon,touchAim.HasValue,touchControls,suggestion) && !pulse && guide!=null)
                {
                    GuideReach(area,aimingActor,guide,pointer);
                    GUI.BeginGroup(area);
                    try { AimGuide(new Rect(Vector2.zero,area.size),aimingActor,guide,pointer-area.position); }
                    finally { GUI.EndGroup(); }
                }
            }
            if(guide==null && summon==null && wardKindP0==null && !pulse && string.IsNullOrEmpty(current?.winner))
            {
                if(attackStick.HasValue)attackRangeUntil=Time.unscaledTime+.2f;
                DrawAttackRange(area,self);
                if(!targetAll && attackStick.HasValue)DrawTouchAttackPointer(area,self,attackStick.Value);
            }
            else attackRangeUntil=0;
            DrawWardsP0(area,team,false,blocked,minimap);
            DrawCombatHud(area,team,self,IndicatorHint==null?selected:null,minimap,blocked);
            DrawWorldPings(area,blocked);
            if(minimap.width>0)DrawMinimap(minimap,team,self);
        }

        // Only inset views (replays and the rules preview) need the margins cleared.
        // The regular full-screen battle already clears its own color and depth.
        void UpdateBackground(Rect display)
        {
            bool inset=display.xMin>0 || display.yMin>0 || display.xMax<1 || display.yMax<1;
            if(background==null)
            {
                if(!inset)return;
                background=new GameObject("Background").AddComponent<Camera>();
                background.transform.SetParent(scene.transform,false);
                background.depth=camera.depth-1;
                background.targetDisplay=camera.targetDisplay;
                background.clearFlags=CameraClearFlags.SolidColor;
                background.backgroundColor=new Color(.055f,.085f,.095f);
                background.cullingMask=0;
                background.allowHDR=false; background.allowMSAA=false;
            }
            if(background.enabled!=inset)background.enabled=inset;
        }

        float coveredBottom;
        public void Viewport(Rect display,float bottomFraction=0)
        {
            coveredBottom=Mathf.Clamp(bottomFraction,0,.5f);
            if(camera.rect!=display)camera.rect=display;
            UpdateBackground(display);
            var color=new Color(.12f,.17f,.16f);
            if(!camera.backgroundColor.Equals(color))camera.backgroundColor=color;
            FrameCamera();
        }

        float Height(float x,float z) => relief==null?0:relief.Height(x,z);

        bool GroundPoint(Ray ray,out Vector3 point)
        {
            if(relief!=null)return relief.Pick(ray,out point);
            bool hit=new Plane(Vector3.up,Vector3.zero).Raycast(ray,out float distance);
            point=ray.GetPoint(distance);
            return hit && (!playerCamera || Mathf.Abs(point.x)<=halfX && Mathf.Abs(point.z)<=halfZ);
        }

        internal Vector2 GroundScreen(Rect area,float x,float z) => ScreenPoint(area,x,0,z);

        Vector2 ScreenPoint(Rect area,float x,float y,float z)
        {
            var p=camera.WorldToViewportPoint(new Vector3(x,Height(x,z)+y,z));
            return new Vector2(area.x+p.x*area.width,area.y+(1-p.y)*area.height);
        }

        // Upload final interpolated positions only for this battle camera.
        readonly Vector4[] heroFeet=new Vector4[10];
        static readonly int heroFeetId=Shader.PropertyToID("_AshHeroFeet");
        static readonly int heroCountId=Shader.PropertyToID("_AshHeroCount");

        void PrepareHeroClearance(Camera source)
        {
            if(source!=camera)return;
            int count=0;
            foreach(var actor in actors.Values)
            {
                var u=actor.unit;
                if(u==null || u.kind!="hero" || !u.alive || !seen.Contains(u.id) ||
                    !actor.root.activeInHierarchy)continue;
                var p=actor.root.transform.position;
                var view=source.WorldToViewportPoint(p);
                if(view.z<=0 || view.x<-.1f || view.x>1.1f || view.y<-.2f || view.y>1.2f)continue;
                heroFeet[count++]=new Vector4(p.x,p.y,p.z,Mathf.Clamp(BodyHeight(actor),3,10));
                if(count==heroFeet.Length)break;
            }
            if(count>0)Shader.SetGlobalVectorArray(heroFeetId,heroFeet);
            Shader.SetGlobalInt(heroCountId,count);
        }

        void ClearHeroClearance(Camera source)
        {
            if(source==camera)Shader.SetGlobalInt(heroCountId,0);
        }

        public void Dispose()
        {
            Camera.onPreRender-=PrepareHeroClearance;
            Camera.onPostRender-=ClearHeroClearance;
            ClearHeroClearance(camera);
            foreach(var a in retiredShields)a.north?.Dispose();
            retiredShields.Clear();
            ReleaseNorthEffects();
            foreach(var a in actors.Values)a.north?.Dispose();
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            trial70=null;
#endif
            ClearCompanions();
            if(deathView){deathView.enabled=false;DestroyOwned(deathView);}
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            ReleaseWebRelief30();
#endif
            DestroyOwned(horizonMaterial);
            DisposeRim();
            DisposeNight();
            DestroyOwned(siteMesh);
            DestroyOwned(siteMaterial);
            DestroyOwned(tideGround);
            DestroyOwned(tideSurface);
            DestroyOwned(tideBuildings);
            DestroyOwned(horizonMesh);
            DestroyOwned(hoverMaterial);
            DestroyOwned(indicatorMaterial);
            DestroyOwned(rangeDial131);
            DisposeCommandFeedback();
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
            DestroyOwned(stunGlyphs);
#endif
            DestroyOwned(pingGlyphs);
            leashPool.Dispose();
            foreach(var boundary in leashShapes)boundary.Dispose();
            foreach(var actor in actors.Values)actor.red?.Dispose();
#if (UNITY_STANDALONE_WIN || UNITY_ANDROID) && !UNITY_EDITOR
            DisposeIdle257();
#endif
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            ReleaseEpics258();
            ReleaseEpicFx258();
#endif
            ResetRed();
            impacts.Dispose();
            DisposeLances();
            skills.Dispose();
            effects.Dispose();
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
            DisposeRedReserve();
#endif
#if UNITY_STANDALONE_WIN
            DisposeSkyCourt();
            ReleaseSpires();
#endif
            DisposeCourt();
            if(hexSummonMaterial!=null)DestroyOwned(hexSummonMaterial);
            DisposeFieldPieces();
            atmosphere?.Dispose();
            if(relief!=null)relief.ReleaseFog();
            if(background!=null)background.enabled=false;
            DestroyOwned(scene); if(ownsFloor)DestroyOwned(floorSprite);
#if UNITY_STANDALONE_WIN
            if(plateChart){plateChart.Release();DestroyOwned(plateChart);}
            DestroyOwned(alignedDuelFloor);
#endif
            DisposeRide125();
            DisposeCalcium();
            DestroyOwned(fogSprite);
            DestroyOwned(minimapSymbols);
            if(contactShadow!=null)
            {
                DestroyOwned(contactShadow.texture);
                DestroyOwned(contactShadow);
            }
            DestroyOwned(coverTextureP0);
            DestroyOwned(fog);
            foreach(var s in sheets.Values)
            {
                if(s?.frames==null)continue;
                foreach(var frame in s.frames)if(frame!=null)DestroyOwned(frame);
                var atlas=s.neutralAtlas;
                if(atlas==null)continue;
                if(--neutralAtlasUsers[atlas]>0)continue;
                neutralAtlasUsers.Remove(atlas);Resources.UnloadAsset(atlas);
            }
            sheets.Clear();actors.Clear();
            foreach(var sprite in buildings.Values)DestroyOwned(sprite);
            if(camera==null)return;
            camera.rect=previousRect;camera.backgroundColor=previousColor;camera.clearFlags=previousClearFlags;
            camera.allowHDR=previousHDR;camera.allowMSAA=previousMSAA;
            camera.transform.SetPositionAndRotation(previousPos,previousRot);
            camera.orthographic=previousOrtho;camera.orthographicSize=previousSize;
        }
    }
}
