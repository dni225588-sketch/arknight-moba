using System;
using UnityEngine;

namespace AshLan
{
    // Optional snapshot fields allow earlier web matches to omit a layer.
    [Serializable] public sealed class FireWave
    {
        public int index;
        public float born,distance;
    }
    [Serializable] public sealed class FireFront
    {
        public Point origin,dir;
        public float width,length,start,end,impactRadius,speed;
        public int life,columns,columnSlots,index,total;
        public FireWave[] active;
    }
    [Serializable] public sealed class BladeTrace
    {
        public float x,z,ex,ez;
    }
    [Serializable] public sealed class TargetMark
    {
        public string id;
        public int n;
        public float remaining;
    }
    [Serializable] public sealed class TalulahState
    {
        public int extraRank,qCharges;
        public float extraCooldown,qRemaining,wRemaining,wStored,channelRemaining;
        public bool rainActive;
        public FireFront channel,rain;
        public TargetMark[] marks;
    }
    [Serializable] public sealed class KaltsitState
    {
        public string petId,petMode;
        public bool qCanCast,eCanCast;
        public float rebuildRemaining,qRemaining,rRemaining;
    }
    [Serializable] public sealed class SkillShot
    {
        public float x,z,dx,dz;
    }
    [Serializable] public sealed class CompanionState
    {
        public string mode,qPhase,rPhase,targetId;
        public int charges,ammo,ammoCap;
        public float fieldRemaining,channelRemaining,aimRemaining,selectRemaining,rollRemaining,rechargeIn;
        public bool aiming;
        public WorldEffect field;
        public SkillShot[] shots;
        public TargetMark[] marks;
    }
    [Serializable] public sealed class SkadiState
    {
        public int eStage;
        public float qRemaining,eNextIn,eWindowRemaining,channelRemaining;
        public float landingX,landingZ,tideRemaining;
        public int eStages;
        public float eWindow,eRadius,eAngle,rRange,rRadius;

        // Earlier replays contain only the current stage and remaining time.
        internal int StageCount => eStages>0 ? eStages : 3;
        internal float WindowDuration => eStages>0 ? eWindow : 1.5f;
        internal bool CanContinue => eStage>0 && eStage<StageCount && eWindowRemaining>0;
        internal string NextStageLabel => eStage==1 ? "二段" : eStage==2 ? "三段" : $"{eStage+1}段";
    }
    [Serializable] public sealed class DukeState
    {
        public float blood,maxBlood,nextIn,remaining,guardRemaining,guardCd;
        public string possessed,bodyId;
        public int charges;
        public bool controlled,unlocked,spawnFull;
        public int[] bloodCosts,hpCosts;
        public float castRemaining;
        public WorldEffect[] zones;
        public string targetId;
    }
    [Serializable] public sealed class OperatorState250
    {
        public int extraLv,charges,count,slashesReady;
        public float extraCd,chargeCd,activeQ,activeE,activeR,power,powerMax,blind;
        public bool empower,newMoon,concealed,canMigrate;
        public TargetMark[] marks;
        public WorldEffect smoke;
        public BladeTrace[] slashes;
    }
    public partial class Unit
    {
        public TalulahState talulah202;
        public KaltsitState kaltsit201;
        public CompanionState trio209;
        public SkadiState skadi210;
        public SkillStock skillStock;
        public DukeState duke234;
        public OperatorState250 op250;
        public WorldEffect[] smokeAreas250;
        public string mode;
        public bool returning;
        internal bool VisualCompanion=>kind=="drone" || kind=="sandbeast" || kind=="mimic";
    }

    public partial class Snapshot
    {
        // These are already filtered by the authoritative team's vision. They
        // have no health or target in the simulation. Only the renderer uses them.
        public Unit[] trioSummons209;
        internal Unit[] DisplayUnits()
        {
            // The Unity projection already includes the full list in displayTokens254.
            // Only older network packets need the generic actor fallback.
            if(displayTokens254!=null || trioSummons209==null || trioSummons209.Length==0)return units;
            var display=new Unit[units.Length+trioSummons209.Length];
            Array.Copy(units,display,units.Length);
            int i=units.Length;
            foreach(var pet in trioSummons209)
            {
                if(pet==null || !pet.VisualCompanion || string.IsNullOrEmpty(pet.id))continue;
                pet.alive=true;
                pet.anim=pet.returning?"move":"idle";
                display[i++]=pet;
            }
            if(i<display.Length)Array.Resize(ref display,i);
            return display;
        }
    }

