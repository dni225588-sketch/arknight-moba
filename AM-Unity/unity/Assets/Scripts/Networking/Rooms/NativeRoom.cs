using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Sockets;
using System.Threading;
using System.Threading.Tasks;
using UnityEngine;

namespace AshLan
{
    // Room control and battle orders are reliable FIFO frames. A slow guest only
    // needs the newest snapshot. Every delta uses a confirmed full frame.
    [Serializable] public class RoomMessage
    {
        public string type,player,team,hero,map,view,error,ticket,name;
        public bool unlocked,dukeUnlocked,packedSnapshots,fixedTeams,lobbyEdit,bpEnabled,leaderRuleCapable,noLeaders;
        public string draftId,swapAction,swapTarget;
        public int revision;
        public bool springSkills125;
        public int balanceRevision;
        public bool udpSnapshots,deltaSnapshots,orderedDeltas,directOffer,fastStart,retryDirect,monitor;
        public int basis;
        public string udpKey;
        public int roomProtocol,orderSequence,snapshotSequence,teamSize,roomLimit;
        public string[] summons;
        public Seat[] seats;
        public BattleOrder order;
        [NonSerialized] internal Snapshot decoded;
    }

    public sealed partial class NativeRoom : IDisposable
    {
        public const int Port=48787;
        public const int DuelPort=48788;
        // Share the actual endpoint if Windows reserves the usual port or
        // another room is already listening on this machine.
        public static string LanEndpoint(string host,int port,int standard=Port)=>
            port==standard?host:host+":"+port.ToString(System.Globalization.CultureInfo.InvariantCulture);

        public static bool TryLanAddress(string raw,int standard,out string host,out int port)
        {
            host=(raw??"").Trim();
            port=standard;
            int colon=host.IndexOf(':');
            if(colon>=0)
            {
                if(!int.TryParse(host.Substring(colon+1),System.Globalization.NumberStyles.None,
                    System.Globalization.CultureInfo.InvariantCulture,out port) || port<1 || port>IPEndPoint.MaxPort)
                    return false;
                host=host.Substring(0,colon);
            }
            if(host.Length==0 || host.Length>253)return false;
            // Reject partial IPv4 and numeric room codes which the framework
            // would otherwise silently reinterpret as an integer IPv4 address.
            if(IPAddress.TryParse(host,out var ip))
                return ip.AddressFamily==AddressFamily.InterNetwork && ip.ToString()==host;
            if(Uri.CheckHostName(host)!=UriHostNameType.Dns)return false;
            foreach(char c in host)if(char.IsLetter(c))return true;
            return false;
        }

        public const string DuelProtocol="ash-csharp-duel-v2";
        public const string LaneDuelProtocol="ash-csharp-lane-v2";
        internal string TrainingProtocol { get; }
        // Missing on legacy JSON peers. New framing is enabled only after
        // both sides opt in and the host confirms it in the welcome message.
        const int NumberedProtocol=1;
        // Presentation capability, not a simulation override. A legacy host
        // remains authoritative and its snapshots never opt a guest into P0.
        internal const int BalanceRevision=1;
        internal bool StandardFive=>!trainingDuel && !choice.hexMode && !choice.training &&
            TeamSize==5 && MapData.SupportsJungle(Map);
        void CheckBalancePeer(RoomMessage hello)
        {
            if(StandardFive && hello.balanceRevision!=BalanceRevision)
                Received?.Invoke(new RoomMessage{type="balanceMismatch"});
        }
        // Count completed stream I/O, including four-byte frame headers.
        // Counters belong to the room and survive guest socket replacement.
        long sentBytes,receivedBytes;
        public long SentBytes => Interlocked.Read(ref sentBytes);
        public long ReceivedBytes => Interlocked.Read(ref receivedBytes);
        readonly bool trainingDuel;
        // Keep the effective port for invites, UDP and every socket replacement.
        public int RoomPort { get; }
        readonly RoomTunnel tunnel;
        bool direct;
        internal bool WantsDirect=>direct;
        internal string RouteStatus
        {
            get
            {
                if(!direct)return RelayName+" · 本机未开直连";
                if(peers.Count==0 || !Host && PlayerId==null)return "等待对方连接";
                int active=0,waiting=0,failed=0;
                foreach(var p in peers)
                {
                    if(p.direct?.Active==true)active++;
                    else if(!p.wantsDirect)waiting++;
                    else if(p.direct==null || p.direct.Closed)failed++;
                }
                if(active==peers.Count)return "UDP 直连";
                string hint=waiting>0?"对方未开直连":failed>0?"直连未成功":"正在尝试直连";
                return active>0?"部分 UDP · "+hint:RelayName+" · "+hint;
            }
        }

        // Mutual consent can be completed in the lobby without rejoining.
        public void EnableDirect()
        {
            if(direct || tunnel==null || Playing || Drafting)return;
            direct=true;
            foreach(var p in peers)
            {
                if(!p.ordered || Host && p.id==null || !Host && PlayerId==null)continue;
                p.Send(new RoomMessage{type="enableDirect"});
                p.BeginDirect(Host?tickets[p.id]:ticket);
            }
        }
        public bool DirectActive=>peers.Count>0 && peers[0].direct?.Active==true;
        public int DirectFrames {get;private set;}
#if UNITY_EDITOR
        public static bool TestLocalDirect;
        public static int TestRelayPort;
        public void DropTestRoute()
        {
            if(!TestLocalDirect || !DirectActive)throw new InvalidOperationException();
            peers[0].direct.Dispose();
        }
#endif
        public static string NewInternetCode(bool domestic=false)=>RoomTunnel.NewCode(domestic);
#if UNITY_EDITOR
        public static bool DomesticEndpointConfigured=>RoomTunnel.HasRelay;
#endif
        internal string RelayName=>tunnel?.Domestic==true?"国内中继":"普通中继";
        public string InternetCode=>tunnel?.Code;
        public bool TunnelReady=>tunnel?.Ready==true;
        internal string JoinStage=>tunnel?.Stage;
        sealed class Peer : IDisposable
        {
            const int MaxFramesPerSecond=100;
            public readonly TcpClient socket;
            readonly NativeRoom owner;
            readonly Queue<byte[]> reliable=new Queue<byte[]>();
            readonly byte[] header=new byte[4];
            byte[] body,latest;
            int offset;
            public string id;
            public float lastSeen,windowStart,nextMapPing;
            public int frameCount;
            readonly NetworkStream stream;
            readonly object gate=new object();
            bool writing,closed;
            volatile Exception writeError;
            public bool packedSnapshots,numbered,lobbyEdit,leaderRuleCapable;
            internal PeerMonitor monitor;
            public bool delta,ordered,wantsDirect,started,fastStart,retryDirect;
            int round;
            float retryDirectAt;
            byte[] previousOrder;
            float previousOrderAt;

