using System;
using System.Linq;
using System.Collections.Generic;
using System.Threading.Tasks;
using UnityEngine;

namespace AshLan
{
    [Serializable] public class BattleOrder
    {
        public string type, target, action, op, id;
        public string lane,grantId,form,cardId,token;
        public int round;
        public bool ai,minions,jungle;
        public string[] items;
        public int i, slot, value,tier;
        public bool enabled;
        public bool autoAttack199, resumeMove;
        public float x, z;
        public Point p;

        // JsonUtility writes a null string as "". The rules distinguish
        // an absent target (pick automatically) from an invalid explicit ID.
        [Serializable] struct AutomaticAttack
        {
            public string type;
            public bool autoAttack199;
            public Point p;
        }

        public string CommandJson()
        {
            if (type == "attack" && autoAttack199 && string.IsNullOrEmpty(target))
                return JsonUtility.ToJson(new AutomaticAttack {type = type, autoAttack199 = true, p = p});
            string json=JsonUtility.ToJson(this);
            if(type=="skill" && string.IsNullOrEmpty(target))
                json=json.Replace("\"target\":\"\"","\"target\":null");
            return json;
        }
    }

    public sealed partial class LanClient
    {
        EmbeddedMatch localMatch;
        Battlefield battlefield;
        MapData activeMap;
        NativeRoom nativeRoom;
        string hostAddress="127.0.0.1";
        string LocalId => room!=null?id:nativeRoom?.PlayerId??"local";
        readonly MatchOptions options = new MatchOptions { map=MapData.TideId, grandSanctuary=true };
        Snapshot localView;
        double tickDebt;
        int roomSteps;
        bool roomInput;
        // At most one unpublished step. Inputs share the VM's FIFO so an order
        // submitted during a tick is applied before the following tick.
        Task<Snapshot> pendingStep;
        readonly Queue<(Task<bool> result,string type,int slot)> orderResults=
            new Queue<(Task<bool>,string,int)>();
        bool scheduledBattle;
        Action afterScheduledStep;
        readonly Queue<Task<bool>> remoteOrders=new Queue<Task<bool>>();
        Vector2 selectScroll, storeScroll;
        bool store,tactics,score;
        const string ShopSearchControl="battle-shop-search";
        bool storeTextFocused,releasePanelFocus;
        enum BattlePanel { None, Store, Score, Tactics, Network, Menu, Attributes }

        void SwitchPanel(BattlePanel panel)
        {
            waitingCast=null;
            CancelPointerDrag();
            marketPressed=false;
            panelFinger=-1;
            if(TouchInterface){EndTouchPan();mobileTouches.Reset(Input.touchCount>0);ResetTouchAttack();}
            if(dockMenu && buttonDraft!=null)EndButtonEdit();
            dockMenu=panel==BattlePanel.Menu && !dockMenu;
            attributesOpen=panel==BattlePanel.Attributes && !attributesOpen;
            attributeShortcut=default;
            nextStatSample=0;
            attributePress=default;
            if(dockMenu || attributesOpen)
            {
                aiming=null;
                DismissDesktopAim(Time.frameCount);
                ResetCursorAttack();
                EndCameraGesture();
                battlefield?.CancelMapPing();
                if(movement.Read(Vector2.zero,Time.unscaledTime,false,true))Order(new BattleOrder{type="move"});
            }
            monitoredRoom=panel==BattlePanel.Network && CanMonitor && !MonitorOpen?nativeRoom:null;
            monitorRefresh=0;
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            CloseBook127();
            if(ChoosingNearl258)aiming=null;
#endif
            choosingNearlTarget=false;
            if(store)
            {
                merchantLine=null;
                showShopFilters=editingBuild=detailsOnly=false;
                CloseRecipe();
                shopCatalog.choosingStat=false;
                if(Array.IndexOf(foldedQuality,true)>=0)
                {
                    Array.Clear(foldedQuality,0,foldedQuality.Length);
                    storeScroll=Vector2.zero;
                }
            }
            store=panel==BattlePanel.Store && !store;
            score=panel==BattlePanel.Score && !score;
            tactics=panel==BattlePanel.Tactics && !tactics;
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            if(practiceUi27?.editing==true){releasePanelFocus=true;practiceUi27.editing=false;}
#endif
            if(tactics)tacticsScroll=Vector2.zero;
            if(store || score || tactics || attributesOpen || MonitorOpen){aiming=null;emoteOpen=false;}
            if(storeTextFocused)releasePanelFocus=true;
            storeTextFocused=false;
        }

        void ReadPanelKeys(bool escape,bool scoreboardKey,bool shopKey)
        {
            #if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(escape && page127!=null){Back127();return;}
#endif
            if(store && escape && !editingBuild && !shopCatalog.choosingStat && recipePage?.history.Count>0){BackRecipe();return;}
            if(store && escape && shopCatalog.choosingStat){shopCatalog.choosingStat=false;return;}
            if(dockMenu && buttonDraft!=null)return;
            if(escape){aiming=null;SwitchPanel(BattlePanel.None);return;}
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            if(tactics && practiceUi27?.editing==true)return;
#endif
            if(store && storeTextFocused)return;
            if(CanMonitor && Input.GetKeyDown(KeyCode.F8))SwitchPanel(BattlePanel.Network);
            else if(scoreboardKey)SwitchPanel(BattlePanel.Score);
            else if(shopKey)SwitchPanel(BattlePanel.Store);
            else if(localView?.cost!=null && Input.GetKeyDown(KeyCode.L))SwitchPanel(BattlePanel.Tactics);
        }

        void ResetBattlePanels()
        {
            ClearBattleExit();
            SwitchPanel(BattlePanel.None);
            query="";
            ResetShopEditor();
            shopCatalog.Clear();
            storeScroll=tacticsScroll=scoreScroll=Vector2.zero;
        }

        void RememberStoreFocus(string control)
        {
            storeTextFocused=store && control==ShopSearchControl;
        }
        Vector2 tacticsScroll;
        string aiming, query = "";
        int slot;
        MovementInput movement;
        bool cancelMovement;
        readonly string[] summonerIds = {"flash","ignite","heal","ghost","barrier","exhaust","smite"};

        void OpenLocal()
        {
            try {
                localMatch = new EmbeddedMatch(true,false,matchSettings); notice = "";
                ConfigureCatalog();
            }
            catch (Exception e)
            {
                localMatch?.Dispose();
                localMatch = null;
                notice = e.Message;
                Debug.LogException(e);
            }
        }

        void ConfigureCatalog()
        {
            LoadCustomMaps();
            if (frontCatalog != null)
            {
                var maps = localMatch.Catalog.maps.ToDictionary(m => m.id);
                var displayOrder = frontCatalog.maps.Select(m => m.id).Where(maps.ContainsKey);
                localMatch.Catalog.maps = displayOrder.Union(localMatch.Catalog.maps.Select(m => m.id))
                    .Select(id => maps[id]).ToArray();
                frontCatalog.maps = localMatch.Catalog.maps;
            }
            options.unlocked=PlayerPrefs.GetInt("theresisTrial")==1;
            options.dukeUnlocked=PlayerPrefs.GetInt("dukeTrial234")==1;
            if(options.unlocked || options.dukeUnlocked)
            {
                var heroes=localMatch.Catalog.heroes.ToList();
                if(options.unlocked)heroes.Add(localMatch.UnlockedHero());
                if(options.dukeUnlocked)heroes.Add(localMatch.UnlockedHero("duke234"));
                localMatch.Catalog.heroes=heroes.ToArray();
            }
        }

        ResourceRequest roomArenaAsset;
        readonly HashSet<string> roomHeroes=new HashSet<string>();
        readonly List<ResourceRequest> roomLoads=new List<ResourceRequest>();
        bool roomStaged;

        void WarmRoom(string map,Seat[] seats=null)
        {
            if(nativeRoom?.InternetCode==null || nativeRoom.Playing || battlefield!=null)return;
            if(roomLoads.Count==0)
            {
                roomLoads.Add(Resources.LoadAsync<Shader>(BattleEffectPool.ShaderPath));
                media.QueueDockIcons(roomLoads,options.hero,options.summons);
            }
            if(roomArenaAsset==null && (map=="prts-duel149h" || map==MapData.SanctuaryId))
                roomArenaAsset=Resources.LoadAsync<GameObject>("Battlefields/"+map);
            void Queue(string hero)
            {
                if(string.IsNullOrEmpty(hero) || roomHeroes.Count>=10 || !Array.Exists(BattleCatalog.heroes,h=>h.id==hero) ||
                    !roomHeroes.Add(hero))return;
                roomLoads.Add(Resources.LoadAsync<TextAsset>("Actors/"+hero));
                roomLoads.Add(Resources.LoadAsync<GameObject>("Operators/"+hero));
            }
            Queue(options.hero);
            if(seats!=null)foreach(var seat in seats)Queue(seat.hero);
        }

        void ReleaseRoomArt()
        {
            roomHeroes.Clear();
            roomLoads.Clear();
            roomArenaAsset=null;
            if(roomStaged)ReleaseDeploymentArt();
            roomStaged=false;
        }

        ArenaArt RoomArena(MapData map)
        {
            if(!roomStaged || loadingArena==null || !loadingArena.isDone || loadingArena.Result?.Length!=1)return null;
            var instance=loadingArena.Result[0];
            return instance!=null && instance.mapId==map.id?instance:null;
        }

        void BeginLocal(bool solo=false)
        {
            try
            {
                var map=nativeRoom?.Host==true?localMatch.BeginRoom(options):
                    solo?localMatch.BeginSolo(options):localMatch.Begin(options);
                PrepareLocalField(map,RoomArena(map));
                ReleaseRoomArt();
                CommitLocalView(localMatch.Step(0));
            }
            catch (Exception e) { notice = e.Message; Debug.LogException(e); }
        }

