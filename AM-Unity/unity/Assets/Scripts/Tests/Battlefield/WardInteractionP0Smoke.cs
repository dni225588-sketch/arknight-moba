#if UNITY_EDITOR
using System;
using System.Linq;
using UnityEngine;

namespace AshLan
{
    // Exercise the native VM, Unity JSON types and the actual touch state machine.
    public static class WardInteractionP0Smoke
    {
        static void Check(bool ok,string label)
        {
            if(!ok)throw new InvalidOperationException("P0 vision and economy: "+label);
        }

        public static void Run()
        {
            Check(Application.isBatchMode,"requires an isolated editor");
            Check(Snapshot.BrushHint34(-1,true)=="草丛中","ambiguous brush state");
            Check(Snapshot.BrushHint34(2,true)=="攻击暴露 2 秒","attack timer");
            Check(Snapshot.BrushHint34(-1,false)==null,"stale brush state");
            Touch();

            using var match=new EmbeddedMatch();
            LanClient.VerifyP0Targets(match,Check);
            foreach(string id in new[]{MapData.SanctuaryId,MapData.TideId})
            {
                var options=new MatchOptions{map=id,team="A",hero="saria",grandSanctuary=true,
                    scrim=(string[])Scrim.Heroes.Clone(),record=true};
                var layout=match.BeginRoom(options);
                Check(layout.id==id,"room map "+id);
                var frame=match.Step(0);
                Check(frame.balanceP0,"opening snapshot");
                Check(frame.units.Single(u=>u.id=="local").gear30?.vision?.trinket=="arena_3340","free yellow ward");
                Check(match.Order(new BattleOrder{type="autoEquip171",enabled=true}.CommandJson()),"turn on starter");
                frame=match.Step(1);
                var me=frame.units.Single(u=>u.id=="local");
                Check(me.items[0]=="arena_3865","first item");
                Check(match.Order(new BattleOrder{type="item160",slot=0,p=new Point{x=me.x,z=me.z}}.CommandJson()),"placement");
                frame=match.Step(8);
                var own=frame.wards160.Single(w=>w.owner=="local");
                Check(own.hp==3 && own.team=="A" && own.end>frame.time,"ward properties");
                var guest=JsonUtility.FromJson<Snapshot>(match.UnityTeamView("E"));
                Check(guest.balanceP0 && !guest.wards160.Any(w=>w.id==own.id),"hidden enemy ward");
                var ally=JsonUtility.FromJson<Snapshot>(match.UnityTeamView("A"));
                Check(ally.balanceP0 && ally.wards160.Any(w=>w.id==own.id),"allied ward");
                var meta=match.FinishReplay();
                var chunk=match.DrainReplay();
                Check(match.OpenReplay(meta).id==id,"replay map "+id);
                match.ReadChunk(chunk);
                var replay=match.ReplayFrame(frame.time,"A");
                Check(replay.balanceP0 && replay.wards160.Any(w=>w.id==own.id),"ally replay");
                Check(!match.ReplayFrame(frame.time,"E").wards160.Any(w=>w.id==own.id),"enemy replay");
                CheckProjection(layout);
                options.hero="gladiia";options.summons=new[]{"flash","smite"};options.record=false;
                Check(match.BeginSolo(options).id==id,"solo map "+id);
                Check(match.Order(new BattleOrder{type="autoEquip171",enabled=true}.CommandJson()),"solo shop");
                var player=match.Step(1).units.Single(u=>u.id=="local");
                Check(player.items[0]=="arena_1103" && player.gear30.smiteP0==600,"solo smite");
                var origin=new Point{x=player.x,z=player.z};
                Check(match.Order(new BattleOrder{type="item160",slot=6,p=origin}.CommandJson()),"free placement");
                Check(match.Order(new BattleOrder{type="buy",id="arena_3364"}.CommandJson()),"exchange at fountain");
                var updated=match.Step(1).units.Single(u=>u.id=="local");
                Check(updated.gear30.vision.trinket=="arena_3364" && updated.gear30.vision.trinketCd>89 &&
                    player.items.SequenceEqual(updated.items),"shared cooldown and independent slot");
                match.Begin(new MatchOptions{map=id,training=true,grandSanctuary=true});
                Check(!match.Step(0).balanceP0,"training leaked rules");
            }
            Debug.Log("P0_VISION_ECONOMY_PASS");
        }

