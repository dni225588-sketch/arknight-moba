using System;
using System.Linq;
using UnityEngine;

namespace AshLan
{
    public sealed partial class LanClient
    {
        GUIStyle countdownText,draftCall;
        static string DraftLane(string id)
        {
            switch(id)
            {
                case "top":return "上路";
                case "mid":return "中路";
                case "jungle":return "打野";
                case "bot":return "射手";
                case "support":return "辅助";
                default:return "";
            }
        }

#if UNITY_STANDALONE_WIN
        static readonly string[] SoloLanes={"auto","top","jungle","mid","bot","support"};
        void DrawDraftLanes(Rect strip,Seat me)
        {
            int current=Mathf.Max(0,Array.IndexOf(SoloLanes,me.lane163));
            bool locked=!string.IsNullOrEmpty(me.hero);
            float step=strip.width/SoloLanes.Length;
            for(int i=0;i<SoloLanes.Length;i++)
            {
                var box=new Rect(strip.x+i*step,strip.y,step-3,strip.height);
                string label=i==0?"自动":DraftLane(SoloLanes[i]);
                if(i==current)DeployFill(box,locked?Cobalt:Signal);
                if(!locked && GUI.Button(box,GUIContent.none,GUIStyle.none) &&
                    ChooseLane110(draftView.id,SoloLanes[i]))UiSound(UiCue.Select);
                GUI.Label(box,label,depButton);
            }
        }
#endif

        bool MayCancelDraft=>draftView!=null && draftView.phase!="complete" &&
            (nativeRoom?.CanCancelDraft==true || room?.phase=="draft" && LobbyHost && connected);

