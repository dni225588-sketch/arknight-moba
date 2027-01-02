using System;
using System.Collections;
using System.Text;
using UnityEngine;
using UnityEngine.Networking;

namespace AshLan
{
    public sealed partial class LanClient : MonoBehaviour
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Launch() { if(FindObjectOfType<LanClient>()==null)new GameObject("灰烬交汇").AddComponent<LanClient>(); }

        string server = "http://127.0.0.1:8787", code = "", team = "E", endpoint, token, id;
        string notice = "", selected;
        Room room;
        Snapshot snapshot;
        readonly TacticalMap arena = new TacticalMap();
        bool busy, connected, loaded, sending;
        UnityWebRequest stream;
        int generation;
        float lastFrame;
        readonly System.Collections.Generic.Queue<string> pendingOrders=new System.Collections.Generic.Queue<string>();
        string lastQueuedMotion;
        bool orderedMoves;
        int motionSerial,activeMotions;
        const int MotionWindow=3;
        // Canonical key-up payload. One extra slot is reserved for a release
        // so a full movement window cannot keep the hero walking.
        const string StopMotion="{\"type\":\"move\",\"x\":0,\"z\":0}";
        bool webSetup,webAI=true;
        MapData webMap;
        [Serializable] sealed class WebConfig
        {
            public MapData map;
            public string[] heroIds;
        }
        System.Collections.Generic.HashSet<string> webHeroes;
        bool UnsupportedInRoom(string hero)=>room!=null && webHeroes!=null && !webHeroes.Contains(hero);

        void ReadWebRoster(WebConfig config,string json)
        {
            webHeroes=null;
            if(config.heroIds!=null && config.heroIds.Length>0)
                webHeroes=new System.Collections.Generic.HashSet<string>(config.heroIds);
            else if(webCapability==null && json.IndexOf("\"heroes\"",StringComparison.Ordinal)>=0)
            {
                // Legacy web servers may return the entire configuration instead
                // of a reduced map. Read their declared list, never infer it from BP bans.
                var heroes=Newtonsoft.Json.Linq.JObject.Parse(json)["heroes"] as Newtonsoft.Json.Linq.JObject;
                if(heroes==null)return;
                webHeroes=new System.Collections.Generic.HashSet<string>();
                foreach(var hero in heroes.Properties())webHeroes.Add(hero.Name);
            }
            rosterSource=null;
        }
        void ExitBattle(){if(room!=null){if(!busy)StartCoroutine(LobbyAction("leave","{}"));}else CloseLocal();}
        [SerializeField] Camera arenaCamera;
        [SerializeField] ArenaArt sceneMap;
#if UNITY_EDITOR
        // A training shortcut applies to this Play session only, including older saved scenes.
        bool trainOnEditorPlay
        {
            get
            {
                const string key = "AshLan.PlayTrainingOnce";
                bool requested = UnityEditor.SessionState.GetBool(key, false);
                UnityEditor.SessionState.EraseBool(key);
                return requested;
            }
        }
#endif
        BattleMedia media;
        Font interfaceFont;

        void Awake()
        {
            Debug.Log($"ASH_CLIENT version={Application.version} platform={Application.platform} unity={Application.unityVersion}");
            Application.runInBackground = true;
            Application.targetFrameRate = 60;
            if(sceneMap!=null){options.map=AshRules.RuleCatalog.ForSelection(sceneMap.mapId);sceneMap.gameObject.SetActive(false);}
            var cam=arenaCamera!=null?arenaCamera:Camera.main;
            if(cam==null)cam=new GameObject("Battle Camera").AddComponent<Camera>();
            arenaCamera=cam;
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(.06f,.09f,.11f);
            if(cam.GetComponent<AudioListener>()==null)cam.gameObject.AddComponent<AudioListener>();
            media=new BattleMedia(gameObject);
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            LoadMedals();
#endif
            StartCoroutine(LoadFrontEnd());
#if UNITY_STANDALONE_WIN
            StartCoroutine(media.WarmEquipment132());
            CheckFrontEndSmokeArgs();
            CheckLobbySmokeArgs();
            CheckSimulationSmokeArgs();
#if UNITY_STANDALONE_WIN
            CheckOperatorScaleSmokeArgs();
            CheckTowerArtSmokeArgs();
#endif
#endif
            LoadHallPreferences();
            interfaceFont=Font.CreateDynamicFontFromOSFont(new[]{"Microsoft YaHei","Noto Sans CJK SC","Droid Sans Fallback","Arial"},16);
        }

