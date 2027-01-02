#if UNITY_STANDALONE_WIN || UNITY_ANDROID
using UnityEngine;

namespace AshLan
{
#if !UNITY_EDITOR
    // The team view already publishes warnings even if either end is in fog.
    // Carry the existing public countdown through the compact PC view.
    // Never send transforms or read private actors, battle events or replays.
    internal static class NearlProjection258
    {
        internal const string Source=@";(function nearLight258(){
 const current=ashLocalView;
 ashLocalView=function(view,side){
   const row=current(view,side);
   if(!row.winner && (side==='A'||side==='E') && Array.isArray(view.warnings167) &&
       row.roster?.some(u=>u?.hero==='nearl2')){
      // An empty list means interrupted/completed. Omission remains the
      // legacy event-only format. Copy only the team's published ID pair and timer.
      row.warnings167=[];
      for(const w of view.warnings167){
         if(battle?.[ashContact87] && w.owner!=='local' && w.target!=='local')continue;
         row.warnings167.push({owner:w.owner,target:w.target,remaining:w.remaining});
      }
   }
   return row;
 };
})();";
    }

#endif

    [System.Serializable] public sealed class NearlWarning258
    {
        public string owner,target;
        public float remaining;
    }
    public partial class Snapshot
    {
        public NearlWarning258[] warnings167;
    }