            public void MirrorOrder(byte[] frame,int sequence)
            {
                if(direct?.Active!=true)return;
                float now=Time.realtimeSinceStartup;
                // Repeat the preceding action once on a burst. Losing one stick
                // sample must not make the next skill wait for the TCP copy.
                if(previousOrder!=null && now-previousOrderAt<.30f)
                    direct.Mirror(previousOrder,sequence-1);
                direct.Mirror(frame,sequence);
                previousOrder=frame;
                previousOrderAt=now;
            }
            public RoomDirect direct;
            Action<RoomMessage> offerRoute;
            Action<byte[]> deliverRoute;
            public int streamKey;
            float directWindow;
            int directCount;
            public void BeginDirect(string seatTicket)
            {
                if(!ordered || !wantsDirect || !owner.direct || direct!=null)return;
                bool test=false;
#if UNITY_EDITOR
                test=TestLocalDirect;
#endif
                try {direct=new RoomDirect(owner.Host,seatTicket,test,round);}
                catch(SocketException) {} // Datagram sockets are optional.
            }
            // Both sides move to the same fresh socket generation. Never mix a
            // delayed endpoint or nonce from a previous attempt into this one.
            public void Route(RoomMessage m)
            {
                if(!owner.direct || !wantsDirect || !ordered || m.roomProtocol<round)return;
                if(m.roomProtocol!=round)
                {
                    if(!retryDirect || m.roomProtocol!=round+1 || m.roomProtocol>2)return;
                    round=m.roomProtocol;
                    direct?.Dispose();
                    direct=null;
                    retryDirectAt=0;
                    BeginDirect(owner.Host?owner.tickets[id]:owner.ticket);
                }
                if(m.type=="route")direct?.Accept(m);
            }

            public void PumpDirect(float now)
            {
                if(!owner.direct || !wantsDirect || !ordered || (owner.Host?id==null:owner.PlayerId==null))return;
                if(direct!=null && !direct.Closed)
                {
                    direct.Pump(now,offerRoute??=Send,deliverRoute??=ReceiveDirect);
                    return;
                }
                if(!retryDirect || round>=2)return;
                if(retryDirectAt==0)retryDirectAt=now+(round==0?1.5f:6);
                if(now<retryDirectAt)return;
                var msg=new RoomMessage{type="routeRetry",roomProtocol=round+1};
                Send(msg);
                Route(msg);
            }

            void ReceiveDirect(byte[] body)
            {
                if(!owner.Host && body[0]==RoomFrames.StartKind)
                {
                    if(!started && !owner.Drafting)
                    {
                        var start=RoomFrames.Read(body,true);
                        if(start.type=="start" && start.map==owner.Map)
                            owner.Handle(this,start);
                    }
                    return;
                }
                if(!owner.Playing || (!owner.Host && !started))return;
                if(owner.Host)
                {
                    var m=body[0]==RoomFrames.MoveKind || body[0]==RoomFrames.DestinationKind?
                        RoomFrames.Movement(body):RoomFrames.Read(body,false);
                    // Keep reliable command order. If a packet was lost, let the
                    // stream supply it before accepting any later sequence.
                    if(m.type!="order" || m.orderSequence!=owner.lastOrders[id]+1)return;
                    float now=Time.realtimeSinceStartup;
                    if(now-directWindow>=1){directWindow=now;directCount=0;}
                    if(++directCount>100)return;
                    owner.Handle(this,m);
                }
                else
                {
                    int seq=RoomFrames.Sequence(body);
                    if(seq<=owner.receivedSnapshot)return;
                    if(RoomDelta.Key(seq))
                    {
                        owner.guestFrames.RememberKey(seq,body);
                        streamKey=seq;
                    }
                    else if(streamKey!=Math.Max(1,seq/20*20))return;
                    owner.ReceiveSnapshot(this,body);
                }
                owner.DirectFrames++;
            }
            public volatile int basis;
            public string udpKey;
            public volatile StreamLink link;
            public float nextRecovery;
            int probe;
            float probeAt;
            bool waiting;

            public void Measure(float now)
            {
                if(!ordered || (waiting && now-probeAt<5) || (probe>0 && now-probeAt<1))return;
                waiting=true;
                probeAt=now;
                SendFrame(RoomFrames.Compact(++probe),false);
            }

            public Peer(TcpClient socket,NativeRoom owner)
            {
                this.socket=socket;
                this.owner=owner;
                socket.NoDelay=true;
                stream=socket.GetStream();
                lastSeen=Time.realtimeSinceStartup;
            }

            public void Send(RoomMessage message) => SendFrame(RoomFrames.Json(message),false);

            // Start the first write at the input/tick boundary. Neither it nor
            // subsequent writes have to wait for the next rendered frame.
            public void SendFrame(byte[] frame,bool snapshot)=>QueueFrame(frame,snapshot,false);
            public void QueueFrame(byte[] frame,bool snapshot,bool streamKey)
            {
                lock(gate)
                {
                    if(closed || writeError!=null)return;
                    if(streamKey)latest=null;
                    if(writing)
                    {
                        if(snapshot)latest=frame;
                        else if(reliable.Count<64)reliable.Enqueue(frame);
                        else writeError=new IOException("Peer queue is full");
                        return;
                    }
                    writing=true;
                }
                _=WriteFrames(frame);
            }

            async Task WriteFrames(byte[] frame)
            {
                try
                {
                    while(true)
                    {
                        await stream.WriteAsync(frame,0,frame.Length).ConfigureAwait(false);
                        Interlocked.Add(ref owner.sentBytes,frame.Length);
                        lock(gate)
                        {
                            if(closed || writeError!=null)return;
                            if(reliable.Count>0)frame=reliable.Dequeue();
                            else if(latest!=null){frame=latest;latest=null;}
                            else{writing=false;return;}
                        }
                    }
                }
                catch(Exception error){writeError=error;}
            }

