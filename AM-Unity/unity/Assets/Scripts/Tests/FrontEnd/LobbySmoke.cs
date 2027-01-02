#if UNITY_STANDALONE_WIN
using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using UnityEngine;

namespace AshLan
{
    sealed partial class BattleMedia
    {
        // Observe the normal async cache without triggering any extra loads.
        internal bool ShopIconReady(string id)=>TextureReady(IconPath(id));
        internal bool TextureReady(string path)=>
            !string.IsNullOrEmpty(path) && icons.TryGetValue(path,out var icon) && icon!=null;
    }

    public sealed partial class LanClient
    {
        // Only -lobbySmoke injects input, inside this player's own OnGUI. The
        // host binds an ephemeral loopback port and never contacts a relay.
        enum SmokeInput { None, Up, Tap, Down, Drag, Escape, WheelDown, WheelUp }
        SmokeInput smokeTap;
        Vector2 tapPosition,shopSmokePoint;
        string lobbyFolder;
        NativeRoom smokePeer;

        void CheckLobbySmokeArgs()
        {
            var args=Environment.GetCommandLineArgs();
            int i=Array.IndexOf(args,"-lobbySmoke");
            if(i<0 || i+1>=args.Length)return;
            lobbyFolder=args[i+1];
            Directory.CreateDirectory(lobbyFolder);
            terminalKey="ash.smoke.lobbyAlias";
            favoritePrefsKey="ash.smoke.lobbyFavorites";
            PlayerPrefs.DeleteKey(terminalKey);
            PlayerPrefs.DeleteKey(favoritePrefsKey);
            controlPrefsKey="ash.smoke.lobbyControls";
            autoEquipPrefsKey="ash.smoke.lobbyEquip";
            cameraPrefsKey="ash.smoke.lobbyCamera";
            // Each player run starts with a predictable set of smoke-only preferences.
            foreach(string field in new[]{"hero","portrait","first","second","level","combat","prompt","muted",
                "record","motion","fixedStick","compactAim","fastPan"})
                PlayerPrefs.DeleteKey(HallPref(field));
            PlayerPrefs.DeleteKey(autoEquipPrefsKey);
            balanceChecked258=true; // Avoid reading or acknowledging the player’s announcement in a smoke run.
            terminalInitialized=false;
            terminalEntered=false;
            controlScheme="ark";
            StartCoroutine(RunLobbySmoke(args));
        }

        void PumpLobbySmokeInput()
        {
            if(smokeTap==SmokeInput.None || Event.current.type!=EventType.Layout)return;
            var e=Event.current;
            if(smokeTap==SmokeInput.Escape)
            {
                e.type=EventType.KeyDown;e.keyCode=KeyCode.Escape;smokeTap=SmokeInput.None;
                return;
            }
            if(smokeTap==SmokeInput.WheelDown || smokeTap==SmokeInput.WheelUp)
            {
                e.type=EventType.ScrollWheel;
                e.mousePosition=tapPosition;
                e.delta=new Vector2(0,smokeTap==SmokeInput.WheelDown?3:-3);
                smokeTap=SmokeInput.None;
                return;
            }
            e.type=smokeTap==SmokeInput.Up?EventType.MouseUp:smokeTap==SmokeInput.Drag?EventType.MouseDrag:EventType.MouseDown;
            e.button=0;e.clickCount=1;e.mousePosition=tapPosition;
            smokeTap=smokeTap==SmokeInput.Tap?SmokeInput.Up:SmokeInput.None;
        }

        static void LobbyCheck(bool condition,string message)
        {
            if(!condition)throw new InvalidOperationException(message);
        }

        IEnumerator LobbyWait(Func<bool> complete,string message,float timeout=12)
        {
            float end=Time.realtimeSinceStartup+timeout;
            while(!complete())
            {
                smokePeer?.Pump();
                LobbyCheck(Time.realtimeSinceStartup<end,message+" "+notice);
                yield return null;
            }
        }

        IEnumerator LobbyShot(string key)
        {
            for(int i=0;i<5;i++){smokePeer?.Pump();yield return null;}
            yield return new WaitForEndOfFrame();
            SaveFrontFrame(lobbyFolder,key);
        }

        IEnumerator LobbyTap(float x,float y)=>LobbyInput(SmokeInput.Tap,new Vector2(x,y));

        IEnumerator LobbyInput(SmokeInput kind,Vector2 point)
        {
            tapPosition=point;smokeTap=kind;
            yield return LobbyWait(()=>smokeTap==SmokeInput.None,"pointer event",4);
            yield return null;
        }

        IEnumerator RunLobbySmoke(string[] args)
        {
            var stack=new Stack<IEnumerator>();
            stack.Push(VerifyMenu(args));
            string error=null;
            void Watch(string line,string trace,LogType type)
            {
                if(type==LogType.Exception || type==LogType.Error)error=line;
            }
            Application.logMessageReceived+=Watch;
            while(stack.Count>0 && error==null)
            {
                var step=stack.Peek();
                try
                {
                    if(!step.MoveNext()){stack.Pop();continue;}
                }
                catch(Exception e){error=e.ToString();break;}
                if(step.Current is IEnumerator next)stack.Push(next);
                else yield return step.Current;
            }
            Application.logMessageReceived-=Watch;
            smokePeer?.Dispose();smokePeer=null;
            if(error!=null){FailSmoke("lobby "+error);yield break;}
            Debug.Log("LOBBY_PLAYER_PASS size="+Screen.width+"x"+Screen.height);
            Application.Quit(0);
        }