#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
    public sealed partial class LanClient
    {
        enum NearlPhase258 { None, Waiting, Incoming, Cancelled, Arrived }
        struct NearlNotice258
        {
            public NearlPhase258 phase;
            public string portrait,title,detail,other;
            public float end,duration;
            public bool Active(float now)=>phase!=NearlPhase258.None && end>now;
        }
        NearlNotice258 nearlSelf258,nearlThreat258;
        int nearlEvent258;
        Snapshot nearlFrame258;

        void ResetNearl258()
        {
            nearlSelf258=nearlThreat258=default;
            nearlFrame258=null;
            nearlEvent258=nearlCount258=0;
            nearlFocus258=-1;
        }

        Unit NearlSeat258(string seat)
        {
            if(!string.IsNullOrEmpty(seat) && localView?.roster!=null)
                foreach(var u in localView.roster)if(u?.id==seat)return u;
            return null;
        }

        void NearlStart258(Unit caster,Unit target,bool incoming,float end,float duration)
        {
            if(caster?.hero!="nearl2" || target==null || caster.team==target.team ||
               !(end>localView.time) || float.IsInfinity(end))return;
            ref var note=ref (incoming?ref nearlThreat258:ref nearlSelf258);
            var phase=incoming?NearlPhase258.Incoming:NearlPhase258.Waiting;
            var other=incoming?caster:target;
            if(note.phase==phase && note.other==other.id)
            {
                note.end=end;
                return;
            }
            note=new NearlNotice258{
                phase=phase,other=other.id,portrait=other.hero,end=end,duration=duration,
                title=incoming?"耀骑士临光已锁定你":"已锁定 · "+ScoreOperatorName(target.hero),
                detail=incoming?"即将抵达你身边":
                    $"落地半径 {(float?)NearlUltimate(caster)?["landingRadius"]??6.5f:0.##} 单位 · 受击中断，可移动和施法"
            };
        }

        void NearlEnd258(Unit target,bool arrived,string reason,float at,float duration)
        {
            string title;
            if(arrived)title="已抵达 · "+ScoreOperatorName(target.hero);
            else switch(reason)
            {
                case "受到攻击":title="传送中断 · 受到攻击";break;
                case "目标阵亡":case "目标不可选中":case "没有合法落点":case "自身阵亡":
                    title="传送取消 · "+reason;break;
                default:title="传送已取消";break;
            }
            nearlSelf258=new NearlNotice258{
                phase=arrived?NearlPhase258.Arrived:NearlPhase258.Cancelled,
                other=target.id,portrait=target.hero,title=title,
                detail=arrived?"落地震击 · 获得护盾，普攻附加真伤":"逐夜烁光进入冷却",
                end=at+1.65f,duration=duration
            };
        }

        // Observe confirmed state only. A click can be rejected by the authority.
        // Events are repeated for roughly a second. The two directions can coexist.
        void ObserveNearl258()
        {
            var v=localView;
            if(!PcBattle53 || playingReplay!=null || nativeRoom?.Reconnecting==true ||
                v?.roster==null || !string.IsNullOrEmpty(v.winner))
            {
                if(nearlFrame258!=null)ResetNearl258();
                return;
            }
            if(ReferenceEquals(nearlFrame258,v))return;
            if(nearlFrame258!=null && v.time<nearlFrame258.time)ResetNearl258();
            nearlFrame258=v;
            string self=LocalId;
            if(v.events!=null)foreach(var e in v.events)
            {
                if(e==null || e.id<=nearlEvent258 || e.type!="operator167" || e.slot!=2 ||
                    e.hero!="nearl2" || (e.from!=self && e.to!=self))continue;
                var caster=NearlSeat258(e.from);var target=NearlSeat258(e.to);
                if(caster?.hero!="nearl2" || target==null || target.team==caster.team)continue;
                nearlEvent258=e.id;
                if(e.action=="rWarning")
                {
                    float duration=e.duration>0?e.duration:NearlWarningDuration(caster);
                    NearlStart258(caster,target,e.to==self,e.time+duration,duration);
                }
                else if(e.action=="rCancel" || e.action=="rArrival")
                {
                    if(e.from==self)NearlEnd258(target,e.action=="rArrival",e.reason,e.time,e.duration);
                    if(e.to==self && nearlThreat258.other==e.from)nearlThreat258=default;
                }
            }
            bool own=false,incoming=false;
            if(v.warnings167!=null)foreach(var w in v.warnings167)
            {
                if(w==null || !(w.remaining>0) || (w.owner!=self && w.target!=self))continue;
                bool threat=w.target==self;
                if(threat)incoming=true;else own=true;
                var caster=NearlSeat258(w.owner);
                NearlStart258(caster,NearlSeat258(w.target),threat,
                    v.time+w.remaining,Mathf.Max(NearlWarningDuration(caster),w.remaining));
            }
            // A hidden endpoint can filter rCancel out of the ordinary event list.
            // Empty authoritative warnings end the warning immediately. Old compact
            // hosts lacking this field continue to use the original event expiry.
            bool clocks=v.warnings167!=null;
            if(nearlThreat258.phase==NearlPhase258.Incoming &&
               ((clocks && !incoming) || NearlSeat258(self)?.alive!=true ||
                NearlSeat258(nearlThreat258.other)?.alive!=true))nearlThreat258=default;
            if(nearlSelf258.phase!=NearlPhase258.Waiting || own)return;
            var foe=NearlSeat258(nearlSelf258.other);
            if(foe==null){nearlSelf258=default;return;}
            var local=InputCaster();
            if(SunCharge.Blocked(local,2) || SunCharge.Ready(local))
                NearlEnd258(foe,true,null,v.time,10);
            else if(!foe.alive)NearlEnd258(foe,false,"目标阵亡",v.time,0);
            else if(NearlSeat258(self)?.alive!=true)NearlEnd258(foe,false,"自身阵亡",v.time,0);
            else if(clocks || (InputCaster() is Unit me && me.NearlWait52<=0 && Remaining(me.skillCd,2)>0))
            {
                // With both seats alive the only early interruption is a hit.
                // A filtered event on the landing frame has no reliable reason.
                NearlEnd258(foe,false,nearlSelf258.end>v.time+.05f?"受到攻击":null,v.time,0);
            }
            else if(!nearlSelf258.Active(v.time))nearlSelf258=default;
        }
    }
#endif
}
#endif
