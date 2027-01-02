using System.Collections.Generic;
using System;
using System.Collections;
using System.Threading.Tasks;
using System.Linq;
using UnityEngine;
using Newtonsoft.Json.Linq;

namespace AshLan
{
    public sealed partial class LanClient
    {
        float aimTimeNorth;
        static readonly Color NHot=new Color32(255,111,60,255), NGold=new Color32(255,195,101,255),
            NLight=new Color32(240,244,245,255),NGray=new Color32(165,182,192,255),
            NDark=new Color32(14,21,27,255), NLine=new Color32(62,77,88,255);
        readonly Dictionary<int,GUIStyle> northStyles=new Dictionary<int,GUIStyle>();
        void NL(float x,float y,float w,float h,string value,int size,Color color,bool bold=false,TextAnchor align=TextAnchor.MiddleLeft)
        {
            if(Event.current.type!=EventType.Repaint||string.IsNullOrEmpty(value))return;
            // Cache font sizes, never cache complete strings with timers and values.
            int key=size*32+(int)align+(bold?16:0);
            if(!northStyles.TryGetValue(key,out var style))
            {
                style=new GUIStyle {font=interfaceFont,fontSize=size,alignment=align,wordWrap=false,
                    fontStyle=bold?FontStyle.Bold:FontStyle.Normal,clipping=TextClipping.Clip,richText=false};
                northStyles.Add(key,style);
            }
            style.normal.textColor=color;
            GUI.Label(new Rect(x,y,w,h),value,style);
        }
        static readonly AimShape[] polarGuides={
            new AimShape{shape="self",radius=11,color="#FFE09C"},
            new AimShape{shape="line",range=13,radius=2.4f,color="#97ECFF"},
            new AimShape{shape="self",radius=4.5f,color="#FFCC87"},
            new AimShape{shape="line",range=15,radius=2.1f,color="#FF6038"},
            new AimShape{shape="line",range=13,radius=2.4f,color="#97ECFF"},
            new AimShape{shape="line",range=48,radius=NorthAssets.SpearHalfWidth,color="#FF163B"}
        };
        static AimShape NorthGuide(int slot,Unit me,AimShape guide=null)
        {
            slot=Mathf.Clamp(slot,0,2);
            var state=me?.PatriotState;
            bool destroy=state?.destroy==true;
            var legacy=polarGuides[slot+(destroy?3:0)];
            var rules=guide?.Parameters;
            var skill=rules?.Skill;
            if(skill==null)return legacy;
            // Each profile owns its variants. Legacy templates must never
            // carry a local edit into the next match, stance or replay.
            if(!destroy && slot!=1)
            {
                float? radius=slot==0?(float?)skill["radius"]:(float?)skill["order"]?["formationRadius"];
                return rules.Variant(legacy,"self",0,radius??legacy.radius);
            }
            if(slot==2)
            {
                var spear=skill["spear"];
                float power=state.channel=="throw" && state.PreviewTime.HasValue
                    ?state.Power(state.PreviewTime.Value,spear):1;
                return rules.Variant(legacy,"line",NorthState.SpearRange(spear,power),NorthState.SpearRadius(spear));
            }
            var line=slot==0?skill["thrust"]:skill;
            return rules.Variant(legacy,"line",(float?)line?["range"]??legacy.range,
                (float?)line?["width"]*.5f??legacy.radius);
        }
        JToken NorthSkill(Unit me,int slot)=>SkillGuide(ActiveOperator(me),slot)?.Parameters?.Skill;
        float NorthRecastDelay(Unit me)=>(float?)NorthSkill(me,2)?["spear"]?["recastDelay"]??.14f;
        static string NorthLabel(int slot,Unit me)
        {
            bool rage=me?.PatriotState?.destroy==true;
            if(slot==0)return rage?"急行军":"破阵";
            if(slot==1)return rage?"转入行军":"转入毁灭";
            return rage?(me.PatriotState.channel=="throw"?"投出长戟":"毁灭之戟"):"统御号令";
        }
        string NorthTip(int slot,Unit me)
        {
            string label=(slot==2?NorthSpellKey(me):OperatorKeys(me.hero)[slot].ToString())+"   "+NorthLabel(slot,me)+"    ";
            bool rage=me?.PatriotState?.destroy==true;
            var rules=SkillGuide(ActiveOperator(me),slot)?.Parameters;
            var skill=rules?.Skill;
            float Value(JToken row,string key,float fallback)=>(float?)row?[key]??fallback;
            if(slot==0)
            {
                var thrust=skill?["thrust"];
                return label+(rage
                    ?$"直线突刺 {Value(thrust,"range",15):0.##} 单位，戟尖伤害 ×{Value(thrust,"tipMultiplier",1.5f):0.##} "+
                        $"并晕眩 {Value(thrust,"tipStun",.8f):0.##} 秒，近端伤害 ×{Value(thrust,"haftMultiplier",.7f):0.##}"
                    :$"持续 {Value(skill,"duration",5):0.##} 秒，削减半径 {Value(skill,"radius",11):0.##} 单位内敌人护甲"+
                        $"并减速 {Value(skill,"slowRatio",.16f)*100:0.##}%");
            }
            if(slot==1)
            {
                var talents=rules?.Hero?["talents"] as JArray;
                float limit=talents?.Count>1?Value(talents[1],"maxCharges",3):3;
                return label+$"冲锋 {Value(skill,"range",13):0.##} 单位，可穿薄墙，撞击晕眩 {Value(skill,"stun",.65f):0.##} 秒，"+
                    $"补充 {Value(skill,"grantCharges",1)} 次游击（上限 {limit}），抵达后切换姿态并获得护盾";
            }
            var order=skill?["order"];
            if(!rage)return label+$"引导 {Value(order,"windup",.6f):0.##} 秒召集 {Value(order,"guardCount",4)} 名盾卫，"+
                $"获得 {Value(order,"grantCharges",2)} 次游击";
            var spear=skill?["spear"];
            return label+(TouchInterface?"拖动定向蓄力，再拖松手投出，轻点沿原方向投出。":"再按投出，")+
                $"镜头升高，{Value(spear,"chargeDuration",2):0.##} 秒满伤，{Value(spear,"autoRelease",2.5f):0.##} 秒自动投出。"+
                $"射程 {NorthState.SpearRange(spear,0):0.##} 单位至 {NorthState.SpearRange(spear,1):0.##} 单位，宽 {NorthState.SpearRadius(spear)*2:0.##} 单位，"+
                $"贯穿干员后每人递减 {Value(spear,"lossPerHero",.15f)*100:0.##} 个百分点，最低 {Value(spear,"minDamageRatio",.4f)*100:0.##}%，兵线和野怪不递减";
        }
        bool NorthCursor(out Point pt)
        {
            pt=null;
            // Android may synthesize a mouse position from the movement thumb.
            if(TouchInterface || battlefield==null || score||store||tactics||dockMenu)return false;
            var area=DesktopBattleArea(out var cursor);
            if(!WorldInput(area,cursor)||BattleMini(area).Contains(cursor)||!battlefield.TryGroundPoint(area,cursor,out var aim))return false;
            pt=new Point{x=aim.x,z=aim.z};
            return true;
        }
        void NorthFollowCursor()
        {
            var hero=InputCaster();
            var state=hero?.PatriotState;
            // The battlefield also renders an in-progress channel after the
            // player releases the aim button. Keep it on the same revision.
            if(battlefield!=null)
                battlefield.NorthSkills=state==null?null:SkillGuide(ActiveOperator(hero),2)?.Parameters?.Hero?["skills"] as JArray;
            if(state?.channel!="throw")return;
            state.PreviewTime=localView.time;
            if(localView.time<aimTimeNorth ||
               !Application.isFocused || !NorthCursor(out var pt))return;
            Order(new BattleOrder{type="northAim",x=pt.x,z=pt.z});
            aimTimeNorth=localView.time+.049f;
        }
        bool TouchNorthThrow(Rect area,Unit hero,MobileAction action)
        {
            var state=hero.PatriotState;
            bool charging=state.channel=="throw";
            if(mobileTouches.CapturingSkill)
            {
                if(!charging || !mobileTouches.Dragging || CancellingTouch(area) ||
                    localView.time<aimTimeNorth)return true;
                var aim=TouchSpearPoint(hero);
                Order(new BattleOrder{type="northAim",x=aim.x,z=aim.z});
                aimTimeNorth=localView.time+.049f;
                return true;
            }
            if(action==MobileAction.Cancel)return false;
            // A first tap may use the highlighted target. A second tap keeps
            // the charged heading even if a closer target has appeared.
            if(action==MobileAction.None && mobileTouches.QuickTap && !charging && touchSuggestion!=null)
                return false;
            aiming=null;
            if(action!=MobileAction.Cast && !mobileTouches.QuickTap)return true;
            var point=action==MobileAction.Cast?TouchSpearPoint(hero):ThrowHeading(hero);
            if(charging && localView.time<state.begin+NorthRecastDelay(hero))
            {
                if(action==MobileAction.Cast)Order(new BattleOrder{type="northAim",x=point.x,z=point.z});
                return true;
            }
            aimTimeNorth=-1;
            Order(new BattleOrder{type="skill",i=2,slot=2,x=point.x,z=point.z,p=point});
            return true;
        }