        IEnumerator VerifyMenu(string[] args)
        {
            yield return LobbyWait(()=>frontReady,"initial roster",60);
            terminalDraft="罗德岛";
            terminalRemember=false;
            bool hallSmoke=Array.IndexOf(args,"-skySmoke")>=0;
            if(hallSmoke)
            {
                yield return VerifyTerminal();
                yield return VerifyHall();
                yield break;
            }
            EnterTerminal();
#if UNITY_STANDALONE_WIN
            if(Array.IndexOf(args,"-portSmoke")>=0)
            {
                PlayerPlans59.TestRoot=Path.GetFullPath(lobbyFolder);
                yield return VerifyPort(args);
                yield break;
            }
#endif
            if(Array.IndexOf(args,"-deviceRoomSmoke")>=0){yield return VerifyDeviceRoom();yield break;}
            if(Array.IndexOf(args,"-terminalSmoke")>=0){yield return VerifyBattleTerminal();yield break;}
            if(Array.IndexOf(args,"-hallFlowSmoke")>=0){yield return VerifyHallBattle();yield break;}
            if(Array.IndexOf(args,"-menuToolsSmoke")>=0){yield return VerifyMenuTools();yield break;}
            if(Array.IndexOf(args,"-trainingExitSmoke")>=0){yield return VerifyTrainingExit();yield break;}
            if(Array.IndexOf(args,"-battleExitSmoke")>=0){yield return VerifyBattleExit();yield break;}
            if(Array.IndexOf(args,"-monitorSmoke")>=0){yield return VerifyNetworkPanel();yield break;}
            if(Array.IndexOf(args,"-skillShowcase")>=0){yield return VerifySkillShowcase();yield break;}
            yield return LobbyShot("00-hall");
            var home=SmokeHallLayout();
            yield return HallClick(home.Battle);
            yield return HallClick(home.More);
            var screen=DesktopBattleArea(out _);
            float scale=Mathf.Min(1,screen.width/774,screen.height/457);
            float margin=MenuEdge(screen.width/scale);
            var gallery=new Rect(margin,53,screen.width/scale-margin*2,screen.height/scale-120);
            yield return LobbyClick(GalleryCard(gallery,0,4));
            LobbyCheck(hallPage==HallPage.Pick,"hall to roster");
            yield return LobbyShot("01-roster");
            LobbyCheck(frontCatalog.cards.Length==47 && frontCatalog.heroes.Length==46 && rosterMatches.Count==47,"roster count");
            foreach(var entry in frontCatalog.cards)
            {
                LobbyCheck(media.Icon(entry.id)!=null,"missing avatar "+entry.id);
                LobbyCheck(PortraitOf(entry)!=null,"missing portrait "+entry.id);
                if(entry.id=="weedy")continue;
                LobbyCheck(entry.skills?.Length==(HasCommand(entry.id)?4:3) && !entry.skills.Any(s=>string.IsNullOrEmpty(s) || s.StartsWith("Skill_")),"bad skill names "+entry.id);
            }
            LobbyCheck(CleanRoomCode(" １２３４-５６７８ ")=="12345678" && WebEndpoint("localhost:8787",out string url) &&
                url=="http://localhost:8787" && !LanHost("http://oops",out _),"join parsing");
            LobbyCheck(InvitationTab(" １２３４-５６７８ ",out var publicCode,out _)==0 && publicCode=="12345678" &&
                InvitationTab("房间号：１２３４５６",out var webCode,out _)==2 && webCode=="123456" &&
                InvitationTab("192.168.1.23:48787",out var address,out _)==1 && address=="192.168.1.23" &&
                InvitationTab("192.168.1.23:51432",out address,out _)==1 && address=="192.168.1.23:51432" &&
                LanHost("lobby.local:56129",out address) && address=="lobby.local:56129" &&
                !LanHost("192.168.1.23:0",out _) && !LanHost("192.168.1.23:65536",out _) &&
                !LanHost("bad:port",out _) && !LanHost("123456",out _) &&
                InvitationTab("123",out _,out _)<0 && InvitationTab("123456789",out _,out _)<0 &&
                InvitationTab("https://example.invalid/?lan=1\n房间号：123456",out webCode,out var origin)==2 &&
                origin=="https://example.invalid" && webCode=="123456","paste classification");
            LobbyCheck(!ValidEntry(WebPacket("<html>not a game</html>")) && !ValidEntry(WebPacket("{}")) &&
                !ValidEntry(WebPacket("{bad")),"malformed room responses");
            LobbyCheck(WebInvitation("http://127.0.0.1:8787/?lan=1\r\n房间号：１２３４５６",out var host,out var roomNumber) &&
                host=="http://127.0.0.1:8787" && roomNumber=="123456" &&
                !WebInvitation("file:///hello\n房间号：123456",out _,out _) &&
                !WebInvitation("http://example.invalid\n房间号：12345678",out _,out _),"web invitation");
            LobbyCheck(SupportedWebVersion("{\"schemaVersion\":202,\"protocol\":1,\"capability\":\"unknown\",\"requiredCapabilities\":[\"unknown\"]}")==null,"unknown protocol");
            float sw=Screen.width/InterfaceScale,sh=Screen.height/InterfaceScale;
            float fit=Mathf.Min(1,sw/774,sh/457);
            float width=sw/fit,height=sh/fit,edge=MenuEdge(width),w=width-2*edge;
            float grid=w-2*(PickSide(w)+10),gridX=edge+PickSide(w)+10;
            float pageY=height-131;
            // Paging by swiping between cards must preserve the selected operator.
            touchLayoutSmoke=true;
            var selectedBefore=options.hero;
            var left=new Vector2(gridX+grid*.17f,117);
            var right=new Vector2(gridX+grid*.83f,117);
            yield return LobbyInput(SmokeInput.Down,right);
            yield return LobbyInput(SmokeInput.Up,left);
            LobbyCheck(rosterPage==1 && options.hero==selectedBefore,"swipe page two");
            yield return LobbyInput(SmokeInput.Down,left);
            yield return LobbyInput(SmokeInput.Up,right);
            LobbyCheck(rosterPage==0 && options.hero==selectedBefore,"swipe back");
            touchLayoutSmoke=false;
            // Exercise the actual IMGUI card and navigation buttons.
            yield return LobbyTap(gridX+grid*2.5f/4,117);
            LobbyCheck(options.hero=="eyja","selecting third card through pointer");
            yield return LobbyTap(gridX+grid-28,pageY);
            LobbyCheck(rosterPage==1,"next page");
            yield return LobbyShot("01b-page-two");
            yield return LobbyTap(gridX+32,pageY);
            yield return null;yield return new WaitForEndOfFrame();
            var newOperators=frontCatalog.cards.Where(card=>card.isNew).ToArray();
            bool NewRosterReady()=>rosterNew && rosterPage==0 && rosterMatches.SequenceEqual(newOperators);
            LobbyCheck(NewRosterReady(),"new operators");
            yield return LobbyTap(gridX+grid*.5f/4,117);
            LobbyCheck(options.hero=="talulah" && RosterHero(ProfileId).skills[3]=="守护冲锋","Talulah extra");
            profileSkill=3;
            yield return LobbyShot("01c-new");
            yield return LobbyTap(width-edge-199,24);
            LobbyCheck(Favorites.Contains("talulah"),"bookmark");
            float chip=Mathf.Min(85,(grid-106)/5);
            yield return LobbyTap(gridX+2.5f*chip+8,pageY);
            yield return LobbyWait(()=>onlyFavorites && rosterMatches.Count==1,"favorites filter");
            yield return LobbyShot("01e-favorites");
            yield return LobbyTap(width-edge-199,24);
            LobbyCheck(!Favorites.Contains("talulah"),"unbookmark");
            yield return LobbyTap(gridX+32,pageY);
            yield return LobbyWait(NewRosterReady,"back to new");
            yield return LobbyTap(width-edge-Mathf.Clamp(w*.225f,178,265)-55,height-25);
            LobbyCheck(trialPrompt,"trial selector");
            yield return LobbyShot("01f-trials");
            yield return LobbyTap(width/2+240,height/2+126);
            LobbyCheck(!trialPrompt && options.hero=="talulah","cancel trials "+trialPrompt+" "+options.hero);
            InspectCard(RosterHero("duke234"));
            if(RosterHero("duke234").unavailable)LobbyCheck(options.hero=="talulah","trial lock");
            yield return LobbyShot("01d-duke");
            ResetRosterBrowser();
            rosterQuery="kex";
            yield return null;yield return new WaitForEndOfFrame();
            LobbyCheck(rosterMatches.Any(h=>h.id=="kaltsit"),"Kaltsit pinyin");
            InspectCard(RosterHero("eyja"));
            rosterQuery="JMDKSS";
            yield return LobbyShot("02-search");
            LobbyCheck(rosterMatches.Count==1 && rosterMatches[0].id=="texas2","pinyin initials");
            rosterQuery="W";
            yield return null;yield return new WaitForEndOfFrame();
            LobbyCheck(rosterMatches[0].id=="cqbw","exact W");
            rosterQuery="能天使";
            yield return null;yield return new WaitForEndOfFrame();
            LobbyCheck(rosterMatches.Any(h=>h.id=="exusiai"),"operator alias");
            ResetRosterBrowser();
            InspectCard(RosterHero("weedy"));
            yield return LobbyShot("03-weedy");
            LobbyCheck(options.hero=="eyja" && weedyIdle!=null,"preview is isolated");
            yield return LobbyTap(width-edge-81,height-31);
            LobbyCheck(ProfileId=="eyja" && options.hero=="eyja" && !frontTransition,
                "preview returns to the selected operator without starting a match");
            InspectCard(RosterHero("amiya"));
            for(int i=0;i<3;i++)
            {
                profileForm=i;
                yield return LobbyShot("04-"+FormKeys[i]);
                LobbyCheck(options.hero=="eyja" && RosterHero("amiya").forms[i].skills.Length==3,"form preview");
            }
            ResetRosterBrowser();
            if(pickDetails)yield return LobbyTap(edge+16,22);
            yield return LobbyTap(edge+16,22);
            yield return LobbyTap(edge+16,22);
            yield return HallClick(home.Mode(0));
            yield return HallClick(home.Launch);
            yield return DialogClick(654,553);
            LobbyCheck(internetSetup,"pointer to online tab");
            yield return LobbyShot("05-public");
            invite="01234567";
            yield return LobbyShot("05b-invalid");
            LobbyCheck(JoinHint()=="房间号首位不能为 0","explain leading zero room code");
            LobbyCheck(RoomCodeHint("000000",true)==JoinHint() && RoomCodeHint("12a456",true)=="房间号只能填写数字",
                "web and native code hints");
            invite="12345678";
            yield return LobbyShot("05c-valid");
            LobbyCheck(JoinHint()==null && !busy && nativeRoom==null && room==null,
                "room code is valid but entry must wait for confirmation");
            invite="92345678";
            LobbyCheck(JoinHint()==(RoomTunnel.HasRelay?null:RoomTunnel.MissingRelay) && !busy && nativeRoom==null,
                "domestic invite requires matching endpoint without starting a connection");
            Debug.Log("ROOM_HINT_PASS leading zero, non-digit, ordinary and domestic invites without connecting");
            invite="";
            SetConnectionTab(1);
            yield return LobbyShot("06-lan");
            SetConnectionTab(2);
            yield return LobbyShot("07-web");
            BeginSeatEdit();
            yield return LobbyTap(edge+332,22);
            LobbyCheck(editTeam=="E" && options.team=="A","preview red side before saving");
            InspectCard(RosterHero("chen"));
            SetSupport(editSpells,"ignite");
            yield return new WaitForEndOfFrame();
            SaveFrontFrame(lobbyFolder,"08-config-first");
            LobbyCheck(Enumerable.Range(0,3).All(i=>media.TextureReady("SkillIcons/chen_"+i)),
                "all three operator skills on the first frame after selection");
            Debug.Log("PROFILE_ICONS_PASS first frame Q E R");
            yield return LobbyShot("08-config");
            LobbyCheck(editSpells[0]=="ignite" && editSpells[1]=="flash","swap skills");
            SaveSeat();
            LobbyCheck(options.hero=="chen" && options.team=="E" && options.summons[0]=="ignite","save config");
            yield return LobbyTap(edge+16,22);
            yield return HallClick(home.More);
            yield return LobbyTap(width-edge-70,height-25);
            LobbyCheck(hallPage==HallPage.Rules,"open local rules");
            yield return LobbyShot("09-settings");
            SwitchLineup();
            yield return LobbyShot("10-fixed");
            SwitchLineup();
            if(Array.IndexOf(args,"-menuOnly")>=0)yield break;
            if(Array.IndexOf(args,"-operators")>=0){yield return VerifyOperatorPractice();yield break;}
            int web=Array.IndexOf(args,"-lobbyWeb");
            if(web>=0){yield return VerifyWebLobby(args[web+1]);yield break;}
            SetConnectionTab(1);
            options.team="A";options.hero="chen";options.map="sanctuary-forest-185";
            options.summons=new[]{"flash","heal"};options.draft=true;options.training=false;
            if(localMatch==null)OpenLocal();
            LobbyCheck(localMatch!=null,"native host runtime");
            OpenRoom(true,true,0);
            LobbyCheck(nativeRoom!=null,"native host");
            localAddresses=new[]{"127.0.0.1"};
            smokePeer=new NativeRoom(new MatchOptions{team="E",hero="eyja"},frontCatalog,false,
                NativeRoom.LanEndpoint("127.0.0.1",nativeRoom.RoomPort),"测试队员",loopbackOnly:true);
            yield return LobbyWait(()=>smokePeer.Seats.Length==2,"guest enters");
            yield return LobbyShot("11-waiting");
            smokePeer.Ready();
            yield return LobbyWait(()=>nativeRoom.CanStart,"guest ready");
            smokePeer.SetReady(false);
            yield return LobbyWait(()=>!nativeRoom.CanStart,"unready");
            smokePeer.ChangeSeat("A","saria",new[]{"flash","ghost"});
            yield return LobbyWait(()=>nativeRoom.Seats[1].hero=="saria" && smokePeer.Seats[1].team=="A","seat change");
            smokePeer.SetReady(true);
            yield return LobbyWait(()=>nativeRoom.CanStart,"ready after change");
            ToggleLobbyBp();
            yield return LobbyWait(()=>!smokePeer.BpEnabled && !nativeRoom.CanStart,"BP disabled");
            ToggleLobbyBp();
            yield return LobbyWait(()=>smokePeer.BpEnabled && !smokePeer.Seats[1].ready,"BP enabled");
            smokePeer.SetReady(true);
            yield return LobbyWait(()=>nativeRoom.CanStart,"ready after rules");
            yield return LobbyShot("12-ready");
            LobbyCheck(!waitingForReadyAgain && string.IsNullOrEmpty(notice),"stale readiness prompt");
            StartLobbyBattle();
            yield return LobbyWait(()=>draftView?.phase=="ban","5v5 draft");
            yield return LobbyShot("13-draft");
            int revision=draftView.revision;
            yield return VerifyDraftGrid(width,height,edge);
            yield return LobbyShot("14-preselect");
            LobbyCheck(draftView.revision==revision && CanConfirmDraft,"preselect submits nothing");
            yield return LobbyTap(width-edge-81,height-31);
            LobbyCheck(draftView.revision==revision+1 && DraftBlock("eyja")=="已禁用","explicit confirm");
            yield return LobbyShot("15-banned");
            ShowLeave(true);
            yield return LobbyShot("16-cancel");
            BackToLobby();
            yield return LobbyWait(()=>draftView==null && !smokePeer.Drafting && !nativeRoom.CanStart,"host BP cancel");
            smokePeer.Dispose();smokePeer=null;
            CloseLocal();
            if(Array.IndexOf(args,"-lobbyOnly")>=0)
            {
                yield return VerifyHallRoomJoin();
                yield break;
            }
            yield return VerifyDuelRoom();
            yield return VerifyAmiyaPractice();
        }