        void PrepareLocalField(MapData map,ArenaArt prepared=null)
        {
            battleSkills.Clear();
            activeMap=map;
            StartRecording();
            PrepareBattleFloor(map);
            OpenBattlefield(map,prepared,options.training);
        }

        void PrepareBattleFloor(MapData map)
        {
            if(map.id==MapData.TideId || Battlefield.AuthoredArena(map)==null)arena.Configure(map);
            else arena.Clear();
        }

        void OpenBattlefield(MapData map,ArenaArt prepared=null,bool training=false)
        {
            battlefield=new Battlefield(arenaCamera,map,arena.Texture,prepared,room!=null && ReferenceEquals(map,webMap),training){SmoothMovement=true,ReduceFlashes=LessFlash,MinimapMedia=media};
            // Input runs before the first HUD repaint. Both must use the same camera.
            FitBattleViewport(Screen.height/InterfaceScale);
        }

        void FitBattleViewport(float height) =>
            battlefield.Viewport(new Rect(0,0,1,1),(DockHeight+DockGap)/Mathf.Max(1,height));

        void CommitLocalView(Snapshot view)
        {
            localView=view;
#if UNITY_STANDALONE_WIN
            trialAttempt29=options.trial?view?.trialMatch29:null;
            trialResult29=null;
            ResetReport35();
#if !UNITY_EDITOR
            ResetMatch259();
#endif
#endif
            if (view.roster!=null && Array.Exists(view.roster,seat=>seat?.hero=="patriot"))
            {
                NorthAssets.Warm();
                Battlefield.WarmNorthEffects();
            }
            scheduledBattle=room==null && (nativeRoom==null || nativeRoom.Host) && localMatch.CanSchedule;
            afterScheduledStep=null;
            if(scheduledBattle)
            {
                // Capture the room and VM for this match only. Publish on the VM
                // thread as soon as a tick is ready, ahead of the next render.
                if(nativeRoom!=null)
                {
                    var host=nativeRoom;
                    var engine=localMatch;
                    afterScheduledStep=()=>host.Publish(engine);
                }
                if(recording!=null)localMatch.ArchiveStep=WriteReplayPart;
            }
            media.Reset();
            SyncCombatView(localView);
            ConfigureBattleCamera();
            PrepareMatchAssets();
            tickDebt = 0;
            roomSteps=0;
            roomInput=false;
            movement = default;
            notice = "";
            BeginBattleShopping();
        }

        void PrepareMatchAssets()
        {
            StartCoroutine(PrepareWave(battlefield));
            StartCoroutine(PrepareLineup(battlefield,localView.roster));
            StartCoroutine(PrepareAudio(battlefield,localView.roster));
        }

        void BeginGuestView()
        {
            ConfigureBattleCamera();
            media.Prime(localView,LocalId);
            PrepareMatchAssets();
            BeginBattleShopping();
        }

        // Guests and matches without a deployment screen receive the same
        // warmup, paced one public roster entry at a time.
        System.Collections.IEnumerator PrepareLineup(Battlefield field,Unit[] roster)
        {
            foreach(var seat in roster??Array.Empty<Unit>())
            {
                if(field!=battlefield)yield break;
                var hero=seat?.hero;
                if(string.IsNullOrEmpty(hero) || field.HasArt(hero))continue;
                var metadata=Resources.LoadAsync<TextAsset>("Actors/"+hero);
                yield return Resources.LoadAsync<GameObject>("Operators/"+hero);
                if(!metadata.isDone)yield return metadata;
                if(field!=battlefield)yield break;
                field.PrepareHeroArt(hero);
                yield return null;
            }
        }

        IEnumerable<string> CommonArt()
        {
            foreach(string key in new[]{"meleeA","meleeE","rangedA","rangedE","siegeA","siegeE"})
                yield return "Units/"+key;
            if(lanes!=null)yield break;
            if(localView?.roster!=null && Array.Exists(localView.roster,u=>u?.hero=="silence2"))
                yield return "Units/medicalDrone";
            if(!MapData.SupportsJungle(activeMap?.id))yield break;
            foreach(string key in new[]{"blue","red","wolf","raptor","gromp","golem"})
                yield return "Neutrals/"+key;
        }

        System.Collections.IEnumerator PrepareWave(Battlefield field)
        {
            foreach(string path in CommonArt())
            {
                if(field!=battlefield)yield break;
                var metadata=Resources.LoadAsync<TextAsset>(path);
                yield return Resources.LoadAsync<Texture2D>(path);
                if(!metadata.isDone)yield return metadata;
                if(field!=battlefield)yield break;
                var frames=field.PrepareCommonFrames(path);
                while(field==battlefield && frames.MoveNext())yield return frames.Current;
                yield return null;
            }
        }

        System.Collections.IEnumerator PrepareAudio(Battlefield field,Unit[] roster)
        {
            foreach(string path in media.MatchClips(roster))
            {
                if(field!=battlefield)yield break;
                var request=Resources.LoadAsync<AudioClip>(path);
                yield return request;
                if(field!=battlefield)yield break;
                media.PrepareClip(path,request.asset as AudioClip);
            }
        }

        void CloseLocal()
        {
            fistGesture=FistGesture.None;
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            if(practiceUi27?.editing==true)releasePanelFocus=true;
            practiceUi27=null;
#endif
            ResetHexState();
            emoteOpen=false;
            emotePendingUntil=0;
#if UNITY_STANDALONE_WIN
            frameWindow=default;
#endif
            options.hexMode=false;
            StopPlans59();
#if UNITY_STANDALONE_WIN
            EndTrial35();
            trialAttempt29=trialResult29=null;
#endif
            waitingCast=null;
            ClearRelease();
            ReleaseRoomArt();
            CancelDeployment();
            scheduledBattle=false;
            afterScheduledStep=null;
            remoteOrders.Clear();
            pendingStep=null;
            orderResults.Clear();
            CloseRulesDuel();
            rulesTraining?.Dispose();
            rulesTraining = null;
            FinishRecording();media?.Reset();playingReplay=null;library=false;webSetup=false;
            pendingPetSkill=-1;
            statusStamp=default;operatorHint=null;
            mobileTouches.Reset();movement=default;cancelMovement=false;touchWindup=false;
            draftView=null;
            ResetLobby();
            ResetHall();
            rawMap=null;grabbed=null;
            nativeRoom?.Dispose();nativeRoom=null;options.seats=null;
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
            EndCrystal257();
#endif
            battlefield?.Dispose();battlefield=null;
            if (frontCatalog != null && localMatch?.Catalog != null)
            {
                frontCatalog.maps = localMatch.Catalog.maps;
                var trialHero = Array.Find(frontCatalog.heroes, h => h.id == "theresis");
                if (trialHero != null) trialHero.unavailable = PlayerPrefs.GetInt("theresisTrial") != 1;
                var duke = Array.Find(frontCatalog.heroes, h => h.id == "duke234");
                if (duke != null) duke.unavailable = PlayerPrefs.GetInt("dukeTrial234") != 1;
            }
            localMatch?.Dispose(); localMatch = null; localView = null;
            battleSkills.Clear();
            RestorePracticeSelection();
            ResetBattlePanels();
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            ResetNearl258();
#endif
            aiming = null; selected = null; notice = "";
            arena.Clear();
        }

#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
        bool axisWindup257E;
#endif
        void LateUpdate()
        {
            // A mobile decode submitted in Update may already be available
            // before rendering. Never wait for it or render two views per frame.
            try { nativeRoom?.PresentGuestFrame(); }
            catch(Exception e){CloseLocal();notice=e.Message;return;}
#if UNITY_ANDROID && !UNITY_EDITOR
            SampleMobileBattle();
#endif
#if UNITY_STANDALONE_WIN
            frameWindow.Observe(Time.realtimeSinceStartupAsDouble,Application.isFocused,!TouchInterface && ShowFrameHud);
#endif
            SyncDraftCues();
            battlefield?.AnimateOperators(playingReplay!=null?(float?)replayTime:null);
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
            if(finale257!=null)AdvanceCrystal257();
#if UNITY_STANDALONE_WIN
            else if(report35!=null)AdvanceReport35();
#endif
#endif
            UpdateEnemyHover();
        }

        void SyncCombatView(Snapshot view)
        {
            bool live=playingReplay==null;
            battlefield.SyncProjected57(view,options.team,LocalId,null,live,live && room==null && nativeRoom==null);
        }

        void PlayCombatAudio(Snapshot view)
        {
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
            media.Play(view,LocalId,playingReplay==null,battlefield.TerrainVisible);
#else
            media.Play(view,LocalId);
#endif
        }

        void ApplyLiveFrame(Snapshot view,int steps=1,bool publish=true)
        {
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
            bool lastHit257=!string.IsNullOrEmpty(view?.winner) && localView!=null && string.IsNullOrEmpty(localView.winner);
#endif
            if(!scheduledBattle && nativeRoom?.Host==true && (publish || !string.IsNullOrEmpty(view.winner)))
                nativeRoom.Publish(localMatch);
            localView=view;
            SyncCombatView(view);
            PlayCombatAudio(view);
#if UNITY_STANDALONE_WIN
            RecordTrial29(view);
#endif
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
            if(lastHit257)
            {
#if UNITY_STANDALONE_WIN
                if(options.trial)CaptureReport35(view);
#if !UNITY_EDITOR
                if(report35==null && room==null && nativeRoom==null && playingReplay==null)
                {
                    try{CaptureMatch259(view);}
                    catch(Exception e){Debug.LogWarning("PC259 retaining standard scoreboard: "+e.Message);ResetMatch259();}
                }
#endif
#endif
                StartCrystal257(view);
            }
#endif
            CheckShopPlan59();
            if(!scheduledBattle && recording!=null)WriteReplayPart(steps);
#if !UNITY_STANDALONE_WIN
            if(options.trial && nativeRoom==null && room==null && view.winner=="A")
            {
                var result=options.dukeTrial?view.dukeCompletion234:view.theresisTrial?.completion;
                string key=options.dukeTrial?"dukeTrial234":"theresisTrial";
                if(result?.winner=="A" && result.source=="baseDeath" && result.playerId=="local" &&
                   (options.dukeTrial || result.baseId=="baseE") && PlayerPrefs.GetInt(key)!=1)
                { PlayerPrefs.SetInt(key,1);PlayerPrefs.Save(); }
            }
#endif
        }

