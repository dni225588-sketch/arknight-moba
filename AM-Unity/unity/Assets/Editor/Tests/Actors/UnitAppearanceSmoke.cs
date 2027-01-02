using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using AshLan;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

public static class UnitAppearanceSmoke
{
    static void Check(bool ok,string context)
    {
        if(!ok)throw new InvalidDataException(context);
    }

    static SpriteRenderer Visible(Unit u)
    {
        var go=GameObject.Find(u.id);
        var image=go==null?null:go.GetComponent<SpriteRenderer>();
        Check(go && image && image.enabled && image.sprite && image.sprite.texture && image.sprite.rect.width>0,
            "Missing visible artwork for "+u.id+" "+u.kind+"/"+u.hero+"/"+u.role);
        Check(!go.TryGetComponent<CapsuleCollider>(out _),"Placeholder capsule on "+u.id);
        return image;
    }

    static Unit Make(string id,string kind,string role=null,string team="A",string hero=null)
    {
        return new Unit{id=id,kind=kind,hero=hero,role=role,team=team,alive=true,anim="idle",maxHp=100,hp=100,face=1};
    }

    static int Row(SpriteRenderer image)=>Row(image.sprite);

    static int Row(Sprite s)
    {
        return Mathf.RoundToInt(s.texture.height/s.rect.height)-1-Mathf.RoundToInt(s.rect.y/s.rect.height);
    }

    public static void Run()
    {
        if(!Application.isBatchMode)throw new InvalidOperationException("Use a disposable batch project.");
        EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
        var camera=new GameObject("Appearance test camera").AddComponent<Camera>();
        using(var match=new EmbeddedMatch())
        {
            var map=match.Begin(new MatchOptions{map="ash-tide-11",hero="chen"});
            using(var battle=new Battlefield(camera,map,Texture2D.whiteTexture))
            {
                Snapshot wave=null;
                for(int step=0;step<24;step++)
                {
                    match.Step(40);
                    wave=JsonUtility.FromJson<Snapshot>(match.TeamView(""));
                    if(wave.units.Any(u=>u.kind=="minion" && u.team=="E"))break;
                }
                var live=wave.units.Where(u=>u.alive && (u.kind=="hero" || u.kind=="minion")).ToArray();
                Check(live.Any(u=>u.kind=="minion" && u.team=="A") && live.Any(u=>u.kind=="minion" && u.team=="E"),
                    "Authority did not provide troops from both teams");
                var prepare=typeof(Battlefield).GetMethod("PrepareUnitArt",
                    System.Reflection.BindingFlags.Instance|System.Reflection.BindingFlags.NonPublic);
                foreach(var key in new[]{"meleeA","meleeE","rangedA","rangedE","siegeA","siegeE","inesSentry"})
                    prepare.Invoke(battle,new object[]{"Units/"+key});
                Check(!live.Any(u=>GameObject.Find(u.id)!=null),"Preloading art created a unit before the first snapshot");
                battle.Sync(wave,"A","local");
                foreach(var u in live)
                {
                    var image=Visible(u);
                    if(u.kind=="minion" && (u.role=="melee" || u.role=="ranged" || u.role=="siege"))
                        Check(image.sprite.texture==Resources.Load<Texture2D>("Units/"+u.role+u.team),"Wrong live troop "+u.id);
                }
                VerifyRoles(battle,match.Catalog.heroes);
                VerifyOperatorSizes(battle,match.Catalog.heroes,camera);
            }
        }
        UnityEngine.Object.DestroyImmediate(camera.gameObject);
        Debug.Log("UNIT_APPEARANCE_SMOKE_PASS authoritative wave, six troop skins, motion, death, fog, roster and special units");
    }