        IEnumerator VerifyDraftGrid(float width,float height,float edge)
        {
            float left=edge+PickSide(width-2*edge)+9;
            var grid=new Rect(left,103,width-2*left,height-206);
            float size=DraftCellSize(grid),half=size*.5f;
            float pitch=size+DraftGap;
            float stride=(grid.width-DeckScrollWidth-size)/7;
            Vector2 Face(int index)=>grid.position+new Vector2(index%8*stride+half,index/8*pitch+half-selectScroll.y);
            int last=rosterMatches.Count-1;
            float max=Mathf.Max(0,(last/8+1)*pitch-DraftGap-grid.height);
            LobbyCheck(last>=8 && selectScroll.y==0,"draft starts at top");
            yield return LobbyInput(SmokeInput.Tap,Face(7));
            LobbyCheck(draftPick==rosterMatches[7].id,"eighth draft portrait, selected "+draftPick);
            yield return LobbyInput(SmokeInput.Tap,Face(8));
            string before=rosterMatches[8].id;
            LobbyCheck(draftPick==before,"next draft row");
            if(max>0)
            {
                yield return LobbyInput(SmokeInput.WheelDown,grid.center);
                LobbyCheck(selectScroll.y>0 && draftPick==before,"draft wheel");
                yield return LobbyInput(SmokeInput.WheelUp,grid.center);
                LobbyCheck(selectScroll.y<.1f,"draft wheel up");
                var from=new Vector2(grid.center.x+half,grid.yMax-half);
                var to=new Vector2(from.x,grid.y+half);
                yield return LobbyInput(SmokeInput.Down,from);
                yield return LobbyInput(SmokeInput.Drag,to);
                yield return LobbyInput(SmokeInput.Up,to);
                LobbyCheck(Mathf.Abs(selectScroll.y-max)<.1f && draftPick==before,"draft scroll without picking");
                touchLayoutSmoke=true;
                yield return LobbyInput(SmokeInput.Down,to);
                yield return LobbyInput(SmokeInput.Up,from);
                LobbyCheck(selectScroll.y<.1f && draftPick==before,"draft touch swipe to top");
                yield return LobbyInput(SmokeInput.Down,from);
                yield return LobbyInput(SmokeInput.Up,to);
                touchLayoutSmoke=false;
                LobbyCheck(Mathf.Abs(selectScroll.y-max)<.1f && draftPick==before,"draft touch swipe to end");
                yield return LobbyShot("13b-draft-scrolled");
            }
            int available=rosterMatches.FindLastIndex(hero=>CardBlock(hero)==null);
            LobbyCheck(available>=0 && grid.Contains(Face(available)),"last available draft portrait visible");
            yield return LobbyInput(SmokeInput.Tap,Face(available));
            LobbyCheck(draftPick==rosterMatches[available].id && CanConfirmDraft,"preselect after scrolling");
            if(available!=last)
            {
                // Preview-only operators can be inspected, but the room clears their preselection.
                yield return LobbyInput(SmokeInput.Tap,Face(last));
                LobbyCheck(inspectedHero==rosterMatches[last].id && !CanConfirmDraft,"preview at end cannot be locked");
            }
            rosterQuery="eyja";
            yield return LobbyWait(()=>rosterMatches.Count==1 && selectScroll.y==0,"filter resets draft scroll");
            yield return LobbyInput(SmokeInput.Tap,Face(0));
            LobbyCheck(draftPick=="eyja","filtered draft pick");
            rosterQuery="";
            yield return LobbyWait(()=>rosterMatches.Count==last+1,"restore draft grid");
            Debug.Log("DRAFT_GRID_PASS columns=8 count="+rosterMatches.Count+" scroll="+max);
        }