        void CollectLiveFrame()
        {
            while(remoteOrders.Count!=0 && remoteOrders.Peek().IsCompleted)
                remoteOrders.Dequeue().GetAwaiter().GetResult();
            while(orderResults.Count!=0 && orderResults.Peek().result.IsCompleted)
            {
                var order=orderResults.Dequeue();
                ShowOrderResult(order.result.GetAwaiter().GetResult(),order.type,order.slot);
            }
            if(pendingStep!=null && pendingStep.IsCompleted)
            {
                var frame=pendingStep.GetAwaiter().GetResult();
                pendingStep=null;
                ApplyLiveFrame(frame);
            }
        }

        void AdvanceLiveMatch()
        {
#if UNITY_STANDALONE_WIN
            if(soakDrain)return;
#endif
            // Collect first, then enqueue this frame's inputs ahead of its tick.
            // Cap accumulated debt as before, without rounding away a due tick.
            // Deployment can take hundreds of milliseconds in the editor. Its
            // loading frame and the first VM warm-up are not elapsed play time.
            bool opening = scheduledBattle && localView.time==0;
            // A solo pre-step precedes external input, so its first published frame
            // gets the same one-tick limit, including frames blocked on VM warm-up.
            if(scheduledBattle && nativeRoom==null && localView.time==.001f)opening=true;
            if(opening && pendingStep!=null)return;
            bool host=nativeRoom?.Host==true;
            double step=host?1.0/EmbeddedMatch.RoomHz:.05;
            tickDebt=Math.Min(tickDebt+Time.unscaledDeltaTime,opening ? step : .25);
            if(pendingStep!=null)return;
            int steps=Math.Min(movement.ReleasePending ? 1 : 5,(int)Math.Floor((tickDebt+.000001)/step));
            if(steps<1)return;
            tickDebt-=steps*step;
            // Keep the simulation at 40 Hz even when the relay needs fewer views.
            bool publish=true;
            if(host)
            {
                publish=nativeRoom.PublishDue(ref roomSteps,steps,roomInput);
                roomInput=false;
            }
            if(scheduledBattle)pendingStep=localMatch.ScheduleLiveStep(steps,afterScheduledStep,publish);
            else ApplyLiveFrame(localMatch.Step(steps),steps,publish);
            if(movement.AfterTick())Order(new BattleOrder{type="move"});
        }

        void OnApplicationFocus(bool focused)
        {
            if(!focused)
            {
                attributeShortcut=default;
                attributePress=default;
                if(FistHeld)EndFist(false);
                exitPress=default;
                battlefield?.CancelMapPing();
                waitingCast=null;
                cancelMovement=true;ResetCursorAttack();CancelPointerDrag();
                if(playingReplay==null && !duelSetup && (localView!=null || rulesTraining!=null))EndCameraGesture();
            }
            if(Application.isMobilePlatform)MobileActivation(false,!focused);
        }

#if UNITY_EDITOR_WIN
        void UpdateEditorFrameRate(bool focused, bool foreground)
        {
            // The Game view can keep drawing a full-resolution menu even with
            // Unity in the background. Keep matchmaking and deployment at 60.
            bool idle=!foreground && frontReady && !frontTransition && battlefield==null &&
                room==null && nativeRoom==null && draftView==null && !busy;
            bool active=battlefield!=null && foreground && focused && !Application.isBatchMode && playingReplay==null &&
                (rulesTraining!=null || (localView!=null && string.IsNullOrEmpty(localView.winner)));
            int target=active?120:idle?20:60;
            if(Application.targetFrameRate!=target)Application.targetFrameRate=target;
        }
#endif

        void Update()
        {
            battlefield?.ExpireMapPings();
            if(mobileGate.Paused)return;
            if(battlefield!=null)
                battlefield.HeroesOnly=!Application.isMobilePlatform && Application.isFocused && Input.GetKey(KeyCode.BackQuote);
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(Input.GetKeyDown(KeyCode.F11))ToggleFullscreen();
#endif
#if UNITY_EDITOR_WIN
            // Entering Play from the background can leave Game view focused
            // even while another application owns the desktop.
            bool foreground=UnityEditorInternal.InternalEditorUtility.isApplicationActive;
            UpdateEditorFrameRate(Application.isFocused, foreground);
            if(!foreground && battlefield!=null)cancelMovement=true;
#endif
            if (deployment!=null) return;
#if UNITY_STANDALONE_WIN
            if(selecting35)return;
#endif
            PollBattleExit();
            if(dockMenu && !LiveNetworkMatch)
            {
                // A local menu pauses only this simulation. The network pump
                // and host clock must keep running in a multiplayer room.
                ReadPanelKeys(Input.GetKeyDown(KeyCode.Escape),Input.GetKeyDown(KeyCode.Tab),
                    Input.GetKeyDown(MouseScheme ? KeyCode.P : KeyCode.B));
                return;
            }
            // Keep network pumps, remote orders and host ticks running. A solo
            // confirmation only freezes this match, never Unity's global clock.
            if (ExitPromptOpen && !LiveNetworkMatch)
            {
                if (rulesTraining != null) previousClockTime = ClockTime();
                return;
            }
            if (rulesTraining != null)
            {
                UpdateRulesTraining();
                return;
            }
            if(playingReplay!=null)
            {
                if(!pausedReplay && replayTime<replayInfo.duration)
                    try{Seek(replayTime+Time.unscaledDeltaTime*ReplaySpeeds[replaySpeed],true);}catch(Exception e){CloseLocal();notice=e.Message;}
                return;
            }
            if(nativeRoom!=null)
            {
                try
                {
                    nativeRoom.Pump();
                    if(!nativeRoom.Host && nativeRoom.PlayerId==null && !string.IsNullOrEmpty(notice))
                    {
                        ReleaseRoomArt();
                        nativeRoom.Dispose();
                        nativeRoom=null;
                        return;
                    }
                    if(!nativeRoom.Playing && !roomStaged && roomArenaAsset?.isDone==true)
                    {
                        roomStaged=true;
                        StageArena(roomArenaAsset.asset as GameObject);
                    }
                    if(nativeRoom.Reconnecting)battlefield?.ResetGuestMotion();
                }
                catch(Exception e){CloseLocal();notice=LobbyError(e);return;}
            }
            if(room!=null && room.phase=="playing" && webMap!=null && snapshot?.units!=null && snapshot!=localView)
            {
                bool initial=battlefield==null;
                if(initial){activeMap=webMap;OpenBattlefield(webMap);}
                if(!initial && !string.IsNullOrEmpty(localView?.winner))return;
                localView=snapshot;SyncCombatView(localView);
                if(initial)BeginGuestView();else PlayCombatAudio(localView);
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
                if(!initial && !string.IsNullOrEmpty(localView.winner))StartCrystal257(localView);
#endif
            }
            if(room==null && draftView!=null && Time.unscaledTime>=draftRefresh)
            { draftRefresh=Time.unscaledTime+.3f;AdvanceDraft(); }
            if (localView == null || !string.IsNullOrEmpty(localView.winner))
            {
                if (ExitPromptOpen) ResolveBattleExit(BattleExitPress.Action.Stay);
                return;
            }
            bool localTicks=room==null && (nativeRoom==null || nativeRoom.Host);
            try
            {
                if(localTicks)
                {
                    CollectLiveFrame();
                    if(!string.IsNullOrEmpty(localView.winner))return;
                }
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
                ObserveNearl258();
#endif
                if (!BlockBattleInput) ReadBattleControls(localTicks);
                else if(FistHeld)EndFist(false);
                NorthFollowCursor();
                if(localTicks)AdvanceLiveMatch();
            }
            catch (Exception e) { CloseLocal(); notice = e.Message; Debug.LogException(e); }
        }

#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
        bool DefeatedSeat257E(Unit me) => !TouchInterface && rulesTraining==null && playingReplay==null &&
            me!=null && me.kind=="hero" && !me.alive;

        void ClearDeathInput257E()
        {
            // Drop queued attacks and casts while keeping the camera and menus available.
            waitingCast=null;
            ResetCursorAttack();
            CancelPointerDrag();
            selected=null;
            desktopSuggestion=null;
            pendingPetSkill=-1;
            if(aiming!="training176")aiming=null;
            if(movement.Read(Vector2.zero,Time.unscaledTime,true,true))
                Order(new BattleOrder{type="move"});
        }
#endif