        // Only advertise the two OP250 contracts implemented by this client.
        // Pre-202 hosts and the native Unity bridge predate version negotiation.
        [Serializable] sealed class WebRequirements
        {
            public int schemaVersion,protocol;
            public string capability;
            public string[] requiredCapabilities;
        }
        const string Web253="op250-v1-5216da8e3c13bfbc-f104ec8ab6ba7c1d";
        const string WebBloodPreview="op250-v1-8df4dafc4f560401-895d76e5b67fef5b";
        string webCapability;

        static string SupportedWebVersion(string json)
        {
            if(string.IsNullOrEmpty(json) || !json.TrimStart().StartsWith("{",StringComparison.Ordinal))return null;
            WebRequirements version;
            try{version=JsonUtility.FromJson<WebRequirements>(json);}
            catch(ArgumentException){return null;}
            if(version?.schemaVersion!=202 || version.protocol!=1 || version.requiredCapabilities?.Length!=1 ||
                version.requiredCapabilities[0]!=version.capability)return null;
            return version.capability==Web253 || version.capability==WebBloodPreview ? version.capability : null;
        }

        bool checkingWeb;

        void CancelWebEntry()
        {
            if(!busy || !webSetup || JoinedRoom)return;
            generation++;
            checkingWeb=busy=awaitingSeat=false;
            webCapability=null;
            notice="已取消连接";
        }

        static Packet WebPacket(string json)
        {
            if(string.IsNullOrWhiteSpace(json) || !json.TrimStart().StartsWith("{",StringComparison.Ordinal))return null;
            try{return JsonUtility.FromJson<Packet>(json);}
            catch(ArgumentException){return null;}
        }

        static bool ValidEntry(Packet packet)
        {
            var state=packet?.room;
            return state?.players!=null && WebRoomCode(state.code) && !string.IsNullOrEmpty(state.phase) &&
                !string.IsNullOrEmpty(packet.token) && !string.IsNullOrEmpty(packet.id) &&
                Array.TrueForAll(state.players,p=>p!=null) && Array.Exists(state.players,p=>p.id==packet.id);
        }

        // A POST may already have been accepted when the user cancels. Release
        // that seat using only its own origin and ticket, even after a new join.
        static IEnumerator LeaveCancelledSeat(string origin,string capability,Packet entry)
        {
            if(!ValidEntry(entry))yield break;
            using(var request=new UnityWebRequest(origin+"/api/leave","POST"))
            {
                request.uploadHandler=new UploadHandlerRaw(Encoding.UTF8.GetBytes("{}"));
                request.downloadHandler=new DownloadHandlerBuffer();
                request.SetRequestHeader("Content-Type","application/json");
                request.SetRequestHeader("Authorization","Bearer "+entry.token);
                if(capability!=null)request.SetRequestHeader("X-Ark-Client-Capabilities",capability);
                request.timeout=5;
                yield return request.SendWebRequest();
            }
        }

        IEnumerator CheckWebVersion(int session)
        {
            webCapability=null;
            using(var req=UnityWebRequest.Get(endpoint+"/api/capabilities"))
            {
                req.timeout=5;
                yield return req.SendWebRequest();
                if(session!=generation || req.responseCode==404)yield break;
                else if(req.result!=UnityWebRequest.Result.Success)
                    notice="无法读取房间版本，请检查服务器地址及网络";
                else if((webCapability=SupportedWebVersion(req.downloadHandler.text))==null)
                    notice="网页房间与当前客户端版本不兼容，请检查服务器地址或更新游戏";
            }
        }

