using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using AshLan;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

// Run in batch mode. Opening a new scene per map also clears inactive actors.
public static class NeutralSmoke
{
    [Serializable] sealed class Clip { public string name; public float duration; public int sourceRow; }
    [Serializable] sealed class Sheet { public string sourceId; public int rows,columns,cellSize; public float span; public Clip[] clips; }
    static readonly Dictionary<string,string> Sources=new Dictionary<string,string>
    {
        {"wolf","enemy_1000_gopro"}, {"raptor","enemy_1007_slime"}, {"golem","enemy_1016_diaman"},
        {"gromp","enemy_1007_slime_3"}, {"red","enemy_2002_bearmi"}, {"blue","enemy_2034_sythef"},
        {"duck163","enemy_2001_duckmi"}, {"bossIshar","enemy_2039_syskad"}, {"bossSui","enemy_1526_sfsui"},
        {"bossSami","enemy_2054_smdeer"}, {"dragonelectric","enemy_1563_fthlgj_electric"},
        {"dragonfire","enemy_1563_fthlgj_fire"}, {"dragonwater","enemy_1563_fthlgj_water"},
        {"dragonice","enemy_1563_fthlgj_ice"}, {"dragonearth","enemy_1563_fthlgj_earth"}
    };

    static void Check(bool ok,string message) { if(!ok) throw new InvalidDataException(message); }

    public static void Run()
    {
        if(!Application.isBatchMode)throw new InvalidOperationException("NeutralSmoke.Run opens fresh scenes; use batch mode");
        var sheets=Sources.ToDictionary(k=>k.Key,k=>VerifySheet(k.Key,k.Value));
        using(var match=new EmbeddedMatch())
        foreach(var map in new[]{"prts-duel149h","ash-tide-11","sanctuary-forest-185"})
        {
            EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
            var data=match.Begin(new MatchOptions {map=map,training=true});
            match.Step(1);
            var waiting=JsonUtility.FromJson<Snapshot>(match.TeamView(""));
            var units=waiting.units.Where(IsEncounter).ToArray();
            if(map=="prts-duel149h"){Check(units.Length==0,"Duel contains a jungle encounter");continue;}
            Check(units.Length==16 && units.All(u=>u.neutral163 && !u.alive && u.spawnVersion163>0),map+" waiting encounters");
            var camera=new GameObject("Neutral test camera").AddComponent<Camera>();
            var battle=new Battlefield(camera,data,Texture2D.whiteTexture);
            battle.Sync(waiting,"A","local");
            foreach(var u in units)
            {
                var actor=GameObject.Find(u.id)?.GetComponent<SpriteRenderer>();
                Check(!actor || !actor.enabled || !actor.sprite,"Unspawned neutral already visible "+u.id);
            }

            var live=Activate(match);
            var liveUnits=live.units.Where(IsEncounter).ToArray();
            Check(liveUnits.Length==16 && liveUnits.All(u=>u.alive && u.hp>0),map+" activated encounters");
            var keys=new HashSet<string>();
            battle.Sync(live,"A","local");
            foreach(var u in liveUnits)
            {
                string key=string.IsNullOrEmpty(u.role)?u.camp:u.role;
                keys.Add(key);
                Check(sheets.ContainsKey(key),"Unmapped neutral "+u.id+" "+key);
                Visible(u,key);
                if(u.epic163=="dragon")Check(key=="dragon"+u.element163,map+" dragon identity");
                if(u.epic163=="baron")Check(key==u.baron163,map+" baron identity");
                if(u.kind=="crab")Check(key=="duck163",map+" river duck");
            }
            Check(keys.Count==9 && new[]{"red","blue","wolf","raptor","gromp","golem","duck163"}.All(keys.Contains),map+" jungle role coverage");
            if(map=="sanctuary-forest-185")VerifyTransitions(battle,live,sheets);
        }
        Debug.Log("NEUTRAL_SMOKE_PASS maps=3 sheets=15 variants=8");
    }

    static bool IsEncounter(Unit u) => u.team=="N" && (u.kind=="camp" || u.kind=="crab");

    internal static Snapshot Activate(EmbeddedMatch match)
    {
        Check(match.Order("{\"type\":\"training176\",\"action\":\"respawnJungle\"}"),"Training jungle refresh rejected");
        match.Step(2);
        var view=JsonUtility.FromJson<Snapshot>(match.TeamView(""));
        foreach(var type in new[]{"dragon","baron"})
            Check(view.units.Count(u=>u.epic163==type && u.alive && u.hp>0 && u.spawnVersion163>1)==1,"Missing refreshed "+type);
        return view;
    }

    internal static SpriteRenderer Visible(Unit u,string key)
    {
        var art=GameObject.Find(u.id)?.GetComponent<SpriteRenderer>();
        Check(art && art.enabled && art.sprite && art.sprite.texture==Resources.Load<Texture2D>("Neutrals/"+key),
            u.id+" has no visible original "+key+" sprite");
        return art;
    }