        void ReadBattleControls(bool localTicks)
        {
#if UNITY_STANDALONE_WIN
            if(soakActive)return;
#elif UNITY_ANDROID && !UNITY_EDITOR
            if(androidPairLog!=null)return;
#endif
#if UNITY_STANDALONE_WIN
            if(!TouchInterface && !store && !dockMenu && !MonitorOpen && Input.GetKeyDown(KeyCode.F3))
                ToggleFrameHud();
#endif
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            bool defeated257E=DefeatedSeat257E(InputCaster());
            if(defeated257E)ClearDeathInput257E();
#endif
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(ChoosingNearl258)
            {
                ReadBattleCamera(true);
                if(movement.Read(Vector2.zero,Time.unscaledTime,localTicks,true))Order(new BattleOrder{type="move"});
                ReadNearl258(dockMenu || MonitorOpen || cancelMovement,Input.GetKeyDown);
                cancelMovement=false;
                return;
            }
#endif
            if(emoteOpen && Input.GetKeyDown(KeyCode.Escape)){emoteOpen=false;return;}
            if(!dockMenu && !MonitorOpen && !attributesOpen && ReadHexKeys())
            {
                CancelPointerDrag();
                ResetCursorAttack();
                if(movement.Read(Vector2.zero,Time.unscaledTime,localTicks,true))
                    Order(new BattleOrder{type="move"});
                return;
            }
            DropCoolingAim();
            bool escape=Input.GetKeyDown(KeyCode.Escape);
            ReadPanelKeys(escape,Input.GetKeyDown(KeyCode.Tab),
                Input.GetKeyDown(MouseScheme ? KeyCode.P : KeyCode.B));
            bool panelTap=ReadAttributesInput(escape);
            if(Application.isMobilePlatform && !attributesOpen && !panelTap && !store && !tactics && !dockMenu && !MonitorOpen && !cancelMovement && !mobileGate.Blocked && !escape)
                panelTap=ReadBattleTouches();
            else panelFinger=-1;
            bool blocked=store || tactics || score || dockMenu || attributesOpen || MonitorOpen || cancelMovement || mobileGate.Blocked || panelTap ||
                (Application.isMobilePlatform && escape);
            UpdatePetTap(blocked || escape);
            ReadBattleCamera(blocked || escape);
            if(cancelMovement)DismissDesktopAim(Time.frameCount);
            cancelMovement=false;
            if(blocked || escape)waitingCast=null;
            if(blocked){queuedTouchTarget=null;CancelPointerDrag();mobileTouches.Reset(Application.isMobilePlatform && Input.touchCount>0);}
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(defeated257E)
            {
                if(!blocked && !escape && (Input.GetKey(KeyCode.LeftControl) || Input.GetKey(KeyCode.RightControl)))
                {
                    ReadCastKey(KeyCode.Q,0,true);
                    ReadOperatorKeys(InputCaster(),true);
                }
                if(!blocked && !escape && aiming=="training176")ReadDesktopBattlePointer();
                return;
            }
#endif
            Vector2 dir=blocked ? Vector2.zero : Vector2.ClampMagnitude(mobileTouches.Move + KeyboardDirection(), 1);
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            // As on touch, refresh only the physical direction still held when
            // the confirmed swing ends. A released or reversed axis never replays.
            bool winding257E=!blocked && !TouchInterface && !MouseScheme && dir!=Vector2.zero &&
                InputCaster()?.attack188?.phase=="windup";
            if(axisWindup257E && !winding257E && !blocked && !TouchInterface && !MouseScheme && dir!=Vector2.zero)
                movement.RefreshHeldDirection();
            axisWindup257E=winding257E;
#endif
            if(movement.Read(dir,Time.unscaledTime,localTicks,blocked))
                Order(new BattleOrder{type="move",x=dir.x,z=dir.y});
            if(PumpFist(blocked || escape))return;
            if(battlefield.ChoosingMapPing || pingInputFrame==Time.frameCount)return;
            if(!blocked && !TouchInterface && Input.GetKeyDown(KeyCode.M))largeMini=!largeMini;
            if (blocked || CancelDesktopInput(escape))
            {
                if(releaseKey!=KeyCode.None)DismissDesktopAim(Time.frameCount);
                ResetCursorAttack();return;
            }
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            if(!TouchInterface && battlefield!=null && Input.GetKeyDown(KeyCode.J))
                battlefield.ShowAllBuildingRanges78=!battlefield.ShowAllBuildingRanges78;
#endif
            bool learn=Input.GetKey(KeyCode.LeftControl) || Input.GetKey(KeyCode.RightControl);
            if(!TouchInterface && localView?.balanceP0==true &&
                (Input.GetKeyDown(KeyCode.Alpha4) || Input.GetKeyDown(KeyCode.Alpha5)))
            {
                PressVision(InputCaster(),Input.GetKeyDown(KeyCode.Alpha4)?0:1);
                return;
            }
            ReadCastKey(KeyCode.Q,0,learn);
            ReadOperatorKeys(InputCaster(),learn);
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(ChoosingNearl258)return;
#endif
            ReadCastKey(MouseScheme?KeyCode.D:KeyCode.F,0,summon:true);
            ReadCastKey(MouseScheme?KeyCode.F:KeyCode.G,1,summon:true);
            if (Input.GetKeyDown(MouseScheme ? KeyCode.B : KeyCode.T) || (!MouseScheme && Input.GetKeyDown(KeyCode.Y)))
            {
                Order(new BattleOrder {type="recall"});
                return;
            }
            PollCastRelease();
            // A ground click on the very frame the cooldown ends belongs to
            // this swing. Capture the route before polling consumes the tap.
            bool steerFirst=pendingCursorAttack && Input.GetMouseButtonDown(1) && aiming==null;
            if(steerFirst)ReadDesktopBattlePointer();
            bool cursorAttack=ReadCursorAttack();
            if(aiming==null && (cursorAttack || Input.GetKeyDown(KeyCode.V)) && suppressLeftFrame!=Time.frameCount && !Input.GetMouseButtonDown(0))
            {
                var area=DesktopBattleArea(out var cursor);
                if(cursorAttack)AttackNearestInRange(area,cursor);
                else AttackAtCursor(area,cursor);
            }
            if(!steerFirst)ReadDesktopBattlePointer();
            SendReadyFollowUp();
        }
        static Rect MiniRect(Rect area)
        {
            area=MobileSafe(area);
            float size=Mathf.Min(136,Mathf.Floor(area.height*.25f));
            return new Rect(area.x+5,area.y+5,size,size);
        }
        void ShowBattleTip(string text)
        {
            cooldownTip=text;
            cooldownTipUntil=Time.unscaledTime+1.5f;
        }

        void SkillKeyDown(int index,bool learn)
        {
            if(learn && index<3)
            {
                DismissDesktopAim(Time.frameCount);
                var unit=InputCaster();
                if(!CanRank123(unit,index))
                {
                    ShowBattleTip(unit.points<=0?"没有可用的技能点":RankHint123(unit)??"该技能已满级或尚未达到升级等级");
                    return;
                }
                UiSound(UiCue.Select);
                Order(new BattleOrder{type="learn",i=index});
            }
            else if(!TryUlpianReturn(index))BattleHotkey("skill",index);
        }

        static AimShape SkillGuide(ContentEntry hero,int index)
        {
            if (hero?.aim == null || (uint)index >= hero.aim.Length) return null;
            var guide = hero.aim[index];
            // Older catalogue rows used a circle at Q's endpoint. Preserve their
            // actual range, width and mana even when no rule packet is available.
            if (hero.id == "ulpian" && index == 0 && guide?.shape == "circle")
            {
                guide = guide.Copy();
                guide.shape = "capsule";
                guide.radius = guide.width * .5f + SkillFootprint.LineAllowance;
            }
            return guide;
        }

        // Fallbacks for recordings and legacy callers without a skill profile.
        static readonly AimShape SpringSelf125 = new AimShape {shape="self"};
        static readonly AimShape SpringLine125 = new AimShape {shape="line",range=18,radius=2.1f};
        static readonly AimShape ExusiaiDashGuide = new AimShape {shape="line",range=5,mana=40};

        static AimShape VisibleSkillGuide(ContentEntry hero,int index,Unit unit,string team)
        {
            var guide = SkillGuide(hero,index);
            var data = guide?.Parameters;
            if (index == 2 && hero?.id == "typhon" && unit?.typhonShotsP0 > 0) return SpringSelf125;
            if (hero?.id == "eyja" && index == 2 && unit?.spring125 != null)
            {
                if (unit.spring125.phase == 2) return SpringSelf125;
                return guide?.shape == "line" ? guide : SpringLine125;
            }
            if (hero?.id == "patriot") return NorthGuide(index,unit,guide);
            var context = ContextGuide(unit,index,guide);
            if (context != null) return context;
            if (hero?.id == "exusiai" && index == 0 && data == null) return ExusiaiDashGuide;
            if (index == 2 && SunCharge.Ready(unit))
                return data?.Variant(guide,"line",(float?)data.Mechanism?["dashRange"] ?? SunCharge.Reach,
                    (float?)data.Mechanism?["dashContact"] ?? SunCharge.Radius) ?? SunCharge.Guide;
            if (index == 2 && hero?.id == "ulpian" && UlpianRecast.Allied(unit,team))
            {
                if (UlpianRecast.Ready(unit,team)) return null;
                if (unit.ulpianR == 1 && guide != null)
                {
                    float radius = guide.width * .5f + (data?.LinePadding ?? SkillFootprint.LineAllowance);
                    if (data != null) return data.Variant(guide,"capsule",guide.range,radius);
                    var result = guide.Copy();
                    result.shape = "capsule";
                    result.radius = radius;
                    return result;
                }
            }
            if (data != null && unit != null)
            {
                // Touch drag scales with the same per-rank/stance range drawn
                // by the indicator. Leave ordinary point and direction orders intact.
                if (unit.hero == "chongyue" && index == 1 && unit.op250?.empower == true && unit.op250.power > 0)
                    return data.Variant(guide,"cone",(float?)data.Skill?["empoweredRange"] ?? guide.range);
                if (unit.hero == "skadi" && index == 2)
                    return data.Variant(guide,"circle",unit.skadi210?.eStages > 0 ? unit.skadi210.rRange :
                        SkillParameters.Rank(data.Mechanism?["range"],unit,2,guide.range),guide.radius);
                if (unit.hero == "schwarz" && index == 0 && unit.skillStock?.rActive == true)
                    return data.Variant(guide,"line",data.AdjustRange(SkillParameters.Rank(
                        data.Hero["mechanics149m"]?["r"]?["range"],unit,2,unit.range)),guide.radius);
            }
            if (hero?.id == "dionysus" && index == 0 && unit?.dioReach126 > 0 && data == null && guide != null)
            {
                var result = guide.Copy();
                result.range = unit.dioReach126;
                return result;
            }
            return guide;
        }

