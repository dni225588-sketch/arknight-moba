using System;
using System.Text;
using UnityEngine.Networking;

namespace AshLan
{
    [Serializable] public class Point { public float x, z; public string target,kaltsitMode; public bool release,cancel,hold,kaltsitAim201; }
    [Serializable] public class PathLine
    {
        public string id,kind;
        public Point[] points;
#if UNITY_EDITOR
        [Serializable] public class Blueprint { public Point[] axis; }
        public Blueprint layout185;
#endif
    }
    [Serializable] public class Brush { public string id; public float x,z,rx,rz,a; public Point[] points28; }
    [Serializable] public class MapTheme { public string groundColor, roadColor, riverColor, wallCapColor; }
    [Serializable] public class CampSite { public float x,z; public string kind,epic163; }
    [Serializable] public class MapSite { public float x,z;public bool inner; }
    [Serializable] public class MapData
    {
        public const string TideId=AshRules.RuleCatalog.TideMapId, TideChart="AshTide11/Chart";
        public const string SanctuaryId="sanctuary-forest-185";
        internal static bool FivePlayerMap(string key) => key==TideId || key==SanctuaryId;
        internal static bool SupportsJungle(string key) => FivePlayerMap(key) || key==AshRules.RuleCatalog.LegacyArenaId;
        public const int SanctuaryLayout=4, GrandLayout=5, ReedLayout=6, WideLayout=7, TideLayout=8, OpenLayout=9, GardenLayout=10;
        public bool GardenSanctuary=>id=="sanctuary-forest-185" && unityJungle==GardenLayout;
        public bool OpenSanctuary=>GardenSanctuary || id=="sanctuary-forest-185" && unityJungle==OpenLayout;
        public bool Tideworks=>OpenSanctuary || id=="sanctuary-forest-185" && unityJungle==TideLayout;
        public string DistrictPath=>GardenSanctuary?"Relief/GardenSanctuary":OpenSanctuary?"Relief/OpenSanctuary":Tideworks?"Relief/Tideworks":
            WideMid?"Relief/WideFord":ReedFord?"Relief/ReedFord":"Relief/Sundial";
        public bool WideMid=>Tideworks || id=="sanctuary-forest-185" && unityJungle==WideLayout;
        public bool ReedFord=>WideMid || id=="sanctuary-forest-185" && unityJungle==ReedLayout;
        public bool GrandSanctuary=>ReedFord || id=="sanctuary-forest-185" && unityJungle==GrandLayout;
        public string id;
        public int unityJungle;
        public MapSite allyBase,enemyBase;
        public MapSite[] towersA,towersE;
        public CampSite[] camps,objectives,crabs;
        public float halfX, halfZ, half, laneW;
        public PathLine[] lanes, walls23, surfaces28;
        public string[] sightWalls;
        public Brush[] brushes;
        public MapTheme theme;
    }
    [Serializable] public class Config { public MapData map; }
    [Serializable] public class Seat { public string id, team, name, hero, lane163; public bool ready,theresisTrialUnlocked,dukeTrialUnlocked,bot,confirmed; public string[] summons; }
    [Serializable] public class Room { public string code, phase, host, mapId, mapName; public int teamSize,countdown; public bool bpEnabled, trainingShop, fillAI; public DraftView draft149s; public Seat[] players; }
    [Serializable] public class TeamSwitch { public bool A,E; }
    [Serializable] public class TrainingControls { public bool ai,minions,jungle; }
    [Serializable] public class TrainingView { public TrainingControls controls; }
    [Serializable] public class TeamCost
    {
        public float A,E,readyA,readyE,nextWaveIn;
        public TeamSwitch aiEnabled159G;
        public HarvesterState harvester171;
        public QueuedReinforcements pending;
    }
    [Serializable] public class QueuedReinforcements { public ReinforcementOrder A,E; }
    [Serializable] public class ReinforcementOrder { public int tier; }
    [Serializable] public class HarvesterState { public Grant A,E; }
    [Serializable] public class Grant { public bool available,affordable; public string grantId; }
    [Serializable] public class LogosField
    {
        public string owner,team;
        public int life;
        public float x,z,dir,rad,arc,expires;
    }
    [Serializable] public class Logos
    {
        public bool[] canEvolve;
        public bool[] evolved;
        public bool Qactive,Eactive,Ractive;
        public string ETarget;
        public float Eremaining,Rremaining;
        public int life;
        public LogosField field;
        public bool Active(int slot)=>slot==0?Qactive:slot==1?Eactive:slot==2 && Ractive;
    }
    [Serializable] public class AttackMotion188 { public string phase,target; public float startedAt,launchAt,endAt; public int id; }
    [Serializable] public class SkillMotionCast { public int slot; public float remaining,duration; }
    [Serializable] public partial class SkillMotionState
    {
        public SkillMotionCast cast;
        public int coins,max,stacks;
        public float progress,interval;
    }
    [Serializable] public partial class Charge { public int serial; }
    [Serializable] public partial class Viviana { public Charge rCharge; }
    [Serializable] public class SariaCharges { public int charges; public float shotLock; public CalciumState fist; }
    [Serializable] public class RecallState { public float t; }
    [Serializable] public class AutoShopState
    {
        public bool inside, blocked, done;
        public string next;
        public float cost, at;
        public string[] bought;
    }
    [Serializable] public class ShieldEquipment { public float magicShield, stasis; }
    [Serializable] public class BeaconTimer53 { public float remaining; }
    [Serializable] public class BeaconState53
    {
        public int charges;
        public float cooldown;
        public BeaconTimer53 pending;
    }
    [Serializable] public partial class Unit
    {
        public BeaconState53 beacon1512;
        public BeaconTimer53 beaconIncoming1512;
        public bool blockBeacon53;
        public float healCd;
        public RecallState recall;
        public AutoShopState autoShop;
        public string id, team, name, hero, kind, anim, role, camp;
        public string epic163,element163,baron163;
        public int spawnVersion163,level163;
        public bool neutral163;
        public float x, z, hp, maxHp, shield, face, speed, range;
        public float attackReachP0, rayMarkedReachP0;
        public int typhonShotsP0;
        public bool typhonFar;
        public float typhonRemaining;
        public ShieldEquipment equipment160;
        public float TotalShield => hp>0 ? Math.Max(0,shield)+Math.Max(0,equipment160?.magicShield ?? 0) : 0;
        // The authority resolves station prerequisites. Old frames omit the
        // field and retain the standalone duel renderer's existing flag.
        public int structureLockP0;
        [UnityEngine.SerializeField, UnityEngine.Serialization.FormerlySerializedAs("protectedObjective")]
        bool duelProtected;
        internal bool protectedObjective
        {
            get => duelProtected || structureLockP0>0;
            set => duelProtected=value;
        }
        public float mp, maxMp, gold;
        public int level, points, passiveLv, kills, deaths,assists,cs;
        public int farmSeat, farmReady;
        public float respawn, attackDuration153, attackMoveUntil153, basicAttackCd199, stun;
        public AttackMotion188 attack188;
        public SkillMotionState chen152,swire158,duo149y;
        public float[] skillCd, sumCd;
        public SariaCharges saria1511;
        public int zlQCharges;
        public int[] skillLv;
        public string[] items,summons;
        public bool autoEquip171;
        public string[] customBuild171;
        public Logos logos195;
        public Viviana viviana196;
        public bool alive,inner;
    }
    [Serializable] public partial class CombatEvent { public float originX,originZ,flight40; public bool empowered,teleport; public bool northSwing,northRage,northStrong; public bool critical1517,critical160; public string damageType160; public string type,from,to,hero,kind,action,phase,m3FxStage149i,reason; public float n,time,x,z,dirX,dirZ,radius,aoeRadius; public int id,slot,life,index,audioSlot,attack188Id,stacks; public float attackDuration153; public bool final,silent; public string[] hitTargets; }
    public partial class CombatEvent
    {
        // slot/audioSlot select art and audio. The signed settlement slot is
        // meaningful only when hitKindP0 is present, including on replays.
        public string hitKindP0;
        public int settlementSlotP0;
        public bool BasicContactP0 => string.IsNullOrEmpty(hitKindP0)
            ? audioSlot<0 || attackLaunched188 : hitKindP0=="basic" || hitKindP0=="empowered";
    }
    [Serializable] public class TrialResult { public string winner,source,baseId,playerId; }
    [Serializable] public class TrialState { public string invalidated; public TrialResult completion; }
    [Serializable] public class WorldEffect
    {
        public float x,z,ox,oz,tx,tz,r,radius,detectR,start,end,launchAt;
        public int slot,i,hp;
        public string id,team,owner,hero,kind,to;
        public int[] sightRadii;
    }
    // Private, transient confirmation. No target, damage, count or position of a victim.
    [Serializable] public sealed class BrushHit
    {
        public int seq,slot;
        public string kind;
        public float time,x,z,dx,dz;
        public bool area,located;
    }
    [Serializable] public sealed class HunterField
    {
        public float x,z,end;
        public bool mark;
    }
    [Serializable] public partial class Snapshot
    {
        public HunterField[] typhonFields;
        public BrushHit[] brushHits;
        public bool balanceP0,fieldHints2510;
        public Unit[] units,roster; public TrainingView training176; public CombatEvent[] events; public float time; public string winner;
        public TrialState theresisTrial;
        public string trialMatch29;
        public TrialResult dukeCompletion234;
        public bool dukeCompleted234;
        public TeamCost cost;
        public WorldEffect[] vision,flyingProjectiles195,fields23,wards160;
    }
    [Serializable] public class Packet
    {
        public string id, token, error, reason, unityPacked;
        public bool accepted,orderedMoves;
        public Room room;
        public Snapshot snapshot;
    }
    [Serializable] public class Entry
    {
        public string code, team, hero = "chen", name = "Unity", mapId = "prts-duel149h";
        public bool bpEnabled,fillAI,theresisTrialUnlocked,dukeTrialUnlocked;
        public string[] summons;
    }
    [Serializable] public class Move { public string type = "moveTo"; public float x, z; }
    [Serializable] public class Attack { public string type = "attack", target; public Point p; }