        void DrawDraft(float width,float height)
        {
            PickBackground(width,height);
            var draft=draftView;
            bool done=draft.phase=="complete";
            bool confirming=draft.phase=="confirm" || done;
            bool ban=draft.phase=="ban";
            bool mine=DraftTurnMine;
            bool enabled=GUI.enabled;
            float edge=MenuEdge(width),w=width-2*edge;
            string phase=done?"等待开战":confirming?"确认阵容":ban?"禁用干员":"选择干员";
            string team=draft.turn?.team;
            bool paired=draft.turn?.seatIds?.Length>1;
            string positions=string.Join("、",draft.seats.Where(s=>s.team==team)
                .Select((s,i)=>draft.turn?.Includes(s.id)==true?(i+1).ToString():null).Where(n=>n!=null));
            var me=DraftMine;
            int n=draft.sequence?.Length??0;
            float duration=(confirming?draft.confirmMs:draft.turnMs)*.001f;
            float seconds=DraftSeconds;
            var tint=seconds<=5?LobbyRed:team==null?Cobalt:TeamColor(team);
            countdownText??=TerminalText(27,Color.white,true,TextAnchor.MiddleCenter);
            draftCall??=TerminalText(16,Color.white,true);
            DeployFill(new Rect(0,0,width,58),PickBar);
            DeployFill(new Rect(edge,11,4,32),Signal);
            GUI.Label(new Rect(edge+12,4,166,28),phase,depTitle);
            string progress=confirming?draft.seats.Count(s=>s.confirmed)+" / "+draft.seats.Length+" 已确认":
                "BP    /    第 "+(draft.turnIndex+1)+" 轮"+(n>0?"  ·  共 "+n+" 轮":"");
            GUI.Label(new Rect(edge+13,30,170,20),progress,depTag);
            DeployFill(new Rect(edge+174,7,58,42),tint);
            GUI.Label(new Rect(edge+174,5,58,44),done?"—":Mathf.CeilToInt(seconds).ToString("00"),countdownText);
            string act=ban?"禁用":"选取";
            string message=done?"双方已确认":confirming?(me?.confirmed==true?"已确认，等待其他队员":"请确认携带技能"):
                paired?TeamName(team)+positions+" 号位同时选取"+(mine?"（含你）":""):
                mine?"轮到你"+act:TeamName(team)+positions+" 号位正在"+act;
            string caution=confirming?"倒计时结束后自动确认当前配置":mine?"先点头像预选，再点击下方按钮确认":
                "等待时可以预选干员";
            if(confirming && !done && me?.confirmed==false && draft.teamSize==5)
            {
                var pending=SwapFor(me.id);
                message=pending==null?"确认阵容 · 可与队友交换干员":
                    pending.from==me.id?"等待队友同意交换":"队友申请交换干员";
                caution="只交换干员，分路与携带技能不变";
            }
            if(nativeRoom?.Reconnecting==true || room!=null && !connected)message="连接中断，正在重连…";
            GUI.Label(new Rect(edge+247,3,w-468,29),message,draftCall);
#if UNITY_STANDALONE_WIN
            if(!TouchInterface && SoloDraft110 && draft.teamSize==5 && me!=null && !me.bot && !confirming)
                DrawDraftLanes(new Rect(edge+247,28,Mathf.Min(400,w-355),24),me);
            else
#endif
                GUI.Label(new Rect(edge+247,29,w-459,21),caution,depTag);
            DeployFill(new Rect(0,55,width,3),HeaderBlue);
            if(!done)DeployFill(new Rect(0,55,width*Mathf.Clamp01(seconds/Mathf.Max(.1f,duration)),3),seconds<=5?LobbyRed:Signal);
            if(MayCancelDraft && DeckTab(new Rect(width-edge-204,11,98,33),"取消禁选"))ShowLeave(true);
            if(DeckTab(new Rect(width-edge-98,11,98,33),JoinedRoom?"离开房间":"退出禁选"))ShowLeave(false);
            if(MenuEscape() && !leavePrompt)
            {
                Event.current.Use();
                if(draftDetails)draftDetails=false;else ShowLeave(false);
            }

            float side=PickSide(w);
            float h=height-136;
            var center=new Rect(edge+side+9,67,w-2*(side+9),h);
            DrawDraftTeam(new Rect(edge,67,side,h),"A",confirming);
            DrawDraftTeam(new Rect(width-edge-side,67,side,h),"E",confirming);
            if(confirming)DrawConfirmPanel(center,me);
            else if(draftDetails && draftPick!=null)DrawDeployProfile(center,RosterHero(draftPick));
            else DrawRosterBrowser(center,frontCatalog);

            DeployFill(new Rect(0,height-60,width,60),PickBar);
            float buttonW=Mathf.Clamp(w*.235f,179,268);
            var footer=new Rect(edge,height-50,w-buttonW-10,40);
            var button=new Rect(width-edge-buttonW,footer.y,buttonW,40);
            string label;
            if(confirming)
            {
                GUI.enabled=enabled && !done && me?.confirmed==false && !DraftPending;
                DrawDeploySupport(footer,draftSpells);
                label=done?"即将开战":me?.confirmed==true?"已确认":DraftPending?"正在提交…":"确认阵容";
            }
            else
            {
                var pick=RosterHero(draftPick);
                string blocked=pick==null?null:DraftBlock(pick.id);
                if(pick==null)
                {
                    GUI.Label(new Rect(footer.x,footer.y,footer.width,40),
                        mine?"请在上方预选一名干员":"可以先查看档案或预选，轮到你后再确认",depWhite);
                }
                else
                {
                    var icon=media.Icon(pick.id);
                    if(icon!=null)GUI.DrawTexture(new Rect(footer.x,footer.y,40,40),icon,ScaleMode.ScaleAndCrop);
                    string action=blocked!=null?"查看":ban?"预选禁用":"预选干员";
                    GUI.Label(new Rect(footer.x+50,footer.y,footer.width-167,22),action+"   "+pick.name,depWhite);
                    GUI.Label(new Rect(footer.x+50,footer.y+21,footer.width-167,18),blocked??pick.role,depTag);
                    if(DeckTab(new Rect(footer.xMax-102,footer.y,102,40),draftDetails?"返回列表":"查看技能",true))
                    {draftDetails=!draftDetails;dossierScroll=Vector2.zero;}
                }
                label=DraftPending?"正在提交…":!mine?"等待本方轮次":blocked??(ban?"确认禁用":"锁定干员");
            }
            GUI.enabled=enabled && CanConfirmDraft;
            if(SkyCommand(button,label))ConfirmDraft();
            GUI.enabled=enabled;
        }