    static void VerifyOperatorSizes(Battlefield battle,ContentEntry[] roster,Camera camera)
    {
        var heroes=roster.Select(h=>h.id).Concat(new[]{"theresis","duke234","amiya"})
            .Select(id=>Make("size-"+id,"hero",hero:id)).ToArray();
        var view=new Snapshot{time=120,units=heroes,events=Array.Empty<CombatEvent>()};
        battle.ResetPresentation();
        var sizes=new Dictionary<string,(float fraction,OperatorAuthoring.Motion[] clips)>();
        void Verify(Unit unit,string art,int row)
        {
            if(art=="duke234" || art=="patriot")
            {
                // The two bosses draw a deforming mesh with independent rigs.
                var root=GameObject.Find(unit.id);
                var renderer=root?root.GetComponentInChildren<MeshRenderer>():null;
                var mesh=renderer?renderer.GetComponent<MeshFilter>()?.sharedMesh:null;
                Check(renderer && renderer.enabled && renderer.sharedMaterial && mesh && mesh.vertexCount>0,
                    "Missing "+art+" mesh in pose "+row);
                var up=camera.transform.up;
                var heights=mesh.vertices.Select(v=>Vector3.Dot(up,renderer.transform.TransformPoint(v))).ToArray();
                float span=heights.Max()-heights.Min();
                if(art=="patriot")
                {
                    // The full rig includes the tall halberd and the shield edge.
                    Check(span>7.65f && span<8.75f,"Patriot projected height "+span+" in pose "+row);
                    Debug.Log("NORTH_POSE_PASS "+row+" "+span);
                    return;
                }
#if UNITY_STANDALONE_WIN
                Check(span>6.2f && span<6.9f,"Duke mesh height "+span);
#else
                Check(Mathf.Abs(span-OperatorArt.BodyHeight)<.45f,"Duke mesh height "+span);
#endif
                return;
            }
            var image=Visible(unit);
            var sprite=image.sprite;
            Check(Row(image)==row && sprite.texture==Resources.Load<Texture2D>("Actors/"+art),"Wrong pose for "+art);
            if(!sizes.TryGetValue(art,out var size))
            {
                float fraction=OperatorAuthoring.BodyFraction(art,out var clips);
                sizes.Add(art,size=(fraction,clips));
                foreach(var frame in AssetDatabase.LoadAllAssetsAtPath(AssetDatabase.GetAssetPath(sprite)).OfType<Sprite>())
                {
                    var clip=clips[Row(frame)];
                    var pivot=Vector2.Scale(frame.rect.size,new Vector2(clip.pivotX,clip.pivotY));
                    Check(Vector2.Distance(frame.pivot,pivot)<.01f,"Wrong foot pivot "+art+"/"+frame.name);
                }
            }
            float cell=image.transform.lossyScale.y*sprite.rect.height/sprite.pixelsPerUnit;
            float height=cell*size.fraction/size.clips[row].scale;
            Check(Mathf.Abs(height-OperatorArt.BodyHeight)<.01f,$"{art} row {row} normalized height {height}");
            Check(Mathf.Abs(image.transform.Find("Foot shadow").lossyScale.x-1)<.001f,"Scaled shadow for "+art);
        }
        foreach(var (pose,row) in new[]{("idle",0),("move",1),("attack",2),("idle",0)})
        {
            foreach(var unit in heroes)unit.anim=pose;
            view.time+=.1f;battle.Sync(view,"A","");
            foreach(var unit in heroes)Verify(unit,unit.hero,row);
        }
        var amiya=heroes.Single(u=>u.hero=="amiya");
        foreach(var form in new[]{"guard","medic","caster"})
        {
            amiya.amiya1512=new AmiyaState{form=form};
            view.time+=.1f;battle.Sync(view,"A","");
            Verify(amiya,form=="guard"?"amiyaGuard":form=="medic"?"amiyaMedic":"amiya",0);
        }
        // Catch an accidental return to full-silhouette bounds (Bagpipe's flag).
        Check(sizes["bagpipe"].fraction<.61f && sizes["saria"].fraction>.85f,"Prop or margin counted as body");
        Debug.Log("OPERATOR_SIZE_PASS sheets="+sizes.Count+" idle, move, attack, forms, pivots and shadows");
        VerifyWalkingAttacks(battle,heroes);
    }

    static void VerifyWalkingAttacks(Battlefield battle,Unit[] heroes)
    {
        // The Duke and Patriot use meshes. Kal'tsit's heal has its own release event.
        var units=heroes.Where(u=>u.hero!="patriot" && u.hero!="duke234" && u.hero!="kaltsit").ToList();
        foreach(var form in new[]{"guard","medic"})
        {
            var u=Make("swing-"+form,"hero",hero:"amiya");
            u.amiya1512=new AmiyaState{form=form};
            units.Add(u);
        }
        var view=new Snapshot{time=130,units=units.ToArray(),events=Array.Empty<CombatEvent>()};
        foreach(var u in units)
        {
            u.anim="attack";u.attackDuration153=.81f;
            u.attack188=new AttackMotion188{id=1,phase="recovery",startedAt=129.9f,launchAt=130,endAt=130.9f};
        }
        battle.Sync(view,"A","");
        var releases=units.Select(u=>Visible(u).sprite).ToArray();
        battle.AnimateOperators(130.02f);
        for(int i=0;i<units.Count;i++)
        {
            var image=Visible(units[i]);
            Check(Row(releases[i])==2 && Row(image)==2 && image.sprite!=releases[i],
                "Strike did not advance before walking for "+units[i].id);
        }
        foreach(var u in units){u.anim="move";u.x+=.25f;}
        view.time=130.025f;battle.Sync(view,"A","");
        foreach(var u in units)Check(Row(Visible(u))==1,"First step still drawing attack for "+u.id);
        foreach(var u in units)u.anim="idle";
        view.time=130.05f;battle.Sync(view,"A","");
        foreach(var u in units)Check(Row(Visible(u))==0,"Stopped step replayed old attack for "+u.id);
        Debug.Log("OPERATOR_WALK_ATTACK_PASS sheets="+units.Count);
    }