        IEnumerator Post(string action, string body, Action<string> ok)
        {
            int session = generation;
            string origin=endpoint,capability=webCapability;
            using (var request = new UnityWebRequest(origin + "/api/" + action, "POST"))
            {
                request.uploadHandler = new UploadHandlerRaw(Encoding.UTF8.GetBytes(body));
                request.downloadHandler = new DownloadHandlerBuffer();
                request.SetRequestHeader("Content-Type", "application/json");
                if(webCapability!=null)request.SetRequestHeader("X-Ark-Client-Capabilities",webCapability);
                if (token != null) request.SetRequestHeader("Authorization", "Bearer " + token);
                request.timeout = 8;
                yield return request.SendWebRequest();
                if(session!=generation)
                {
                    if((action=="join" || action=="create") && request.result==UnityWebRequest.Result.Success)
                        yield return LeaveCancelledSeat(origin,capability,WebPacket(request.downloadHandler.text));
                    yield break;
                }
                string json = request.downloadHandler.text;
                if (request.result == UnityWebRequest.Result.Success) ok?.Invoke(json);
                else
                {
                    notice = request.result==UnityWebRequest.Result.ConnectionError ?
                        "连接失败，请检查服务器地址及网络":request.error;
                    var detail=WebPacket(json)?.error;
                    if(!string.IsNullOrWhiteSpace(detail))notice=detail;
                    draftPendingUntil=seatPendingUntil=0;seatSaving=false;
                    if (request.responseCode == 401) { ResetSession();notice="连接已过期，请重新加入房间"; }
                }
            }
        }

        // A display name never replaces the server's player ID or reconnect ticket.
        internal static string RoomAlias(string raw,string fallback)
        {
            var alias=CleanAlias(raw??"");
            return string.IsNullOrWhiteSpace(alias)?fallback:alias;
        }

        IEnumerator Enter(bool create)
        {
            if (!Uri.TryCreate(server.Trim(), UriKind.Absolute, out var uri) ||
                (uri.Scheme != "http" && uri.Scheme != "https"))
            { notice = "请填写有效的网页服务器地址"; yield break; }
            endpoint = uri.GetLeftPart(UriPartial.Authority);
            busy = true;
            BeginLobbyJoin(create);
            notice = "";
            var entry = new Entry {code=code.Trim(),team=webSetup?options.team:create?"A":team,hero=webSetup?options.hero:"chen",
                mapId=options.map,bpEnabled=webSetup && options.draft,fillAI=webSetup && webAI,
                summons=options.summons,theresisTrialUnlocked=PlayerPrefs.GetInt("theresisTrial")==1,
                dukeTrialUnlocked=PlayerPrefs.GetInt("dukeTrial234")==1};
            entry.name=RoomAlias(TerminalAlias,entry.name);
            int session=generation;
            checkingWeb=true;
            yield return CheckWebVersion(session);
            if(session!=generation)yield break;
            checkingWeb=false;
            if(!string.IsNullOrEmpty(notice)){busy=false;yield break;}
            void Joined(string json)
            {
                var p=WebPacket(json);
                if(!ValidEntry(p))
                {
                    notice="未收到有效的房间信息，请检查网页服务器地址和端口";
                    return;
                }
                code=p.room.code;id=p.id;token=p.token;
                options.training=options.trial=options.dukeTrial=false;
                ApplyWebRoom(p.room);
                if(options.hero!=entry.hero)
                    notice="该网页服未提供"+(RosterHero(entry.hero)?.name??entry.hero)+"，当前出战已改为"+(RosterHero(options.hero)?.name??options.hero);
                StartCoroutine(Listen(generation));
                StartCoroutine(Maintain(generation));
            }
            yield return Post(create ? "create" : "join",JsonUtility.ToJson(entry),Joined);
            // Retry an explicitly rejected same-side duplicate only. A network
            // timeout can be ambiguous and must never create a second seat.
            if(session==generation && !create && room==null && notice?.Contains("同一阵营不能重复")==true)
            {
                entry.team=entry.team=="A"?"E":"A";
                notice="";
                yield return Post("join",JsonUtility.ToJson(entry),Joined);
            }
            if(session==generation)busy=false;
        }