        IEnumerator VerifyBattleExit()
        {
            yield return LobbyWait(()=>!initialSelection,"initial selection");
            options.team="A"; options.training=options.draft=options.record=false;
            yield return HallClick(SmokeHallLayout().Battle);
            yield return HallClick(SmokeHallLayout().Quick);
            LobbyCheck(frontTransition || localView!=null,"quick play");
            if(frontTransition)
            {
                yield return new WaitForEndOfFrame();
                SaveFrontFrame(lobbyFolder,"00-deploy");
            }
            yield return LobbyWait(()=>localView!=null && !frontTransition,"exit test battle",60);
            var area=DesktopBattleArea(out _);
            var pane=BattlePanelBounds(area.width,area.height);
            var strip=DesktopScoreStrip(area);
            var prompt=new ExitLayout(area);
            IEnumerator Tap(Vector2 point)=>LobbyTap(point.x,point.y);
            IEnumerator OpenPrompt()
            {
                var currentDock=BattleDock(area);
                yield return LobbyTap(currentDock.x+650,currentDock.yMax-28);
                LobbyCheck(dockMenu && !BattlePointerReady && !WorldInput(area,area.center),"modal menu");
                float menuTime=localView.time;
                yield return LobbyShot("03b-menu");
                LobbyCheck(localView.time==menuTime,"local menu pause");
                yield return LobbyClick(MenuGeometry(area,false).leave);
                LobbyCheck(ExitPromptOpen && !BattlePointerReady && !dockMenu,"exit prompt");
            }

            yield return LobbyWait(()=>localView.time>0,"match tick");
            yield return LobbyShot("01-field");
            LobbyCheck(!WorldInput(area,strip.center),"score strip leaked to field");
            yield return Tap(strip.center);
            LobbyCheck(score && pointerDrag==PointerDrag.None,"click score strip");
            yield return LobbyShot("02-score");
            foreach(var panel in new[]{BattlePanel.Score,BattlePanel.Store,BattlePanel.Tactics})
            {
                if(panel==BattlePanel.Tactics)
                {
                    var buy=DesktopReinforcements(BattleMini(area));
                    LobbyCheck(buy.width>0 && !WorldInput(area,buy.center),"reinforcement shortcut leaked to field");
                    yield return Tap(buy.center);
                    LobbyCheck(tactics && !store && pointerDrag==PointerDrag.None,"open reinforcements from field");
                }
                else if(panel==BattlePanel.Store)SwitchPanel(panel);
                if(panel==BattlePanel.Store)
                {
                    touchLayoutSmoke=true;
                    yield return new WaitForEndOfFrame();
                    SaveFrontFrame(lobbyFolder,"02a-shop-first");
                    int visible=ShopOpeningCount(pane);
                    LobbyCheck(shopDraft.Count==6,"opening build has six planned items");
                    bool PlanReady()=>shopDraft.All(media.ShopIconReady);
                    bool PageReady()=>shopCatalog.matches.Take(visible).All(item=>media.ShopIconReady(item.entry.id));
                    Debug.Log("SHOP_FIRST_VIEW planned="+shopDraft.Count(media.ShopIconReady)+
                        " grid="+shopCatalog.matches.Take(visible).Count(item=>media.ShopIconReady(item.entry.id))+"/"+visible);
                    yield return LobbyShot("02b-shop");
                    yield return LobbyWait(()=>PlanReady() && PageReady(),"first shop viewport",5);
                    yield return LobbyShot("02c-shop-loaded");
                    Debug.Log("SHOP_ART_PASS recommended slots and visible store icons");
                    // Old x=60 is now the merchant art. Drag from an actual
                    // equipment tile and check movement before and after release.
                    var start=shopSmokePoint;
                    var beforeRecipe=recipePage?.current.id;
                    var beforePlan=shopDraft.ToArray();
                    var delta=Vector2.up*ShopCatalog.RowHeight;
                    yield return LobbyInput(SmokeInput.Down,start);
                    yield return LobbyInput(SmokeInput.Drag,start-delta*.5f);
                    LobbyCheck(storeScroll.y>40,"shop swipe did not track finger");
                    yield return LobbyInput(SmokeInput.Up,start-delta);
                    LobbyCheck(storeScroll.y>90 && !draftEdited && beforePlan.SequenceEqual(shopDraft) &&
                        recipePage?.current.id==beforeRecipe,"shop swipe was lost or edited purchase plan");
                    yield return LobbyInput(SmokeInput.Down,start-delta);
                    yield return LobbyInput(SmokeInput.Drag,start);
                    yield return LobbyInput(SmokeInput.Up,start);
                    LobbyCheck(storeScroll.y<1 && !draftEdited && beforePlan.SequenceEqual(shopDraft) &&
                        recipePage?.current.id==beforeRecipe,"shop reverse swipe");
                    yield return LobbyInput(SmokeInput.Down,start);
                    yield return LobbyInput(SmokeInput.Up,start+Vector2.right*2);
                    LobbyCheck(recipePage?.current.id!=beforeRecipe && !draftEdited && beforePlan.SequenceEqual(shopDraft) &&
                        storeScroll.y<1,"cannot inspect item after shop swipe");
                    Debug.Log("SHOP_SWIPE_PASS drag, release, reverse, inspect without editing");
                    touchLayoutSmoke=false;
                }
                if(panel==BattlePanel.Tactics)
                {
                    yield return LobbyShot("03-tactics");
                    Order(new BattleOrder{type="learn",i=3});
                    yield return LobbyWait(()=>InputCaster()?.passiveLv==1,"passive upgrade on tactics panel");
                }
                yield return LobbyTap(pane.width-44,17);
                LobbyCheck(!score && !store && !tactics && BattlePointerReady && !ExitPromptOpen,
                    panel+" must return to play");
            }
            var settings=MenuGeometry(area,false);
            var dock=BattleDock(area);
            yield return LobbyTap(dock.x+650,dock.yMax-28);
            bool muted=soundMuted,reduced=LessFlash;
            for(int i=0;i<2;i++)
            {
                yield return LobbyClick(BattleMenuLayout.Choice(settings.Cell(1,0,2),!soundMuted));
                yield return LobbyClick(BattleMenuLayout.Choice(settings.Cell(1,1,2),!LessFlash));
                LobbyCheck(dockMenu && !ExitPromptOpen && soundMuted==(i==0?!muted:muted) &&
                    LessFlash==(i==0?!reduced:reduced),"quick settings toggles");
            }
            yield return LobbyClick(settings.Cell(0,0,3));
            LobbyCheck(score && !dockMenu && !ExitPromptOpen,"score shortcut");
            yield return LobbyTap(pane.width-44,17);
            yield return OpenPrompt();
            float paused=localView.time;
            yield return LobbyShot("04-confirm");
            yield return Tap(strip.center);
            LobbyCheck(ExitPromptOpen && !score && localView.time==paused,"click-through");
            yield return LobbyInput(SmokeInput.Escape,Vector2.zero);
            yield return LobbyWait(()=>localView.time>paused,"Escape did not resume");
            yield return OpenPrompt();
            yield return LobbyInput(SmokeInput.Down,prompt.leave.center);
            OnApplicationFocus(false);
            yield return LobbyInput(SmokeInput.Up,prompt.leave.center);
            LobbyCheck(ExitPromptOpen,"focus loss confirmed exit");
            yield return Tap(prompt.stay.center);
            LobbyCheck(BattlePointerReady && !ExitPromptOpen,"stay did not resume");

            touchLayoutSmoke=true;
            var layout=TouchLayout(area);
            bool Finger(TouchPhase phase)=>TouchPanelTap(layout,new[]{new BattleTouch(5,phase,layout.Menu.center)},1);
            yield return LobbyShot("05-touch");
            LobbyCheck(!Finger(TouchPhase.Began) && Finger(TouchPhase.Ended) && dockMenu,"touch menu");
            yield return LobbyShot("06-menu");
            var touchMenu=MenuGeometry(area,false);
            for(int i=0;i<3;i++)yield return LobbyClick(BattleMenuLayout.Choice(touchMenu.Cell(2,i,3),i==0?mobileTouches.FixedStick:i==1?!mobileTouches.CompactAim:!fastTouchPan));
            LobbyCheck(mobileTouches.FixedStick && mobileTouches.CompactAim && fastTouchPan &&
                lessonTouch.FixedStick && lessonTouch.CompactAim,"apply touch options in battle");
            for(int i=0;i<3;i++)yield return LobbyClick(BattleMenuLayout.Choice(touchMenu.Cell(2,i,3),i==0?mobileTouches.FixedStick:i==1?!mobileTouches.CompactAim:!fastTouchPan));
            LobbyCheck(!mobileTouches.FixedStick && !mobileTouches.CompactAim && !fastTouchPan,"restore touch defaults");
            yield return LobbyClick(touchMenu.leave);
            LobbyCheck(ExitPromptOpen,"touch exit");
            yield return Tap(prompt.leave.center);
            LobbyCheck(localView==null && battlefield==null && !ExitPromptOpen && !dockMenu && !webLeaving &&
                hallPage==HallPage.Home && terminalEntered,"match teardown to hall");
            touchLayoutSmoke=false;
            yield return LobbyShot("08-back");
            Debug.Log("BATTLE_EXIT_PASS score store tactics escape focus single-tap");
        }