    // The server emits one UTF-8 JSON data line per SSE event. Network buffers
    // may split a character or include several events. Only full snapshots requested.
    public sealed class RoomStream : DownloadHandlerScript
    {
        const int MaxLine=4*1024*1024;
        byte[] line = new byte[32768];
        int buffered;
        readonly Action<string> receive;
        public RoomStream(Action<string> receive) : base(new byte[256*1024]) { this.receive = receive; }

        protected override bool ReceiveData(byte[] data, int length)
        {
            // Fast path for an entire SSE line. Copy only partial lines, keeping
            // split UTF-8 characters intact until the newline arrives.
            int start=0;
            while(start<length)
            {
                int end=Array.IndexOf(data,(byte)'\n',start,length-start);
                int count=(end<0?length:end)-start;
                if(count>MaxLine-buffered)return false;
                if(buffered!=0 || end<0)
                {
                    if(buffered+count>line.Length)
                        Array.Resize(ref line,Math.Min(MaxLine,Math.Max(buffered+count,line.Length*2)));
                    Buffer.BlockCopy(data,start,line,buffered,count);
                    buffered+=count;
                    if(end<0)break;
                    Deliver(line,0,buffered);
                    buffered=0;
                }
                else Deliver(data,start,count);
                start=end+1;
            }
            return true;
        }

        void Deliver(byte[] data,int start,int count)
        {
            if(count<=5 || data[start]!='d' || data[start+1]!='a' || data[start+2]!='t'
               || data[start+3]!='a' || data[start+4]!=':')return;
            start+=5;count-=5;
            if(data[start]==' '){start++;count--;}
            if(count>0 && data[start+count-1]=='\r')count--;
            if(count>0)receive(Encoding.UTF8.GetString(data,start,count));
        }
    }
}