        void ApplyWebRoom(Room state)
        {
            if(room?.phase=="waiting" && state.phase=="waiting" && state.bpEnabled!=room.bpEnabled)
                notice="选人规则已更新，请重新准备";
            if(state.phase!="waiting")editingSeat=false;
            room=state;
            if(state.phase=="draft")ApplyDraft(state.draft149s);
            else if(draftView!=null)
            {
                draftView=null;
                leavePrompt=false;
                if(state.phase=="waiting")notice="已取消禁选，请重新准备";
            }
            if(state.players==null)return;
            var mine=Array.Find(state.players,s=>s.id==id);
            if(mine==null)return;
            options.team=mine.team;
            if(!string.IsNullOrEmpty(mine.hero))options.hero=mine.hero;
            if(mine.summons?.Length==2 && (options.summons[0]!=mine.summons[0] || options.summons[1]!=mine.summons[1]))
                options.summons=(string[])mine.summons.Clone();
            if(state.phase=="waiting")ReceiveLobby(mine);
        }

        IEnumerator Listen(int session)
        {
            while (session == generation)
            {
                orderedMoves=false;
                string route=endpoint+"/api/events?unity=1";
                if(webCapability!=null)route+="&cap202="+webCapability;
                using (var req = new UnityWebRequest(route, "GET"))
                {
                    stream = req;
                    req.SetRequestHeader("Authorization", "Bearer " + token);
                    req.downloadHandler = new RoomStream(json =>
                    {
                        if (session != generation) return;
                        Packet p;
                        if(json.StartsWith("{\"unityPacked\":",StringComparison.Ordinal))
                        {
                            // Complete, team-filtered view. No V8 round-trip on the main thread.
                            var envelope=JsonUtility.FromJson<Packet>(json);
                            orderedMoves=envelope.orderedMoves;
                            var inner=RoomFrames.Unpack(Convert.FromBase64String(envelope.unityPacked));
                            p=JsonUtility.FromJson<Packet>(inner);
                        }
                        else
                        {
                            // Older hosts ignore the query and omit audioSlot on combat events.
                            p=NetworkProjection.Web(json);
                        }
                        if(p.room!=null)ApplyWebRoom(p.room);
                        if(p.snapshot!=null)snapshot=p.snapshot;
                        connected = true;
                        lastFrame = Time.realtimeSinceStartup;
                    });
                    lastFrame = Time.realtimeSinceStartup;
                    var operation = req.SendWebRequest();
                    while (!operation.isDone && session == generation)
                    {
                        if (Time.realtimeSinceStartup - lastFrame > 12) { req.Abort(); break; }
                        yield return null;
                    }
                    if (session != generation) yield break;
                    stream = null;
                    connected = false;
                }
                yield return new WaitForSecondsRealtime(1);
            }
        }

        IEnumerator Maintain(int session)
        {
            string configured = null;
            while (session == generation)
            {
                if (room.mapId != configured)
                {
                    string requested = room.mapId;
                    loaded=false;
                    configured=null;
                    yield return Post("config", "{\"unityView\":1}", json =>
                    {
                        var config=JsonUtility.FromJson<WebConfig>(json);
                        webMap=config.map;
                        ReadWebRoster(config,json);
                        arena.Configure(webMap);
                        configured = requested;
                    });
                }
                if (session != generation) yield break;
                if(configured!=room.mapId && configured!=null)continue;
                string map=room.mapId;
                bool reporting=!loaded && room.phase=="loading" && configured==map;
                if(reporting)
                    yield return Post("loaded", "{\"progress\":100}", _ => loaded = room.mapId==map);
                else yield return Post("heartbeat", "{}", null);
                // A new map or the loading transition wakes this loop immediately.
                // Still back off failed requests instead of retrying every frame.
                float due=Time.realtimeSinceStartup+2;
                while(session==generation && Time.realtimeSinceStartup<due && room.mapId==map)
                {
                    if(!reporting && !loaded && configured==map && room.phase=="loading")break;
                    yield return null;
                }
            }
        }

        IEnumerator LobbyAction(string action, string body)
        {
            busy=true;
            int current=generation;
            notice="";
            yield return Post(action,body,null);
            if(current!=generation)yield break;
            if(action=="leave")ResetSession();
            busy=false;
        }

        void ResetSession()
        {
            generation++;
            stream?.Abort(); stream = null;
            if(room!=null)CloseLocal();
            webSetup=hallPage==HallPage.Squad;webMap=null;webCapability=null;webHeroes=null;busy=false;
            room = null; snapshot = null; token = null; id = null; selected = null;
            connected = false; loaded = false; sending = false; pendingOrders.Clear(); lastQueuedMotion=null;
            orderedMoves=false; motionSerial=activeMotions=0;
            arena.Clear();
        }