        void DrawDraftTeam(Rect r,string team,bool confirming)
        {
            var draft=draftView;
            bool ours=DraftMine?.team==team;
            var color=team=="A"?PickBlue:PickRed;
            var seats=Array.FindAll(draft.seats,s=>s.team==team);
            int cap=Mathf.Max(1,draft.banCount);
            DeployFill(r,Opacity(color,.085f));
            DeployFill(new Rect(r.x,r.y,r.width,30),Opacity(color,.16f));
            DeployFill(new Rect(r.x,r.y+29,r.width,2),color);
            DrawMark(new Rect(r.x+8,r.y+7,16,16),team=="A"?Mark.Triangle:Mark.Diamond,color);
            SkyText(new Rect(r.x+30,r.y,r.width-34,30),TeamName(team)+(ours?"   /   我方":"   /   对方"),14,color,LeftText);
            var bans=draft.bans?.For(team)??Array.Empty<string>();
            GUI.Label(new Rect(r.x+6,r.y+32,r.width-12,20),"禁用   "+bans.Length+" / "+cap,depFine);
            bool duel=draft.teamSize==1 && cap==1;
            float bw=(r.width-12)/cap;
            float banSize=Mathf.Min(38,bw-4);
            for(int i=0;i<cap;i++)
            {
                var slot=duel?new Rect(r.x+6,r.y+54,r.width-12,34):
                    SkySquare(new Vector2(r.x+6+(i+.5f)*bw,r.y+72),banSize);
                bool active=draft.turn?.team==team && draft.phase=="ban" && bans.Length==i;
                DeployFill(slot,active?WarmSelection:Paper);
                if(i>=bans.Length)
                {
                    GUI.Label(slot,active?"禁用中":"—",active?terminalCenter:depTab);
                    continue;
                }
                if(string.IsNullOrEmpty(bans[i]))
                {
                    GUI.Label(slot,"空禁",depTab);
                    continue;
                }
                var icon=media.Icon(bans[i]);
                if(icon!=null && duel)
                {
                    // The wide duel strip shows only a slice of the portrait. Center it on the eyes.
                    float visible=Mathf.Min(1,slot.height*icon.width/(slot.width*icon.height));
                    var crop=new Rect(0,Mathf.Max(0,.41f-visible*.5f),1,visible);
                    GUI.DrawTextureWithTexCoords(slot,icon,crop);
                }
                else if(icon!=null)GUI.DrawTexture(slot,icon,ScaleMode.ScaleAndCrop);
                DeployFill(slot,new Color(.11f,.13f,.17f,.34f));
                if(duel)Fade(slot,Opacity(Ink,.82f),reverse:true);
                TerminalLine(new Vector2(slot.x,slot.yMax),new Vector2(slot.xMax,slot.y),2,BattleRed);
                if(duel)
                    SkyText(InsetHorizontal(slot,6),RosterHero(bans[i])?.name,12,Ivory,RightText,shadow:true);
                else if(slot.Contains(Event.current.mousePosition))
                    SkyText(new Rect(r.x+70,r.y+32,r.width-76,20),RosterHero(bans[i])?.name,11,Ivory,RightText);
            }
            float top=r.y+95;
            float step=(r.yMax-top-2)/Mathf.Max(1,seats.Length);
            for(int i=0;i<seats.Length;i++)
            {
                var s=seats[i];
                bool current=draft.turn?.Includes(s.id)==true;
                bool me=s.id==LocalId;
                var line=new Rect(r.x+4,top+step*i,r.width-8,step-3);
                DeployFill(line,current?WarmSelection:Opacity(color,me?.22f:.09f));
                if(me || current)DeployFill(new Rect(line.x,line.y,3,line.height),current?Signal:color);
                var h=RosterHero(s.hero);
                string name=me?"我  ·  "+s.name:s.bot?"AI  "+(i+1):s.name;
                string state=current?(draft.phase=="ban"?"禁用中":"选取中"):confirming?(s.confirmed?"已确认":"确认中"):
                    h!=null?h.name:"待选取";
                bool exchange=confirming && ours && !me && draft.phase=="confirm" && draft.teamSize==5 &&
                    DraftMine?.confirmed==false && (s.bot || !s.confirmed) && h!=null &&
                    SwapFor(LocalId)==null && SwapFor(s.id)==null;
                if(step>130)
                {
                    if(h!=null)DrawDraftPortrait(new Rect(line.x,line.y,line.width,line.height-61),h,DraftLane(s.lane163));
                    else
                    {
                        DeployFill(new Rect(line.x+7,line.y+7,line.width-14,step-81),HeaderBlue);
                        GUI.Label(new Rect(line.x,line.y,line.width,step-67),current?"…":"?",sideLabel);
                    }
                    GUI.Label(new Rect(line.x+5,line.yMax-59,line.width-10,26),name,depButton);
                    var status=new Rect(line.x+3,line.yMax-32,line.width-6,25);
                    if(exchange)DrawSwapButton(status,s,draft.revision);
                    else GUI.Label(status,state,s.confirmed && confirming?readyText:depTab);
                    continue;
                }
                float d=Mathf.Min(40,line.height-6);
                var avatar=new Rect(line.x+5,line.center.y-d/2,d,d);
                DeployFill(avatar,Line);
                var icon=h==null?null:media.Icon(h.id);
                if(icon==null)GUI.Label(avatar,(i+1).ToString("00"),depButton);
                else GUI.DrawTexture(avatar,icon,ScaleMode.ScaleAndCrop);
                float x=avatar.xMax+6;
                if(confirming && h!=null)state=h.name+(s.confirmed?" · 已确认":" · 确认中");
                GUI.Label(new Rect(x,line.center.y-19,line.xMax-x-2,20),name,sideName);
                if(exchange)DrawSwapButton(new Rect(x,line.center.y-1,line.xMax-x-3,Mathf.Min(24,line.height*.5f)),s,draft.revision);
                else GUI.Label(new Rect(x,line.center.y,line.xMax-x-2,19),state,depFine);
                if(confirming && s.confirmed)DeployFill(new Rect(line.xMax-3,line.y,3,line.height),ReadyGreen);
            }
        }

