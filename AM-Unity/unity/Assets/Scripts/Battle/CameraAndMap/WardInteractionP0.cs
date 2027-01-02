using UnityEngine;

namespace AshLan
{
    public sealed partial class LanClient
    {
        const float VisionWidth=147;
        static readonly ShopCatalog.Item yellowWard=new ShopCatalog.Item(new ContentEntry{
            id="arena_3340",name="黄眼",active="ward",desc="侦察 90 秒 · 冷却 90 秒 · 最多 3 枚"});
        static readonly ShopCatalog.Item blueWard=new ShopCatalog.Item(new ContentEntry{
            id="arena_3363",name="远见",active="farWard",desc="远程布眼 60 秒 · 冷却 120 秒 · 9 级解锁"});
        static readonly ShopCatalog.Item scanner=new ShopCatalog.Item(new ContentEntry{
            id="arena_3364",name="扫描",active="sweep",desc="随身探测并压制敌方侦察眼 10 秒 · 冷却 75 秒"});
        static readonly ShopCatalog.Item controlWard=new ShopCatalog.Item(new ContentEntry{
            id="arena_2055",name="真眼",active="controlWard",desc="探测并压制敌方侦察眼 120 秒 · 最多携带 2 枚，场上 1 枚"});

        static ShopCatalog.Item VisionChoice(VisionInventory kit,int button)
        {
            if(button==1 || button==4)return controlWard;
            if(button==2)return kit.trinket==yellowWard.entry.id?scanner:yellowWard;
            if(button==3)return kit.trinket==blueWard.entry.id?scanner:blueWard;
            return kit.trinket==scanner.entry.id?scanner:kit.trinket==blueWard.entry.id?blueWard:yellowWard;
        }

        void PressVision(Unit me,int button)
        {
            var kit=me?.gear30?.vision;
            if(kit==null || localView?.balanceP0!=true || !string.IsNullOrEmpty(localView.winner))return;
            var item=VisionChoice(kit,button);
            if(button<2)
            {
                if(aiming=="item160" && slot==6+button){aiming=null;return;}
                UseShopItem(item,6+button,me);
                return;
            }
            if(!kit.shop){EquipmentNotice30("回泉水后可更换饰品或购买真眼");return;}
            if(item==blueWard && me.level<9){EquipmentNotice30("远见眼需要 9 级");return;}
            if(item==controlWard)
            {
                if(kit.controls>=2){EquipmentNotice30("已携带 2 枚真眼");return;}
                if(me.gold<75){EquipmentNotice30("购买真眼需要 75 源石锭");return;}
            }
            aiming=null;
            Order(new BattleOrder{type="buy",id=item.entry.id});
        }

        static Rect VisionCell(Rect bar,bool shop,int i)
        {
            float h=shop?(bar.height-2)*.5f:bar.height;
            float w=i<2?(bar.width-2)*.5f:(bar.width-4)/3;
            return new Rect(bar.x+(i<2?i:i-2)*(w+2),bar.y+(i<2?0:h+2),w,h);
        }

        void DrawVisionBar(Rect bar,Unit me,bool touch,ref string hint)
        {
            var kit=me?.gear30?.vision;
            if(kit==null || localView?.balanceP0!=true)return;
            for(int i=0;i<(kit.shop?5:2);i++)
            {
                var r=VisionCell(bar,kit.shop,i);
                if(!touch && GUI.Button(r,GUIContent.none,GUIStyle.none))PressVision(me,i);
                if(Event.current.type!=EventType.Repaint)continue;
                var item=VisionChoice(kit,i);
                bool hover=!touch && r.Contains(Event.current.mousePosition);
                bool selected=i<2 && aiming=="item160" && slot==i+6;
                Color ink=item==controlWard || item==scanner?new Color32(255,141,122,255):
                    item==blueWard?DockMint:BattleGold;
                float cd=i==0?kit.trinketCd:i==1?kit.controlCd:0;
                bool locked=cd>0 || i==1 && kit.controls==0 || i==4 && (kit.controls>=2 || me.gold<75) ||
                    item==blueWard && me.level<9;
                Glass(r,DockInk,4);
                Glass(r,selected||hover?Color.white:locked?DockLine:ink,4,1);
                string label=item.entry.name;
                if(i==0 && item==scanner && kit.scan>0)label="扫描 "+Mathf.CeilToInt(kit.scan);
                else if(cd>0)label+= " "+Mathf.CeilToInt(cd);
                else if(i==1)label+=" ×"+kit.controls;
                else if(i==4)label="真眼75";
                else if(i>=2)label=item==blueWard && me.level<9?"远见 9级":"换"+label;
                if(!touch && i<2)label=(i==0?"4  ":"5  ")+label;
                BattleLabel(r,label,dockValue,selected?Color.white:locked?Body:ink);
                if(hover)hint=(i==4?"购买真眼 75 源石锭 · ":i>=2?"免费更换，保留冷却 · ":"")+item.entry.desc+
                    (kit.shop?"":" · 回泉水可换饰品、买真眼");
            }
        }