    // A lock must refer to a unit in the current team view. Resolve from the
    // same confirmed coordinates for desktop, touch, and the targeting overlay.
    internal static class OperatorTargeting
    {
        public static bool Locked(Unit me,int slot)
        {
            switch(me?.hero)
            {
                case "talulah":case "crownslayer":return slot==3;
                case "lee":return slot==2;
                case "qiubai":return slot==1;
                case "typhon":return slot==2 && me.typhonShotsP0==0;
                case "ray":return slot==2 && me.trio209?.rPhase=="select";
                default:return false;
            }
        }

        internal const float BeastRadius209=6;
        internal static bool Spotted(Snapshot frame,Unit me,Unit target,SkillParameters parameters=null)
        {
            float radius = (float?)parameters?.Hero["skills"]?[0]?["radius"] ??
                (me.AimBeastRadius>0?me.AimBeastRadius:BeastRadius209);
            if(frame?.trioSummons209!=null)foreach(var beast in frame.trioSummons209)
                if(beast!=null && beast.owner==me.id && !beast.returning &&
                    DistanceSquared(beast,target.x,target.z)<=radius*radius+.0001f)return true;
            return false;
        }

        static float DistanceSquared(Unit u,float x,float z)
        {
            float dx=u.x-x,dz=u.z-z;
            return dx*dx+dz*dz;
        }

        internal static bool Rescue(Unit me,Unit target,SkillParameters parameters=null)
        {
            return target!=null && target.id!=me.id && target.alive && target.kind=="hero" &&
                target.team==me.team && !target.trainingDummy176 &&
                (me.hero!="lee" || target.hp<((float?)parameters?.Skill?["targetHealthThreshold"]??.7f)*target.maxHp);
        }

        internal static Unit Find(Snapshot frame,Unit me,float reach,float x,float z,bool heroesOnly,string preferred=null,SkillParameters parameters=null)
        {
            if(frame?.units==null || me==null)return null;
            bool allyCast=me.hero=="lee";
            float snap=me.hero=="typhon"?(float?)parameters?.Skill?["selectionRadius"]??3.2f:
                me.hero=="talulah"?3.5f:
                me.hero=="ray" || me.hero=="lee"?3:3.25f;
            float nearest=snap*snap+.0001f;
            Unit best=null;
            foreach(var u in frame.units)
            {
                if(u==null || u.id==me.id || !u.alive || u.VisualCompanion || u.chess23 || u.protectedObjective ||
                    u.kind=="sentry" || u.kind=="trioMimic")continue;
                float distance=DistanceSquared(u,x,z);
                if(distance>nearest || distance==nearest && best!=null &&
                    (best.id==preferred || u.id!=preferred && string.CompareOrdinal(u.id,best.id)>=0))continue;
                if(u.team==me.team)
                {
                    if(!allyCast && me.hero!="talulah" || !Rescue(me,u,parameters))continue;
                }
                else
                {
                    if(me.hero=="typhon" && (u.kind!="hero" || u.team=="N"))continue;
                    if(allyCast || heroesOnly && u.kind!="hero")continue;
                    if(me.hero!="crownslayer" && (u.kind=="base" || u.kind=="tower" || u.kind=="building"))continue;
                    if(me.hero=="talulah" && u.kind=="construct")continue;
                }
                if(DistanceSquared(u,me.x,me.z)>reach*reach+.0001f && !(me.hero=="ray" && Spotted(frame,me,u,parameters)))continue;
                nearest=distance;
                best=u;
            }
            return best;
        }

        // These commands require a valid point at or inside the cast
        // radius. Other ground skills (e.g. aimed recasts) use raw direction.
        internal static bool Placement(Unit me,int i)
        {
            switch(me?.hero)
            {
                case "kaltsit":return i==0 || i==1 || i==3 && me.kaltsit201?.petMode!="deployed";
                case "wisdel":return i==0 && me.range>0;
                case "lee":case "magallan":return i==1;
                case "ray":return i==0 && (me.trio209==null || me.trio209.qPhase=="deploy");
                default:return false;
            }
        }