        Unit ReturnCaster(int index)
        {
            if(index!=2 || localView?.units==null || !string.IsNullOrEmpty(localView.winner))return null;
            string self=LocalId;
            foreach(var u in localView.units)
                if(u?.id==self && UlpianRecast.Ready(u,options.team))return u;
            return null;
        }

        static BattleOrder ReturnOrder(Unit caster,string team)
        {
            if(!UlpianRecast.Ready(caster,team))return null;
            var p=new Point {x=caster.anchor.x,z=caster.anchor.z};
            return new BattleOrder {type="skill",i=2,slot=2,p=p,x=p.x,z=p.z};
        }

        bool TryUlpianReturn(int index)
        {
            if(index!=2)return false;
            var order=ReturnOrder(ReturnCaster(index),options.team);
            if(order==null)return false;
            aiming=null;
            suppressLeftFrame=Time.frameCount;
            battlefield?.ShowReturnPulse(order.p,SkillGuide(ActiveOperator(InputCaster()),2));
            Order(order);
            return true;
        }

        AimShape CurrentAim(int index)
        {
            if(BattleCatalog?.heroes==null || localView?.units==null)return null;
            string self=LocalId;
            foreach(var unit in localView.units)
            {
                if(unit.id!=self)continue;
                return VisibleSkillGuide(ActiveOperator(unit),index,unit,options.team);
            }
            return null;
        }

        bool SkillUsesGround(int index)
        {
            switch(CurrentAim(index)?.shape)
            {
                case "line": case "cone": case "circle": case "square": case "capsule":
                case "area": case "point": case "dash": return true;
                default:return false;
            }
        }

        // A tap can wait for one ready frame. Repeats exist only while the key
        // is physically held, so releasing during recovery cannot queue a shot.
        bool pendingCursorAttack, cursorHeld, cursorRepeat, bufferedHeroesOnly, resumeBufferedMove, cursorSteering;
        string bufferedCursorTarget,heldCursorTarget;
        Vector2 bufferedCursorPoint;
        float cursorBufferExpires,cursorBufferClock;
        const float CursorHoldDelay=.12f, CursorTapDuration=.2f;
        bool SustainCursorAttack => cursorHeld && Time.unscaledTime-cursorPressedAt>=CursorHoldDelay;
        float cursorPressedAt;

        void ResetCursorAttack()
        {
            resumeBufferedMove=bufferedHeroesOnly=pendingCursorAttack=cursorHeld=cursorRepeat=cursorSteering=false;
            bufferedCursorTarget=heldCursorTarget=null;
            cursorBufferExpires=cursorBufferClock=0;
        }

        void SteerCursorAttack()
        {
            if(cursorHeld)cursorSteering=true;
            if(pendingCursorAttack)resumeBufferedMove=true;
        }

        bool ReadCursorAttack() => PollCursorAttack(Input.GetKeyDown(KeyCode.A),Input.GetKey(KeyCode.A),
            aiming!=null || !MouseScheme || cancelMovement || Input.GetKeyDown(KeyCode.Escape) || Input.GetKeyDown(KeyCode.V) ||
            Input.GetKeyDown(KeyCode.B) || dockMenu,Input.GetMouseButtonDown(0),
            Time.unscaledTime);

        bool PollCursorAttack(bool pressed,bool held,bool blocked,bool click,float now)
        {
            if(blocked){ResetCursorAttack();return false;}
            if(pressed || !pendingCursorAttack)
            {
                resumeBufferedMove=bufferedHeroesOnly=false;
                bufferedCursorTarget=null;
                cursorBufferExpires=cursorBufferClock=0;
            }
            if(pressed || !held){cursorSteering=false;heldCursorTarget=null;}
            if(pressed)cursorPressedAt=now;
            if(cursorHeld && !held && now-cursorPressedAt>=CursorTapDuration)pendingCursorAttack=false;
            cursorHeld=held && (pressed || cursorHeld);
            cursorRepeat=!pressed && !pendingCursorAttack && cursorHeld;
            bool requested=pressed || pendingCursorAttack || cursorRepeat;
            pendingCursorAttack=false;
            return !click && requested;
        }

        Unit CursorTarget(Rect area,Vector2 cursor,string self)
        {
            // Bound a tap on both clocks, even when the first poll found no
            // target. Never mark an expired tap as having fired in Battlefield.
            if(!cursorHeld && cursorBufferExpires!=0 &&
                (Time.unscaledTime>cursorBufferExpires || battlefield.SnapshotTime>cursorBufferClock))
            {ResetCursorAttack();return null;}
            // A stationary pointer is not a retarget when the camera or a
            // minion moves. Allow a deliberate re-aim until the next ground order.
            bool buffered=bufferedCursorTarget!=null;
            bool preserve=resumeBufferedMove || (cursor-bufferedCursorPoint).sqrMagnitude<=36;
            var enemy=battlefield.CursorAttack(area,cursor,self,cursorRepeat,out bool waiting,bufferedHeroesOnly,
                preserve?bufferedCursorTarget:null,!cursorRepeat && (!buffered || !preserve),
                cursorSteering && cursorRepeat?heldCursorTarget:null);
            pendingCursorAttack=waiting && !cursorRepeat;
            if(!pendingCursorAttack)
            {
                bufferedCursorTarget=null;
                cursorBufferExpires=cursorBufferClock=0;
            }
            else
            {
                if(cursorBufferExpires==0)
                {
                    const float window=Battlefield.CursorBuffer+.1f;
                    cursorBufferExpires=Time.unscaledTime+window;
                    cursorBufferClock=battlefield.SnapshotTime+window;
                }
                if(enemy!=null){bufferedCursorTarget=enemy.id;bufferedCursorPoint=cursor;}
            }
            // Releasing the modifier during cooldown must not turn this tap into a minion attack.
            bufferedHeroesOnly=pendingCursorAttack && (bufferedHeroesOnly || battlefield.HeroesOnly);
            if(waiting)return null;
            if(cursorHeld)heldCursorTarget=enemy?.id??heldCursorTarget;
            return enemy;
        }

        void AttackNearestInRange(Rect area,Vector2 cursor)
        {
            if(!BattlePointerReady || aiming!=null || dockMenu || !WorldInput(area,cursor) || BattleMini(area).Contains(cursor))return;
            #if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(PointPatient128(area,cursor,false))return;
#endif
            var enemy=CursorTarget(area,cursor,LocalId);
            if(enemy!=null)AttackTarget(enemy,true);
        }

        void AttackAtCursor(Rect area,Vector2 cursor)
        {
            // Hover attacks use the same visible hit boxes and explicit target
            // as a left click. Keep the original auto attack for an empty pick.
            if(WorldInput(area,cursor) && !BattleMini(area).Contains(cursor))
            {
                #if UNITY_STANDALONE_WIN && !UNITY_EDITOR
                if(PointPatient128(area,cursor,false))return;
#endif
                var enemy=battlefield.PickTarget(area,cursor,options.team,false,true);
                if(enemy!=null){AttackTarget(enemy);return;}
            }
            if(!battlefield.HeroesOnly)AutoAttack();
        }

        void AttackTarget(Unit enemy,bool cursorAttack=false)
        {
            selected=enemy.id;
            bool drag=cursorAttack && pointerDrag==PointerDrag.Move && Input.GetMouseButton(1);
            // A queued tap can mature after the player has already released the right button.
            bool resume=drag || cursorAttack && (SustainCursorAttack || resumeBufferedMove);
            resumeBufferedMove=false;
            Order(new BattleOrder{type="attack",action=cursorAttack?"cursorAttack":null,target=enemy.id,
                resumeMove=resume,p=new Point{x=enemy.x,z=enemy.z}});
        }

        void AutoAttack()
        {
            var me=Array.Find(localView.units,u=>u.id==LocalId);
            if(me!=null)Order(new BattleOrder{type="attack",autoAttack199=true,p=new Point{x=me.x,z=me.z}});
        }

        Unit InputCaster()
        {
            if(localView?.units==null)return null;
            string self=LocalId;
            foreach(var u in localView.units)if(u?.id==self)return u;
            return null;
        }