        static Rect TouchVisionBar(MobileBattleLayout layout)
        {
            float w=174*layout.UnitScale;
            return new Rect(layout.Utility(0).x-w-6,layout.Safe.yMax-57,w,54);
        }

        int ReadVisionTouches(MobileBattleLayout layout,BattleTouch[] samples,int count,Unit me)
        {
            var bar=TouchVisionBar(layout);
            int kept=0;
            for(int k=0;k<count;k++)
            {
                var sample=samples[k];
                if(sample.phase!=TouchPhase.Began || !bar.Contains(sample.point))
                {samples[kept++]=sample;continue;}
                bool shop=me.gear30.vision.shop;
                for(int i=0;i<(shop?5:2);i++)
                    if(VisionCell(bar,shop,i).Contains(sample.point)){PressVision(me,i);break;}
            }
            return kept;
        }

        static bool WardItemP0(string kind)=>kind=="supportWard" || kind=="ward" ||
            kind=="controlWard" || kind=="farWard";

        bool AimingWardP0=>aiming=="item160" && localView?.balanceP0==true &&
            WardItemP0(itemAim30?.active);

        bool TryWardPressP0(Rect area,Vector2 cursor,bool desktop)
        {
            if(aiming!=null || localView?.balanceP0!=true || battlefield==null ||
                battlefield.HeroesOnly || !string.IsNullOrEmpty(localView.winner))return false;
            var me=InputCaster();
            if(me?.alive!=true)return false;
            var ward=battlefield.PickWardP0(area,cursor,me.team,desktop);
            if(ward==null)return false;
            float dx=ward.x-me.x,dz=ward.z-me.z;
            if(dx*dx+dz*dz>me.range*me.range)
            {
                EquipmentNotice30("靠近侦察眼后再攻击");
                return true;
            }
            ResetCursorAttack();
            ResetTouchAttack(true);
            // Send the exact visible id. A vanished ward never retargets an
            // enemy, issues a move, or leaves coordinates in a chase command.
            Order(new BattleOrder{type="wardAttackP0",target=ward.id});
            return true;
        }
    }

    public sealed partial class Battlefield
    {
        static readonly Color WardAllyP0=new Color32(79,237,201,255);
        static readonly Color WardHostileP0=new Color32(255,125,86,255);
        static readonly Color WardInkP0=new Color32(9,24,35,238);

        // The snapshot contains only the owner's wards and detected enemy
        // wards. Never cache a marker past a delta, death or replay seek.
        bool LiveWardP0(WorldEffect w)=>w!=null && w.hp>0 && w.end>current.time &&
            !string.IsNullOrEmpty(w.id) && (w.team=="A" || w.team=="E");

        Vector2 WardPointP0(Rect area,WorldEffect w)=>GroundScreen(area,w.x,w.z)-new Vector2(0,10);

        internal WorldEffect PickWardP0(Rect area,Vector2 pointer,string team,bool desktop)
        {
            if(current?.balanceP0!=true || current.wards160==null)return null;
            float distance=desktop?13*13:22*22;
            WorldEffect best=null;
            foreach(var w in current.wards160)
            {
                if(!LiveWardP0(w) || w.team==team)continue;
                var pt=WardPointP0(area,w);
                float d=(pt-pointer).sqrMagnitude;
                if(area.Contains(pt) && d<distance){best=w;distance=d;}
            }
            return best;
        }