        internal static Vector2 PlacementOffset(Vector2 delta,float range)
        {
            // Keep a boundary cast inside the server's float precision after
            // adding the caster coordinates near the map edges.
            return Vector2.ClampMagnitude(delta,Mathf.Max(0,range-.0001f));
        }

        public static string Hint(string id,SkillParameters parameters=null)
        {
            switch(id)
            {
                case "lee":
                    float hp=(float?)parameters?.Skill?["targetHealthThreshold"]??.7f;
                    return $"请选择生命低于 {100*hp:0.##}% 的友方干员";
                case "talulah":return "请选择范围内的友方干员或可见敌人";
                case "typhon":
                    float reach=(float?)parameters?.Skill?["range"]??23;
                    return $"请选择{reach:0.##}单位内可见的敌方干员";
                default:return "请选择范围内的可见敌人";
            }
        }
    }

    public sealed partial class LanClient
    {
        // The simulation keeps R at index 2 and the additional command at 3.
        // Only the display and shortcuts put the extra cast before R.
        static bool FourSkills(string id)=>id=="talulah" || id=="chongyue" || id=="crownslayer";
        internal static bool HasCommand(string id)=>FourSkills(id) || id=="kaltsit";
        static int DisplaySlot(string id,int column)=>FourSkills(id) && column>=2?5-column:column;
        string OperatorKeys(string id)=>FourSkills(id)?(MouseScheme?"QWRE":"Q空RE"):id=="kaltsit"?SkillKeys+"X":SkillKeys;
        static int OperatorRank(Unit me,int i)
        {
            if(me==null || (uint)i>=4)return 0;
            if(i<3)return me.skillLv!=null && i<me.skillLv.Length?me.skillLv[i]:0;
            if(me.hero=="kaltsit")return me.kaltsit201?.rebuildRemaining>0?0:1;
            return me.hero=="talulah"?me.talulah202?.extraRank??0:me.op250?.extraLv??0;
        }

        static readonly AimShape PetPlacement=new AimShape {shape="circle",range=10.5f,radius=1};
        static readonly AimShape PetRecall=new AimShape {shape="self"};
        static bool PetDeployed(Unit me)=>me?.kaltsit201?.petMode=="deployed";
        static readonly AimShape SelfCast=new AimShape {shape="self"};
        float aimedAt;
        bool HoldFlame=>TouchInterface?
            touchChargeRelease || mobileTouches.CapturingSkill && Time.unscaledTime-aimedAt>=.45f :
            Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift);

        static readonly AimShape RaySelect=new AimShape {shape="target",range=14};
        static readonly AimShape RayRoll=new AimShape {shape="dash",range=7};
        static AimShape ContextGuide(Unit me,int i,AimShape guide)
        {
            if(me==null)return null;
            var p=guide?.Parameters;
            if (me.hero=="theresis" && i==1 && me.AimRecast && guide!=null)
                return p?.Variant(guide,"line",guide.range,guide.width*.5f) ?? guide;
            if (me.hero=="mon3tr")
            {
                if (i==1 && me.AimRecall) return SelfCast;
                if (me.skillStock?.meltdown==true && p!=null && i<2)
                {
                    var kit=p.Hero["mechanics170"];
                    if (i==0 && me.AimOverload)
                        return p.Variant(guide,"selfCircle",(float?)kit?["overloadRange"]??guide.range);
                    return p.Variant(guide,i==0?"cone":"line",
                        (float?)kit?[i==0?"biteRange":"dashRange"]??guide.range,guide.radius);
                }
            }
            if(me.hero=="talulah" && i==1 && !(me.talulah202?.wRemaining>0))return SelfCast;
            if(me.hero=="kaltsit" && i==3)return PetDeployed(me)?PetRecall:guide??PetPlacement;
            if(me.hero=="duke234" && i==0 && me.duke234?.controlled==true)return p?.Variant(guide,"self",0,guide.radius)??SelfCast;
            if(me.hero=="exusiai" && i==2 && me.skillStock?.rActive==true)return SelfCast;
            if(me.hero=="logos" && me.logos195?.Active(i)==true)return SelfCast;
            if(me.hero=="viviana" && i==2 && me.viviana196?.rCharge?.serial>0)return SelfCast;
            if(me.hero=="magallan" && i==2 && me.trio209?.mode!="laser")return SelfCast;
            if(me.hero=="ray")
            {
                if(i==0 && (me.trio209?.qPhase=="recall" || me.trio209?.qPhase=="roll"))
                    return p?.Variant(guide,"dash",(float?)p.Skill?["rollDistance"]??RayRoll.range)??RayRoll;
                // With a beast on the field this button orders a bite or
                // recalls a mimic. Neither operation accepts a ground point.
                if(i==1 && me.trio209?.qPhase=="recall")return SelfCast;
                if(i==2)return me.trio209?.rPhase=="select"?p?.Variant(guide,"target",guide.range)??RaySelect:SelfCast;
            }
            if(me.hero=="crownslayer" && i==0 && !(me.op250?.activeQ>0))return SelfCast;
            if(me.hero=="chongyue" && i==3 && !(me.op250?.activeE>0))return SelfCast;
            return null;
        }