        // A recharge clock may run while the owner still has a charge or a recast.
        // Keep input, previews and both HUDs on the same confirmed match state.
        float CastCooldown(Unit me,string action,int index)
        {
            if(me==null || index<0)return 0;
            if(action=="summon")return Remaining(me.sumCd,index);
            if(action!="skill")return 0;
            // Deployment warms the dock for a real operator before committing
            // the first snapshot. There is no clock for timed recasts yet.
            if(localView==null)return Remaining(me.skillCd,index);
            // The recast is free. Never rewrite the running first-cast cooldown.
            if(index==2 && me.hero=="saria" && CalciumState.Read(me) is CalciumState calcium)
                return calcium.phase=="ready" || calcium.phase=="brace"?0:Mathf.Max(.01f,calcium.remaining);
            if(index==2 && SunCharge.Ready(me))return 0;
            if(SunCharge.Blocked(me,index))
                return Math.Max(Remaining(me.skillCd,index),Math.Max(me.nearlLock2513,me.nearlDash2513));
            if(me.hero=="eyja" && me.spring125!=null)
            {
                var spring=me.spring125;
                if(index==2 && spring.phase==2)return 0;
                float left=Mathf.Max(.01f,spring.end-localView.time);
                if(index==2 && spring.phase==1)return left;
                if(spring.phase==3)return Mathf.Max(left,Remaining(me.skillCd,index));
            }
            if(index==3)
            {
                if(me.hero=="kaltsit")return me.kaltsit201?.rebuildRemaining??0;
                if(me.hero=="talulah")return me.talulah202?.extraCooldown??0;
                if(me.hero=="chongyue" && me.op250?.activeE>0)return 0;
                return me.op250?.extraCd??0;
            }
            var stock=me.skillStock;
            if(stock!=null)
            {
                if(index==1 && (me.hero=="surtr" || me.hero=="mlynar") && stock.eWindow>0)
                    return stock.eDelay<.0001f?0:stock.eDelay;
                if(me.hero=="jian")
                {
                    float gate=Mathf.Max(0,stock.lockEnd-localView.time);
                    if(index==2 && stock.r>0 && stock.rEnd>localView.time)return gate;
                    if(index==1)gate=Mathf.Max(gate,stock.eGate-localView.time);
                    return Mathf.Max(gate,Remaining(me.skillCd,index));
                }
                if(index==1 && (me.hero=="bagpipe" || me.hero=="haruka"))
                    return Mathf.Max(stock.eDelay,Remaining(me.skillCd,index));
                if(me.hero=="wisdel" && (index==1 && stock.eActive || index==2 && stock.rActive) ||
                    (me.hero=="schwarz" || me.hero=="exusiai") && index==2 && stock.rActive ||
                    me.hero=="ceobe" && index==1 && stock.eActive)return 0;
            }
            if(me.hero=="logos" && me.logos195?.Active(index)==true)return 0;
            if(me.hero=="duke234" && me.duke234?.castRemaining>0)
                return Mathf.Max(Remaining(me.skillCd,index),me.duke234.castRemaining);
            if(me.hero=="skadi" && index==1 && me.skadi210?.eWindowRemaining>0)return me.skadi210.eNextIn;
            // The normal cooldown on W's Q is the next recharge, even while
            // the second grenade is available after the short firing gap.
            if(index==0 && me.hero=="cqbw" && me.cqbw1514?.qCharges>0)return me.cqbw1514.qReadyGap;
            if(me.hero=="ray" && (index==0 && (me.trio209?.qPhase=="recall" || me.trio209?.qPhase=="roll") ||
                index==2 && me.trio209?.rPhase=="select"))return 0;
            if(me.hero=="talulah" && index==1 && me.talulah202?.wRemaining>0)return 0;
            if(me.hero=="crownslayer" && (index==0 && me.op250?.activeQ>0 || index==2 && me.op250?.activeR>0))return 0;
            if(index==0 && me.hero=="saria" && me.saria1511?.charges>0)return me.saria1511.shotLock;
            if(index==0 && me.hero=="zuole" && me.zlQCharges>0)return 0;
            if(index==1 && TexasRecast(me,localView,options.team) ||
                index==2 && UlpianRecast.Ready(me,options.team))return 0;
#if UNITY_STANDALONE_WIN
            if(!TouchInterface && me.skill28!=null && me.skill28.TryDelay(index,out float delay))return delay;
#endif
            return Remaining(me.skillCd,index);
        }

        string cooldownTip;
        float cooldownTipUntil;
        bool Aim(string action,int index)
        {
            waitingCast=null;
            ClearRelease();
            desktopSuggestion=null;
            var me=InputCaster();
            if(FistHeld)return false;
            if(action=="skill" && SunCharge.Blocked(me,index))
            {
                aiming=null;
                cooldownTip=ChargeHint(me);
                cooldownTipUntil=Time.unscaledTime+Math.Max(me.nearlLock2513,me.nearlDash2513);
                return false;
            }
            float cd=CastCooldown(me,action,index);
            if(cd>0 && !(action=="skill" && NearFollowUp(me,index,cd)))
            {
                if(aiming=="skill" || aiming=="summon")aiming=null;
                cooldownTip=(action=="summon"?"召唤师技能":"技能")+$"冷却中    {Mathf.Ceil(cd*10)/10:0.0} 秒";
                cooldownTipUntil=Time.unscaledTime+.8f;
                return false;
            }
            if(action=="skill")
            {
                var guide=SkillGuide(ActiveOperator(me),index);
                var block=SkillBlocked(me,index,guide);
                if(block!=null)return RejectCast(CastExplanation(me,index,guide,block));
            }
            if(action=="skill" && index==2 && me?.hero=="nearl2" && !SunCharge.Ready(me) &&
               playingReplay==null && (TouchInterface || connected || room!=null || nativeRoom!=null || !string.IsNullOrEmpty(token)))
            {
                if(localView?.roster==null || !Array.Exists(localView.roster,row=>RosterTarget52(me,row)))
                    return RejectCast("当前没有存活的敌方干员");
                // R1 uses the public scoreboard even on a phone. R2 only consumes a direction.
                if(!score)SwitchPanel(BattlePanel.Score);
                choosingNearlTarget=true;
                aiming=null;
                return false;
            }
            TrackAim(me,action,index);
            cooldownTipUntil=0;
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(action!="training176" && DefeatedSeat257E(me)){aiming=null;return false;}
            if((action=="skill" || action=="summon") && HeldDrag257E)dragGate257E=DragGate257E.Aim;
            else
#endif
                CancelPointerDrag();
            armedCharge=action=="skill" && index==2 && SunCharge.Ready(me);
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(armedCharge)nearlCount258=0;
#endif
            dockMenu=false;aiming=action;slot=index;store=false;
            return true;
        }

        bool DropCoolingAim()
        {
            if(aiming!="skill" && aiming!="summon")return false;
            var me=InputCaster();
            if(aiming=="skill" && slot==2 && FistHeld)
            {
                var state=CalciumState.Read(me);
                if(state?.phase=="brace" && fistGesture!=FistGesture.Recast)fistObserved=true;
                bool valid=fistGesture==FistGesture.Recast?state?.phase=="ready":
                    state?.phase=="brace" || !fistObserved && state==null && Remaining(me?.skillCd,2)<=0;
                if(me?.hero=="saria" && me.alive && me.stun<=0 && valid)return false;
                EndFist(false);
                return true;
            }
            if(aiming=="skill" && slot==2 && me?.hero=="nearl2" && armedCharge!=SunCharge.Ready(me))
            {
                RejectCast("技能阶段已变化，请重新施放");
                return true;
            }
            if(aiming=="skill" && slot==armedSlot && armedHero!=null &&
                (me?.hero!=armedHero || NextCast(me,slot).label!=armedFollowUp || GestureMode(me,slot)!=armedMode))
            {
                RejectCast("技能阶段已变化，请重新施放");
                return true;
            }
            if(aiming=="skill" && me!=null && slot==armedSlot && armedHero!=null &&
                SkillBlocked(me,slot,SkillGuide(ActiveOperator(me),slot)) is string why)
            {
                RejectCast(CastExplanation(me,slot,SkillGuide(ActiveOperator(me),slot),why));
                return true;
            }
            float cd=CastCooldown(me,aiming,slot);
            if(cd<=0 || aiming=="skill" && NearFollowUp(me,slot,cd))return false;
            aiming=null;
            ClearRelease();
            return true;
        }
        void Order(BattleOrder order)
        {
            if(order.type=="attack" && SunCharge.Blocked(InputCaster(),0))
            {
                ResetCursorAttack();
                return;
            }
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if((order.type=="attack" || order.type=="moveTo" || order.type=="skill" || order.type=="summon" ||
                order.type=="heal" || order.type=="recall" || order.type=="item160" ||
                order.type=="move" && (order.x!=0 || order.z!=0)) && DefeatedSeat257E(InputCaster()))
            {aiming=null;return;}
#endif
            if((order.type=="attack" || order.type=="skill" || order.type=="summon" || order.type=="heal" ||
                order.type=="recall" || order.type=="item160" || order.type=="wardAttackP0" || order.type=="hexCast206" || order.type=="hexActive206")
                && InputCaster()?.Rider125==true)
            {
                aiming=null;
                pendingCursorAttack=false;
                ResetCursorAttack();
                cooldownTip="骑乘中 · 仅可移动，火山自动索敌";
                cooldownTipUntil=Time.unscaledTime+.72f;
                return;
            }
            if(order.type!="move")
            {
                queuedTouchTarget=null;
                waitingCast=null;
            }
            if(order.type=="skill" && !ResolveCommand(InputCaster(),order))return;
            bool guiding=order.type=="skill" && order.i==2 && order.action=="punchAim";
            if(!guiding && order.type!="moveTo" && order.type!="move" && order.type!="northAim")
            {
                pendingCursorAttack=false;
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
                if(!HoldAfterOrder257E(order))
#endif
                    if(order.action!="cursorAttack" || !order.resumeMove)CancelPointerDrag();
                if(order.type=="recall"){ResetTouchAttack();aiming=null;selected=null;dockMenu=false;}
                if(order.type=="recall" || order.type=="attack" && order.action!="cursorAttack")ResetCursorAttack();
            }
            if(order.type=="move" && (order.x!=0 || order.z!=0) || order.autoAttack199)selected=null;
            if(!guiding)battlefield?.NoteCommand(order);
            if(room!=null)
            {
                QueueWeb(WebCommandJson(order),order.type);return;
            }
            if(nativeRoom!=null && !nativeRoom.Host)
            {
                int sequence=nativeRoom.SendOrder(order);
                if(sequence>0)
                {
                    bool managed=order.type=="skill" && order.i==2 && InputCaster()?.hero=="saria";
                    if(!managed)battlefield?.PredictOrder(order,sequence);
                    if(!managed && order.type=="skill" && CastCooldown(InputCaster(),"skill",order.i)<=0)
                        battlefield?.PreviewSkill(order,sequence);
                }
                return;
            }
            string command=order.CommandJson();
            if(nativeRoom?.Host==true)roomInput=true;
            int resultSlot=ReferenceEquals(edit59?.order,order)?edit59.ticket:order.i;
            if(scheduledBattle)orderResults.Enqueue((localMatch.ScheduleOrder(command),guiding?"northAim":order.type,resultSlot));
            else if(guiding)localMatch.Order(command);
            else ShowOrderResult(localMatch.Order(command),order.type,resultSlot);
        }

