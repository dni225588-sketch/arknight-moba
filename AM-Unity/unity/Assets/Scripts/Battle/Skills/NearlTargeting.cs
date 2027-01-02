#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
using System;
using UnityEngine;

namespace AshLan
{
    public sealed partial class LanClient
    {
        // Order is captured once on open. Re-read each seat by ID on every
        // press: a death, fog transition or roster refresh cannot retarget it.
        readonly string[] nearlSeats258=new string[5];
        int nearlCount258,nearlFocus258=-1;
        bool nearlKeyboard258;
        int nearlQuietPress258=-1;
        Vector2 nearlPointer258;
        float nearlHintTop258;
        bool ChoosingNearl258=>nearlCount258>0 && aiming=="skill" && slot==2 &&
            !score && !store && !tactics && playingReplay==null && PcBattle53;

        float NearlWarningDuration(Unit caster)
        {
            // Do not swap the local player's live preview for an enemy card
            // when a public warning outlives the original event.
            var rules=caster?.id==LocalId?NearlUltimate(caster):
                SkillGuide(RosterHero("nearl2"),2)?.Parameters?.Mechanism;
            return (float?)rules?["delay"]??3f;
        }

        string nearlSelectionHint,nearlDuelHint;
        float nearlSelectionDelay,nearlSelectionRadius;
        string NearlSelectionHint(Unit me)
        {
            var rules=NearlUltimate(me);
            float delay=(float?)rules?["delay"]??3;
            float radius=(float?)rules?["landingRadius"]??6.5f;
            if(nearlSelectionHint==null || delay!=nearlSelectionDelay || radius!=nearlSelectionRadius)
            {
                nearlSelectionDelay=delay;
                nearlSelectionRadius=radius;
                nearlSelectionHint=$"全图选择敌方干员    预警 {delay:0.##} 秒    落地半径 {radius:0.##} 单位";
                nearlDuelHint=$"预警 {delay:0.##} 秒";
            }
            return nearlCount258==1?nearlDuelHint:nearlSelectionHint;
        }

        // Explicit seat IDs are global. The host only uses targetRadius
        // for a fallback point, which this picker deliberately never sends.
        void BeginNearl258(Unit me)
        {
            CancelPointerDrag();
            nearlCount258=0;
            foreach(var u in localView.roster)
                if(u!=null && !string.IsNullOrEmpty(u.hero) && !string.IsNullOrEmpty(u.id) &&
                    u.team==(me.team=="A"?"E":"A") && nearlCount258<nearlSeats258.Length)
                    nearlSeats258[nearlCount258++]=u.id;
            nearlFocus258=nearlCount258==1?0:-1;
            nearlKeyboard258=false;
            suppressLeftFrame=Time.frameCount;
        }

        void CloseNearl258(bool silent=false)
        {
            if(!silent)UiSound(UiCue.Back);
            nearlCount258=0;nearlFocus258=-1;
            nearlQuietPress258=Time.frameCount;
            DismissDesktopAim(Time.frameCount);
        }

        void ConfirmNearl258(int i)
        {
            if(!ChoosingNearl258 || i<0 || i>=nearlCount258 ||
                suppressLeftFrame==Time.frameCount || cancelledDesktopFrame==Time.frameCount)return;
            var me=InputCaster();
            var target=NearlSeat258(nearlSeats258[i]);
            if(me?.hero!="nearl2" || !RosterTarget52(me,target))return;
            var order=RosterOrder52(me,localView.roster,target.id);
            if(order==null)return;
            Order(order);
            DismissDesktopAim(Time.frameCount);
            nearlCount258=0;
            UiSound(UiCue.Select);
        }