            public void Pump(NativeRoom room)
            {
                if(writeError!=null)throw new IOException("Peer write failed",writeError);
                if(socket.Client.Poll(0,SelectMode.SelectRead) && socket.Available==0)throw new EndOfStreamException();
                bool host=room.Host;
                int limit=host?RoomFrames.MaxOrder:RoomFrames.MaxSnapshot;
                byte[] newest=null;
                for(int i=0;i<32 && socket.Available>0;i++)
                {
                    // Loading the battlefield can stall the guest for several
                    // seconds. Keep queued host updates in TCP until the next
                    // window. Player commands at the host still fail on excess.
                    if(!host && started && frameCount>=MaxFramesPerSecond &&
                        Time.realtimeSinceStartup-windowStart<1)break;
                    var buffer=body??header;
                    int n=stream.Read(buffer,offset,Math.Min(socket.Available,buffer.Length-offset));
                    if(n<=0)throw new EndOfStreamException();
                    Interlocked.Add(ref owner.receivedBytes,n);
                    offset+=n;
                    if(offset!=buffer.Length)continue;
                    offset=0;
                    if(body==null)
                    {
                        int size=RoomFrames.Size(header);
                        if(size<2||size>limit)throw new InvalidDataException("Invalid room frame");
                        body=new byte[size];
                    }
                    else
                    {
                        float now=Time.realtimeSinceStartup;
                        if(now-windowStart>=1){windowStart=now;frameCount=0;}
                        if(++frameCount>MaxFramesPerSecond)throw new InvalidDataException("Command rate");
                        // Skip obsolete independent snapshots before inflation and
                        // JSON decoding. A control frame is an ordering barrier.
                        var wire=body;
                        body=null;lastSeen=now;
                        if(monitor!=null && wire[0]==RoomFrames.MonitorKind)
                        {
                            if(host)monitor.Accept(wire,now);
                            else
                            {
                                var reply=monitor.Reply(wire,now,Time.frameCount);
                                if(reply!=null)SendFrame(reply,false);
                            }
                            continue;
                        }
                        if(ordered && wire[0]==RoomFrames.ProbeKind)
                        {
                            if(wire.Length!=5)throw new InvalidDataException("Invalid timing probe");
                            int id=RoomFrames.Size(wire,1);
                            if(host)SendFrame(RoomFrames.Compact(id),false);
                            else if(waiting && id==probe)
                            {
                                waiting=false;
                                room.RecordLatency(now-probeAt);
                            }
                            continue;
                        }
                        if(host && ordered && (wire[0]==RoomFrames.MoveKind || wire[0]==RoomFrames.DestinationKind))
                        {
                            room.Handle(this,RoomFrames.Movement(wire));
                            continue;
                        }
                        if(!host && RoomFrames.IsPacked(wire))
                        {
                            int sequence=RoomFrames.Sequence(wire);
                            if(numbered && sequence<=room.receivedSnapshot)continue;
                            if(ordered && RoomDelta.Key(sequence) && room.Playing)
                            {
                                room.guestFrames.RememberKey(sequence,wire);
                                streamKey=sequence;
                            }
                            if(newest==null || sequence>=RoomFrames.Sequence(newest))newest=wire;
                            continue;
                        }
                        if(newest!=null){room.ReceiveSnapshot(this,newest);newest=null;}
                        if(!host && started && wire[0]==RoomFrames.StartKind)continue;
                        room.Handle(this,RoomFrames.Read(wire,!host));
                    }
                }
                if(newest!=null)room.ReceiveSnapshot(this,newest);
            }
            public void Dispose()
            {
                lock(gate){closed=true;latest=null;reliable.Clear();}
                var old=link;
                link=null;
                old?.remote.Disconnect();
                direct?.Dispose();
                socket.Close();
            }
        }

        // The main thread rebuilds recipients only when membership changes.
        // The VM thread can then publish without enumerating mutable lobby data.
        sealed class Audience
        {
            public string team;
            public Peer[] packed,legacy;
            public bool numbered;
        }

        // A rejoining peer needs a standalone frame, even if all other
        // recipients were sent a delta. Materialize that frame only on demand.
        sealed class LatestView
        {
            public int sequence;
            public readonly RoomDelta delta=new RoomDelta();
            public byte[] raw,full;
            public byte[] packet=>raw==null?null:(full??=RoomFrames.PackBytes(raw,raw.Length,sequence));
        }
        readonly RoomDelta receivedKey=new RoomDelta();
        GuestFrameQueue guestFrames;
        int presentedFrame=-1;

        internal void EnableGuestDecoder()
        {
            if(!Host && !trainingDuel)guestFrames??=new GuestFrameQueue();
        }

        internal void PresentGuestFrame()
        {
            if(guestFrames==null || Reconnecting || (Application.isPlaying && presentedFrame==Time.frameCount))return;
            var message=guestFrames.Poll();
            if(message==null)return;
            presentedFrame=Time.frameCount;
            if(peers.Count>0)peers[0].monitor?.Presented(Time.realtimeSinceStartup);
            if(tunnel!=null)
            {
                float now=Time.realtimeSinceStartup;
                if(previousView>0)MaxGapMs=Math.Max(MaxGapMs,Mathf.RoundToInt((now-previousView)*1000));
                previousView=now;
                ViewsPresented++;
            }
            Received?.Invoke(message);
        }
        int restoredDeltas;
        float previousView;
        internal int ViewsPresented {get;private set;}
        internal int MaxGapMs {get;private set;}
        internal int RelayMs {get;private set;}
        internal bool PreferDirect=>DirectActive && (RelayMs==0 || peers[0].direct.PingMs<RelayMs);
        internal int PingMs=>PreferDirect?
            peers[0].direct.PingMs:RelayMs;
        internal int SnapshotAgeMs=>!Playing || previousView<=0?0:Mathf.RoundToInt((Time.realtimeSinceStartup-previousView)*1000);
        void RecordLatency(float seconds)
        {
            int ms=Mathf.Max(1,Mathf.RoundToInt(seconds*1000));
            RelayMs=RelayMs==0?ms:(RelayMs*3+ms)/4;
        }
        public int DeltaReceived=>restoredDeltas+(guestFrames?.DecodedDeltas??0);
        readonly LatestView allyView=new LatestView(),enemyView=new LatestView();
        LatestView ViewFor(string team) => team=="A"?allyView:team=="E"?enemyView:
            throw new InvalidDataException("Unknown room team");