        static void CheckProjection(MapData layout)
        {
            var camera=new GameObject("P0 ward camera").AddComponent<Camera>();
            try
            {
                using var field=new Battlefield(camera,layout,Texture2D.whiteTexture);
                // At exactly 16 units the cursor is inside terrain. The host
                // projects it past the far lip of at-wall-011 on the tide field.
                bool tide=layout.id==MapData.TideId;
                var me=new Unit{x=tide?96:-104,z=tide?-98:42};
                var raw=new Vector2(me.x-16,me.z);
                var lip=tide?new Vector2(71.75845f,-99.37359f):new Vector2(-124.6288f,42);
                Check(!field.WardLandingP0(me,"supportWard",raw,out var bad),"over-range projection");
                Check(Vector2.Distance(bad,lip)<.02f && Vector2.Distance(bad,new Vector2(me.x,me.z))>16,
                    "wall lip different from host "+layout.id+" "+bad);
                Check(field.WardLandingP0(me,"supportWard",new Vector2(me.x,me.z),out _),"valid cast");
                me.kind="hero";me.id="guest";me.alive=true;
                var packet=new Snapshot{time=10,balanceP0=true,units=new[]{me},guestMotion=new[]{
                    new GuestMotionState{id="ally",brush34=1},new GuestMotionState{id=me.id,brush34=2}}};
                field.ConfirmGuestMotion(packet,me.id,230);
                Check(packet.brush34==2,"guest reveal timer belongs to another seat");
                packet.time=12;packet.guestMotion[1].brush34=-1;
                field.ConfirmGuestMotion(packet,me.id,30);
                Check(packet.brush34==-1,"stale guest reveal");
                packet.time=13;packet.guestMotion[1].brush34=0;
                field.ConfirmGuestMotion(packet,me.id,30);
                Check(packet.brush34==0,"stale guest brush");
                MarkerPicking(field,camera);
            }
            finally { UnityEngine.Object.DestroyImmediate(camera.gameObject); }
        }

        static void MarkerPicking(Battlefield field,Camera camera)
        {
            var area=new Rect(0,0,960,540);
            var ward=new WorldEffect{id="ward160-1",kind="supportWard",team="E",end=90,hp=3};
            var frame=new Snapshot{balanceP0=true,time=10,units=Array.Empty<Unit>(),wards160=new[]{ward}};
            field.Sync(frame,"A","observer");
            camera.orthographicSize=30;
            camera.transform.position=-camera.transform.forward*340;
            var center=field.GroundScreen(area,ward.x,ward.z)-new Vector2(0,10);
            Check(area.Contains(center),"marker camera");
            Check(field.PickWardP0(area,center,"A",true)==ward,"desktop ward selection");
            Check(field.PickWardP0(area,center,"E",false)==null,"allied ward selection");
            var thumb=center+Vector2.right*17;
            Check(field.PickWardP0(area,thumb,"A",false)==ward &&
                field.PickWardP0(area,thumb,"A",true)==null,"touch and mouse pick radius");
            ward.hp=0;
            Check(field.PickWardP0(area,center,"A",false)==null,"destroyed ward selected");
            ward.hp=3;frame.time=ward.end;
            Check(field.PickWardP0(area,center,"A",true)==null,"expired ward selected");
            frame.time=11;frame.wards160=Array.Empty<WorldEffect>();
            field.Sync(frame,"A","observer");
            Check(field.PickWardP0(area,center,"A",true)==null,"hidden selection after seek");
        }

        static void Touch()
        {
            var area=new Rect(0,0,920,510);
            var layout=new MobileBattleLayout(area,new Rect(180,448,600,56),new Rect(6,6,108,108));
            var state=new MobileTouchState();
            var from=area.center;
            var to=from+new Vector2(58,-18);
            MobileAction Feed(TouchPhase phase,Vector2 pos)=>state.Read(layout,
                new[]{new BattleTouch(2,phase,pos)},1,true,3,true,allowPan:true,wardPreviewP0:true);
            Check(Feed(TouchPhase.Began,from)==MobileAction.None && state.FieldPreviewP0==from,"aim down");
            Check(Feed(TouchPhase.Moved,to)==MobileAction.None && state.FieldPreviewP0==to && !state.Panning,"adjust aim");
            Check(Feed(TouchPhase.Ended,to)==MobileAction.Field && state.Point==to && !state.FieldPreviewP0.HasValue,"commit");
            Feed(TouchPhase.Began,from);
            Check(Feed(TouchPhase.Ended,layout.Cancel.center)==MobileAction.Cancel,"release in cancel zone");
            Feed(TouchPhase.Began,from);
            Check(Feed(TouchPhase.Canceled,to)==MobileAction.Cancel && !state.FieldPreviewP0.HasValue,"interruption");
            Feed(TouchPhase.Began,from);
            Check(state.Read(layout,Array.Empty<BattleTouch>(),0,true,allowPan:true,wardPreviewP0:true)==MobileAction.Cancel
                && !state.FieldPreviewP0.HasValue,"lost field finger");
            Feed(TouchPhase.Began,from);
            Check(Feed(TouchPhase.Ended,layout.Mini.center)==MobileAction.Cancel,"minimap release");
        }
    }