        // A deployed Mon3tr can dash back on a second press. This is the
        // same 280 ms window as the source client. Following pets cast at once.
        int pendingPetSkill=-1;
        float petTapUntil;

        static bool PetSkill(Unit me,int i)=>me?.hero=="kaltsit" && (i==0 || i==1);

        void SendPetSkill(Unit me,int index,string mode,float x,float z)
        {
            pendingPetSkill=-1;
            aiming=null;
            ResetCursorAttack();
            suppressLeftFrame=Time.frameCount;
            var point=new Point{x=x,z=z,kaltsitMode=mode};
            Order(new BattleOrder{type="skill",i=index,slot=index,x=x,z=z,p=point});
        }

        void TapPetSkill(Unit me,int index)
        {
            aiming=null;
            ResetCursorAttack();
            suppressLeftFrame=Time.frameCount;
            bool deployed=PetDeployed(me);
            // A different ready slot commits the first tap before opening its own recall window.
            if(pendingPetSkill>=0 && (pendingPetSkill!=index || Time.unscaledTime>petTapUntil))
            {
                if(me.alive && CastCooldown(me,"skill",pendingPetSkill)<=0)
                    SendPetSkill(me,pendingPetSkill,"tap",me.x,me.z);
                else pendingPetSkill=-1;
            }
            if(deployed && (pendingPetSkill!=index || Time.unscaledTime>petTapUntil))
            {
                pendingPetSkill=index;
                petTapUntil=Time.unscaledTime+.28f;
                return;
            }
            SendPetSkill(me,index,deployed?"recall":"tap",me.x,me.z);
        }

        void UpdatePetTap(bool cancel)
        {
            if(pendingPetSkill<0)return;
            var me=InputCaster();
            if(cancel || !PetSkill(me,pendingPetSkill) || !me.alive ||
                !string.IsNullOrEmpty(localView.winner) || CastCooldown(me,"skill",pendingPetSkill)>0)
                pendingPetSkill=-1;
            else if(Time.unscaledTime>petTapUntil)
                SendPetSkill(me,pendingPetSkill,"tap",me.x,me.z);
        }

        bool DesktopPetSkill(int index)
        {
            var me=InputCaster();
            if(!PetSkill(me,index))return false;
            if(!Input.GetKey(KeyCode.LeftShift) && !Input.GetKey(KeyCode.RightShift))
            {
                TapPetSkill(me,index);
                return true;
            }
            pendingPetSkill=-1;
            if(releaseRequested)return false;
            var area=DesktopBattleArea(out var cursor);
            if(battlefield==null || !WorldInput(area,cursor) ||
                !battlefield.TryGroundPoint(area,cursor,out var point))return false;
            SendPetSkill(me,index,"deploy",point.x,point.z);
            return true;
        }