        const string RejectedOrder="当前无法执行该操作";
        float orderNoticeUntil;
        string orderReason;
        string RejectionHint(string type,int index)
        {
            if(type=="cost")return "兵线购买失败，请查看全队费用和冷却状态";
            if(localView?.units==null)return RejectedOrder;
            string self=LocalId;
            foreach(var me in localView.units)
            {
                if(me.id!=self)continue;
                if(type=="recall")return me.alive?"当前状态无法回城":"阵亡时无法回城";
                if(type=="learn" && (uint)index<4)
                {
                    if(me.points<=0)return "没有可用的技能点";
                    int level=NextRankLevel(me,index);
                    if(level==0)return "该技能已满级";
                    if(me.level<level)return "升至 "+level+" 级可升级此技能";
                }
                if(type=="skill")
                {
                    if(me.skillLv!=null && (uint)index<me.skillLv.Length && me.skillLv[index]==0)
                        return "技能尚未学习，请先升级";
                    if(CastCooldown(me,type,index)>0)return "技能冷却中";
                    var guide=SkillGuide(ActiveOperator(me),index);
                    var reason=SkillBlocked(me,index,guide);
                    if(reason!=null)return CastExplanation(me,index,guide,reason);
                    if(me.stun>0)return "受控期间无法施放";
                    if(OperatorTargeting.Placement(me,index))return "请在可通行区域选择落点";
                    if(OperatorTargeting.Locked(me,index))return OperatorTargeting.Hint(me.hero,guide?.Parameters);
                }
                if(type=="summon" && Remaining(me.sumCd,index)>0)return "召唤师技能冷却中";
                break;
            }
            return RejectedOrder;
        }

        void ShowOrderResult(bool accepted,string type,int index)
        {
            if(type=="northAim") return;
            if(type=="customBuild171")PlanAnswer59(index,accepted);
            // Held movement repeats every 100 ms. It must not erase the reason
            // a skill failed, or replace it with an unrelated movement warning.
            if((type=="move" || type=="moveTo") && notice==RejectedOrder && Time.unscaledTime<orderNoticeUntil)return;
            notice=accepted?"":RejectedOrder;
            if(accepted)return;
            orderReason=RejectionHint(type,index);
            orderNoticeUntil=Time.unscaledTime+2;
        }

        void LocalPoint(Point point, Unit enemy)
        {
            if(FistHeld)return;
            if(DropCoolingAim())return;
            if(aiming==HexCast){CommitHexTarget(point);return;}
            if(aiming=="item160" && (PcItems30 || localView?.balanceP0==true))
            {
                CommitItem30(point,TouchInterface && localView?.balanceP0==true?enemy?.id:null);
                return;
            }
            if (aiming != null)
            {
                if(enemy==null && battlefield?.HeroesOnly==true && !(aiming=="skill" && OperatorTargeting.Locked(InputCaster(),slot)) &&
                    (aiming=="skill" && CurrentAim(slot)?.shape=="target" ||
                     aiming=="summon" && options.summons!=null && (uint)slot<options.summons.Length &&
                     (options.summons[slot]=="smite" || options.summons[slot]=="ignite" || options.summons[slot]=="exhaust")))
                {aiming=null;return;}
                if(aiming=="skill" && enemy==null)
                    battlefield?.AlignSkillDirection(point,LocalId,slot,CurrentAim(slot));
                string spell=AimedSummoner;
                if((spell=="ignite" || spell=="exhaust" || spell=="smite") && InputCaster() is Unit caster)
                {
                    enemy=battlefield.SummonerTarget(caster,spell,new Vector2(point.x,point.z),enemy);
                    if(enemy==null)
                    {
                        aiming=null;
                        cooldownTip=spell=="smite"?"请选择范围内的可见野怪":spell=="ignite"?"范围内无可见敌方干员":"范围内无有效目标";
                        cooldownTipUntil=Time.unscaledTime+.9f;
                        return;
                    }
                    point.x=enemy.x;point.z=enemy.z;
                }
                // A suggested visible actor supplies a bearing, never a lock-on.
                if(aiming=="skill" && slot==2 && armedCharge){enemy=null;point.release=true;}
                point.target=enemy?.id;
                var cmd = new BattleOrder {type=aiming, i=slot, slot=slot, p=point, target=enemy?.id, x=point.x,z=point.z};
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
                if(aiming=="training176" && PracticePanelVisible27 && localView.practice27?.enabled==true)
                {
                    aiming=null;
                    PracticePlace27(point);
                    return;
                }
#endif
                if(aiming=="skill" && slot==2 && InputCaster()?.hero=="viviana")
                    point.hold=HoldFlame;
                if (aiming=="training176") cmd.action="dummyAdd";
                if(aiming=="releaseR"){cmd.type="skill";cmd.p.release=true;}
                aiming = null;
                if(!WaitForFollowUp(cmd))Order(cmd);
            }
            else if (enemy != null) AttackTarget(enemy);
            else { selected=null; Order(new BattleOrder {type="moveTo",x=point.x,z=point.z}); }
        }

        void DrawLocal(float width, float height)
        {
            if(releasePanelFocus){GUI.FocusControl(null);releasePanelFocus=false;}
            if(rawMap!=null){DrawWorkshop(width,height);return;}
            if(library || playingReplay!=null){DrawReplay(width,height);return;}
            if (localView == null)
            {
                if (ControlsOpen || NeedsControlSetup) DrawControlSetup(width, height);
                else DrawSelection(width, height);
                return;
            }
            // The live touch HUD uses absolute rects. Touch input is polled
            // in Update. Preserve all pointer events and menu layout passes.
            if(TouchInterface && Event.current.type==EventType.Layout && !dockMenu && !MonitorOpen &&
                !store && !score && !tactics && string.IsNullOrEmpty(localView.winner))return;
            string self=LocalId;
            Unit me=null;
            foreach(var u in localView.units)if(u.id==self){me=u;break;}
            var hero=ActiveOperator(me);
            bool finished=!string.IsNullOrEmpty(localView.winner);
            PrepareBattleStyles();
            if(attributesOpen && !finished)
            {
                DrawAttributes(new Rect(0,0,width,height),me,hero);
                return;
            }
            if(dockMenu && !finished)
            {
                DrawBattleMenu(new Rect(0,0,width,height),me,hero);
                return;
            }
            if(MonitorOpen && !finished)
            {
                DrawHostMonitor(MobileSafe(new Rect(0,0,width,height)));
                return;
            }
            if(TouchInterface && score && !finished)
            {
                DrawTouchScore(TouchLayout(new Rect(0,0,width,height)),me,hero);
                return;
            }
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            if(options.training)PracticeSync27(me);
#endif
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(page127!=null)
            {
                if(ActiveBook127 && (openedScore127?(finished||score):(store&&!finished)))
                { DrawBook127(width,height);return; }
                CloseBook127();
            }
#endif
            if(finished || store || score || tactics)
            {
                if(finished)DrawSettlement(width,height,me,hero);
                else DrawBattleHeader(width,height,me,hero);
                if(localView==null || !(finished || store || score || tactics))return;
            }
            if(finished || score){DrawScoreboard(width,height);return;}
            if(store || tactics)
            {
                if(store)DrawStore(me,width,height);
                else DrawTactics(me,width,height);
                return;
            }
            var area=new Rect(0,0,width,height);
            // Snapshot the GUI-space pointer before updating the camera viewport and painting auxiliary overlays.
            var aimPointer=Event.current.mousePosition;
            var dock=BattleDock(area);
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            dockPointer127=Event.current.mousePosition;
            NearlMouse258(dock,me);
#endif
            bool hexUI=!TouchInterface && localView.hexMode && me?.hex254!=null;
            if(hexUI && (hexPanel || Event.current.isMouse && HexTop(area).Contains(Event.current.mousePosition)))
            {
                DrawHex254(area,me);
                return;
            }
            FitBattleViewport(height);
            Vector2? touchAim=TouchInterface?MobilePreview(area):null;
#if UNITY_STANDALONE_WIN
            if(smokeSkillPointer.HasValue)touchAim=smokeSkillPointer;
#endif
            if(!TouchInterface && Event.current.type==EventType.MouseDown && BuffBounds(dock,me,AmmoHidden).Contains(Event.current.mousePosition))
                Event.current.Use();
            var mini=BattleMini(area);
#if UNITY_STANDALONE_WIN
            if(!TouchInterface && Event.current.type==EventType.MouseDown &&
                PressEmote(mini,me,Event.current.mousePosition,Event.current.button))
            {Event.current.Use();return;}
            if(battlefield!=null)battlefield.FrameReadout=!TouchInterface && ShowFrameHud
                ?FrameHudBounds(mini,dock,battlefield.HasPitClockRow):default;
#endif
            if(!TouchInterface)
            {
                var buy=DesktopReinforcements(mini);
                if(buy.width>0 && GUI.Button(buy,GUIContent.none,GUIStyle.none))
                {
                    SwitchPanel(BattlePanel.Tactics);
                    return;
                }
                if(Event.current.type==EventType.MouseDown && buy.Contains(Event.current.mousePosition))Event.current.Use();
                var strip=DesktopScoreStrip(area);
                if(GUI.Button(strip,GUIContent.none,GUIStyle.none))
                {
                    SwitchPanel(BattlePanel.Score);
                    return;
                }
                if(Event.current.type==EventType.MouseDown && strip.Contains(Event.current.mousePosition))Event.current.Use();
            }
            if(!TouchInterface)ConsumePolledBattlePress(area);
            if(!TouchInterface && Event.current.type==EventType.MouseDown &&
                MobileBattleLayout.ZoomButton(mini).Contains(Event.current.mousePosition))
            {
                if(Event.current.button==0)largeMini=!largeMini;
                Event.current.Use();
            }
            if(!TouchInterface && Event.current.type==EventType.MouseDown && mini.Contains(Event.current.mousePosition))
            {if (Event.current.button <= 1) DesktopMinimapClick(battlefield.MinimapPoint(mini,Event.current.mousePosition));Event.current.Use();}
            DropCoolingAim();
            bool worldAim=aiming!=null;
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(ChoosingNearl258)worldAim=false;
#endif
            var guide=worldAim && aiming=="skill"?VisibleSkillGuide(hero,slot,me,options.team):aiming==HexCast?HexGuide():null;
            bool draggingAttack=TouchInterface && mobileTouches.Attacking && mobileTouches.AttackAiming;
            string cursorFocus=pendingCursorAttack?bufferedCursorTarget:cursorHeld && cursorSteering?heldCursorTarget:null;
            string priority=TouchInterface?battlefield.LockedEnemy(me,battlefield.PortraitLock)?.id:null;
            string locked=draggingAttack?touchFocus:queuedTouchTarget??priority??attackLock??battlefield.LockedEnemy(me,cursorFocus)?.id;
            var suggested=PreviewSuggestion(out bool lostTarget);
            if(Event.current.type==EventType.Repaint)
            {
                if(TouchInterface)
                {
                    var controls=TouchLayout(area);
                    battlefield.ScoreBounds=controls.Score;
                    PrepareTouchPortraits(controls,me?.alive==true && aiming==null && !dockMenu);
                }
                else battlefield.ScoreBounds=DesktopScoreStrip(area);
            }
            battlefield.HideAmmo=AmmoHidden;
            battlefield.AmmoArea=TouchInterface?default:AmmoBounds(dock,me);
            battlefield.Overlay(area,options.team,LocalId,mobileTouches.Attacking?touchFocus:locked??selected,
                worldAim,DesktopBattleClick,guide,DesktopPointerGroundOnly(),dock,mini,touchAim,worldAim && aiming=="skill"?slot:-1,
                TouchInterface && CancellingTouch(area)?null:AimedSummoner,TouchInterface,
                TouchInterface && ShowAttackGuide?mobileTouches.AttackDrag:(Vector2?)null,suggested,lostTarget,
                AimingWardP0?itemAim30.active:null,AimingWardP0 && TouchInterface?mobileTouches.FieldPreviewP0:null,aimPointer,
                !worldAim && playingReplay==null && !score && !dockMenu && CalciumState.PreviewArea(me),
                me?.hero=="saria"?SkillGuide(hero,2):null);
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            Rect practiceBounds=options.training?PracticeBounds27(mini,dock):default;
            if(practiceBounds.width>0)
            {
                var frame=battlefield.FrameReadout;
                battlefield.FrameReadout=frame.width<=0?practiceBounds:Rect.MinMaxRect(
                    Mathf.Min(practiceBounds.x,frame.x),Mathf.Min(practiceBounds.y,frame.y),
                    Mathf.Max(practiceBounds.xMax,frame.xMax),Mathf.Max(practiceBounds.yMax,frame.yMax));
            }
#endif
            if(me!=null && Event.current.type==EventType.Repaint)
                battlefield.DrawBuildingRanges78(area,me,dock,mini,!TouchInterface);
            battlefield.DrawCommandFeedback(area,mini,worldAim,locked);
            DrawMapTools(mini);
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            dockHover127=null;
#endif
            if(TouchInterface)
            {
                DrawMobileControls(area,hero);
                DrawTouchHud(area,me,hero);
            }
            else
            {
                DrawScoreStrip(DesktopScoreStrip(area),me,hero);
                DrawReinforcementButton(DesktopReinforcements(mini));
                DrawBattleDock(dock,me,hero);
#if UNITY_STANDALONE_WIN
                if(practiceBounds.width>0)PracticeMini27(practiceBounds);
                DrawFrameHud(mini,dock);
                if(!dockMenu)DrawEmotes(mini,me);
#endif
                if(hexUI)DrawHex254(area,me);
            }
            if(localView!=null)DrawEliminations(MobileSafe(area));
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(localView!=null && !hexPanel && !emoteOpen && !dockMenu)DrawNearl258(dock,me);
            if(dockHover127!=null && !hexPanel && !emoteOpen && aiming==null)Hover127(dockHover127,width,height,true);
#endif
        }