        void ReadNearl258(bool overlay,Func<KeyCode,bool> pressed)
        {
            var me=InputCaster();
            if(overlay || me?.hero!="nearl2" || hexPanel || nativeRoom?.Reconnecting==true)
            { CloseNearl258(true);return; }
            if(pressed(KeyCode.Escape) || Input.GetMouseButtonDown(1) ||
               (!Input.GetKey(KeyCode.LeftControl) && !Input.GetKey(KeyCode.RightControl) && pressed(MouseScheme?KeyCode.E:KeyCode.R)))
            { CloseNearl258();return; }
            bool tab=pressed(KeyCode.Tab),shop=pressed(MouseScheme?KeyCode.P:KeyCode.B);
            if(tab || shop)
            {
                CloseNearl258(true);
                ReadPanelKeys(false,tab,shop);
                return;
            }
            if(nearlFocus258>=0 && !RosterTarget52(me,NearlSeat258(nearlSeats258[nearlFocus258])))nearlFocus258=-1;
            int dir=pressed(KeyCode.LeftArrow)?-1:pressed(KeyCode.RightArrow)?1:0;
            if(dir!=0)
            {
                int i=nearlFocus258<0?(dir>0?-1:0):nearlFocus258;
                for(int n=0;n<nearlCount258;n++)
                {
                    i=(i+nearlCount258+dir)%nearlCount258;
                    if(!RosterTarget52(me,NearlSeat258(nearlSeats258[i])))continue;
                    nearlFocus258=i;
                    nearlKeyboard258=true;
                    DesktopBattleArea(out nearlPointer258);
                    break;
                }
            }
            if(pressed(KeyCode.Return) || pressed(KeyCode.KeypadEnter))ConfirmNearl258(nearlFocus258);
        }

        // Base sizes are the 720p approval, expressed in the existing HUD's
        // logical units. The same rectangles serve both IMGUI and the paint pass.
        const float NearlPx258=2f/3f;
        Rect NearlBox258(Rect dock,Unit me,float top,float w,float h)
        {
            const float s=NearlPx258;
            var r=new Rect(dock.center.x-w*s/2,top-(h+10)*s,w*s,h*s);
            var buffs=BuffBounds(dock,me);
            if(r.Overlaps(buffs))r.y=buffs.y-r.height-4;
            r.y=Mathf.Max(2,r.y);
            return r;
        }
        Rect NearlPanel258(Rect dock,Unit me)=>NearlBox258(dock,me,
            ShowBattleNotice?dock.y-32:dock.y,nearlCount258==1?256:496,nearlCount258==1?107:148);
        static Rect NearlRect258(Rect p,float x,float y,float w,float h)=>
            new Rect(p.x+x*NearlPx258,p.y+y*NearlPx258,w*NearlPx258,h*NearlPx258);
        Rect NearlCard258(Rect panel,int i)
        {
            if(nearlCount258==1)return NearlRect258(panel,10,37,236,60);
            const float w=91.2f;
            return NearlRect258(panel,10+(5-nearlCount258)*(w+5)/2+i*(w+5),37,w,101);
        }
        static Rect NearlBack258(Rect p)=>new Rect(p.xMax-49,p.y+2,46,21);
        int NearlHit258(Rect panel,Vector2 point)
        {
            for(int i=0;i<nearlCount258;i++)if(NearlCard258(panel,i).Contains(point))return i;
            return -1;
        }

        void NearlMouse258(Rect dock,Unit me)
        {
            var e=Event.current;
            if(e.type!=EventType.MouseDown || (uint)e.button>1)return;
            if(nearlQuietPress258==Time.frameCount){e.Use();return;}
            if(!ChoosingNearl258)return;
            // A left click on the hotbar can still switch skills or toggle R.
            if(e.button==0 && dock.Contains(e.mousePosition))return;
            var point=e.mousePosition;
            int button=e.button;
            e.Use();
            if(button==1){CloseNearl258();return;}
            if(suppressLeftFrame==Time.frameCount)return;
            var panel=NearlPanel258(dock,me);
            if(NearlBack258(panel).Contains(point)){CloseNearl258();return;}
            ConfirmNearl258(NearlHit258(panel,point));
        }
    }
}
#endif