        volatile Audience[] recipients=Array.Empty<Audience>();

        void RefreshRecipients()
        {
            recipients=peers.Where(p=>p.id!=null)
                .GroupBy(p=>seats.Find(s=>s.id==p.id).team)
                .Select(g=>new Audience {
                    team=g.Key,packed=g.Where(p=>p.packedSnapshots).ToArray(),
                    legacy=g.Where(p=>!p.packedSnapshots).ToArray(),
                    numbered=g.Any(p=>p.numbered)
                }).ToArray();
        }

        readonly List<Peer> peers=new List<Peer>();
        readonly List<Seat> seats=new List<Seat>();
        readonly MatchOptions choice;
        readonly MatchCatalog catalog;
        TcpListener listener;
        TcpClient joining;
        Task connection;
        readonly Dictionary<string,string> tickets=new Dictionary<string,string>();
        // A command belongs to a seat, not a socket. Keep the high-water mark
        // alongside the ticket across reconnects, including rejected gameplay.
        readonly Dictionary<string,int> lastOrders=new Dictionary<string,int>();
        int sentOrder,receivedSnapshot;
        float lastSnapshotAt;
        readonly string address,guestName;
        string ticket,customMap,lastDraft;
        float retryAt,retryDeadline;
        public bool Reconnecting => retryDeadline>0;
        public Action<string> RestoredSeat;
        int nextSeat;
        float lastPing,joinTime;
        public string PlayerId {get; private set;}
        public string Map {get; private set;}
        public bool Host => listener!=null;
        public bool Playing {get;private set;}
        public bool Drafting {get;private set;}
        public bool FixedTeams {get;private set;}
        public int TeamSize {get;private set;}
        int announcedLimit;
        public int RoomLimit=>Host?Math.Min(TeamSize*2,(tunnel?.GuestLimit??RoomTunnel.MaxGuests)+1):
            announcedLimit>0?announcedLimit:TeamSize*2;
        // Extra input-triggered views from nine players can otherwise turn a
        // 20 Hz stream into 40 Hz for everyone. Budget aggregate stream bytes
        // with headroom for forwarding overhead on the free 10 Mibps link.
        long budgetSample,relayDebt;
        internal bool PublishDue(ref int elapsedSteps,int steps,bool input)
        {
            elapsedSteps+=steps;
            if(tunnel==null || seats.Count<6)
            {
                bool due=input || elapsedSteps>=2;
                elapsedSteps%=2;
                return due;
            }
            const int perStep=1024*1024/EmbeddedMatch.RoomHz;
            long bytes=SentBytes;
            if(budgetSample>0)
                relayDebt=Math.Min(4L*perStep,Math.Max(0,relayDebt+bytes-budgetSample-steps*perStep));
            budgetSample=bytes;
            if(elapsedSteps<2 || (relayDebt>perStep && elapsedSteps<4))return false;
            elapsedSteps=0;
            return true;
        }
        public Seat[] Seats => seats.ToArray();
        public Action<RoomMessage> Received;
        public Action<string> LostSeat;
        internal Action<Exception> RejectedConnection { get; set; }

        public NativeRoom(MatchOptions choice,MatchCatalog catalog,bool host,string address,string alias=null,
            bool trainingDuel=false,bool loopbackOnly=false,int loopbackPort=-1,bool laneDuel=false,bool enableUdp=false,string internetCode=null,bool tryDirect=false)
        {
            if(internetCode!=null)
            {
                if(trainingDuel || loopbackPort!=-1 || !RoomTunnel.Valid(internetCode,host))
                    throw new ArgumentException(RoomTunnel.InvalidCode);
                loopbackOnly=true;
                if(host)loopbackPort=0;
                address=IPAddress.Loopback.ToString();
                direct=tryDirect;
                enableUdp=false;
            }
            this.trainingDuel=trainingDuel;
            TrainingProtocol=laneDuel?LaneDuelProtocol:DuelProtocol;
            if(loopbackPort < -1 || loopbackPort > IPEndPoint.MaxPort ||
                (loopbackPort>=0 && !loopbackOnly) || (!host && loopbackPort==0))
                throw new ArgumentOutOfRangeException(nameof(loopbackPort));
            int port=loopbackPort>=0 ? loopbackPort : trainingDuel ? DuelPort : Port;
            if(!host && internetCode==null && loopbackPort<0)
            {
                if(!TryLanAddress(address,port,out var machine,out port))
                    throw new ArgumentException("请填写房主地址，可在地址后附加端口");
                address=machine;
            }
            if(loopbackOnly && !host && address!=IPAddress.Loopback.ToString())
                throw new ArgumentException("Loopback guest must use 127.0.0.1",nameof(address));
            RoomPort=port;
            this.choice=choice;this.catalog=catalog;this.address=address;
            try
            {
                if(host)
                {
                    Map=choice.map;PlayerId="local";
                    NoLeaders=choice.noLeaders && !trainingDuel;
                    if(RoomLeaders.Excluded(NoLeaders,choice.hero))
                        choice.hero=FreeOrdinaryHero(choice.team,null);
                    TeamSize=Math.Max(1,catalog.maps.First(m=>m.id==Map).teamSize);
                    FixedTeams=choice.scrim?.Length==10 && !choice.draft && !trainingDuel;
                    var bind=loopbackOnly?IPAddress.Loopback:IPAddress.Any;
                    listener=new TcpListener(bind,RoomPort);
                    try{listener.Start(RoomTunnel.ConnectionLimit);}
                    catch(SocketException e) when(loopbackPort<0 && internetCode==null &&
                        (e.SocketErrorCode==SocketError.AddressAlreadyInUse || e.SocketErrorCode==SocketError.AccessDenied))
                    {
                        listener.Stop();
                        // Let the OS allocate a free port while binding, without
                        // a probe/rebind race. Keep the original interface scope.
                        listener=new TcpListener(bind,0);
                        listener.Start(RoomTunnel.ConnectionLimit);
                    }
                    RoomPort=((IPEndPoint)listener.LocalEndpoint).Port;
                    if(internetCode!=null)tunnel=new RoomTunnel(internetCode,RoomPort);
                    seats.Add(new Seat {id=PlayerId,name=LanClient.RoomAlias(alias,"Host"),team=choice.team,hero=choice.hero,summons=choice.summons,ready=true,theresisTrialUnlocked=choice.unlocked,dukeTrialUnlocked=choice.dukeUnlocked});
                }
                else
                {
                    if(internetCode!=null)
                    {
                        tunnel=new RoomTunnel(internetCode,0);
                        RoomPort=tunnel.GuestPort;
                    }
                    guestName=LanClient.RoomAlias(alias,null);
                    joining=new TcpClient();joinTime=Time.realtimeSinceStartup;
                    connection=joining.ConnectAsync(address,RoomPort);
                }
                if(enableUdp && !trainingDuel)StartUdp(loopbackOnly);
            }catch{Dispose();throw;}
        }