        IEnumerator VerifyMenuTools()
        {
            yield return LobbyWait(()=>!initialSelection,"initial selection");
            var screen=DesktopBattleArea(out _);
            var pane=BattlePanelBounds(screen.width,screen.height);
            LobbyCheck(EnsureLocalEngine(),"map engine");
            OpenWorkshop();
            yield return LobbyShot("01-map");
            yield return LobbyTap(pane.width-353,21);
            LobbyCheck(layerJson!=null,"map layer editor");
            yield return LobbyShot("02-layer");
            string original=layerJson;
            layerJson+=" ";
            yield return LobbyTap(pane.width-64,21);
            LobbyCheck(discardMap && rawMap!=null,"dirty layer closed without confirmation");
            yield return LobbyShot("02b-discard");
            yield return LobbyInput(SmokeInput.Escape,default);
            LobbyCheck(!discardMap && layerJson==original+" ","map edit lost when dismissing confirmation");
            layerJson=original;
            yield return LobbyTap(pane.width-353,21);
            LobbyCheck(layerJson==null,"cancel layer editor");
            yield return LobbyTap(pane.width-64,21);
            LobbyCheck(rawMap==null,"leave workshop");
            // All recording and playback stays in this test's own folder.
            var testRoot=Path.Combine(lobbyFolder,"test-records");
            OpenLibrary(Path.Combine(testRoot,"empty"));
            yield return LobbyShot("03-empty");
            yield return LobbyInput(SmokeInput.Escape,default);
            LobbyCheck(!library,"close empty replay list");
            CloseLocal();
            soakRecordingRoot=testRoot;
            options.team="A";options.training=options.draft=false;options.record=true;
            LaunchDeployment(false);
            yield return LobbyWait(()=>localView?.time>=1.5f && !frontTransition,"start recording",60);
            LobbyCheck(recording!=null && Path.GetDirectoryName(recording)==testRoot,"isolated recording");
            string folder=recording;
            CloseLocal();
            soakRecordingRoot=null;
            LobbyCheck(EnsureLocalEngine(),"replay engine");
            OpenLibrary(testRoot);
            LobbyCheck(records.Contains(folder),"recording missing");
            yield return LobbyShot("04-records");
            LoadReplay(folder);
            LobbyCheck(!library && playingReplay==folder && localView!=null,"load recorded game");
            pausedReplay=true;
            yield return LobbyShot("05-playing");
            float step=(pane.width-114)/8;
            yield return LobbyTap(5+3.5f*step,21);
            LobbyCheck(replaySpeed==3,"change playback speed");
            yield return LobbyTap(5+5*step,21);
            LobbyCheck(replayTeam=="A","change playback vision");
            yield return LobbyTap(pane.width-46,21);
            LobbyCheck(playingReplay==null && battlefield==null,"leave replay");
            Debug.Log("MENU_TOOLS_PASS workshop layer editor local recording view speed exit");
        }

        IEnumerator VerifyTrainingExit()
        {
            yield return LobbyWait(()=>!initialSelection,"initial selection");
            var screen=DesktopBattleArea(out _);
            var pane=BattlePanelBounds(screen.width,screen.height);
            var prompt=new ExitLayout(screen);
            IEnumerator Stay()=>LobbyTap(prompt.stay.center.x,prompt.stay.center.y);
            IEnumerator Confirm()=>LobbyTap(prompt.leave.center.x,prompt.leave.center.y);
            LaunchRulesPreview();
            yield return LobbyWait(()=>trainingState!=null && !frontTransition,"training ready",30);
            yield return LobbyTap(pane.width*.41f,18);
            LobbyCheck(trainingState.DummyId!=null,"place training target");
            yield return LobbyShot("01-training");
            yield return LobbyTap(pane.width-40,18);
            var paused=trainingState.Tick;
            yield return LobbyShot("02-confirm");
            LobbyCheck(ExitPromptOpen && trainingState.Tick==paused,"pause training");
            yield return Stay();
            yield return LobbyWait(()=>trainingState.Tick>paused,"resume training");
            yield return LobbyTap(40,18);
            LobbyCheck(duelSetup && rulesDuel==null,"open training room");
            recordDuel=false;
            yield return LobbyShot("03-setup");
            StartRulesDuel(DuelRole.Local);
            yield return LobbyWait(()=>rulesDuel?.Ready==true,"start local duel");
            yield return LobbyShot("04-duel");
            yield return LobbyTap(pane.width-111,17);
            var tick=rulesDuel.State.Tick;
            yield return LobbyShot("05-duel-pause");
            LobbyCheck(exitDestination==ExitDestination.DuelSetup && tick==rulesDuel.State.Tick,"duel should pause");
            yield return Confirm();
            LobbyCheck(!ExitPromptOpen && duelSetup && rulesDuel==null,"duel exit");
            EnterLanes(LaneObservation.Sanctuary);
            yield return LobbyWait(()=>lanes?.Frame.Tick>0,"start lane observation");
            yield return LobbyTap(pane.width-41,21);
            var laneTick=lanes.Frame.Tick;
            yield return LobbyShot("06-lane-pause");
            LobbyCheck(exitDestination==ExitDestination.LanesMenu && laneTick==lanes.Frame.Tick,"pause lanes");
            yield return LobbyInput(SmokeInput.Escape,default);
            yield return LobbyWait(()=>lanes.Frame.Tick>laneTick,"resume lanes");
            yield return LobbyTap(pane.width-41,21);
            yield return Confirm();
            LobbyCheck(duelSetup && lanes==null,"leave lanes");
            ResumeRulesTraining();
            touchLayoutSmoke=true;
            yield return LobbyShot("07-touch-training");
            yield return LobbyTap(pane.width-40,18);
            LobbyCheck(ExitPromptOpen,"touch training confirmation");
            yield return Confirm();
            LobbyCheck(!ExitPromptOpen && rulesTraining==null && battlefield==null,"training teardown");
            touchLayoutSmoke=false;
            Debug.Log("TRAINING_EXIT_PASS dummy duel lanes pause resume single-tap");
        }