        // Resolve the command before all local, LAN and web transports diverge.
        bool ResolveCommand(Unit me,BattleOrder order)
        {
            if(me==null)return order.i<3;
            pendingPetSkill=-1;
            if(me.hero=="viviana" && order.i==2 && order.p!=null && me.viviana196?.rCharge?.serial>0)
                order.p.release=true;
            if(PetSkill(me,order.i) && order.p!=null)
            {
                // A manual point comes from a drag, including points near the doctor.
                if(string.IsNullOrEmpty(order.p.kaltsitMode))order.p.kaltsitMode="deploy";
                order.p.kaltsitAim201=order.p.kaltsitMode=="deploy";
            }
            if(order.p!=null && OperatorTargeting.Placement(me,order.i) &&
                (!PetSkill(me,order.i) || order.p.kaltsitMode=="deploy"))
            {
                var guide=VisibleSkillGuide(ActiveOperator(me),order.i,me,me.team);
                float range=me.hero=="wisdel"?me.range:guide?.range??0;
                if(range>0)
                {
                    var at=OperatorTargeting.PlacementOffset(new Vector2(order.p.x-me.x,order.p.z-me.z),range);
                    order.x=order.p.x=me.x+at.x;
                    order.z=order.p.z=me.z+at.y;
                    if(PetSkill(me,order.i) && SkillPaths.Companion(localView,me) is Unit pet &&
                        SkillPaths.PetTooFar(pet,new Vector2(order.x,order.z),guide?.Parameters))
                    {
                        cooldownTip="超出 Mon3tr 的冲锋距离";cooldownTipUntil=Time.unscaledTime+1;
                        return false;
                    }
                }
            }
            if(me.hero=="swire2" && order.i==0 && order.p!=null && battlefield!=null)
            {
                var guide=VisibleSkillGuide(ActiveOperator(me),0,me,me.team);
                var patient=battlefield.CoinHeal(me,guide?.range??14,new Vector2(order.p.x,order.p.z),parameters:guide?.Parameters);
                if(patient==null)return RejectCast("请选择范围内受伤的友方干员");
                order.target=order.p.target=patient.id;
                order.x=order.p.x=patient.x;
                order.z=order.p.z=patient.z;
            }
            if(OperatorTargeting.Locked(me,order.i) && order.p!=null)
            {
                var guide=VisibleSkillGuide(ActiveOperator(me),order.i,me,me.team);
                var target=OperatorTargeting.Find(localView,me,guide?.range??0,order.p.x,order.p.z,battlefield?.HeroesOnly==true,order.p.target,guide?.Parameters);
                if(target==null)
                {
                    cooldownTip=OperatorTargeting.Hint(me.hero,guide?.Parameters);cooldownTipUntil=Time.unscaledTime+1;
                    return false;
                }
                order.target=order.p.target=target.id;
                order.x=order.p.x=target.x;
                order.z=order.p.z=target.z;
            }
            if(order.i!=3)return true;
            if(order.p==null)return false;
            if(me.hero=="kaltsit")
            {
                order.type="kaltsitCommand201";
                order.action=PetDeployed(me)?"recall":"deploy";
            }
            else if(me.hero=="talulah")order.type="talulahExtra";
            return true;
        }

        void ReadOperatorKeys(Unit me,bool learn)
        {
            if(FourSkills(me?.hero))
            {
                ReadCastKey(MouseScheme?KeyCode.W:KeyCode.Space,1,learn);
                ReadCastKey(KeyCode.E,3);
                ReadCastKey(KeyCode.R,2,learn);
                if(me.hero=="chongyue" && Input.GetKeyDown(KeyCode.X))TogglePower();
                return;
            }
            ReadCastKey(MouseScheme?KeyCode.W:KeyCode.E,1,learn);
            ReadCastKey(MouseScheme?KeyCode.E:KeyCode.R,2,learn);
            #if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(NorthAlias(me))ReadCastKey(KeyCode.R,2,learn);
#endif
            if(me?.hero=="kaltsit")ReadCastKey(KeyCode.X,3);
        }

        void TogglePower()=>Order(new BattleOrder{type="skill",i=4,slot=4});