        Point TouchSpearPoint(Unit hero)
        {
            // Only heading matters. Do not pick an enemy or clip against the
            // map edge. Charge duration determines the actual range.
            var dir=battlefield.MobileGroundOffset(mobileTouches.AimDelta,1).normalized;
            return new Point{x=hero.x+24*dir.x,z=hero.z+24*dir.y};
        }

        bool NorthAlias(Unit hero)
        {
            if(hero?.hero!="patriot")return false;
            var keys=OperatorKeys(hero.hero);
            return keys[2]=='E' && keys.IndexOf('R')<0;
        }
        string NorthSpellKey(Unit hero)=>NorthAlias(hero)?"R/E":OperatorKeys(hero.hero)[2].ToString();
        // Clicking the icon normally points at the HUD. Start from the last
        // valid heading until the world cursor is visible, not the panel edge.
        Point ThrowHeading(Unit hero)
        {
            var s=hero.PatriotState;
            if(NorthCursor(out var cursor)){
                float x=cursor.x-hero.x,z=cursor.z-hero.z;
                if(x*x+z*z>.04f)return cursor;
            }
            float dx=s.dx,dz=s.dz;
            if(dx*dx+dz*dz<.01f)dx=dz=hero.team=="A"?.7071f:-.7071f;
            return new Point{x=hero.x+24*dx,z=hero.z+24*dz};
        }
        bool StartNorthThrow()
        {
            var hero=InputCaster();
            if(hero?.PatriotState?.destroy!=true)return false;
            var aim=ThrowHeading(hero);
            aiming=null;ResetCursorAttack();aimTimeNorth=-1;
            Order(new BattleOrder{type="skill",i=2,slot=2,x=aim.x,z=aim.z,p=aim});
            return true;
        }
        bool ThrowNorthAgain()
        {
            var me=InputCaster();var n=me?.PatriotState;
            if(n?.channel!="throw")return false;
            aiming=null;
            if(localView.time<n.begin+NorthRecastDelay(me))return true;
            var pt=ThrowHeading(me);
            Order(new BattleOrder{type="skill",i=2,slot=2,x=pt.x,z=pt.z,p=pt});return true;
        }
        void DrawNorthState(float x,float y,Unit me)
        {
            var s=me?.PatriotState;
            if(s==null||!me.alive||Event.current.type!=EventType.Repaint || dockMenu || score || store || tactics)return;
            var ink=s.destroy?NHot:NGold;
            var rect=new Rect(x,y-21,163,20);
            DeployFill(rect,new Color32(10,17,22,239));DeployFill(new Rect(x,y-21,2,20),ink);
            NL(x+6,y-21,41,20,s.destroy?"毁灭":"行军",10,ink,true);
            var rules=SkillGuide(ActiveOperator(me),2)?.Parameters;
            var talents=rules?.Hero?["talents"] as JArray;
            int maxStacks=talents?.Count>0?(int?)talents[0]["maxStacks"]??8:8;
            NL(x+39,y-21,54,20,"层数 "+s.stacks+"/"+maxStacks,9,NLight,false);
            NL(x+93,y-21,69,20,s.charges>0?"游击 ×"+s.charges:"游击 "+Mathf.Max(0,Mathf.CeilToInt(s.ready-localView.time))+"s",10,s.charges>0?NGold:NGray,true);
            if(s.guards>0){
                DeployFill(new Rect(x,y-39,163,17),new Color32(9,19,25,225));
                NL(x+6,y-39,157,17,"盾卫 "+s.guards+"   减伤 "+Mathf.RoundToInt(s.reduction*100*s.guards)+"%   "+Mathf.CeilToInt(s.orderEnd-localView.time)+"s",9,NLight);
            }
            if(s.channel=="throw"||s.channel=="order")
            {
                bool javelin=s.channel=="throw";
                var spear=rules?.Skill?["spear"];
                float windup=(float?)rules?.Skill?["order"]?["windup"]??.6f;
                float pct=javelin?s.Power(localView.time,spear):windup>0?Mathf.Clamp01((localView.time-s.begin)/windup):1;
                string range=NorthState.SpearRange(spear,pct).ToString("0.##")+" 单位";
                string draw=javelin && pct>=.999f
                    ? "已蓄满  射程 "+range+"  "+s.Remaining(localView.time,spear).ToString("0.0")+" 秒后自动投出"
                    : "毁灭之戟  "+Mathf.RoundToInt(pct*100)+"%  射程 "+range+(TouchInterface?"    再拖调整，松手投出":"     再按 "+NorthSpellKey(me)+" 投出");
                float sx=x+194;
                DeployFill(new Rect(sx,y-43,280,25),new Color32(10,17,22,242));
                DeployFill(new Rect(sx,y-21,280*pct,3),javelin?new Color32(255,41,67,255):ink);
                NL(sx+8,y-44,265,23,javelin?draw:"统御号令    正在召集盾卫",11,ink,true,TextAnchor.MiddleCenter);
            }
        }
    }
}