        IEnumerator VerifyDuelRoom()
        {
            options.team="A";options.hero="chen";options.map="prts-duel149h";
            options.draft=true;options.training=false;
            OpenLocal();
            OpenRoom(true,true,0);
            var request=new MatchOptions{team="A",hero="eyja"};
            smokePeer=new NativeRoom(request,frontCatalog,false,"127.0.0.1","测试队员",loopbackOnly:true,loopbackPort:nativeRoom.RoomPort);
            string failure=null;
            smokePeer.Received=m=>{if(m.type=="error")failure=m.error;};
            yield return LobbyWait(()=>smokePeer.Seats.Length==2,"duel seat");
            LobbyCheck(request.team=="E" && !smokePeer.Seats[1].ready,"duel seat assigned");
            smokePeer.Ready();
            yield return LobbyWait(()=>nativeRoom.CanStart,"ready for duel");
            yield return LobbyShot("17-duel");
            StartLobbyBattle();
            yield return LobbyWait(()=>draftView!=null && smokePeer.Drafting,"waiting for BP");
            string[] heroes={"ulpian","schwarz","chen","texas2"};
            for(int i=0;i<heroes.Length;i++)
            {
                int turn=i;
                yield return LobbyWait(()=>draftView.turnIndex==turn,"BP round "+i);
                if(i==1)
                {
                    smokePeer.DraftChoice(new RoomMessage{type="pick",hero="chen",draftId=draftView.id,revision=0});
                    yield return LobbyWait(()=>failure!=null,"out of date BP");
                    LobbyCheck(draftView.turnIndex==1 && !draftView.bans.Has("chen"),"stale action rejected");
                    failure=null;
                }
                if(DraftTurnMine)
                {
                    InspectCard(RosterHero(heroes[i]));
                    if(i==2)yield return LobbyShot("18-pick");
                    ConfirmDraft();
                }
                else smokePeer.DraftChoice(new RoomMessage{type="pick",hero=heroes[i],draftId=draftView.id,revision=draftView.revision});
            }
            yield return LobbyWait(()=>draftView.phase=="confirm","confirm phase");
            int revision=draftView.revision;
            SetSupport(draftSpells,"barrier");
            yield return LobbyShot("19-confirm");
            ConfirmDraft();
            yield return LobbyShot("20-locked");
            smokePeer.DraftChoice(new RoomMessage{type="confirm",draftId=draftView.id,revision=revision,summons=new[]{"ignite","heal"}});
            yield return LobbyWait(()=>localView!=null && smokePeer.Playing,"enter duel",25);
            LobbyCheck(options.summons[0]=="barrier" && options.hero=="chen" && failure==null,"final BP roster");
            yield return LobbyShot("21-battle");
            RequestBattleExit();
            float start=localView.time;
            yield return LobbyWait(()=>localView.time>start,"host paused under confirmation");
            yield return LobbyShot("21b-host-confirm");
            LobbyCheck(ExitPromptOpen && nativeRoom.Playing && smokePeer.Playing,"room closed on prompt");
            ResolveBattleExit(BattleExitPress.Action.Stay);
            yield return null;
            LobbyCheck(!BlockBattleInput && nativeRoom.Playing,"host resume");
            smokePeer.Dispose();smokePeer=null;
            CloseLocal();
            Debug.Log("LOBBY_DRAFT_PASS revision, loadout, confirmation, duel deployment");
        }

        IEnumerator VerifyNetworkPanel()
        {
            yield return LobbyShot("monitor-initial");
            SetConnectionTab(1);
            Scrim.Pick(options,0);
            if(localMatch==null)OpenLocal();
            OpenRoom(true,true,0);
            LobbyCheck(CanMonitor,"monitor host");
            var members=new NativeRoom[9];
            var rows=new RoomReading[9];
            try
            {
                for(int i=0;i<members.Length;i++)
                {
                    var member=new MatchOptions();
                    Scrim.Pick(member,i+1);
                    members[i]=new NativeRoom(member,frontCatalog,false,"127.0.0.1","测试队员 "+(i+1),
                        loopbackOnly:true,loopbackPort:nativeRoom.RoomPort);
                }
                foreach(var member in members)
                    member.Received=m=>{if(m.type=="error")throw new InvalidOperationException(m.error);};
                int phase=0;
                IEnumerator PumpUntil(Func<bool> ok,bool slow=false)
                {
                    phase++;
                    Debug.Log($"MONITOR_PHASE {phase} seats={nativeRoom.Seats.Length} size={nativeRoom.TeamSize} open={MonitorOpen}");
                    float deadline=Time.realtimeSinceStartup+10;
                    float nextPump=0;
                    while(!ok())
                    {
                        if(Time.realtimeSinceStartup>=deadline)
                            throw new InvalidOperationException($"monitor timeout phase={phase} seats={nativeRoom.Seats.Length} rows={monitorCount} fps={rows[0].Fps} rtt={rows[0].Rtt} open={MonitorOpen} notice={notice}");
                        for(int i=0;i<members.Length;i++)
                        {
                            if(slow && i==4)
                            {
                                if(Time.realtimeSinceStartup<nextPump)continue;
                                nextPump=Time.realtimeSinceStartup+.35f;
                            }
                            members[i].Pump();
                        }
                        yield return null;
                    }
                }
                yield return PumpUntil(()=>members.All(c=>c.Seats.Length==10));
                ToggleLobbyMonitor();
                yield return PumpUntil(()=>nativeRoom.ReadMonitor(rows,Time.realtimeSinceStartup)==9 &&
                    rows.All(r=>r.Rtt>=0 && r.Fps>=0) && monitorCount==9);
                yield return LobbyShot("monitor-room");
                ToggleLobbyMonitor();
                foreach(var member in members)member.Ready();
                yield return PumpUntil(()=>nativeRoom.CanStart);
                StartLobbyBattle();
                yield return PumpUntil(()=>localView!=null && members.All(c=>c.Playing));
                SwitchPanel(BattlePanel.Network);
                yield return PumpUntil(()=>MonitorOpen && monitorCount==9 && monitorRows.All(r=>r.Gap>=0) &&
                    monitorRows.Any(r=>r.Gap>=200),true);
                yield return LobbyShot("monitor-battle");
                ReadPanelKeys(true,false,false);
                LobbyCheck(!MonitorOpen,"monitor close");
                SwitchPanel(BattlePanel.Menu);
                float liveTime=localView.time;
                yield return PumpUntil(()=>localView.time>liveTime+.25f);
                LobbyCheck(dockMenu && !BattlePointerReady,"live menu leaked to field");
                yield return LobbyShot("monitor-settings");
                RequestBattleExit();
                liveTime=localView.time;
                yield return PumpUntil(()=>localView.time>liveTime+.25f);
                LobbyCheck(ExitPromptOpen && members.All(c=>c.Playing),"live room closed under dialog");
                yield return LobbyShot("monitor-exit");
                ResolveBattleExit(BattleExitPress.Action.Stay);
                yield return null;
                LobbyCheck(BattlePointerReady && nativeRoom.Playing,"resume live battle");
                Debug.Log("HOST_MONITOR_PASS lobby, nine seats, stalled reader, menu, live exit and resume");
            }
            finally
            {
                foreach(var member in members)member?.Dispose();
                CloseLocal();
            }
        }

        IEnumerator VerifyAmiyaPractice()
        {
            options.team="A";options.hero="chen";options.map="prts-duel149h";options.draft=false;
            ResetHall();
            TryAmiya();
            yield return LobbyWait(()=>localView!=null && !frontTransition,"Amiya deployment",35);
            Unit Mine()=>Array.Find(localView.units,u=>u.id==LocalId);
            LobbyCheck(Mine().amiya1512!=null && Mine().OperatorArtKey=="amiya","initial caster");
            Order(new BattleOrder{type="training176",action="level",value=18});
            Order(new BattleOrder{type="learn",i=2});
            yield return LobbyWait(()=>Mine().amiya1512.unlocked,"Amiya switch unlocked");
            tactics=true;
            yield return LobbyShot("22-form-menu");
            tactics=false;
            foreach(var form in new[]{"guard","medic"})
            {
                yield return LobbyWait(()=>Mine().amiya1512.shiftCd<=0,"form cooldown",38);
                Order(new BattleOrder{type="amiyaShift1512",form=form});
                yield return LobbyWait(()=>Mine().amiya1512.form==form,"Amiya "+form);
                string art=form=="guard"?"amiyaGuard":"amiyaMedic";
                yield return LobbyWait(()=>battlefield.SmokeReady(art),"Amiya rendered "+form);
                LobbyCheck(ActiveOperator(Mine()).art==art,"wrong skill form "+form);
                yield return LobbyShot("23-"+form);
            }
            CloseLocal();
            LobbyCheck(options.hero=="chen" && !options.training,"restore regular deployment");
            Debug.Log("AMIYA_PLAY_PASS caster, guard, medic, seat restored");
        }