        // Reuse the label across UI passes for one snapshot only. A short
        // recast, a replay seek or a new owner can all arrive in one frame.
        (Unit owner,string hero,float time,int petSkill,bool touch,int revision) statusStamp;
        string operatorHint;
        string OperatorStatus(Unit me)
        {
            if(me?.alive!=true || localView==null)
            {
                statusStamp=default;
                return null;
            }
            var key=(me,me.hero,localView.time,pendingPetSkill,TouchInterface,me.AimRevision);
            if(statusStamp==key)return operatorHint;
            statusStamp=key;
            return operatorHint=OperatorStatusText(me);
        }

        string OperatorStatusText(Unit me)
        {
            var pet=me.trio209;
            var op=me.op250;
            var card = ActiveOperator(me);
            var rules = card?.Descriptions?.Rules ?? card?.SkillSource;
            int Charges(int index) => (int?)rules?["skills"]?[index]?["charges"] ?? 2;
            var stock=me.skillStock;
            if(me.hero=="viviana" && me.viviana196?.rCharge is Charge c && c.serial>0)
            {
                if(c.releaseQueued)return $"已确认释放    ·    {Mathf.Max(0,c.min-c.elapsed):0.0} 秒后出手";
                if(c.hold)return $"蓄力 {c.elapsed:0.0} / {c.max:0.#} 秒    ·    再按一次释放";
                return $"快速施放    ·    {Mathf.Max(0,c.min-c.elapsed):0.0} 秒";
            }
            if(me.hero=="chen" && me.chen152?.max>0)
                return $"剑意  {me.chen152.stacks} / {me.chen152.max}    ·    "+(me.chen152.stacks>=me.chen152.max?"赤霄·绝影就绪":"满剑意可施放大招");
            if(me.hero=="logos" && me.logos195 is Logos words)
            {
                if(words.Ractive || words.Eactive)
                    return (words.Ractive?"延异视阈":"提喻")+$"    {(words.Ractive?words.Rremaining:words.Eremaining):0.0} 秒    ·    再按一次关闭";
                if(words.Qactive)return "殁亡持续中    ·    再按一次恢复普攻";
            }
            if(stock!=null)
            {
                switch(me.hero)
                {
                    case "surtr" when stock.eWindow>0:
                        return $"熔核巨影    ·    命中解锁二段    ·    {stock.eWindow:0.0} 秒";
                    case "mlynar" when stock.eWindow>0:
                        return $"再次位移    {stock.eWindow:0.0} 秒"+(stock.edgeTime>0?"    ·    蓄刃就绪":"");
                    case "mlynar" when stock.edgeTime>0:return $"蓄刃    {stock.edgeTime:0.0} 秒    ·    普攻触发";
                    case "dionysus" when stock.nextRound>1:
                        int rounds=(int?)rules?["mechanics1511"]?["qRounds"]??3;
                        return $"暗夜回声    ·    第 {stock.nextRound} / {rounds} 轮"+(stock.nextRound==2?"    ·    首波命中干员可续段":"");
                    case "wang":return $"黑棋  {stock.q}    ·    白棋  {stock.e}"+
                        (stock.qNext>0?$"    ·    黑棋补充 {stock.qNext:0.0} 秒":stock.eNext>0?$"    ·    白棋补充 {stock.eNext:0.0} 秒":"");
                    case "dusk" when stock.edgeTime>0:return $"工笔入化    ·    {stock.edgeTime:0.0} 秒内普攻触发";
                    case "jian" when stock.r>0 && stock.rEnd>localView.time:
                        return $"归于宁静    ·    可追击 {stock.r} 次    ·    剩余 {stock.rEnd-localView.time:0.0} 秒";
                    case "ines":return $"哨兵  {stock.q} / {stock.qMax}    ·    归途  {stock.r} / {stock.rMax}"+
                        (stock.returnReady?"    ·    可返回":"    ·    无可用哨兵");
                    case "wisdel":return stock.rActive?$"爆裂黎明    ·    剩余 {stock.ammo} 发":
                        $"储备弹药  {stock.reserve*.25f:0.##} / {stock.reserveMax*.25f:0.#}    ·    残影充能 {stock.q} / {stock.qMax}";
                    case "mon3tr":
                        float energy=(float?)rules?["mechanics170"]?["energy"]??100;
                        return (stock.meltdown?"熔毁":"医疗")+$"    ·    能量 {stock.energy:0} / {energy:0.#}";
                    case "exusiai" when stock.rActive:return $"使命必达！    ·    {stock.r} / {stock.rMax} 轮    ·    再按 R 收起";
                    case "exusiai" when stock.qWindow>0:return $"强化弹    ·    {stock.q} / {stock.qMax} 发    ·    {stock.qWindow:0.0} 秒";
                }
                if(stock.ammoMax>0)return $"弹药  {stock.ammo} / {stock.ammoMax}";
                if(stock.qNext>0 && stock.q<stock.qMax)return $"充能  {stock.q} / {stock.qMax}    ·    下次补充 {stock.qNext:0.0} 秒";
                if(stock.eNext>0 && stock.e<stock.eMax)return $"充能  {stock.e} / {stock.eMax}    ·    下次补充 {stock.eNext:0.0} 秒";
            }
            switch(me.hero)
            {
                case "swire2" when me.swire158?.max>0:
                    var coins=me.swire158;
                    return $"金币  {coins.coins} / {coins.max}"+(coins.coins<coins.max?
                        $"    ·    下枚 {Mathf.Max(0,coins.interval-coins.progress):0.0} 秒":"");
                case "cqbw" when me.cqbw1514?.qRecharge>0:
                    int cap=(int?)rules?["mechanics1514"]?["q"]?["maxCharges"]??2;
                    return $"红桃K    {me.cqbw1514.qCharges} / {cap}    ·    补充 {me.cqbw1514.qRecharge:0.0} 秒";
                case "talulah" when me.talulah202!=null:
                    var t=me.talulah202;
                    if(t.channelRemaining>0)return $"火雨引导    {t.channelRemaining:0.0} 秒";
                    if(t.wRemaining>0)return $"蓄焰    {t.wStored:0}    ·    {t.wRemaining:0.0} 秒内再次施放反击";
                    if(t.rainActive && t.rain!=null)return $"火雨    第 {t.rain.index} / {t.rain.total} 波";
                    if(t.qCharges>0)return "烈焰双斩    剩余 "+t.qCharges+" 次"+(t.qRemaining>0?$"    ·    {t.qRemaining:0.0} 秒":"");
                    break;
                case "kaltsit" when me.kaltsit201!=null:
                    var k=me.kaltsit201;
                    if(k.rebuildRemaining>0)return $"Mon3tr    重构中    {k.rebuildRemaining:0.0} 秒";
                    if(pendingPetSkill>=0)return "Mon3tr    再按一次该技能可冲回";
                    return "Mon3tr  "+(PetDeployed(me)?"驻守":"跟随")+(TouchInterface?"    拖动技能部署":"    Shift + 技能部署    X 调遣")+"    ·    点击受伤友方治疗";
                case "ray" when pet!=null:
                    int ammoLimit = (int?)rules?["talents"]?[0]?["ammoCap"] ?? 10;
                    if(pet.aiming && pet.aimRemaining>0)return $"弹药  {pet.ammo} / {ammoLimit}    ·    瞄准 {pet.aimRemaining:0.0} 秒";
                    if(pet.rPhase=="select" && pet.selectRemaining>0)return $"再次施放锁定目标    ·    剩余 {pet.selectRemaining:0.0} 秒";
                    string phase=pet.rPhase=="select"?"再次施放选择目标":pet.aiming?"瞄准中":
                        pet.qPhase=="roll"?"可翻滚":pet.qPhase=="recall"?"可召回沙地兽":pet.qPhase=="return"?"沙地兽返回中":"可部署沙地兽";
                    return $"弹药  {pet.ammo} / {ammoLimit}    ·    {phase}";
                case "magallan" when pet!=null:
                    string mode=pet.mode=="laser"?"激光":pet.mode=="armed"?"武装":"冰霜";
                    return "无人机  "+mode+"    ·    库存  "+pet.charges+(pet.rechargeIn>0?$"    ·    补充 {pet.rechargeIn:0.0} 秒":"")+
                        (TouchInterface?"":"    ·    Q 切换模式");
                case "lee" when pet?.channelRemaining>0:return $"贵客盈门    引导 {pet.channelRemaining:0.0} 秒";
                case "lee" when pet?.fieldRemaining>0:return $"贵客盈门    领域剩余 {pet.fieldRemaining:0.0} 秒";
                case "skadi" when me.skadi210?.channelRemaining>0:return $"跃击中    {me.skadi210.channelRemaining:0.0} 秒";
                case "skadi" when me.skadi210?.tideRemaining>0 && me.skadi210.eWindowRemaining<=0:return $"涌潮姿态    {me.skadi210.tideRemaining:0.0} 秒";
                case "qiubai" when op?.slashes?.Length>0:
                    int slashLimit = (int?)rules?["skills"]?[1]?["maxSlashes"] ?? 5;
                    return $"剑痕    {op.slashes.Length} / {slashLimit}    ·    穿过无标记目标收刀";
                case "skadi" when me.skadi210?.eWindowRemaining>0:
                    return $"跃浪击    {me.skadi210.eStage} 段    ·    连招窗口 {me.skadi210.eWindowRemaining:0.0} 秒";
                case "duke234" when me.duke234!=null:
                    var d=me.duke234;
                    return $"血液  {d.blood:0} / {d.maxBlood:0}    ·    血涌  {d.charges} / {Charges(1)}"+(d.unlocked?"    ·    可施放沉沦之殁":"");
                case "hellagur" when op!=null:
                    return $"弦月  {op.charges} / {Charges(1)}    ·    满月  {op.slashesReady} 段";
                case "chongyue" when op!=null:
                    return $"冲盈  {op.charges} / {Charges(0)}    ·    蓄势  {op.power:0} / {op.powerMax:0}    ·    "+(TouchInterface?"战术":"X")+" 强化"+(op.empower?"开":"关");
                case "crownslayer" when op?.activeR>0:
                    return $"烟幕    {op.activeR:0.0} 秒    ·    再次施放"+(op.canMigrate?"移至脚下":"引爆");
                case "crownslayer" when op?.activeQ>0:return $"烟尘蔽目    {op.activeQ:0.0} 秒内可再次施放";
            }
            return me.duke234?.remaining>0?$"附身    剩余 {me.duke234.remaining:0.0} 秒":null;
        }

