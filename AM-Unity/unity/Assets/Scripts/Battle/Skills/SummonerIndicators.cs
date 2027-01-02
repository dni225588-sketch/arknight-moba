using UnityEngine;

namespace AshLan
{
    public sealed partial class LanClient
    {
        static bool SelfSummoner(string spell)=>spell=="heal" || spell=="barrier" || spell=="ghost";
        string AimedSummoner=>aiming=="summon" && options.summons!=null && (uint)slot<options.summons.Length
            ?options.summons[slot]:null;
    }

    public sealed partial class Battlefield
    {
        // Match.summon applies reach(.9 scale), except for the jungle range.
        internal static SkillFootprint SummonerArea(string spell)
        {
            switch(spell)
            {
                case "flash":return new SkillFootprint{area=SkillArea.Dash,reach=9};
                case "ignite":case "exhaust":return new SkillFootprint{area=SkillArea.Lock,reach=12.6f};
                case "smite":return new SkillFootprint{area=SkillArea.Lock,reach=10.8f};
                case "heal":return new SkillFootprint{area=SkillArea.Aura,reach=12.6f,dual=true};
                case "ghost":case "barrier":return new SkillFootprint{area=SkillArea.Self};
                default:return default;
            }
        }

        internal static string SummonerHelp(string spell)
        {
            float reach=SummonerArea(spell).reach;
            switch(spell)
            {
                case "flash":return $"闪现    最远 {reach:0.##} 单位    选择落点";
                case "ignite":return $"点燃    射程 {reach:0.##} 单位    仅对可见敌方干员造成 230 点真实伤害";
                case "exhaust":return $"虚弱    射程 {reach:0.##} 单位    基础减速 4 秒";
                case "smite":return $"惩戒    射程 {reach:0.##} 单位    仅限可见野怪";
                case "heal":return $"治疗    半径 {reach:0.##} 单位    治疗自己和友方干员";
                case "ghost":return "疾跑    自身加速 6 秒";
                case "barrier":return "屏障    自身护盾 5 秒";
                default:return "";
            }
        }

        // All pointer, touch and smart-cast paths must agree with the match.
        static bool IgniteTarget(Unit unit)=>unit.kind=="hero" && unit.team!="N";

        // Both the preview and the confirmed order use this selection. Smite
        // rejects an explicit invalid target rather than hitting a nearby camp.
        internal Unit SummonerTarget(Unit me,string spell,Vector2 cursor,Unit pointed)
        {
            if(HeroesOnly && pointed==null)return null;
            bool smite=spell=="smite";
            bool standard=current?.balanceP0==true;
            float range=SummonerArea(spell).reach+(smite ? .001f : 0);
            Unit best=null;
            float nearest=float.PositiveInfinity;
            foreach(var a in actors.Values)
            {
                var u=a.unit;
                if(!SkillVisible(a) || u.team==me.team || u.chess23 ||
                    Vector2.Distance(SkillPosition(me),SkillPosition(u))>range)continue;
                if(standard && (u.protectedObjective || spell=="exhaust" && (u.kind=="tower" || u.kind=="base")))continue;
                if((standard || smite) && pointed!=null && pointed.id!=u.id)continue;
                if(smite && (u.team!="N" || u.kind!="camp" && u.kind!="crab"))continue;
                if(HeroesOnly && u.kind!="hero")continue;
                if(spell=="ignite" && !IgniteTarget(u))continue;
                float distance=(SkillPosition(u)-cursor).sqrMagnitude;
                if(distance>=nearest)continue;
                best=u;nearest=distance;
            }
            return best;
        }

        string SummonerHint(string spell,Unit target,Vector2 end,bool blocked,bool capped,int hits)
        {
            if(spell=="flash")
            {
                string state=blocked?"地形修正":capped?"已限距":"选择落点";
                return $"闪现    最远 {SummonerArea(spell).reach:0.##} 单位    位移 {end.magnitude:0.##} 单位    {state}";
            }
            if(spell=="heal")return $"治疗    半径 {SummonerArea(spell).reach:0.##} 单位    范围内 {hits} 人";
            if(spell=="ghost" || spell=="barrier")return SummonerHelp(spell);
            string label=spell=="smite"?"惩戒":spell=="ignite"?"点燃":"虚弱";
            string status=target==null?(spell=="smite"?"请选择范围内的野怪":spell=="ignite"?"范围内无可见敌方干员":"范围内无有效目标"):
                target.kind=="hero"?"已锁定干员":target.team=="N"?"已锁定野怪":"已锁定敌方单位";
            return $"{label}    射程 {SummonerArea(spell).reach:0.##} 单位    {status}";
        }

        // Flash resolves only the destination. It can cross a wall if the
        // other side is clear. Mirror Navigator.resolve on the two 5v5 maps.
        Vector2 FlashDestination(Vector2 p)
        {
            float limit=Mathf.Max(0,extent-3);
            p.x=Mathf.Clamp(p.x,-limit,limit);p.y=Mathf.Clamp(p.y,-limit,limit);
            if(SkillClear(p))return p;
            float best=float.PositiveInfinity;
            Vector2 result=p;
            foreach(var wall in skillWalls)wall.NearestEdge(this,p,ref result,ref best);
            return result;
        }
    }
}
