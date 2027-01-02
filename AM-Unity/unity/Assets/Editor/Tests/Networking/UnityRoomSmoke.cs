using System;
using System.Linq;
using System.Threading;
using AshLan;
using UnityEngine;

public static partial class UnityRoomSmoke
{
    public static void VerifyRate()
    {
        RoomRateSmoke.Verify();
        BuildLanClient.VerifyClient();
        ScheduledMatchSmoke.Run();
    }

    public static void Verify()
    {
        GuestMotionSmoke.Run();
        VerifyStream();
        VerifyPair(false);
    }

    // Explicit opt-in: unlike the normal suite this opens a temporary public room.
    public static void VerifyInternet()=>VerifyPair(true);

    public static void VerifyDirect()
    {
        NativeRoom.TestLocalDirect=true;
        try {VerifyPair(true);}
        finally {NativeRoom.TestLocalDirect=false;}
    }

    public static void VerifyInternetArenas()
    {
        NativeRoom.TestLocalDirect=true;
        try
        {
            VerifyPair(true,MapData.SanctuaryId);
            VerifyPair(true,MapData.TideId);
        }
        finally {NativeRoom.TestLocalDirect=false;}
    }

    // Opt-in only. Uses the local host's configured private SakuraFrp slot.
    public static void VerifyDomestic()=>VerifyPair(true,null,true);
    public static void VerifyRouteRecovery()
    {
        NativeRoom.TestLocalDirect=true;
        try {VerifyPair(true,null,true);}
        finally {NativeRoom.TestLocalDirect=false;}
    }