        public void Pump()
        {
            if(tunnel?.Failure!=null)throw new IOException(tunnel.Failure);
            if(Host && listener.Pending())
            {
                var socket=listener.AcceptTcpClient();
                if(peers.Count<RoomTunnel.ConnectionLimit)peers.Add(new Peer(socket,this));else socket.Close();
            }
            if(Reconnecting && Time.realtimeSinceStartup>retryDeadline)throw new TimeoutException("房主连接超时");
            if(Reconnecting && connection==null && peers.Count==0 && Time.realtimeSinceStartup>=retryAt)
            {
                joining=new TcpClient();joinTime=Time.realtimeSinceStartup;connection=joining.ConnectAsync(address,RoomPort);
            }
            if(connection!=null)
            {
                if(Reconnecting && (connection.IsFaulted || Time.realtimeSinceStartup-joinTime>6))
                {joining.Close();joining=null;connection=null;retryAt=Time.realtimeSinceStartup+1;return;}
                if(Time.realtimeSinceStartup-joinTime>8)throw new TimeoutException("Host connection timed out");
                if(connection.IsCompleted)
                {
                    connection.GetAwaiter().GetResult();
                    var peer=new Peer(joining,this);
                    joining=null;connection=null;peers.Add(peer);
                    peer.Send(new RoomMessage {springSkills125=true,balanceRevision=BalanceRevision,type=Reconnecting?"resume":"join",name=Reconnecting?null:guestName,
                        map=trainingDuel?TrainingProtocol:null,
                        leaderRuleCapable=!trainingDuel,monitor=!trainingDuel,lobbyEdit=!trainingDuel,retryDirect=tunnel!=null,fastStart=tunnel!=null,directOffer=direct,orderedDeltas=tunnel!=null,deltaSnapshots=!trainingDuel,udpSnapshots=udp!=null,packedSnapshots=true,roomProtocol=NumberedProtocol,ticket=ticket,hero=choice.hero,team=choice.team,summons=choice.summons,unlocked=choice.unlocked,dukeUnlocked=choice.dukeUnlocked});
                }
            }
            if(Time.realtimeSinceStartup-lastPing>3)
            {
                lastPing=Time.realtimeSinceStartup;
                if(!Host && Playing && !Reconnecting && peers.Count>0 && peers[0].numbered && lastPing-lastSnapshotAt>1)
                    peers[0].Send(new RoomMessage{type="resync",snapshotSequence=receivedSnapshot});
                else Broadcast(new RoomMessage{type="ping"});
            }
            for(int i=peers.Count-1;i>=0;i--)
            {
                var peer=peers[i];
                try
                {
                    if(Time.realtimeSinceStartup-peer.lastSeen>30)throw new TimeoutException();
                    peer.Pump(this);
                    peer.PumpDirect(Time.realtimeSinceStartup);
                    if(!Host)peer.Measure(Time.realtimeSinceStartup);
                    else if(peer.id!=null && peer.monitor!=null)
                    {
                        var request=peer.monitor.Request(Time.realtimeSinceStartup);
                        if(request!=null)peer.SendFrame(request,false);
                    }
                }
                catch(Exception failure)
                {
                    peer.Dispose();peers.RemoveAt(i);
                    if(!Host)
                    {
                        guestFrames?.Reset();
                        previousView=0;
                        server?.Disconnect();server=null;newestUdp=null;
                        // Loopback EOF can reach this thread before the tunnel publishes Failure.
                        if(string.IsNullOrEmpty(ticket))
                        {
                            if(tunnel!=null)throw new IOException(tunnel.Failure??tunnel.JoinFailure);
                            throw new IOException("Disconnected from host",failure);
                        }
                        if(!Reconnecting)retryDeadline=Time.realtimeSinceStartup+30;
                        retryAt=Time.realtimeSinceStartup+(tunnel!=null?.25f:1);continue;
                    }
                    // Report a failed handshake to opt-in diagnostics without
                    // disclosing any seat ticket or untrusted payload to logs.
                    if(peer.id==null)RejectedConnection?.Invoke(failure);
                    if(peer.id!=null)
                    {
                        if(Playing)RefreshRecipients();
                        if(Playing || Drafting)LostSeat?.Invoke(peer.id);
                        else{seats.RemoveAll(s=>s.id==peer.id);tickets.Remove(peer.id);lastOrders.Remove(peer.id);}
                        Lobby();
                    }
                }
            }
            PumpUdp();
            PresentGuestFrame();
        }