        // A narrow duel rail needs its full width for a name. Keep the
        // portrait separate from the text so neither can cover the other.
        void DrawDraftPortrait(Rect area,ContentEntry hero,string lane)
        {
            if(Event.current.type!=EventType.Repaint)return;
            float caption=Mathf.Clamp(area.height*.29f,42,54);
            var photo=new Rect(area.x,area.y,area.width,area.height-caption);
            DeployFill(area,Graphite);
            var portrait=PortraitOf(hero)??media?.Icon(hero.id);
            if(portrait!=null)GUI.DrawTexture(photo,portrait,ScaleMode.ScaleAndCrop);
            float w=area.width-10;
            string role=Profession(hero.role);
            if(!string.IsNullOrEmpty(lane))role=string.IsNullOrEmpty(role)?lane:lane+" · "+role;
            int nameSize=Mathf.Clamp(Mathf.FloorToInt((w-2)/Mathf.Max(1,hero.name.Length)),11,17);
            int roleSize=Mathf.Clamp(Mathf.FloorToInt((w-2)/Mathf.Max(1,role.Length)),9,11);
            float y=photo.yMax+(caption-42)*.5f;
            SkyText(new Rect(area.x+5,y,w,24),hero.name,nameSize,Ivory);
            SkyText(new Rect(area.x+5,y+24,w,18),role,roleSize,Frost,bold:false);
        }