        bool DrawOperatorTactics(Unit me,Rect area)
        {
            if(me.hero=="amiya" && me.amiya1512!=null){DrawAmiyaControls(me,area);return true;}
            var button=new Rect(area.x,area.yMax-35,area.width,35);
            if(me.hero=="kaltsit")
            {
                var help=TouchInterface?"拖动指挥冲锋，驻守时双击冲回。":"Shift + 技能指挥冲锋，X 部署或召回。";
                BattleLabel(new Rect(area.x,area.y,area.width,area.height-36),
                    "前两个技能点按原地施放。"+help,battleSmall,LayoutInk);
                if(BattleButton(button,PetDeployed(me)?"召回 Mon3tr":"部署 Mon3tr"))
                { tactics=false; BattleHotkey("skill",3); }
                return true;
            }
            if(me.hero=="chongyue" && me.op250!=null)
            {
                if(BattleButton(button,TouchInterface?"强化技能":"强化技能   X",me.op250.empower))TogglePower();
                return true;
            }
            if(me.hero=="logos" && me.logos195?.canEvolve!=null)
            {
                var skills=me.logos195.canEvolve;
                int count=Mathf.Min(SkillKeys.Length,skills.Length);
                float step=(area.width+5)/Mathf.Max(1,count);
                bool any=false;
                for(int i=0;i<count;i++)
                {
                    if(!skills[i])continue;
                    any=true;
                    if(BattleButton(new Rect(area.x+i*step,button.y,step-5,button.height),"进化 "+SkillKeys[i]))
                        Order(new BattleOrder{type="evolveLogos195",i=i});
                }
                return any;
            }
            if(me.hero=="exusiai")
            {
                BattleLabel(area,"新约信标　开启 R 时自动缩短 1 名阵亡队友的复活时间。期间新阵亡的队友同享，每人一次。",battleSmall,LayoutInk);
                return true;
            }
            if(me.viviana196?.rCharge?.serial>0)
            {
                if(BattleButton(button,"释放蓄力 R")){tactics=false;Aim("releaseR",2);}
                return true;
            }
            return false;
        }
    }
}