        bool ReceiveSnapshot(Peer peer,byte[] body)
        {
            int sequence=RoomFrames.Sequence(body);
            if(!Playing || peer.numbered && sequence<=receivedSnapshot)return false;
            if(peer.ordered)
            {
                receivedSnapshot=sequence;
                lastSnapshotAt=Time.realtimeSinceStartup;
                guestFrames.Submit(sequence,body,true);
                return true;
            }
            var bytes=RoomFrames.Inflate(body);
            if(bytes[0]==0)
            {
                if(!peer.delta || RoomDelta.Key(sequence))throw new InvalidDataException("Unexpected delta");
                bytes=receivedKey.Restore(bytes);
                if(bytes==null)
                {
                    if(Time.realtimeSinceStartup>=peer.nextRecovery)
                    {
                        peer.nextRecovery=Time.realtimeSinceStartup+.5f;
                        peer.Send(new RoomMessage{type="resync",snapshotSequence=receivedSnapshot});
                    }
                    return false;
                }
                restoredDeltas++;
            }
            else if(peer.delta && RoomDelta.Key(sequence))
            {
                receivedKey.Set(sequence,bytes,false);
                peer.Send(new RoomMessage{type="ping",basis=sequence});
            }
            if(guestFrames!=null)
            {
                receivedSnapshot=sequence;
                lastSnapshotAt=Time.realtimeSinceStartup;
                guestFrames.Submit(sequence,bytes);
                return true;
            }
            Handle(peer,new RoomMessage{type="snapshot",packedSnapshots=true,snapshotSequence=sequence,
                view=System.Text.Encoding.UTF8.GetString(bytes)});
            return true;
        }

        void Handle(Peer p,RoomMessage m)
        {
            if(m.type=="enableDirect" && p.ordered && (Host?p.id!=null:PlayerId!=null))
            {
                p.wantsDirect=true;
                p.BeginDirect(Host?tickets[p.id]:ticket);
                return;
            }
            if((m.type=="route" || m.type=="routeRetry") && (Host?p.id!=null:PlayerId!=null))
            {
                p.Route(m);return;
            }
            if(m.type=="ping")
            {
                if(Host && p.delta && !p.ordered && RoomDelta.Key(m.basis))p.basis=m.basis;
                return;
            }
            if(m.type=="mapPing")
            {
                if(!Playing || trainingDuel || m.order==null || !ValidMapPing(m.order.i,m.order.x,m.order.z))return;
                if(!Host){Received?.Invoke(m);return;}
                if(p.id==null || Time.realtimeSinceStartup<p.nextMapPing)return;
                p.nextMapPing=Time.realtimeSinceStartup+.25f;
                RelayMapPing(p.id,m.order.i,m.order.x,m.order.z);
                return;
            }
            if(!Host)
            {
                if(m.type=="welcome")
                {
                    PlayerId=m.player;Map=m.map;FixedTeams=m.fixedTeams;ticket=m.ticket;retryDeadline=0;
                    TeamSize=m.teamSize>0?m.teamSize:Math.Max(1,catalog.maps.FirstOrDefault(entry=>entry.id==Map)?.teamSize??1);
                    announcedLimit=m.roomLimit;
                    lobbyEdit=m.lobbyEdit;
                    choice.noLeaders=NoLeaders=m.noLeaders;
                    bpEnabled=m.bpEnabled;
                    lobbyRevision=m.revision;
                    if(lobbyEdit && !string.IsNullOrEmpty(m.hero) && ValidSpells(m.summons))
                    {
                        choice.hero=m.hero;
                        choice.summons=(string[])m.summons.Clone();
                    }
                    p.numbered=m.roomProtocol>=NumberedProtocol;
                    if(m.monitor && p.numbered && !trainingDuel)
                        p.monitor=new PeerMonitor(Time.realtimeSinceStartup,Time.frameCount);
                    p.delta=p.numbered && m.deltaSnapshots && !trainingDuel;
                    p.ordered=p.delta && tunnel!=null && m.orderedDeltas;
                    if(p.ordered)EnableGuestDecoder();
                    p.retryDirect=p.ordered && m.retryDirect;
                    p.wantsDirect=m.directOffer;
                    p.BeginDirect(ticket);
                    if(m.team=="A" || m.team=="E")
                    {
                        choice.team=m.team;
                        if(!FixedTeams && choice.scrim!=null && !Scrim.HasSeat(m.team,choice.hero))choice.scrim=null;
                    }
                    if(p.numbered)sentOrder=Math.Max(sentOrder,m.orderSequence);
                    ConnectUdp(p,m.udpKey);
                }
                if(m.type=="draftCancelled")Drafting=false;
                if(m.type=="lobby" && m.seats!=null)
                {
                    seats.Clear();seats.AddRange(m.seats);
                    if(lobbyEdit)
                    {
                        choice.noLeaders=NoLeaders=m.noLeaders;
                        bpEnabled=m.bpEnabled;
                        lobbyRevision=m.revision;
                        SyncSelection();
                    }
                }
                if(m.type=="start")
                {
                    if(p.started)return;
                    p.started=true;
                    Map=m.map;Playing=true;
                    // The renderer starts from an empty view on (re)join.
                    guestFrames?.Reset();
                    p.monitor?.StartMatch(Time.realtimeSinceStartup,Time.frameCount);
                    receivedSnapshot=0;lastSnapshotAt=Time.realtimeSinceStartup;
                }
                if(m.type=="snapshot")
                {
                    if(!Playing || (p.numbered && m.snapshotSequence<=receivedSnapshot))return;
                    guestFrames?.Reset();
                    receivedSnapshot=m.snapshotSequence;lastSnapshotAt=Time.realtimeSinceStartup;
                    p.monitor?.Presented(lastSnapshotAt);
                }
                if(m.type=="draft")Drafting=true;
                Received?.Invoke(m);return;
            }
            if(p.id==null)
            {
                if(trainingDuel && m.map!=TrainingProtocol)
                {
                    string mode=TrainingProtocol==LaneDuelProtocol?"兵线推塔":"无兵线";
                    p.Send(new RoomMessage{type="error",error="训练模式不匹配，请使用同一版本并选择「"+mode+"」"});
                    return;
                }
                if(trainingDuel && (!m.packedSnapshots || m.team!="E" || m.hero!="eyja"))
                    throw new InvalidDataException("Expected a C# duel guest");
                if(NoLeaders && !m.leaderRuleCapable)
                {
                    p.Send(new RoomMessage{type="error",error="请更新客户端以支持领袖禁用规则"});
                    return;
                }
                p.leaderRuleCapable=m.leaderRuleCapable;
                p.lobbyEdit=m.lobbyEdit && !trainingDuel;
                p.packedSnapshots=m.packedSnapshots;
                p.numbered=m.packedSnapshots && m.roomProtocol>=NumberedProtocol;
                if(m.monitor && p.numbered && !trainingDuel)
                    p.monitor=new PeerMonitor(Time.realtimeSinceStartup,Time.frameCount);
                p.delta=p.numbered && m.deltaSnapshots && !trainingDuel;
                p.ordered=p.delta && tunnel!=null && m.orderedDeltas;
                p.retryDirect=p.ordered && m.retryDirect;
                p.wantsDirect=m.directOffer;
                p.fastStart=p.ordered && m.fastStart;
                if(p.numbered && m.udpSnapshots && udp!=null)p.udpKey=Guid.NewGuid().ToString("N");
                if(m.type=="resume" && !string.IsNullOrEmpty(m.ticket))
                {
                    var id=tickets.FirstOrDefault(entry=>entry.Value==m.ticket && !peers.Any(peer=>peer.id==entry.Key)).Key;
                    if(id==null || lastOrders.ContainsKey(id)!=p.numbered)throw new InvalidDataException();
                    p.id=id;
                    Welcome(p);
                    CheckBalancePeer(m);
                    if(Playing)
                    {
                        var resume=new RoomMessage{type="start",map=Map,view=customMap};
                        p.SendFrame(p.fastStart?RoomFrames.PackStart(resume):RoomFrames.Json(resume),false);
                        RefreshRecipients();
                        RestoredSeat?.Invoke(p.id);
                        if(p.numbered)Recover(p,0);
                    }
                    else if(Drafting)p.Send(new RoomMessage{type="draft",view=lastDraft});
                    Lobby();return;
                }
                if(m.type!="join")throw new InvalidDataException();
                var error=Playing?"对局已开始":Drafting?"房间正在禁选":AllocateSeat(m);
                if(error!=null)
                {
                    p.Send(new RoomMessage{type="error",error=error});
                    return;
                }
                p.id="guest"+(++nextSeat);
                // Guests on the previous protocol omit name. Always validate it
                // here before displaying or forwarding the roster to other peers.
                seats.Add(new Seat {id=p.id,hero=m.hero,team=m.team,name=LanClient.RoomAlias(m.name,p.id),summons=m.summons,theresisTrialUnlocked=m.unlocked,dukeTrialUnlocked=m.dukeUnlocked});
                tickets[p.id]=Guid.NewGuid().ToString("N");
                if(p.numbered)lastOrders[p.id]=0;
                Welcome(p);
                Lobby();
                if(!trainingDuel && !m.springSkills125)
                    Received?.Invoke(new RoomMessage{type="skillMismatch"});
                else CheckBalancePeer(m);
                return;
            }
            if(Playing && m.type=="resync" && p.numbered)
            {
                if(Time.realtimeSinceStartup>=p.nextRecovery && m.snapshotSequence>=0)
                {
                    p.nextRecovery=Time.realtimeSinceStartup+1;
                    p.basis=0;
                    Recover(p,m.snapshotSequence);
                }
                return;
            }
            bool ready=!Playing && !Drafting && (m.type=="ready" || (p.lobbyEdit && m.type=="unready"));
            bool edit=p.lobbyEdit && !Playing && !Drafting && m.type=="loadout";
            bool draft=Drafting && !Playing && (m.type=="pick" || m.type=="confirm" || m.type=="swap");
            bool order=Playing && m.type=="order" && m.order!=null && AllowedOrders.Contains(m.order.type);
            if(!ready && !edit && !draft && !order)return;
            if(p.numbered)
            {
                if(m.orderSequence<=lastOrders[p.id])return;
                lastOrders[p.id]=m.orderSequence;
            }
            if((ready || edit) && p.lobbyEdit && m.revision!=lobbyRevision)
            {
                p.Send(new RoomMessage{type="error",error="房间规则已更新，请重新确认"});
                return;
            }
            if(ready){seats.Find(s=>s.id==p.id).ready=m.type=="ready";Lobby();return;}
            if(edit)
            {
                var error=ApplySeat(p.id,m);
                if(error!=null)p.Send(new RoomMessage{type="error",error=error});
                return;
            }
            if(draft && m.type=="swap" && (string.IsNullOrEmpty(m.draftId) ||
                string.IsNullOrEmpty(m.swapTarget) || string.IsNullOrEmpty(m.swapAction)))
            {
                DraftError(p.id,"交换请求无效");
                return;
            }
            if(draft && m.type!="swap" && p.lobbyEdit && (string.IsNullOrEmpty(m.draftId) ||
                (m.type=="pick"?string.IsNullOrEmpty(m.hero):!ValidSpells(m.summons))))
            {
                DraftError(p.id,"禁选已更新，请重新确认");
                return;
            }
            m.player=p.id;Received?.Invoke(m);
        }

