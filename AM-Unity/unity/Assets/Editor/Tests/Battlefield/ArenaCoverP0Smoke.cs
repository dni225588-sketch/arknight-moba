using System;
using System.Reflection;
using AshLan;
using UnityEditor.SceneManagement;
using UnityEngine;

// Batch editor only. The mask and path checks also work without a GPU.
public static class ArenaCoverP0Smoke
{
    const string Arena=MapData.TideId;
    const BindingFlags Hidden=BindingFlags.NonPublic|BindingFlags.Instance;

    static void Check(bool ok,string message)
    {
        if(!ok)throw new InvalidOperationException("ARENA_COVER_P0 "+message);
    }

    public static void Run()
    {
        Check(Application.isBatchMode,"requires an isolated batch editor");
        // Test the shared shader/outline decision without requiring a GPU.
        {
            var ring=typeof(Battlefield).GetMethod("BuildingRingState78",
                BindingFlags.Static|BindingFlags.NonPublic);
            Check(ring!=null,"missing tower warning probe");
            var viewer=new Unit{id="local",team="A",kind="hero",alive=true,hp=1000,x=29};
            var source=new Unit{id="towerE5",team="E",kind="tower",alive=true,hp=3750,range=20};
            var slowShot=new WorldEffect{id="slow",kind="homing",owner=source.id,
                team=source.team,to=viewer.id,launchAt=10.5f};
            var newerShot=new WorldEffect{id="new",kind="homing",owner=source.id,
                team=source.team,to=viewer.id,launchAt=11.875f};
            var sample=new Snapshot{balanceP0=true,time=12,units=new[]{source,viewer},
                events=new[]{new CombatEvent{id=1,type="attack",from=source.id,to=viewer.id,time=11.96f}},
                flyingProjectiles195=new[]{slowShot}};
            bool ProbeRing(out Color tint,out float age)
            {
                var args=new object[]{sample,source,viewer,false,false,Vector3.zero,default(Color),0f};
                bool shown=(bool)ring.Invoke(null,args);
                tint=(Color)args[6];
                age=(float)args[7];
                return shown;
            }
            Check(ProbeRing(out var shotColor,out var shotAge) && shotColor.a>.99f &&
                Mathf.Approximately(shotAge,1.5f),"out-of-range slowed shot lost its warning");
            sample.flyingProjectiles195=new[]{newerShot,null,slowShot};
            Check(ProbeRing(out _,out shotAge) && Mathf.Approximately(shotAge,.125f),
                "overlapping shots should use the latest launch");
            newerShot.to="teammate";
            Check(ProbeRing(out _,out shotAge) && Mathf.Approximately(shotAge,1.5f),
                "retargeting should not cancel an earlier shot");
            sample.flyingProjectiles195=new[]{newerShot};
            Check(ProbeRing(out var plainColor,out shotAge) && shotAge<0 && plainColor.a<.5f,
                "a cleared shot or a teammate's shot kept the personal warning");
            sample.flyingProjectiles195=null;
            viewer.x=18;
            Check(ProbeRing(out plainColor,out shotAge) && shotAge<0 && plainColor.a<.9f,
                "the launch event alone kept the warning after impact");
            viewer.x=35;
            sample.flyingProjectiles195=new[]{slowShot};
            Check(ProbeRing(out _,out shotAge) && shotAge>=0,"live shot culled by distance");
            sample.balanceP0=false;
            Check(!ProbeRing(out _,out shotAge) && shotAge<0,"legacy frame inherited P0 warning");
            sample.balanceP0=true;
            source.alive=false;
            Check(!ProbeRing(out _,out _),"dead tower retained a warning");
            source.alive=true;
            viewer.alive=false;
            Check(!ProbeRing(out _,out _),"dead viewer retained a warning");
            viewer.alive=true;
            source.kind="base";source.id="baseE";source.range=17;
            Check(!ProbeRing(out _,out _),"warning followed the wrong building");
            slowShot.owner=source.id;
            Check(ProbeRing(out _,out shotAge) && shotAge>=0,"missing core warning");
            sample.time=10;
            Check(!ProbeRing(out _,out _),"replay seek showed a future shot");
            Debug.Log("P0_BUILDING_WARNING_PASS");
        }
        EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
        using var match=new EmbeddedMatch();
        var map=match.Begin(new MatchOptions {map=Arena});
        var frame=match.Step(0);
        Check(frame.balanceP0,"missing P0 flag on the opening frame");
        var classic=match.Begin(new MatchOptions {map=Arena,training=true});
        Check(!match.Step(0).balanceP0,"training inherited ordinary match rules");

        // Match the LAN start/reconnect serialization and loading path.
        var replica=JsonUtility.FromJson<Config>(JsonUtility.ToJson(new Config{map=map})).map;
        Check(replica.brushes.Length==39 && replica.walls23.Length==93,"deployed geometry counts");
        var camera=new GameObject("Arena cover test").AddComponent<Camera>();
        camera.enabled=false;
        Texture2D mask=null;
        try
        {
            using var field=new Battlefield(camera,replica,Texture2D.whiteTexture);
            var type=typeof(Battlefield);
            var legal=(Func<Vector2,bool>)Delegate.CreateDelegate(typeof(Func<Vector2,bool>),
                field,type.GetMethod("SkillClear",Hidden));
            var covers=(Func<Brush,double,double,bool>)Delegate.CreateDelegate(typeof(Func<Brush,double,double,bool>),
                field,type.GetMethod("InsidePlayableBrush",Hidden));
            var towers=Array.FindAll(frame.units,u=>u.kind=="tower");
            Check(towers.Length==22,"tower projection");
            void Show(float time,Unit[] units,bool active=true) =>
                field.Sync(new Snapshot{time=time,balanceP0=active,units=units},"A","observer");
            Show(0,towers);
            mask=(Texture2D)type.GetField("coverTextureP0",Hidden).GetValue(field);
            Check(mask && mask.width==1024 && mask.height==1024,"cover mask");
            var ground=(Material)type.GetField("tideGround",Hidden).GetValue(field);
            Check(ground && ground.GetTexture("_CoverMapP0")==mask && ground.GetFloat("_CoverP0")==1 &&
                ground.GetTexture("_Vision")!=null,"terrain mask and fog must coexist");
            int shifted=0;
            foreach(var b in replica.brushes)
            {
                Check(legal(new Vector2(b.x,b.z)) && covers(b,b.x,b.z),"inaccessible "+b.id);
                var old=Array.Find(classic.brushes,u=>u.id==b.id);
                if(old.x==b.x && old.z==b.z)continue;
                shifted++;
                Check(!legal(new Vector2(old.x,old.z)) && !covers(b,old.x,old.z),"blocked anchor "+b.id);
            }
            Check(shifted==0,"wrong anchor count");
            var colors=mask.GetRawTextureData<Color32>();
            int green=0,stone=0;
            for(int i=0;i<colors.Length;i++)
            {
                var c=colors[i];
                if(c.a==0)continue;
                var point=new Vector2(((i%1024+.5f)/512-1)*148,((i/1024+.5f)/512-1)*148);
                if(c.g>c.r)green++;else stone++;
                Check(legal(point)==(c.g>c.r),"overlay disagrees with the skill footprint at "+point);
            }
            Check(green>8000 && green>stone,"empty or incomplete mask");

            // Tide has no masonry joints. Check every live hull instead,
            // then rewind past the destruction to verify that it closes.
            var removed=Array.ConvertAll(towers,t=>JsonUtility.FromJson<Unit>(JsonUtility.ToJson(t)));
            void CheckTowers(bool passable)
            {
                foreach(var t in towers)
                    Check(legal(new Vector2(t.x,t.z))==passable,"tower footprint "+t.id+" open="+passable);
            }
            CheckTowers(false);
            foreach(var t in removed){t.alive=false;t.hp=0;}
            Show(10,removed);
            CheckTowers(true);
            Show(0,towers);
            CheckTowers(false);
            Show(0,towers,false);
            Check(ground.GetFloat("_CoverP0")==0,"legacy replay retained the overlay");
            if(SystemInfo.graphicsDeviceType!=UnityEngine.Rendering.GraphicsDeviceType.Null)
            {
                var anchor=replica.brushes[0];
                Color32[] Frame(bool enabled)
                {
                    Show(0,towers,enabled);
                    field.AnimateOperators(0f);
                    camera.aspect=16f/9;
                    camera.orthographicSize=15;
                    camera.farClipPlane=1200;
                    camera.transform.position=new Vector3(anchor.x,0,anchor.z)-camera.transform.forward*340;
                    return Pixels(camera,enabled?"arena-cover":"arena-base");
                }
                var original=Frame(false);
                var active=Frame(true);
                int changed=0;
                for(int i=0;i<active.Length;i++)
                    if(Math.Abs(original[i].g-active[i].g)>3 || Math.Abs(original[i].r-active[i].r)>3)changed++;
                Check(changed>400,"cover binding did not change the rendered terrain");
                Debug.Log($"ARENA_COVER_RENDER_PASS pixels={changed}");
            }
            Debug.Log($"ARENA_COVER_P0_PASS anchors={shifted} grass={green} stone={stone} towers=22");
        }
        finally { UnityEngine.Object.DestroyImmediate(camera.gameObject); }
        Check(!mask,"leaked cover texture");
    }

    static Color32[] Pixels(Camera camera,string name)
    {
        const int width=960,height=540;
        var old=RenderTexture.active;
        var target=RenderTexture.GetTemporary(width,height,24,RenderTextureFormat.ARGB32);
        var image=new Texture2D(width,height,TextureFormat.RGB24,false);
        try
        {
            camera.targetTexture=target;
            camera.Render();
            RenderTexture.active=target;
            image.ReadPixels(new Rect(0,0,width,height),0,0,false);
            var output=Environment.GetEnvironmentVariable("ASH_P0_FRAME_DIR");
            if(!string.IsNullOrEmpty(output))
                System.IO.File.WriteAllBytes(System.IO.Path.Combine(output,name+".png"),image.EncodeToPNG());
            return image.GetPixels32();
        }
        finally
        {
            camera.targetTexture=null;
            RenderTexture.active=old;
            RenderTexture.ReleaseTemporary(target);
            UnityEngine.Object.DestroyImmediate(image);
        }
    }
}