        static string WebCommandJson(BattleOrder order)
        {
            if(order.type=="move" && order.x==0 && order.z==0)return StopMotion;
            if(order.type=="move" || order.type=="moveTo")
                return JsonUtility.ToJson(new Move{type=order.type,x=order.x,z=order.z});
            if(order.type=="customBuild171" && order.op=="default")
                return "{\"type\":\"customBuild171\",\"items\":null}";
            return order.CommandJson();
        }

        bool CanOverlapMotion()
        {
            if(!orderedMoves || pendingOrders.Count==0)return false;
            // Inspect the head for a stop even if a skill has since been
            // enqueued behind it. Never bypass an earlier discrete action.
            if(pendingOrders.Peek()==StopMotion)return activeMotions<=MotionWindow;
            return activeMotions<MotionWindow && pendingOrders.Count==1 && lastQueuedMotion!=null;
        }

        IEnumerator SendOrders(int session)
        {
            sending = true;
            while (session == generation && pendingOrders.Count>0)
            {
                // On negotiated hosts, directional updates need not wait a full
                // HTTP round trip. A discrete action waits for all prior movement.
                if(CanOverlapMotion())
                    StartCoroutine(SendMotion(session,pendingOrders.Dequeue()));
                else if(activeMotions==0)
                    yield return Post("command",pendingOrders.Dequeue(),WebOrderResult);
                else yield return null;
            }
            if (session == generation) sending = false;
        }

        IEnumerator SendMotion(int session,string json)
        {
            int serial=++motionSerial;
            activeMotions++;
            try
            {
                yield return Post("command?moveSeq="+serial.ToString(System.Globalization.CultureInfo.InvariantCulture),json,
                    result=>{if(serial==motionSerial)WebOrderResult(result);});
            }
            finally {if(session==generation)activeMotions--;}
        }

        void WebOrderResult(string json)
        {
            var result=JsonUtility.FromJson<Packet>(json);
            notice=result.accepted ? "" : (result.reason ?? "Order rejected. Move closer to a visible enemy.");
        }

        void Issue(Point point, Unit enemy)
        {
            if(TouchInterface && enemy==null)return;
            selected = enemy?.id;
            QueueWeb(enemy == null ? JsonUtility.ToJson(new Move { x = point.x, z = point.z }) :
                JsonUtility.ToJson(new Attack { target = enemy.id, p = new Point {x = enemy.x, z = enemy.z} }), enemy==null?"moveTo":"attack");
        }
        void QueueWeb(string command,string type)
        {
            if(!connected)return;
            // Replace only adjacent, unsent motion. Never cross a cast, attack,
            // purchase, or a change between directional and ground targeting.
            bool motion=type=="move" || type=="moveTo";
            int count=pendingOrders.Count;
            if(motion && count>0 && lastQueuedMotion==type)
            {
                for(int i=1;i<count;i++)pendingOrders.Enqueue(pendingOrders.Dequeue());
                pendingOrders.Dequeue();
            }
            else if(count>=48)return;
            lastQueuedMotion=motion?type:null;
            pendingOrders.Enqueue(command);
            if (!sending) StartCoroutine(SendOrders(generation));
        }

        bool ShowBattleNotice => !string.IsNullOrEmpty(notice) && (notice!=RejectedOrder || Time.unscaledTime<orderNoticeUntil);