        IEnumerator VerifyOperatorPractice()
        {
            SelectPracticeMenu();
            Unit Mine()=>Array.Find(localView.units,u=>u.id==LocalId);
            foreach(var hero in new[]{"talulah","kaltsit","ray","magallan","chongyue","crownslayer"})
            {
                options.hero=hero;
                LaunchDeployment(false);
                yield return LobbyWait(()=>localView!=null && !frontTransition && battlefield.SmokeReady(hero),hero+" load",38);
                var me=Mine();
                LobbyCheck(me.hero==hero && ActiveOperator(me)?.skills.Length==(HasCommand(hero)?4:3),hero+" skill buttons");
                Order(new BattleOrder{type="training176",action="level",value=18});
                yield return LobbyWait(()=>Mine().level==18,hero+" training");
                var p=new Point{x=me.x+3,z=me.z};
                void Cast(int i)=>Order(new BattleOrder{type="skill",i=i,slot=i,p=new Point{x=p.x,z=p.z}});
                if(hero=="talulah" || hero=="crownslayer")
                {
                    Order(new BattleOrder{type="training176",action="dummyAdd",x=p.x,z=p.z});
                    yield return LobbyWait(()=>localView.units.Any(u=>u.trainingDummy176),hero+" target");
                    var dummy=localView.units.First(u=>u.trainingDummy176);
                    p.x=dummy.x;p.z=dummy.z;
                    Cast(3);
                    yield return LobbyWait(()=>CastCooldown(Mine(),"skill",3)>0,hero+" extra ability");
                }
                if(hero=="kaltsit")
                {
                    yield return LobbyWait(()=>battlefield.SmokeReady("Units/kaltsitpet201"),"pet art");
                    Cast(3);
                    yield return LobbyWait(()=>PetDeployed(Mine()),"deploy Mon3tr");
                    yield return LobbyShot("24-kaltsit-deployed");
                    Cast(3);
                    yield return LobbyWait(()=>!PetDeployed(Mine()),"recall Mon3tr");
                    foreach(int skill in new[]{0,1})Order(new BattleOrder{type="learn",i=skill});
                    yield return LobbyWait(()=>OperatorRank(Mine(),0)>0 && OperatorRank(Mine(),1)>0,"pet skills");
                    Cast(3);
                    yield return LobbyWait(()=>PetDeployed(Mine()),"redeploy Mon3tr");
                    TapPetSkill(Mine(),0);
                    LobbyCheck(pendingPetSkill==0,"deployed pet waits for second press");
                    yield return LobbyWait(()=>CastCooldown(Mine(),"skill",0)>0,"pet single tap");
                    LobbyCheck(PetDeployed(Mine()) && pendingPetSkill<0,"single tap keeps position");
                    TapPetSkill(Mine(),1);
                    TapPetSkill(Mine(),1);
                    yield return LobbyWait(()=>CastCooldown(Mine(),"skill",1)>0 && !PetDeployed(Mine()),"double tap recall");
                    LobbyCheck(pendingPetSkill<0,"pet double tap consumed once");
                }
                if(hero=="ray" || hero=="magallan")
                {
                    int i=hero=="ray"?0:1;
                    Order(new BattleOrder{type="learn",i=i});
                    yield return LobbyWait(()=>OperatorRank(Mine(),i)>0,hero+" learn");
                    Cast(i);
                    yield return LobbyWait(()=>localView.trioSummons209?.Length>0,hero+" companion state");
                    string key=hero=="ray"?"Units/raysand209":"Units/magfrost209";
                    yield return LobbyWait(()=>localView.trioSummons209.Any(u=>u.owner==LocalId &&
                        battlefield.SmokeVisibleToken(u.id,key)),hero+" visible companion "+key);
                }
                if(hero=="chongyue")
                {
                    bool enabled=Mine().op250.empower;
                    TogglePower();
                    yield return LobbyWait(()=>Mine().op250.empower!=enabled,"Chongyue power");
                }
                yield return LobbyShot("25-"+hero);
                if(HasCommand(hero))
                {
                    touchLayoutSmoke=true;
                    yield return LobbyShot("25-touch-"+hero);
                    touchLayoutSmoke=false;
                }
                CloseLocal();
                yield return null;
            }

            options.training=false;options.draft=true;options.team="E";options.hero="chen";options.map="sanctuary-forest-185";
            foreach(var rival in new[]{"theresis","duke234"})
            {
                LaunchDeployment(true,duke:rival=="duke234");
                yield return LobbyWait(()=>localView!=null && !frontTransition,"trial "+rival,35);
                LobbyCheck(options.team=="A" && activeMap.id=="prts-duel149h" && localView.roster.Any(u=>u.hero==rival),"trial setup "+rival);
                yield return LobbyShot("26-"+rival);
                CloseLocal();
                LobbyCheck(!options.trial && !options.dukeTrial && options.team=="E" && options.draft &&
                    options.map=="sanctuary-forest-185","trial restore");
                yield return null;
            }
            options.hero="talulah";options.team="A";options.draft=false;
            options.scrim=new[]{"talulah","kaltsit","qiubai","ray","lee","hellagur","crownslayer","chongyue","skadi","magallan"};
            LaunchDeployment(false);
            yield return LobbyWait(()=>localView!=null && !frontTransition,"new operators 5v5",60);
            LobbyCheck(options.scrim.All(h=>localView.roster.Any(u=>u.hero==h)),"new lineup");
            yield return LobbyShot("27-team");
            score=true;
            yield return LobbyShot("28-lineup");
            score=false;
            CloseLocal();
            Debug.Log("OPERATOR_PLAYER_PASS 10-operator 5v5, extra casts, power, commands, summons and both trials");
        }

#if UNITY_STANDALONE_WIN
        IEnumerator VerifyLocalPlans()
        {
            LobbyCheck(!string.IsNullOrEmpty(PlayerPlans59.TestRoot),"isolated plan storage");
            yield return null;
            Navigate(HallPage.Loadout);
            yield return LobbyShot("90-loadout");
            string initial=options.hero;
            LobbyCheck(Open86(),"open loadout");
            LobbyCheck(frontPlan86.hero.id==initial,"wrong loadout operator "+initial);
            var plan=frontPlan86;
            var choices=new[]{"arena_1001","arena_1036","arena_1028"};
            for(int i=0;i<choices.Length;i++)
            {
                LobbyCheck(plan.Select(i) && plan.Draft(true,false) && plan.Place(choices[i]),"plan draft "+i);
                plan.name="测试配装 "+(i+1);
                LobbyCheck(plan.Commit(i==1),"plan commit "+i+" "+plan.hint);
            }
            frontPlan86=null;
            LobbyCheck(Open86() && frontPlan86.shelf.active==1,"active slot persisted");
            plan=frontPlan86;
            for(int i=0;i<choices.Length;i++)
                LobbyCheck(plan.Select(i) && plan.items.Count==1 && plan.items[0]==choices[i],"restore slot "+i);
            plan.Select(1);
            yield return LobbyShot("91-plans");
            var layout=SmokeHallLayout();
            float width=layout.width*layout.scale,height=layout.height*layout.scale;
            float w=Mathf.Min(1080,width-MenuEdge(width)*2);
            float x=(width-w)*.5f;
            plan.name="  ";
            LobbyCheck(plan.Dirty && !plan.Commit(true),"empty name blocked");
            yield return LobbyTap(x+192,98);
            LobbyCheck(planChange==PlanChange.Slot && plan.slot==1,"dirty slot protected");
            yield return LobbyShot("91a-protect");
            yield return LobbyTap(width*.5f+150,height*.5f+54);
            LobbyCheck(planChange==PlanChange.Slot && plan.slot==1,"failed save keeps changes");
            yield return LobbyTap(width*.5f-163,height*.5f+54);
            LobbyCheck(planChange==PlanChange.None && plan.Dirty,"continue editing");
            yield return LobbyTap(x+192,98);
            yield return LobbyTap(width*.5f,height*.5f+54);
            LobbyCheck(plan.slot==0 && !plan.Dirty && plan.items[0]==choices[0],"discard restores selected slot");
            LobbyCheck(!plan.Place(choices[0]) && plan.items.Count==1,"duplicate unique equipment rejected");
            LobbyCheck(plan.Draft(true,false) && !plan.Commit(true) && plan.shelf.active==1,"empty draft cannot activate");
            yield return LobbyTap(x+w-164,25);
            LobbyCheck(planDirectory,"browse from plan");
            equipmentDetail=frontCatalog.items.First(item=>item.id==choices[2]);
            yield return LobbyShot("91b-directory");
            yield return HallClick(new Rect(layout.width-274,layout.height-80,222,54));
            LobbyCheck(!planDirectory && plan.items.Count==1 && plan.items[0]==choices[2] && plan.Dirty,"add to draft only");
            LobbyCheck(plan.Commit(true,true) && plan.shelf.slots[0].items[0]==choices[0] && plan.items[0]==choices[2],
                "recommendations keep personal slots and draft");
            LobbyCheck(plan.Select(1) && plan.Commit(true),"re-enable saved plan");
            frontPlan86=null;
            SelectPracticeMenu();
            options.hero=initial;
            LaunchDeployment(false);
            yield return LobbyWait(()=>!frontTransition && InputCaster()?.customBuild171?.Length==1,"active plan applied",60);
            LobbyCheck(InputCaster().customBuild171[0]==choices[1],"loadout in practice");
            SwitchPanel(BattlePanel.Store);
            yield return LobbyShot("92-equipped");
            CloseLocal();
            Debug.Log("PORT_PLANS_PASS slots=3 active=2 saved, reopened and applied to practice");
        }