        void DrawWardsP0(Rect area,string team,bool mini,Rect blocked=default,Rect map=default)
        {
            if(current?.balanceP0!=true)return;
            if(!mini && current.units!=null)
                foreach(var u in current.units)
                    if(u.team==team && u.alive && u.gear30?.vision?.scan>0)
                    {
                        BeginIndicator();
                        try
                        {
                            var origin=SkillPosition(u);
                            WardCircle(area,origin,15,new Color32(255,126,87,190));
                            WardCircle(area,origin,15*Mathf.Repeat(current.time,1),new Color32(255,155,97,112));
                        }
                        finally { GL.End(); GL.PopMatrix(); }
                    }
            if(!(current.wards160?.Length>0))return;
            BeginIndicator();
            try
            {
                foreach(var w in current.wards160)
                {
                    if(!LiveWardP0(w))continue;
                    var pt=mini?MapAnchor(area,w.x,w.z):WardPointP0(area,w);
                    if(!area.Contains(pt) || blocked.Contains(pt) || map.Contains(pt))continue;
                    var tint=w.team==team?WardAllyP0:WardHostileP0;
                    float r=mini?3.7f:8;
                    var left=pt-Vector2.right*r;
                    var right=pt+Vector2.right*r;
                    var top=pt-Vector2.up*r*.68f;
                    var bottom=pt+Vector2.up*r*.68f;
                    if(!mini)Edge(bottom,pt+Vector2.up*10,tint,1.5f);
                    var fill=w.kind=="controlWard"?new Color32(212,52,77,255):
                        w.kind=="farWard"?new Color32(50,145,243,255):WardInkP0;
                    Tri(left,top,right,fill);Tri(left,right,bottom,fill);
                    Stroke(left,top,1.6f,tint);Stroke(top,right,1.6f,tint);
                    Stroke(right,bottom,1.6f,tint);Stroke(bottom,left,1.6f,tint);
                    if(mini)continue;
                    Stroke(pt-Vector2.up*1.5f,pt+Vector2.up*1.5f,3,tint);
                    for(int j=0;j<3;j++){
                        var a=pt+new Vector2(-8+6*j,-9);
                        Stroke(a,a+Vector2.right*4,3,j<w.hp?tint:WardInkP0);
                    }
                }
            }
            finally { GL.End(); GL.PopMatrix(); }
        }

        // Same radius cap and nearest walkable wall lip used for flash.
        // A projected point beyond the cast radius must never spend a charge.
        internal bool WardLandingP0(Unit me,string kind,Vector2 point,out Vector2 landing)
        {
            float reach=kind=="farWard"?500:16;
            var start=SkillPosition(me);
            landing=FlashDestination(start+Vector2.ClampMagnitude(point-start,reach));
            return (landing-start).sqrMagnitude<=reach*reach+.0001f && SkillClear(landing);
        }

        void DrawWardAimP0(Rect area,Unit me,string kind,Vector2? pointer)
        {
            if(me?.alive!=true)return;
            var ground=Vector3.zero;
            bool hasPoint=pointer.HasValue && TryGroundPoint(area,pointer.Value,out ground);
            var landing=Vector2.zero;
            bool legal=hasPoint && WardLandingP0(me,kind,new Vector2(ground.x,ground.z),out landing);
            float reach=kind=="farWard"?500:16;
            float sight=kind=="farWard"?9:12;
            IndicatorHint=hasPoint && !legal?"投影落点不可用，重新选择":
                $"布眼距离 {reach:0.##} 单位    视野 {sight:0.##} 单位    "+(hasPoint?"确认落点":"选择落点");
            BeginIndicator();
            try
            {
                if(reach<500)WardCircle(area,SkillPosition(me),reach,new Color32(147,212,255,180));
                if(hasPoint)
                {
                    var tint=legal?WardAllyP0:WardHostileP0;
                    var center=GroundScreen(area,landing.x,landing.y);
                    if(legal)WardCircle(area,landing,sight,tint);
                    Edge(center-new Vector2(6,6),center+new Vector2(6,6),tint);
                    Edge(center-new Vector2(6,-6),center+new Vector2(6,-6),tint);
                }
            }
            finally { GL.End(); GL.PopMatrix(); }
        }

        void WardCircle(Rect area,Vector2 origin,float radius,Color tint)
        {
            var last=GroundScreen(area,origin.x+radius,origin.y);
            for(int i=1;i<=64;i++)
            {
                float a=i*(Mathf.PI/32);
                var next=GroundScreen(area,origin.x+radius*Mathf.Cos(a),origin.y+radius*Mathf.Sin(a));
                if(area.Contains(last) && area.Contains(next))Stroke(last,next,1.5f,tint);
                last=next;
            }
        }
    }
}