    static void VerifyPair(bool internet,string arenaId=null,bool domestic=false)
    {
        var a=new MatchOptions {hero="ulpian",team="A"};
        var e=new MatchOptions {hero="chen",team="E"};
        if(arenaId!=null){a.map=e.map=arenaId;a.grandSanctuary=true;}
        string code=internet?NativeRoom.NewInternetCode(domestic):null;
        using var core=new EmbeddedMatch();
        using var host=new NativeRoom(a,core.Catalog,true,"",loopbackOnly:true,loopbackPort:internet?-1:0,internetCode:code);
        if(internet)Wait(()=>host.TunnelReady,()=>{host.Pump();Thread.Sleep(10);},30);
        using(var guest=new NativeRoom(e,core.Catalog,false,"127.0.0.1",loopbackOnly:true,
            loopbackPort:internet?-1:host.RoomPort,internetCode:code))
        {
            Snapshot snapshot=null;
            bool accepted=false,packed=false;
            int handled=0;
            host.Received=m=>{
                if(m.type!="order")return;
                accepted=core.RemoteOrder(m.player,m.order,m.orderSequence);
                handled=m.orderSequence;
            };
            bool restored=false,lost=false;
            host.RestoredSeat=id=>{core.Reconnect(id);restored=true;};
            host.LostSeat=id=>{core.Disconnect(id);lost=true;};
            guest.Received=m=>{if(m.type=="snapshot")
            {
                packed=m.packedSnapshots;
                snapshot=JsonUtility.FromJson<Snapshot>(m.view);
            }};
            Action pump=()=>{host.Pump();guest.Pump();Thread.Sleep(1);};
            Wait(()=>guest.PlayerId!=null,pump);
            if(NativeRoom.TestLocalDirect)
            {
                Require(!host.DirectActive && !guest.DirectActive,"direct before consent");
                guest.EnableDirect();
                host.EnableDirect();
            }
            guest.Ready();
            Wait(()=>host.Seats.Length==2 && host.CanStart,pump);
            if(NativeRoom.TestLocalDirect)Wait(()=>host.DirectActive && guest.DirectActive,pump);
            if(domestic && NativeRoom.TestLocalDirect)
            {
                string original=guest.PlayerId;
                guest.DropTestRoute();
                Wait(()=>host.DirectActive && guest.DirectActive,pump,15);
                host.DropTestRoute();
                Wait(()=>host.DirectActive && guest.DirectActive,pump,20);
                Require(guest.PlayerId==original && !lost,"lost reliable seat on UDP retry");
                Debug.Log("ROUTE_RECOVERY_PASS two fresh generations, original seat");
            }
            a.seats=host.Seats;
            var map=core.Begin(a);
            string geometry=NativeRoom.TestLocalDirect?JsonUtility.ToJson(new Config{map=map}):null;
            int starts=0;
            string receivedMap=null;
            guest.Received+=m=>{if(m.type=="start"){starts++;receivedMap=m.view;}};
            long before=host.SentBytes;
            var startTime=System.Diagnostics.Stopwatch.StartNew();
            host.StartMatch(geometry); host.Publish(core);
            Wait(()=>snapshot!=null && guest.Playing,pump);
            if(!packed)throw new Exception("Guest did not negotiate packed frames");
            if(arenaId!=null)
            {
                Require(snapshot.roster.Length==10 && map.id==arenaId && receivedMap==geometry && starts==1,
                    "5v5 compressed start and public roster");
                if(arenaId==MapData.TideId)
                {
                    var board=JsonUtility.FromJson<Config>(receivedMap).map;
                    Require(board.id==MapData.TideId && board.walls23.Length==93 && board.brushes.Length==39 &&
                        board.walls23.Count(w=>w.kind=="towerFootprint")==22 && board.sightWalls?.Length==69,
                        "Guest received the wrong tide field layout");
                }
                Debug.Log($"ROOM_ARENA_PASS map={arenaId} geometryChars={geometry.Length} firstViewMs={startTime.ElapsedMilliseconds} reliableBytes={host.SentBytes-before}");
                for(int i=0;i<28;i++){core.Step(1);host.Publish(core);pump();pump();}
                Wait(()=>snapshot.time>=1.39f,pump);
                Wait(()=>host.SentBytes>before && guest.ReceivedBytes>before,pump);
                Require(starts==1 && guest.DirectFrames>0 && guest.DeltaReceived>0,"5v5 duplicate start or stale direct frames");
                return;
            }
            var first=snapshot.units.First(u=>u.id==guest.PlayerId);
            var motion=snapshot.guestMotion.Single();
            Require(motion.id==guest.PlayerId && motion.speed>0 && motion.ack==0,"initial motion");
            if(snapshot.units.Any(u=>u.id=="local"))throw new Exception("Opposing spawn visible");
            guest.Order(new BattleOrder {type="moveTo",x=0,z=0});
            Wait(()=>accepted,pump);
            core.Step(80);host.Publish(core);
            Wait(()=>snapshot.time>=3.99f,pump);
            if(NativeRoom.TestLocalDirect)
            {
                Require(host.DirectFrames>0 && guest.DirectFrames>0,"fast order or view missing");
                Require(starts==1 && receivedMap==geometry,"compressed geometry delivery");
                Debug.Log("INTERNET_DIRECT_PASS loopback datagrams with live relay");
            }
            var moved=snapshot.units.First(u=>u.id==guest.PlayerId);
            Require(handled>0 && snapshot.guestMotion.Single().ack==handled,"missing processed input");
            if(Math.Abs(first.x-moved.x)<2)throw new Exception("Guest failed to move");
            // Break the established socket while keeping the client session alive.
            var members=typeof(NativeRoom).GetField("peers",System.Reflection.BindingFlags.Instance|System.Reflection.BindingFlags.NonPublic);
            var peer=((System.Collections.IList)members.GetValue(guest))[0];
            ((System.Net.Sockets.TcpClient)peer.GetType().GetField("socket").GetValue(peer)).Close();
            string seat=guest.PlayerId;
            Wait(()=>lost && restored && !guest.Reconnecting,pump);
            packed=false;snapshot=null;
            core.Step(1);host.Publish(core);
            Wait(()=>snapshot!=null && snapshot.time>=4.04f,pump);
            if(!packed || snapshot.units.All(u=>u.id!=seat))throw new Exception("Missing view on reconnect");
            accepted=false;guest.Order(new BattleOrder{type="moveTo",x=3,z=3});
            Wait(()=>accepted,pump);
            if(guest.PlayerId!=seat || host.Seats.Length!=2)throw new Exception("Rejoin changed roster");
            Debug.Log((internet?"INTERNET_ROOM_PASS":"NATIVE_ROOM_PASS")+" guest movement, team vision and same-seat reconnect");
        }
    }
    // Nine live TCP clients plus the host. Throttle reads for one guest
    // for thirty ticks and verify that the other team keeps getting fresh views.
    public static void VerifyFiveVsFive()
    {
        const string map="sanctuary-forest-185";
        var heroes=new[]{"ulpian","chen","eyja","exusiai","saria","nearl2","texas2","logos","typhon","haruka"};
        var a=new MatchOptions {map=map,hero=heroes[0],team="A",grandSanctuary=true};
        using var core=new EmbeddedMatch(true);
        // Windows can reserve different port ranges for TCP and UDP. Check
        // both before starting the fixture so a TCP-only fallback cannot
        // accidentally turn this into a test without any UDP recipients.
        int SharedPort()
        {
            for(int i=0;i<12;i++)
            {
                using var socket=new System.Net.Sockets.UdpClient(new System.Net.IPEndPoint(System.Net.IPAddress.Loopback,0));
                int port=((System.Net.IPEndPoint)socket.Client.LocalEndPoint).Port;
                var probe=new System.Net.Sockets.TcpListener(System.Net.IPAddress.Loopback,port);
                try {probe.Start();return port;}
                catch(System.Net.Sockets.SocketException) {}
                finally {probe.Stop();}
            }
            throw new InvalidOperationException("No shared loopback port for TCP and UDP");
        }
        using var host=new NativeRoom(a,core.Catalog,true,"",loopbackOnly:true,loopbackPort:SharedPort(),enableUdp:true);
        var clients=new NativeRoom[9];
        var views=new Snapshot[9];
        var started=new bool[clients.Length];
        var accepted=new System.Collections.Generic.HashSet<string>();
        var pings=new int[10];
        void CheckPing(RoomMessage m,int index)
        {
            if(m.type!="mapPing")return;
            string expected=index<4 || index==9?"A":"E";
            Require(m.team==expected && (expected=="E"?m.order.i==3:m.order.i==1 || m.order.i==2),
                "Map ping crossed teams");
            Require(m.order.x==17 && m.order.z==-25 && m.player!=(index==9?host:clients[index]).PlayerId,
                "Wrong map location or duplicate echo");
            Require((pings[index] & (1<<m.order.i))==0,"Duplicate map ping");
            pings[index]|=1<<m.order.i;
        }
        host.Received=m=>{
            CheckPing(m,9);
            if(m.type=="order" && core.RemoteOrder(m.player,m.order,m.orderSequence))accepted.Add(m.player);
        };
        bool pause=false;
        void Pump()
        {
            host.Pump();
            for(int i=pause?1:0;i<clients.Length;i++)clients[i].Pump();
            Thread.Sleep(1);
        }
        try
        {
            for(int i=0;i<clients.Length;i++)
            {
                int index=i;
                var options=new MatchOptions{map=map,hero=heroes[i+1],team=i<4?"A":"E"};
                var c=clients[i]=new NativeRoom(options,core.Catalog,false,"127.0.0.1",loopbackOnly:true,loopbackPort:host.RoomPort,enableUdp:i!=0);
                c.Received=m=>{
                    CheckPing(m,index);
                    if(m.type=="error")throw new Exception(m.error);
                    if(m.type=="start")
                    {
                        var board=JsonUtility.FromJson<Config>(m.view).map;
                        Require(board.GardenSanctuary && board.walls23.Length==36+22 &&
                            System.Array.FindAll(board.walls23,w=>w.kind=="towerFootprint").Length==22 && board.brushes.Length==30,
                            "Guest received the wrong jungle layout");
                        started[index]=true;
                    }
                    if(m.type=="snapshot")views[index]=JsonUtility.FromJson<Snapshot>(m.view);
                };
            }
            Wait(()=>clients.All(c=>c.PlayerId!=null),Pump);
            foreach(var c in clients)c.Ready();
            Wait(()=>host.Seats.Length==10 && host.CanStart,Pump);
            a.seats=host.Seats;
            var arena=core.Begin(a);
            host.StartMatch(JsonUtility.ToJson(new Config {map=arena}));
            host.Publish(core);
            Wait(()=>started.All(value=>value) && views.All(v=>v!=null),Pump);
            clients[0].SendMapPing(1,17,-25);
            host.SendMapPing(2,17,-25);
            clients[4].SendMapPing(3,17,-25);
            Wait(()=>pings.SequenceEqual(new[]{4,6,6,6,0,8,8,8,8,2}),Pump);
            Debug.Log("TEAM_PING_PASS 5v5 host, guests, team isolation and no echo");
            for(int i=0;i<clients.Length;i++)
            {
                var view=views[i];
                if(view.roster.Length!=10 || view.units.All(u=>u.id!=clients[i].PlayerId)
                    || view.units.Any(u=>u.kind=="hero" && u.team!=(i<4?"A":"E")))
                    throw new Exception("Wrong visibility on seat "+i);
                clients[i].Order(new BattleOrder{type="learn",i=0});
            }
            Wait(()=>accepted.Count==9,Pump);
            pause=true;
            for(int i=0;i<30;i++){core.Step(1);host.Publish(core);Pump();Pump();Pump();}
            Wait(()=>views.Skip(1).All(v=>v.time>=1.49f),Pump);
            if(views[0].time>0)throw new Exception("Expected paused reader");
            pause=false;
            Wait(()=>views.All(v=>v.time>=1.49f),Pump);
            for(int i=0;i<views.Length;i++)
            {
                var team=i<4?"A":"E";
                var states=views[i].guestMotion;
                if(i<4)
                {
                    var eyja=views[i].units.First(u=>u.id==clients[1].PlayerId);
                    Require(eyja.hero=="eyja" && eyja.spring125?.phase==0,
                        "Eyja skill state missing from a teammate's network snapshot");
                }
                Require(states.Length==(i<4?4:5) && states.All(state=>state.ack>0 &&
                    views[i].units.Any(u=>u.id==state.id && u.team==team)),"team motion scope");
            }
            for(int i=0;i<clients.Length;i++)
                if(clients[i].Reconnecting || views[i].units.First(u=>u.id==clients[i].PlayerId).skillLv[0]!=1)
                    throw new Exception("Lost skill or timed out "+i);
            Require(host.UdpOnlyFrames>0 && clients[0].UdpFramesReceived==0 &&
                clients.Skip(1).All(c=>c.UdpFramesReceived>0),"UDP delivery or TCP fallback");
            Require(clients.Skip(1).All(c=>c.DeltaReceived>0),"missing negotiated deltas");
            // Lose UDP after negotiation. The last tick is deliberately not a
            // periodic TCP frame, so an abandoned stream would leave it stale.
            typeof(NativeRoom).GetMethod("StopUdp",System.Reflection.BindingFlags.Instance |
                System.Reflection.BindingFlags.NonPublic).Invoke(clients[1],null);
            for(int i=0;i<7;i++){core.Step(1);host.Publish(core);Pump();}
            Wait(()=>views[1].time>=1.84f,Pump);
            Require(!clients[1].Reconnecting,"UDP outage disconnected TCP");
            Debug.Log("UDP_FALLBACK_PASS stopped live UDP and received non-periodic TCP frame");
            Debug.Log("NATIVE_5V5_PASS mixed TCP/UDP, both teams, ability orders and a paused reader, UDP only="+host.UdpOnlyFrames);
        }
        finally { foreach(var c in clients)c?.Dispose(); }
    }

