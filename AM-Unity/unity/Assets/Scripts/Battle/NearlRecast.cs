using UnityEngine;
using Newtonsoft.Json.Linq;

namespace AshLan
{
    public partial class Unit
    {
        // Remaining server seconds. Legacy rooms omit all three fields.
        public float nearlLock2513,nearlRecast2513,nearlDash2513;
    }

    internal static class SunCharge
    {
        internal const float Reach=10f,Radius=1.7f,Window=5f;
        internal static readonly AimShape Guide=new AimShape{shape="line",range=Reach,radius=Radius,color="#ffd885"};
        internal static bool Active(Unit me)=>me?.hero=="nearl2" && me.alive;
        internal static bool Brace(Unit me)=>Active(me) && me.nearlLock2513>0;
        internal static bool Moving(Unit me)=>Active(me) && me.nearlDash2513>0;
        internal static bool Ready(Unit me)=>Active(me) && me.nearlRecast2513>0 && !Brace(me) && !Moving(me);
        internal static bool Blocked(Unit me,int index)=>(index==0 || index==2) && (Brace(me) || Moving(me));
    }

    public sealed partial class Battlefield
    {
        // Preview only. The authority resolves collisions again while advancing
        // the charge. Never query roster positions or use a hidden actor.
        Unit ChargePreview(Unit me,Vector2 origin,Vector2 dir,ref Vector2 end,float radius=SunCharge.Radius)
        {
            Unit first=null;
            float best=end.magnitude;
            foreach(var a in actors.Values)
            {
                if(!SkillVisible(a))continue;
                var u=a.unit;
                if(u.kind!="hero" || !SkillEnemy(u,me) || u.hexMirror206)continue;
                var offset=SkillPosition(u)-origin;
                float along=Vector2.Dot(offset,dir);
                if(along<0)continue;
                float side=offset.x*dir.y-offset.y*dir.x;
                float span=radius*radius-side*side;
                if(span<0)continue;
                float hit=Mathf.Max(0,along-Mathf.Sqrt(span));
                if(hit>best || hit==best && first!=null)continue;
                // The host also checks the line between first contact and
                // the target. Exclude intervening walls using visible map data.
                var contact=dir*hit;
                int steps=Mathf.CeilToInt((offset-contact).magnitude/.4f);
                bool blocked=false;
                for(int i=1;i<steps;i++)
                    if(!SkillClear(origin+Vector2.Lerp(contact,offset,i/(float)steps)))
                    {blocked=true;break;}
                if(blocked)continue;
                best=hit;
                first=u;
            }
            if(first!=null)end=dir*best;
            return first;
        }
    }

    public sealed partial class LanClient
    {
        // Keep the armed phase stable even if a cooldown reset arrives between
        // pressing and releasing a touch, key or mouse button.
        bool armedCharge;
        NumberCaption chargeWindow2513;
        float chargeHintReach;
        string chargePrompt;

        JToken NearlUltimate(Unit me)=>SkillGuide(ActiveOperator(me),2)?.Parameters?.Mechanism;

        string ChargeHint(Unit me)
        {
            if(SunCharge.Brace(me))return "收枪中    移动可转向    暂不能普攻、施放一技能或突进";
            if(SunCharge.Moving(me))return "骑枪突进中";
            if(!SunCharge.Ready(me))return null;
            float reach=(float?)NearlUltimate(me)?["dashRange"]??SunCharge.Reach;
            if(chargePrompt==null || chargeHintReach!=reach)
            {
                chargeHintReach=reach;
                chargePrompt=$"再次施放大招    骑枪突进    最远 {reach:0.##} 单位    免费    ";
                chargeWindow2513=default;
            }
            return chargeWindow2513.Get(Mathf.CeilToInt(me.nearlRecast2513),chargePrompt," 秒内可施放");
        }

        void DrawChargeBadge(Rect rect,Unit me,int index)
        {
            if(!SunCharge.Active(me))return;
            if(SunCharge.Blocked(me,index))
            {
                Glass(rect,DockInk,TouchInterface?100:3);
                ReturnLabel(rect,SunCharge.Brace(me)?"收枪":"突进");
            }
            else if(index==2 && SunCharge.Ready(me))
            {
                Glass(rect,BattleGold,TouchInterface?100:3,1.5f);
                ReturnLabel(rect,"二段");
                var track=new Rect(rect.x+3,rect.yMax-5,rect.width-6,3);
                Glass(track,DockInk,1);
                float window=(float?)NearlUltimate(me)?["recastWindow"]??SunCharge.Window;
                track.width*=window>0?Mathf.Clamp01(me.nearlRecast2513/window):0;
                Glass(track,BattleGold,1);
            }
        }
    }
}