    static Sheet VerifySheet(string key,string source)
    {
        var path="Neutrals/"+key;
        var json=Resources.Load<TextAsset>(path);
        var tex=Resources.Load<Texture2D>(path);
        Check(json && tex,"Missing neutral resources "+key);
        var s=JsonUtility.FromJson<Sheet>(json.text);
        Check(s.sourceId==source && s.span>0 && s.rows>0 && s.columns>1 && s.cellSize>0 &&
            s.clips?.Length==8 && tex.width*s.rows==tex.height*s.columns,"Invalid atlas "+key);
        Check(s.clips.All(c=>c!=null && c.duration>0 && !string.IsNullOrEmpty(c.name) && c.sourceRow>=0 && c.sourceRow<s.rows),
            "Invalid source clips "+key);
        // Inspect actual source alpha; an assigned but transparent frame renders no creature.
        var raw=new Texture2D(2,2,TextureFormat.RGBA32,false);
        try
        {
            Check(raw.LoadImage(File.ReadAllBytes(AssetDatabase.GetAssetPath(tex))),"Decode "+key);
            Check(raw.width==s.columns*s.cellSize && raw.height==s.rows*s.cellSize,"Source atlas dimensions "+key);
            var pixels=raw.GetPixels32();
            foreach(int row in s.clips.Select(c=>c.sourceRow).Distinct())
            {
                int originY=(s.rows-1-row)*s.cellSize;
                bool visible=false;
                for(int y=originY+1;y<originY+s.cellSize && !visible;y+=3)
                for(int x=1;x<raw.width;x+=3)
                    if(pixels[y*raw.width+x].a>48){visible=true;break;}
                Check(visible,"Transparent atlas row "+key+" "+row);
            }
        }
        finally { UnityEngine.Object.DestroyImmediate(raw); }
        return s;
    }

    // Replay an authoritative snapshot with deterministic alternate respawn rolls.
    // The real pit id stays constant while the original monster, actions and atlas change.
    static void VerifyTransitions(Battlefield battle,Snapshot live,Dictionary<string,Sheet> sheets)
    {
        string id=live.units.First(u=>u.epic163=="dragon").id;
        string original=JsonUtility.ToJson(live);
        float t=live.time+1;
        int version=10;
        Snapshot sample=null;
        Unit u=null;
        void Frame(string role,bool alive,string action,float time,NeutralCast170 cast=null)
        {
            sample=JsonUtility.FromJson<Snapshot>(original);
            sample.time=time;
            sample.events=Array.Empty<CombatEvent>();
            u=sample.units.First(x=>x.id==id);
            bool dragon=role.StartsWith("dragon",StringComparison.Ordinal);
            u.epic163=dragon?"dragon":"baron";
            u.element163=dragon?role.Substring(6):null;
            u.baron163=dragon?null:role;
            u.role=role;u.spawnVersion163=version;u.alive=alive;u.hp=alive?u.maxHp:0;
            u.anim=action;u.nativeCast170=cast;
            battle.Sync(sample,"A","local");
        }

        foreach(var role in new[]{"dragonfire","bossSui","dragonice","bossIshar","dragonwater","dragonelectric","dragonearth","bossSami"})
        {
            version++;
            Frame(role,true,"idle",t++);
            Row(Visible(u,role),sheets[role],0);
            if(role=="dragonfire")
            {
                Frame(role,true,"move",t++);
                Row(Visible(u,role),sheets[role],1);
                Frame(role,true,"attack",t++);
                Row(Visible(u,role),sheets[role],2);
            }
        }

        const string sami="bossSami";
        var sheet=sheets[sami];
        var hero=sample.units.Single(x=>x.id=="local");
        hero.x=u.x;hero.z=u.z+5;
        battle.Sync(sample,"A","local");
        Check(Visible(u,sami).color.a<.7f,"Boss obscures the local operator");
        hero.z=u.z-5;
        battle.Sync(sample,"A","local");
        Check(Visible(u,sami).color.a>.99f,"Unobstructed boss remained translucent");
        var cast=new NeutralCast170 {seq=1,role=sami,action="skill",animation="Skill_02",started=t,end=t+sheet.clips[3].duration,duration=sheet.clips[3].duration};
        Frame(sami,true,"skill",t+.05f,cast);
        var first=Visible(u,sami).sprite;
        Row(Visible(u,sami),sheet,3);
        battle.AnimateOperators(t+.19f);
        Check(Visible(u,sami).sprite!=first,"Boss sprite did not animate between authoritative snapshots");
        Frame(sami,true,"skill",t+sheet.clips[3].duration*.55f,cast);
        var art=Visible(u,sami);
        Row(art,sheet,3);
        Check(art.sprite!=first,"Boss skill frame remained stationary");
        t=cast.end+1;
        Frame(sami,false,"die",t);
        art=Visible(u,sami);
        Row(art,sheet,6);
        Frame(sami,false,"die",t+sheet.clips[6].duration+.5f);
        Check(!art.gameObject.activeInHierarchy || !art.enabled || !art.sprite,"Defeated boss still visible");
        version++;
        Frame(sami,true,"idle",t+sheet.clips[6].duration+1);
        Row(Visible(u,sami),sheet,0);
    }

    static void Row(SpriteRenderer art,Sheet sheet,int logical)
    {
        var sprite=art.sprite;
        int physical=sheet.rows-1-Mathf.RoundToInt(sprite.rect.y/sprite.rect.height);
        Check(physical==sheet.clips[logical].sourceRow,
            sprite.texture.name+" expected "+sheet.clips[logical].name+" in row "+sheet.clips[logical].sourceRow+", got "+physical);
    }
}