        void Welcome(Peer peer)
        {
            var seat=seats.Find(s=>s.id==peer.id);
            peer.BeginDirect(tickets[peer.id]);
            peer.Send(new RoomMessage {
                springSkills125=true,balanceRevision=BalanceRevision,retryDirect=peer.retryDirect,directOffer=direct,type="welcome",player=peer.id,map=Map,ticket=tickets[peer.id],fixedTeams=FixedTeams,
                team=seat.team,hero=seat.hero,summons=seat.summons,revision=lobbyRevision,
                lobbyEdit=peer.lobbyEdit,bpEnabled=BpEnabled,noLeaders=NoLeaders,
                teamSize=TeamSize,roomLimit=RoomLimit,monitor=peer.monitor!=null,
                udpKey=peer.udpKey,
                deltaSnapshots=peer.delta,orderedDeltas=peer.ordered,
                roomProtocol=peer.numbered?NumberedProtocol:0,
                orderSequence=peer.numbered?lastOrders[peer.id]:0
            });
        }

        void Recover(Peer peer,int sequence)
        {
            // Never use the team or player supplied by the request.
            var latest=ViewFor(seats.Find(s=>s.id==peer.id).team);
            lock(latest)
                if(latest.packet!=null && latest.sequence>sequence)peer.SendFrame(latest.packet,true);
        }