        IEnumerator VerifyPort(string[] args)
        {
            bool Only(string value)=>Array.IndexOf(args,value)>=0;
            if(Only("-portPlans")){yield return VerifyLocalPlans();yield break;}
            if(Only("-portFour")){yield return ExerciseFourFx17(lobbyFolder);yield break;}
            if(Only("-portTrio")){yield return ExerciseTrioFx(lobbyFolder);yield break;}
            if(Only("-portEffects")){yield return EffectsSmoke254(lobbyFolder);yield break;}
            if(Only("-portShots")){yield return HexProjectileSmoke(lobbyFolder);yield break;}
            bool hex=Only("-portHex"),shop=Only("-portShop"),court=Only("-portCourt"),knight=Only("-portKnight");
            bool all=!hex && !shop && !court && !knight;
            if(hex || all)yield return HexPcSmoke(lobbyFolder);
            if(knight || all)yield return HexSummonSmoke(lobbyFolder);
            if(shop || all)
            {
                SelectPracticeMenu();
                options.hero="chen";
                LaunchDeployment(false);
                yield return LobbyWait(()=>localView!=null && !frontTransition,"local shop",60);
                yield return PrtsShopSmoke(lobbyFolder);
                CloseLocal();
                yield return null;
            }
            if(court || all)
            {
                SelectPracticeMenu();
                options.hero="chen";
                LaunchDeployment(true,duke:true);
                yield return LobbyWait(()=>localView!=null && !frontTransition,"Duke trial",60);
                yield return CourtViewSmoke(lobbyFolder);
                CloseLocal();
                yield return null;
            }
        }
#endif

        void SelectPracticeMenu()
        {
            ResetHall();
            options.scrim=null;options.draft=false;options.training=true;options.team="A";
            options.map="prts-duel149h";options.record=false;
            options.summons=new[]{"flash","heal"};
        }

        IEnumerator VerifyWebLobby(string origin)
        {
            LobbyCheck(Uri.TryCreate(origin,UriKind.Absolute,out var url) && url.Host=="127.0.0.1" && url.Scheme=="http","loopback only");
            SetConnectionTab(2);
            server=origin;
            options.team="A";options.hero="chen";options.map="prts-duel149h";options.draft=true;
            yield return Enter(true);
            yield return LobbyWait(()=>room!=null && connected && !busy,"web create");
            ToggleLobbyBp();
            yield return LobbyWait(()=>!SeatPending && !LobbyBP,"web disable BP");
            ToggleLobbyBp();
            yield return LobbyWait(()=>!SeatPending && LobbyBP,"web enable BP");
            yield return LobbyShot("web-room");
            BeginSeatEdit();
            InspectCard(RosterHero("eyja"));
            SetSupport(editSpells,"barrier");
            SaveSeat();
            yield return LobbyWait(()=>!editingSeat && !SeatPending && options.hero=="eyja","web loadout");
            ReadyForBattle(true);
            yield return LobbyWait(()=>!SeatPending && LobbyMine.ready,"web ready");
            ReadyForBattle(false);
            yield return LobbyWait(()=>!SeatPending && !LobbyMine.ready,"web unready");
            ReadyForBattle(true);
            yield return LobbyWait(()=>!SeatPending && LobbyMine.ready,"web re-ready");
            StartLobbyBattle();
            yield return LobbyWait(()=>!SeatPending && draftView!=null,"web BP");
            BackToLobby();
            yield return LobbyWait(()=>!SeatPending && draftView==null && !LobbyMine.ready,"web BP cancel");
            ReadyForBattle(true);
            yield return LobbyWait(()=>!SeatPending && LobbyMine.ready,"web ready");
            StartLobbyBattle();
            yield return LobbyWait(()=>!SeatPending && draftView!=null,"web BP reopened");
            InspectCard(RosterHero("ulpian"));
            ConfirmDraft();
            yield return LobbyWait(()=>!SeatPending && draftView.phase=="pick" && DraftTurnMine,"web pick");
            var pick=draftView.available.Contains("talulah")?"talulah":
                draftView.available.First(h=>h!="theresis" && h!="duke234");
            InspectCard(RosterHero(pick));
            yield return LobbyShot("web-pick");
            ConfirmDraft();
            yield return LobbyWait(()=>!SeatPending && draftView?.phase=="confirm","web confirm");
            yield return LobbyShot("web-confirm");
            ConfirmDraft();
            yield return LobbyWait(()=>localView!=null,"web deploy",50);
            LobbyCheck(localView.units.Any(u=>u.id==LocalId && u.hero==pick),"web battle hero");
            yield return LobbyShot("web-battle");
            string capability=webCapability;
            yield return LobbyAction("leave","{}");
            LobbyCheck(room==null,"web leave");

            // Host a second room on the same loopback fixture to exercise join.
            webCapability=capability;
            Packet other=null;
            yield return Post("create",JsonUtility.ToJson(new Entry{team="A",hero="chen",name="网页房主",
                mapId="prts-duel149h",summons=new[]{"barrier","heal"},fillAI=true}),s=>other=JsonUtility.FromJson<Packet>(s));
            LobbyCheck(other?.room!=null,"web fixture host");
            options.hero=capability!=null?"kaltsit":"eyja";
            options.team="E";
            code=other.room.code;
            // Stop a join after the request left the client but before handling
            // its reply. Re-enter the same one-seat team to catch ghost seats.
            var joining=Enter(false);
            LobbyCheck(joining.MoveNext() && busy && checkingWeb,"web version request");
            yield return joining.Current;
            LobbyCheck(joining.MoveNext() && joining.Current is IEnumerator && !checkingWeb,"web submit");
            var submit=(IEnumerator)joining.Current;
            LobbyCheck(submit.MoveNext(),"web submit in flight");
            CancelWebEntry();
            LobbyCheck(!busy && !JoinedRoom,"immediate cancel");
            yield return submit.Current;
            while(submit.MoveNext())yield return submit.Current;
            LobbyCheck(!joining.MoveNext() && !busy && !JoinedRoom,"late join discarded");
            yield return Enter(false);
            yield return LobbyWait(()=>room!=null && connected && LobbyMine!=null && !busy,"web join");
            LobbyCheck(!LobbyHost && LobbyPlayers.Length==2 && LobbyMine.hero==(capability!=null?"kaltsit":"eyja"),"web guest seat");
            yield return LobbyShot("web-guest");
            yield return LobbyAction("leave","{}");
            webCapability=capability;token=other.token;
            yield return Post("leave","{}",null);
            ResetSession();
            Debug.Log("WEB_LOBBY_PASS create, seat, ready, unready, cancel, BP, battle, in-flight cancellation, guest rejoin and leave");
        }
    }
}
#endif