        void DrawSelection(float width, float height) => DrawDeployment(width, height);

        void OpenRoom(bool host,bool loopbackOnly=false,int loopbackPort=-1,string internetCode=null)
        {
            try
            {
                options.hexMode=options.training=options.trial=options.dukeTrial=false;
                BeginLobbyJoin(host);
                if(!host)
                {
                    options.unlocked=PlayerPrefs.GetInt("theresisTrial")==1;
                    options.dukeUnlocked=PlayerPrefs.GetInt("dukeTrial234")==1;
                }
                nativeRoom=new NativeRoom(options,BattleCatalog,host,hostAddress.Trim(),TerminalAlias,
                    loopbackOnly:loopbackOnly,loopbackPort:loopbackPort,enableUdp:true,internetCode:internetCode,tryDirect:tryDirect);
                nativeRoom.Received=ReceiveNative;
                WarmRoom(host?options.map:null);
                networkCaption=null;
                if(host)localMatch.PrimeRoom(options);
                else if(Application.isMobilePlatform)nativeRoom.EnableGuestDecoder();
                if(host)nativeRoom.RestoredSeat=id=>
                {
                    localMatch.Reconnect(id);
                    // A finished match has no next tick to refresh a reconnect.
                    if(!string.IsNullOrEmpty(localView?.winner))nativeRoom.Publish(localMatch);
                };
                if(host)nativeRoom.LostSeat=id=>{if(nativeRoom.Playing)localMatch.Disconnect(id);};
                notice="";
            }catch(Exception e)
            {
                ReleaseRoomArt();
                nativeRoom?.Dispose();nativeRoom=null;
                notice=LobbyError(e);
            }
        }

        void ReceiveNative(RoomMessage m)
        {
            if(m.type=="mapPing")
            {
                if(m.team==options.team && m.order!=null && string.IsNullOrEmpty(localView?.winner))
                    battlefield?.AddMapPing(m.order.i,new Vector2(m.order.x,m.order.z),Time.unscaledTime);
                return;
            }
            if(m.type=="balanceMismatch")
            {
                notice="有玩家的 5v5 规则版本不同，塔锁和视野提示可能不一致";
                return;
            }
            if(m.type=="skillMismatch")
            {
                notice="有玩家使用旧版技能，请全员更新至 0.5.13 同步版";
                return;
            }
            if(m.type=="welcome" || m.type=="lobby")
            {
                if(m.seats!=null && !nativeRoom.Playing && !nativeRoom.Drafting)
                    ReceiveLobby(Array.Find(m.seats,p=>p.id==LocalId));
                WarmRoom(nativeRoom.Map,m.seats);
                if(m.type=="welcome" && !m.springSkills125)
                    notice="房主使用旧版技能，本局按房主版本判定";
                else if(m.type=="welcome" && nativeRoom.StandardFive && m.balanceRevision!=NativeRoom.BalanceRevision)
                    notice="房主的 5v5 规则版本不同，本局以房主判定为准";
                return;
            }
            if(m.type=="draftCancelled")
            {
                draftView=null;leavePrompt=false;notice="房主已取消禁选，请重新准备";return;
            }
            if(m.type=="draft"){SetDraft(m.view);return;}
            if(m.type=="pick"||m.type=="confirm"||m.type=="swap")
            {
                AdvanceDraft(new DraftChoice{player=m.player,draftId=m.draftId,revision=m.revision,
                    swapAction=m.type=="swap"?m.swapAction:null,swapTarget=m.swapTarget,
                    pick=m.type=="pick"?m.hero:null,summons=m.type=="confirm"?m.summons:null});
                return;
            }
            if(m.type=="error"){notice=m.error;draftPendingUntil=seatPendingUntil=0;seatSaving=false;return;}
            if(m.type=="order")
            {
                if(!string.IsNullOrEmpty(localView?.winner))return;
                roomInput=true;
                if(scheduledBattle)remoteOrders.Enqueue(localMatch.ScheduleRemoteOrder(m.player,m.order,m.orderSequence));
                else localMatch.RemoteOrder(m.player,m.order,m.orderSequence);
                return;
            }
            if(m.type=="start")
            {
                editingSeat=leavePrompt=false;
                if(draftView!=null)
                {
                    var s=Array.Find(draftView.seats,row=>row.id==LocalId);
                    if(s!=null && draftView.phase=="complete"){options.hero=s.hero;options.summons=(string[])s.summons.Clone();}
                    draftView=null;
                }
                var map=string.IsNullOrEmpty(m.view)?NetworkProjection.Map(frontRules,m.map):JsonUtility.FromJson<Config>(m.view).map;
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
                EndCrystal257();
#endif
                battlefield?.Dispose();media.Reset();localView=null;activeMap=map;
                var prepared=RoomArena(map);
                PrepareBattleFloor(map);
                OpenBattlefield(map,prepared);
                ReleaseRoomArt();
            }
            if(m.type=="snapshot" && battlefield!=null)
            {
                bool initial=localView==null;
                // Keep the final frame stable when the host retransmits the result.
                if(!initial && !string.IsNullOrEmpty(localView.winner))return;
                localView=m.decoded??NetworkProjection.Native(m.view);
                battlefield.ConfirmGuestMotion(localView,LocalId,nativeRoom.PingMs);
                SyncCombatView(localView);
                if(initial)BeginGuestView();else PlayCombatAudio(localView);
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
                if(!initial && !string.IsNullOrEmpty(localView.winner))StartCrystal257(localView);
#endif
                tickDebt=0;
            }
        }
    }
}