    static void VerifyRoles(Battlefield battle,ContentEntry[] roster)
    {
        var units=new List<Unit>();
        foreach(var entry in roster)units.Add(Make("test-hero-"+entry.id,"hero",hero:entry.id));
        foreach(var team in new[]{"A","E"})
            foreach(var role in new[]{"melee","ranged","siege"})units.Add(Make("test-"+role+team,"minion",role,team));
        foreach(var role in new[]{"costSpsbr","costSpsbrR","costUrchin","costBig","costLamb","costVagrant","costStar",
                    "costStone","costCleaner","costHarvester","bossIshar","bossSui","bossSami"})
            units.Add(Make("test-"+role,"minion",role));
        var black=Make("test-black","chess167");black.color167="black";units.Add(black);
        var white=Make("test-white","chess167");white.color167="white";units.Add(white);
        units.Add(Make("test-dummy","hero",hero:"trainingDummy176"));
        units.Add(Make("test-clone","theresisClone",hero:"theresis"));
        units.Add(Make("test-sentry","sentry","inesSentry"));units.Add(Make("sun167-test","sentry"));
        units.Add(Make("test-body","construct"));units.Add(Make("test-chest","trialChest"));
        units.Add(Make("test-beacon","support1512"));var drone=Make("test-drone","support1512");drone.support1512="drone";units.Add(drone);
        units.Add(Make("ew195-shadow-test","summon"));units.Add(Make("dusk1517-test","summon"));units.Add(Make("test-star","summon","costStar"));
        var snapshot=new Snapshot{time=100,units=units.ToArray(),events=Array.Empty<CombatEvent>()};
        battle.ResetPresentation();battle.Sync(snapshot,"A","");
        foreach(var u in units)
        {
            // The two-stance rig renders its own skinned mesh, not an actor sheet.
            if(u.hero=="patriot")
            {
                var child=GameObject.Find(u.id)?.GetComponentInChildren<MeshRenderer>();
                Check(child && child.enabled && child.sharedMaterial && child.GetComponent<MeshFilter>()?.sharedMesh?.vertexCount>0,
                    "Missing rendered Wendigo mesh");
            }
            else Visible(u);
        }
        foreach(var u in units.Where(x=>x.hero!="patriot" && x.id.StartsWith("test-hero-",StringComparison.Ordinal)))
            Check(Visible(u).sprite.texture==Resources.Load<Texture2D>("Actors/"+u.hero),"Expected original operator "+u.hero);
        foreach(var u in units.Where(x=>x.kind=="minion" && x.role.StartsWith("cost",StringComparison.Ordinal)))
            Check(Visible(u).sprite.texture==Resources.Load<Texture2D>("Units/"+u.role),"Expected original reinforcement "+u.role);
        Check(Visible(units.First(u=>u.id=="ew195-shadow-test")).sprite.texture==Resources.Load<Texture2D>("Units/wward"),"Original shadow summon");
        Check(Visible(units.First(u=>u.id=="dusk1517-test")).sprite.texture==Resources.Load<Texture2D>("Units/duskSummon1517"),"Original Dusk summon");
        Check(Visible(black).sprite.texture!=Visible(white).sprite.texture || Visible(black).color!=Visible(white).color,"Chess colors collapsed");
        var ordinary=units.Where(x=>x.kind=="minion" && (x.role=="melee" || x.role=="ranged" || x.role=="siege")).ToArray();
        foreach(var u in ordinary)
        {
            Check(Visible(u).sprite.texture==Resources.Load<Texture2D>("Units/"+u.role+u.team),"Wrong troop skin "+u.id);
            Check(Row(Visible(u))==0,"Missing idle pose "+u.id);u.anim="move";u.face=-1;
        }
        snapshot.time+=.2f;battle.Sync(snapshot,"A","");
        foreach(var u in ordinary){Check(Row(Visible(u))==1 && Visible(u).flipX,"Move or facing "+u.id);u.anim="attack";}
        snapshot.time+=.2f;battle.Sync(snapshot,"A","");
        foreach(var u in ordinary)Check(Row(Visible(u))==2,"Attack "+u.id);
        var changed=ordinary[2];changed.team="E";changed.role="ranged";
        snapshot.time+=.1f;battle.Sync(snapshot,"A","");
        Check(Visible(changed).sprite.texture==Resources.Load<Texture2D>("Units/rangedE"),"Stale skin under a reused unit ID");
        var victim=ordinary[0];var concealed=ordinary[1];
        snapshot.time+=.1f;snapshot.units=units.Where(u=>u!=victim && u!=concealed).ToArray();
        snapshot.events=new[]{new CombatEvent{id=1,type="minionDeath",time=snapshot.time,minion=victim.id}};
        battle.Sync(snapshot,"A","");
        Check(Row(Visible(victim))==3,"Confirmed troop death pose");
        Check(!GameObject.Find(concealed.id),"A hidden troop persisted without a death event");
        snapshot.time+=5;battle.Sync(snapshot,"A","");
        Check(!GameObject.Find(victim.id),"Expired troop corpse");
    }
}