        void OnGUI()
        {
            float scale = InterfaceScale;
            GUI.matrix = Matrix4x4.Scale(new Vector3(scale, scale, 1));
            if(interfaceFont!=null && GUI.skin.font!=interfaceFont)GUI.skin.font=interfaceFont;
            float width = Screen.width / scale, height = Screen.height / scale;
            if (ExitPromptOpen || webLeaving)
            {
#if UNITY_STANDALONE_WIN
                PumpLobbySmokeInput();
#endif
                DrawBattleExit(width, height);
                return;
            }
            if (exitClosedFrame == Time.frameCount && Event.current.type != EventType.Layout &&
                Event.current.type != EventType.Repaint) return;
#if UNITY_STANDALONE_WIN
            if(selecting35){Canvas35(DrawContracts35);return;}
#endif
#if UNITY_STANDALONE_WIN || UNITY_ANDROID
            if(finale257!=null && DrawCrystal257())return;
#endif
#if UNITY_STANDALONE_WIN
#if !UNITY_EDITOR
            if(ActiveMatch259 && !result259.legacy){ShowMatch259();return;}
#endif
            if(report35!=null && !details35 && ink35!=null){Canvas35(DrawResult35);return;}
#endif
            if (frontTransition || (rulesTraining == null && room == null && localView == null &&
                nativeRoom == null && draftView == null && rawMap == null && !library && playingReplay == null))
            {
                // Prime the two presentation passes while deployment is opaque.
                if(deployment!=null && Event.current.type==EventType.Repaint)
                {
                    PrepareBattleStyles();
                    PrepareDock();
                    battlefield?.PrepareHud(width);
                    PrepareOpeningHud(new Rect(0,0,width,height));
                }
                DrawFrontEnd(width, height);
                return;
            }
            if(localView==null && rulesTraining==null && (draftView!=null || nativeRoom!=null || room!=null))
            {
                DrawRoomScreen(width,height);
                return;
            }
            bool battleUi=localMatch!=null || nativeRoom!=null || room!=null;
            bool onField=localView!=null && playingReplay==null && rulesTraining==null && battleUi &&
                !store && !score && !tactics && string.IsNullOrEmpty(localView.winner);
            bool touchScore=TouchInterface && score && localView!=null && string.IsNullOrEmpty(localView.winner);
            var pane=onField || touchScore ? new Rect(0,0,width,height) : BattlePanelBounds(width,height);
            if((battlefield?.ChoosingMapPing==true || pingInputFrame==Time.frameCount) &&
                Event.current.type==EventType.MouseDown)Event.current.Use();
#if UNITY_STANDALONE_WIN
            if(onField && localView.contract35!=null)DrawWarnings35(pane);
#endif
            var prior=GUI.matrix;
            GUI.matrix=prior*Matrix4x4.Translate(new Vector3(pane.x,pane.y,0));
#if UNITY_STANDALONE_WIN
            PumpLobbySmokeInput();
#endif
            if (rulesTraining != null)
                DrawRulesTraining(pane.width, pane.height);
            else DrawLocal(pane.width,pane.height);
            if(battleUi && localView!=null && playingReplay==null)
            {
                if(!touchScore && !dockMenu && !attributesOpen && ShowBattleNotice && battleKey!=null && Event.current.type==EventType.Repaint)
                {
                    float y=onField ? BattleDock(pane).y-32 : pane.height-28;
                    DeployFill(new Rect((pane.width-320)/2,y,320,25),BattlePaper);
                    BattleLabel(new Rect((pane.width-320)/2,y,320,25),notice==RejectedOrder?orderReason:notice,battleKey,BattleGold);
                }
            }
            if(onField || rulesTraining!=null)battlefield?.DrawMapPingWheel();
            GUI.matrix=prior;
#if UNITY_STANDALONE_WIN
            if(details35)BackToReport35(width,height);
#if !UNITY_EDITOR
            else if(ActiveMatch259 && result259.legacy &&
                    Key35(new Rect(14,height-48,158,37),"返回评分",dark35,paper35,16,UiCue.Back))
                result259.legacy=false;
#endif
#endif
        }

        void OnApplicationQuit(){FinishRecording();}
        void OnDestroy()
        {
            if(touchAimMaterial)Destroy(touchAimMaterial);
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            if (medalSheet != null) Destroy(medalSheet);
#if !UNITY_EDITOR
            ResetMatch259();
#endif
#endif
            if(horizontalFade!=null)Destroy(horizontalFade);
            if(verticalFade!=null)Destroy(verticalFade);
            DisposeUiSounds19A();
            if(marketLight!=null)Destroy(marketLight);
            ReleaseMarks();
            if(room!=null)ResetSession();else CloseLocal();
            media?.ReleaseBrushSound();
#if UNITY_STANDALONE_WIN
            media?.ReleaseStunTone();
#endif
        }
    }
}