    static void VerifyStream()
    {
        var packets=new System.Collections.Generic.List<string>();
        using var stream=new RoomStream(packets.Add);
        var receive=typeof(RoomStream).GetMethod("ReceiveData",
            System.Reflection.BindingFlags.NonPublic|System.Reflection.BindingFlags.Instance);
        bool Feed(byte[] bytes)=>(bool)receive.Invoke(stream,new object[]{bytes,bytes.Length});
        var utf8=System.Text.Encoding.UTF8;
        var prefix=utf8.GetBytes("retry: 1500\n\n: ping\ndata: {\"room\":\"陈");
        int at=prefix.Length-2; // inside a three-byte character
        if(!Feed(prefix.Take(at).ToArray()) ||
           !Feed(prefix.Skip(at).Concat(utf8.GetBytes("\"}\r\n\ndata:{\"time\":2}\n\n")).ToArray()) ||
           !packets.SequenceEqual(new[]{"{\"room\":\"陈\"}","{\"time\":2}"}))
            throw new Exception("Room SSE framing failed");
        var large="data: "+new string('x',72000);
        if(!Feed(utf8.GetBytes(large)) || !Feed(new byte[]{10}) || packets.Last().Length!=72000)
            throw new Exception("Split SSE line failed");
        if(Feed(new byte[4*1024*1024+1]))throw new Exception("Oversized SSE line accepted");
    }

    static void Wait(Func<bool> condition,Action pump,int seconds=10)
    {
        var until=DateTime.UtcNow.AddSeconds(seconds);
        while(!condition()){if(DateTime.UtcNow>until)throw new TimeoutException();pump();}
    }
}