    public sealed partial class LanClient
    {
        // Queue real client commands without opening a socket, then submit the
        // serialized packet to the native room used to prepare the scene.
        internal static void VerifyP0Targets(EmbeddedMatch match,Action<bool,string> check)
        {
            var root=new GameObject("P0 touch targeting");
            root.SetActive(false);
            var client=root.AddComponent<LanClient>();
            var camera=new GameObject("P0 touch camera").AddComponent<Camera>();
            camera.enabled=false;
            var area=new Rect(0,0,960,480);
            var call=typeof(EmbeddedMatch).GetMethod("Call",
                System.Reflection.BindingFlags.Instance|System.Reflection.BindingFlags.NonPublic);
            void Setup(string script)=>check((string)call.Invoke(match,new object[]{null,"(()=>{"+script+"})()"})=="ok","native target setup");
            try
            {
                using var field=new Battlefield(camera,new MapData{half=80},Texture2D.whiteTexture);
                client.battlefield=field;
                client.room=new Room();
                client.id="local";client.options.team="A";
                client.connected=client.sending=true;
#if UNITY_STANDALONE_WIN
                client.touchLayoutSmoke=true;
#endif
                var options=new MatchOptions{map="sanctuary-forest-185",grandSanctuary=true,hero="silence2",team="A",
                    scrim=new[]{"chen","gladiia","eyja","exusiai","silence2","ulpian","texas2","logos","schwarz","haruka"}};
                foreach(bool manual in new[]{false,true})
                {
                    match.BeginRoom(options);match.Step(1);
                    Setup("const m=battle,p=m.players.find(u=>u.id==='local');m.t=30;m.wave=999;"+
                        "for(const u of m.players){u.bot=false;u.dest=u.goal=u.path=null;u.input={x:0,z:0};}"+
                        "const a=m.players.find(u=>u.hero==='chen'),b=m.players.find(u=>u.hero==='gladiia');"+
                        "p.x=p.z=a.z=b.z=0;a.x=8;b.x=-8;a.hp=.8*a.maxHp;b.hp=.5*b.maxHp;"+
                        "p.cd=0;p.skillLv[0]=1;p.skillCd[0]=0;m.events.length=0;return m.skill(p,0,{x:0,z:0})?'ok':'failed';");
                    var snap=match.Step(0);
                    var me=snap.units.Single(u=>u.id=="local");
                    var chosen=snap.units.Single(u=>u.hero=="chen");
                    var weakest=snap.units.Single(u=>u.hero=="gladiia");
                    check(snap.balanceP0 && me.healing128 && me.attackReachP0==17,"healing phase on the wire");
                    if(manual)
                    {
                        var foe=new Unit{id="portrait",team="E",hero="chen",kind="hero",x=0,z=8,hp=900,maxHp=900,alive=true};
                        var view=new Snapshot{balanceP0=true,time=30,units=new[]{me,chosen,weakest,foe}};
                        client.localView=view;
                        field.Sync(view,"A",me.id);
                        camera.aspect=area.width/area.height;
                        field.Viewport(new Rect(0,0,1,1),.13f);
                        camera.orthographicSize=30;
                        camera.transform.position=-camera.transform.forward*340;
                        var pixel=field.GroundScreen(area,chosen.x,chosen.z);
                        Unit Pick()=>field.PickHealTarget(area,pixel,me,false);
                        check(Pick()==chosen && field.PickHealTarget(area,pixel,me,true)==null,"explicit mobile patient");
                        field.HeroesOnly=true;check(Pick()==null,"hero-only override");field.HeroesOnly=false;
                        me.healing128=false;check(Pick()==null,"normal basic attack");me.healing128=true;
                        view.balanceP0=false;check(Pick()==null,"legacy mode");view.balanceP0=true;
                        me.attackReachP0=7;check(Pick()==null,"out-of-range patient");me.attackReachP0=17;
                        field.Portraits.Toggle(foe.id);
                        var layout=client.TouchLayout(area);
                        foreach(var phase in new[]{TouchPhase.Began,TouchPhase.Ended})
                            client.ApplyMobileTouches(area,layout,new[]{new BattleTouch(1,phase,pixel)},1);
                        check(field.PortraitLock==foe.id && client.pendingOrders.Count==1,"patient tap kept portrait");
                        string packet=client.pendingOrders.Dequeue();
                        var order=JsonUtility.FromJson<BattleOrder>(packet);
                        check(order.type=="attack" && order.target==chosen.id && match.Order(packet),"sent patient id");
                        view.units=new[]{me,weakest,foe};view.time+=.025f;field.Sync(view,"A",me.id);
                        check(Pick()==null,"patient removed from view");
                    }
                    var after=match.Step(30);
                    float a=after.units.Single(u=>u.id==chosen.id).hp-chosen.hp;
                    float b=after.units.Single(u=>u.id==weakest.id).hp-weakest.hp;
                    check(manual?a>80 && b<25:b>80 && a<25,"Q healing selection "+manual);
                }

                Setup("const m=battle,p=m.players.find(u=>u.id==='local'),a=m.players.find(u=>u.hero==='ulpian'),"+
                    "b=m.players.find(u=>u.hero==='texas2');p.items=['arena_3146'];m.stats(p);"+
                    "a.x=20.5;b.x=19.5;a.z=b.z=0;a.revealed={A:m.t+20};b.revealed={A:m.t+20};return 'ok';");
                var frame=client.localView=match.Step(0);
                var owner=frame.units.Single(u=>u.id=="local");
                var visionLayout=client.TouchLayout(area);
                var bar=TouchVisionBar(visionLayout);
                var finger=new BattleTouch(42,TouchPhase.Began,VisionCell(bar,false,0).center);
                check(client.ReadVisionTouches(visionLayout,new[]{finger},1,owner)==0 &&
                    client.AimingWardP0 && client.slot==6,"touch arms independent ward");
                client.LocalPoint(new Point{x=owner.x,z=owner.z},null);
                check(client.pendingOrders.Count==1 && match.Order(client.pendingOrders.Dequeue()),"independent ward command");
                check(match.Step(0).wards160.Any(w=>w.owner=="local" && w.kind=="ward"),"placed yellow ward");
                var far=frame.units.Single(u=>u.hero=="ulpian");
                var near=frame.units.Single(u=>u.hero=="texas2");
                var aim=new Point{x=far.x,z=far.z};
                check(EquipmentState30.Target("gunblade",owner,frame.units,aim)==near &&
                    EquipmentState30.Target("gunblade",owner,frame.units,aim,far.id)==null &&
                    EquipmentState30.Target("gunblade",owner,frame.units,aim,"removed")==null,
                    "only ground aim can search near an invalid target");
                check(EquipmentState30.Target("vow",owner,frame.units,aim,owner.id)==null &&
                    EquipmentState30.Target("mikael",owner,frame.units,aim,far.id)==null,"invalid friendly item target");
                if(client.TouchInterface)
                {
                    var item=new ContentEntry{id="arena_3146",active="gunblade"};
                    client.shopCatalog.Ensure(new[]{item});
                    client.UseShopItem(client.shopCatalog.Find(item.id),0,owner);
                    client.LocalPoint(aim,far);
                    check(client.pendingOrders.Count==0 && client.aiming=="item160","no redirected active item");
                    client.LocalPoint(new Point{x=near.x,z=near.z},near);
                    check(client.pendingOrders.Count==1,"active item retry");
                    string packet=client.pendingOrders.Dequeue();
                    var order=JsonUtility.FromJson<BattleOrder>(packet);
                    check(order.target==near.id && order.p.target==near.id && match.Order(packet),"sent item target id");
                    var result=match.Step(0);
                    check(result.units.Single(u=>u.id==near.id).hp<near.hp &&
                        result.units.Single(u=>u.id==far.id).hp==far.hp,"only selected hero lost health");
                }
            }
            finally
            {
                client.battlefield=null;client.localView=null;client.room=null;
                UnityEngine.Object.DestroyImmediate(root);
                UnityEngine.Object.DestroyImmediate(camera.gameObject);
            }
        }
    }
}
#endif