        void DrawSwapButton(Rect rect,Seat mate,int version)
        {
            bool prior=GUI.enabled;
            GUI.enabled=prior && !DraftPending && DraftSeconds>0;
            Glass(rect,Cobalt,3);
            if(GUI.Button(rect,GUIContent.none,GUIStyle.none))SendSwap("request",mate.id,version);
            GUI.Label(rect,mate.bot?"与 AI 交换":"申请交换",depAction);
            GUI.enabled=prior;
        }

        void DrawSwapOffer(Rect r,Seat me,Seat other,DraftSwap offer)
        {
            bool sent=offer.from==me.id;
            DeployFill(r,Card);
            var head=new Rect(r.x,r.y,r.width,36);
            DeployFill(head,Ink);
            GUI.Label(head,sent?"等待 "+other.name+" 同意":other.name+" 希望与你交换干员",depAction);
            float w=(r.width-30)*.5f;
            var left=new Rect(r.x+10,r.y+46,w,r.height-108);
            var right=new Rect(left.xMax+10,left.y,w,left.height);
            DrawDraftPortrait(left,RosterHero(me.hero),"当前干员");
            DrawDraftPortrait(right,RosterHero(other.hero),"交换后获得");
            bool prior=GUI.enabled;
            GUI.enabled=prior && !DraftPending && DraftSeconds>0;
            if(sent)
            {
                if(SkyCommand(new Rect(r.x+10,r.yMax-50,r.width-20,40),"撤回申请",false))
                    SendSwap("cancel",other.id,offer.version);
            }
            else
            {
                if(SkyCommand(new Rect(left.x,r.yMax-50,w,40),"拒绝",false))
                    SendSwap("decline",other.id,offer.version);
                if(SkyCommand(new Rect(right.x,r.yMax-50,w,40),"同意交换"))
                    SendSwap("accept",other.id,offer.version);
            }
            GUI.enabled=prior;
        }

        void DrawConfirmPanel(Rect r,Seat me)
        {
            var offer=SwapFor(LocalId);
            if(offer!=null && me!=null && !me.confirmed)
            {
                var other=Array.Find(draftView.seats,s=>s.id==(offer.from==me.id?offer.to:offer.from));
                if(other!=null){DrawSwapOffer(r,me,other,offer);return;}
            }
            var h=RosterHero(me?.hero);
            if(h==null)return;
            float card=Mathf.Min(304,r.width*.64f);
            DrawDeployProfile(new Rect(r.x,r.y,card,r.height),h);
            var side=new Rect(r.x+card+6,r.y,r.width-card-6,r.height);
            DeployFill(side,Card);
            DeployFill(new Rect(side.x,side.y,side.width,33),Ink);
            GUI.Label(new Rect(side.x,side.y,side.width,33),"携带技能",depAction);
            for(int i=0;i<2;i++)
            {
                var row=new Rect(side.x+7,side.y+42+i*65,side.width-14,58);
                if(GUI.Button(row,GUIContent.none,GUIStyle.none) && !me.confirmed)supportSlot=i;
                bool active=i==supportSlot && !me.confirmed;
                DeployFill(row,active?Cobalt:Paper);
                var tex=media.VisibleTexture("FrontEnd/"+draftSpells[i]);
                if(tex!=null)GUI.DrawTexture(new Rect(row.x+6,row.center.y-16,32,32),tex,ScaleMode.ScaleToFit);
                GUI.Label(new Rect(row.x+41,row.y,row.width-43,row.height),SummonKeys[i]+"  "+SpellLabel(draftSpells[i]),active?depAction:depButton);
            }
            string lane=DraftLane(me.lane163);
            GUI.Label(new Rect(side.x+12,side.y+174,side.width-24,32),TeamName(me.team)+"  "+lane,depHeading);
            GUI.Label(new Rect(side.x+12,side.y+209,side.width-24,side.height-216),me.confirmed?
                "阵容已确认，等待其他玩家。":draftView.teamSize==5?
                "点击队友栏交换干员。AI 自动同意，确认阵容后锁定。":"点选技能槽，再从下方选择技能。确认后将锁定配置。",depText);
        }
    }
}