        void SendAction(RoomMessage action)
        {
            if(Host || Reconnecting || PlayerId==null || peers.Count==0)return;
            action.orderSequence=peers[0].numbered?checked(++sentOrder):0;
            var peer=peers[0];
            bool order=action.type=="order";
            var frame=peer.ordered && order && (action.order.type=="move" || action.order.type=="moveTo")?
                RoomFrames.Compact(action.orderSequence,action.order):RoomFrames.Json(action);
            if(order)peer.MirrorOrder(frame,action.orderSequence);
            peer.SendFrame(frame,false);
        }
        static readonly HashSet<string> Summoners=new HashSet<string>{"flash","heal","ghost","ignite","exhaust","smite","barrier"};
        static readonly HashSet<string> AllowedOrders=new HashSet<string>{"move","moveTo","attack","wardAttackP0","northAim","skill","summon","recall","heal","buy","sell","item160","learn","cost","buyHarvester","evolveLogos195","autoEquip171","customBuild171","beacon1512","amiyaShift1512","costAi159G","recallCancel"};
        void Lobby()
        {
            if(!Playing)Broadcast(new RoomMessage{type="lobby",seats=Seats,bpEnabled=BpEnabled,noLeaders=NoLeaders,revision=lobbyRevision});
        }
        void Broadcast(RoomMessage m){foreach(var p in peers)if(!Host || p.id!=null)p.Send(m);}

        // Reliable UI messages never enter the simulation's numbered command stream.
        static bool ValidMapPing(int kind,float x,float z)=>kind>=1 && kind<=3 &&
            float.IsFinite(x) && float.IsFinite(z);

        public void SendMapPing(int kind,float x,float z)
        {
            if(!Playing || trainingDuel || Reconnecting || PlayerId==null || !ValidMapPing(kind,x,z))return;
            RelayMapPing(PlayerId,kind,x,z);
        }

        void RelayMapPing(string sender,int kind,float x,float z)
        {
            var message=new RoomMessage{type="mapPing",player=sender,order=new BattleOrder{i=kind,x=x,z=z}};
            if(!Host)
            {
                if(peers.Count>0)peers[0].Send(message);
                return;
            }
            // Use the authenticated seat. The sender already drew its own ping.
            string team=seats.Find(s=>s.id==sender)?.team;
            if(team!="A" && team!="E")return;
            message.team=team;
            foreach(var peer in peers)
                if(peer.id!=null && peer.id!=sender && seats.Find(s=>s.id==peer.id)?.team==team)
                    peer.Send(message);
            if(sender!=PlayerId && seats.Find(s=>s.id==PlayerId)?.team==team)Received?.Invoke(message);
        }
        public void Ready()=>SetReady(true);
        public bool CanStart=>Host && !Playing && seats.TrueForAll(s=>s.ready);
        public void DraftState(string json){if(Host){Drafting=true;lastDraft=json;Broadcast(new RoomMessage{type="draft",view=json});}}
        public void DraftChoice(RoomMessage m){if(Drafting)SendAction(m);}
        public void StartMatch(string customGeometry=null)
        {
            if(!CanStart)throw new InvalidOperationException("Waiting for players");
            Playing=true;
            customMap=customGeometry;
            var start=new RoomMessage{type="start",map=Map,view=customGeometry};
            byte[] packed=null,plain=null;
            foreach(var peer in peers)
            {
                if(peer.id==null)continue;
                if(peer.fastStart)
                {
                    packed??=RoomFrames.PackStart(start);
                    if(!Drafting)peer.direct?.StartEarly(packed);
                    peer.SendFrame(packed,false);
                }
                else peer.SendFrame(plain??=RoomFrames.Json(start),false);
            }
            RefreshRecipients();
        }
        public void Order(BattleOrder order) => SendOrder(order);
        internal int SendOrder(BattleOrder order)
        {
            if(!Playing)return 0;
            var message=new RoomMessage{type="order",order=order};
            SendAction(message);
            return message.orderSequence;
        }
        public void Publish(EmbeddedMatch match)
        {
            foreach(var target in recipients)
            {
                // A mixed team still pays for only one visibility calculation.
                var view=match.RoomView(target.team,target.legacy.Length==0);
                PublishView(target,view);
            }
        }

        void PublishView(Audience target,string view)
        {
            if(target.packed.Length>0)
            {
                var latest=ViewFor(target.team);
                lock(latest)
                {
                    int sequence=target.numbered?checked(++latest.sequence):0;
                    byte[] raw=System.Text.Encoding.UTF8.GetBytes(view);
                    latest.raw=target.numbered?raw:null;
                    latest.full=null;
                    bool key=RoomDelta.Key(sequence);
                    bool terminal=view.IndexOf("\"winner\":\"",StringComparison.Ordinal)>=0;
                    if(key && !trainingDuel)latest.delta.Set(sequence,raw,true);
                    byte[] legacy=null,patch=null;
                    bool tried=false;
                    bool allowUdp=sequence>1 && sequence%10!=0 && !terminal;
                    foreach(var peer in target.packed)
                    {
                        bool useDelta=!key && !terminal && peer.delta && peer.basis>0 &&
                            peer.basis==latest.delta.Sequence;
                        if(useDelta && !tried)
                        {
                            patch=latest.delta.Encode(raw,sequence);
                            tried=true;
                        }
                        var packet=useDelta?patch:null;
                        packet??=latest.full??=RoomFrames.PackBytes(raw,raw.Length,sequence);
                        // Per-seat delta selection happens before transport selection.
                        if(allowUdp && peer.link is StreamLink link && link.Send(this,packet,sequence))continue;
                        if(!terminal)peer.direct?.Mirror(packet,sequence);
                        // TCP tunnel keys are ordered barriers. The guest retains the
                        // key even when skipping over multiple snapshots in one read.
                        // A replacement socket starts with basis=0 until its first key.
                        if(key && peer.ordered)
                        {
                            peer.QueueFrame(packet,false,true);
                            peer.basis=sequence;
                            continue;
                        }
                        if(!peer.numbered && legacy==null)legacy=RoomFrames.LegacyFrame(packet);
                        peer.SendFrame(peer.numbered?packet:legacy,true);
                    }
                }
            }
            if(target.legacy.Length>0)
            {
                var packet=RoomFrames.Json(new RoomMessage{type="snapshot",view=view});
                foreach(var peer in target.legacy)peer.SendFrame(packet,true);
            }
        }

        public void Dispose()
        {
            tunnel?.Dispose();
            guestFrames?.Reset();
            recipients=Array.Empty<Audience>();
            StopUdp();
            listener?.Stop();joining?.Close();
            foreach(var peer in peers)peer.Dispose();
            peers.Clear();
        }
    }
}
