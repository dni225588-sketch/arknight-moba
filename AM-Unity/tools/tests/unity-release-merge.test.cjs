'use strict';
// Exercise the production scripts in the same order as EmbeddedMatch.
// No separate web release, editor installation or player save is required.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const asset=name=>fs.readFileSync(path.join(root,'unity/Assets/Resources',name),'utf8');
const forest='sanctuary-forest-185',arena='ash-tide-11';
function engine(unity=false){
    const g=vm.createContext({module:{exports:{}}});
    for(const file of ['Match/Core.bytes','Match/Draft.bytes','Match/Studio.bytes','LocalMatch.js.txt'])
        vm.runInContext(asset(file),g,{filename:file});
    if(unity){
        const source=fs.readFileSync(path.join(root,'unity/Assets/Scripts/Battle/Skills/SpringRules.cs'),'utf8');
        const literal=source.match(/Source=@"([\s\S]*?)"; } }/);
        assert.ok(literal,'missing Unity skill script');
        vm.runInContext(literal[1].replaceAll('""','"'),g,{filename:'SpringRules.cs'});
    }
    g.ashCatalog(JSON.parse(asset('Match/Config.bytes')));
    return g;
}

test('embedded and LAN builds load the same core',()=>{
    assert.equal(asset('Match/Core.bytes'),fs.readFileSync(path.join(root,'game/lan-core.cjs'),'utf8'));
});

// Exercise the exact order sequence from LocalPlay and MobileAttacks. A walk
// in the preceding tick and a turn before the next tick are both important.
function walkingAttack(remote,hero='chen'){
    const g=engine(true),dt=remote ? .025 : .05;
    const seats=[{id:'local',team:'A',hero},{id:'guest',team:'E',hero}];
    const options={map:'prts-duel149h',team:'A',hero,seats};
    if(remote)g.ashBeginRoom(options);else g.ashBeginSolo87(options);
    const match=vm.runInContext('battle',g);
    const me=match.players.find(p=>p.id===(remote?'guest':'local'));
    const enemy=match.players.find(p=>p.team!==me.team);
    match.t=20;match.wave=1e9;
    Object.assign(me,{x:0,z:0,cd:0});
    Object.assign(enemy,{x:3,z:0});
    let sequence=0;
    const send=order=>remote?g.ashRemoteOrder({player:me.id,order,sequence:++sequence}):g.ashOrder(order);
    const step=(count=1)=>{for(let i=0;i<count;i++)g.ashLocalTick();};
    const fire=(resumeMove=true)=>send({type:'attack',action:'cursorAttack',resumeMove,
        target:enemy.id,p:{x:enemy.x,z:enemy.z}});
    const move=(x,stick=false)=>send({type:stick?'move':'moveTo',x,z:0});
    return {match,me,enemy,step,fire,move,dt,send};
}

for(const remote of [false,true]){
    const mode=remote?'40 Hz guest':'20 Hz solo';
    test(mode+' starts A on the walking frame, then takes the last turn exactly once',()=>{
        for(const stick of [false,true]){
            const {match,me,enemy,step,fire,move,dt}=walkingAttack(remote,stick?'exusiai':'chen');
            assert.equal(move(stick?1:8,stick),'ok');
            step();
            const x=me.x,started=match.t,hp=enemy.hp;
            assert.ok(x>0);
            assert.equal(fire(),'ok');
            assert.equal(me.attack188?.phase,'windup');
            assert.equal(me.attack188.startedAt,started);
            assert.equal(move(stick?1:6,stick),'ok');
            assert.equal(move(stick?-1:-2,stick),'ok');
            assert.equal(fire(),'rejected','duplicate intent during windup');
            for(let n=0;n<.5/dt && me.attack188.phase==='windup';n++){
                step();
                assert.equal(me.x,x,'moved before release');
            }
            assert.equal(me.attack188.phase,'recovery');
            assert.equal(Math.round((me.attack188.launchAt-started)*1000),100);
            assert.equal(fire(),'rejected','recovery cannot be skipped');
            for(let n=1;n<Math.round(.15/dt);n++){
                step();
                assert.equal(me.x,x,'feet slipped during follow-through');
                assert.equal(me.anim,'attack');
            }
            step();
            assert.equal(Math.round((match.t-started)*1000),250);
            assert.ok(me.x<x && me.anim==='move','missed the first step after follow-through');
            if(stick)move(0,true);
            step(Math.ceil((me.atkCd+.25)/dt));
            assert.ok(enemy.hp<hp);
            assert.equal(match.events.filter(e=>e.from===me.id && e.type==='attackWindup188').length,1);
            assert.ok(!me.autoAttackChase200 && !me.pendingAutoAttack199 && !me.explicitAttack194);
        }
    });
    test(mode+' locked attack holds contact then releases the buffered turn',()=>{
        const {match,me,enemy,step,move,dt,send}=walkingAttack(remote);
        // Use a clock far from zero to catch one-tick float drift.
        match.t=130.35;
        assert.equal(send({type:'attack',target:enemy.id,p:{x:enemy.x,z:enemy.z}}),'ok');
        if(!me.attack188)step();
        const swing=me.attack188, x=me.x;
        assert.equal(swing.phase,'windup');
        assert.equal(move(-8),'ok');
        for(let i=0;i<Math.round(.1/dt);i++){
            assert.equal(swing.phase,'windup');
            step();
            assert.equal(me.x,x);
        }
        assert.equal(swing.phase,'recovery');
        assert.ok(Math.abs(swing.launchAt-swing.startedAt-.1)<1e-7);
        step(Math.round(.15/dt)-1);
        assert.equal(me.x,x);
        step();
        assert.ok(me.x<x);
        assert.ok(!me.basicOrder && !me.autoAttackChase200);
        assert.ok(me.cd>0);
    });
    test(mode+' steering during recoil replaces the buffered direction or stops it',()=>{
        for(const direction of [-1,0]){
            const {me,step,fire,move,dt,match}=walkingAttack(remote,'exusiai');
            assert.equal(fire(),'ok');
            move(1,true);
            step(Math.round(.15/dt));
            assert.equal(me.attack188.phase,'recovery');
            assert.equal(me.x,0);
            const end=me.attack188.endAt;
            assert.equal(move(direction,true),'ok');
            step(Math.round(.10/dt)-1);
            assert.equal(me.x,0);
            step();
            assert.equal(Math.sign(me.x),direction);
            assert.equal(me.attack188.endAt,end);
            assert.equal(match.events.filter(e=>e.from===me.id && e.type==='attack').length,1);
        }
    });
    test(mode+' resumes the requested path, stops on tap and respects stick release',()=>{
        for(const input of ['resume','stop','lift']){
            const {me,step,fire,move,dt}=walkingAttack(remote);
            const stick=input==='lift';
            move(stick?1:7,stick);step();
            const at=me.x;
            assert.equal(fire(input!=='stop'),'ok');
            if(stick){move(1,true);move(0,true);}
            step(Math.ceil(.45/dt));
            if(input==='resume')assert.ok(me.x>at+.5);
            else assert.equal(me.x,at);
            assert.ok(!me.autoAttackChase200 && !me.pendingAutoAttack199 && !me.target);
        }
    });
    test(mode+' refunds an unfired A on target death, never a control interruption',()=>{
        for(const stunned of [false,true]){
            const {match,me,enemy,step,fire,move,dt}=walkingAttack(remote);
            step();
            assert.equal(fire(),'ok');
            move(-5);
            if(stunned)me.stun=.8;
            else Object.assign(enemy,{hp:0,alive:false,respawn:10});
            step(Math.ceil(.35/dt));
            assert.equal(me.attack188.phase,'cancelled');
            assert.ok(!match.events.some(e=>e.from===me.id && e.attackLaunched188));
            if(stunned){assert.ok(me.cd>0);assert.equal(me.x,0);}
            else {assert.equal(me.cd,0);assert.ok(me.x<0);}
        }
    });
}

test('weapon windups scale with attack speed and training can override and restore them',()=>{
    const g=engine(true);
    g.ashBeginSolo87({map:forest,hero:'chen',team:'A',training:true});
    const m=vm.runInContext('battle',g);
    for(const [hero,ms] of Object.entries({chen:100,eyja:100,wisdel:100,mudrock:100,
        exusiai:100,ray:100,skadi:150,theresis:150,crownslayer:100})){
        const actor={hero,atkCd:1/m.c.heroes[hero].base.as};
        const timing=m.attackTiming194(actor);
        assert.equal(Math.ceil((timing.windupSeconds-1e-8)/.025)*25,ms,hero);
        assert.equal(timing.protectSeconds,timing.windupSeconds);
        assert.ok(m.attackTiming194({...actor,atkCd:.4}).windupSeconds<=.05,hero+' at 2.5 attacks/s');
        const fast=m.attackTiming194({...actor,atkCd:1/3});
        assert.ok(fast.windupSeconds>=.025 && fast.windupSeconds<=.05 && fast.windupSeconds<timing.windupSeconds,hero);
    }
    const me=m.players.find(p=>p.id==='local');
    const tune=(op,windupMs,protectMs)=>g.ashOrder({type:'training176',action:'attackTiming194',
        hero:me.hero,op,windupMs,protectMs});
    assert.equal(tune('set',225,80),'ok');
    assert.equal(m.attackTiming194(me).windupSeconds,.225);
    assert.equal(m.attackTiming194(me).protectSeconds,.08);
    assert.equal(tune('set',0,40),'ok');
    assert.equal(m.attackTiming194(me).windupSeconds,.1);
    assert.equal(m.attackTiming194(me).protectSeconds,.04);
    assert.equal(tune('reset'),'ok');
    assert.equal(m.attackTiming194(me).protectSeconds,.1);
});

test('only the explicit PC solo entry grants short recovery and a secondary melee hit',()=>{
    const g=engine();
    const attack=(solo,dt)=>{
        // Unexpected option fields must never grant a room this profile.
        const options={map:forest,grandSanctuary:true,hero:'chen',team:'A',training:true,solo87:true};
        if(solo)g.ashBeginSolo87(options);
        else g.ashBegin(options,dt);
        const m=vm.runInContext('battle',g);
        const p=m.players.find(p=>p.id==='local');
        const order=o=>assert.equal(g.ashOrder(o),'ok');
        order({type:'training176',action:'controls',ai:false,minions:false,jungle:false,clearMinions:true,clearJungle:true});
        for(let t=0;t<5.1;t+=dt)g.ashLocalTick();
        for(const dx of [4,6,10])order({type:'training176',action:'dummyAdd',x:p.x+dx,z:p.z});
        const targets=m.units.filter(u=>u.hero==='trainingDummy176');
        assert.equal(targets.length,3);
        const [first,near,far]=targets;
        order({type:'attack',target:first.id,p:{x:first.x,z:first.z}});
        const hits=()=>m.events.filter(e=>e.type==='hit' && e.from===p.id && e.n>0);
        for(let t=0;t<1.5 && !hits().length;t+=dt)g.ashLocalTick();
        const count=v=>hits().filter(e=>e.to===v.id).length;
        assert.equal(count(first),1);
        assert.equal(count(near),solo?1:0);
        assert.equal(count(far),0);
        assert.ok(p.attackDuration153>0);
        return p.attackDuration153;
    };
    const normal=attack(false,.05);
    assert.ok(Math.abs(attack(true,.05)/normal-.8)<1e-6);
    // Reusing the VM for the next room must reset all per-match privileges.
    for(const dt of [.025,.05])assert.equal(attack(false,dt),normal);
});

test('every 5v5 tower opens only its own footprint and keeps the walk grid current',()=>{
    const g=engine();
    for(const [map,grandSanctuary] of [[arena,false],[forest,false],[forest,true]]){
        const opts={map,grandSanctuary,hero:'chen',team:'A'};
        const board=JSON.parse(g.ashBegin(opts)).map;
        const m=vm.runInContext('battle',g);
        const grid=vm.runInContext('walkGrid',g);
        const towers=m.units.filter(u=>u.kind==='tower');
        assert.ok(grid?.current());
        assert.equal(towers.length,22);
        const ids=new Set();
        for(const tower of towers){
            const hull=m.constructor.towerHull255(m.nav,tower);
            assert.ok(hull && !ids.has(hull.id) && !grid.point(tower.x,tower.z),tower.id);
            ids.add(hull.id);
        }
        const permanent=m.nav.arenaWalls160.filter(w=>!ids.has(w.id));
        for(const tower of towers){
            tower.hp=0;tower.alive=false;m.openTower255(tower);
            assert.ok(grid.current(),tower.id+' invalidated grid');
            for(const t of towers)assert.equal(grid.point(t.x,t.z),!t.alive,t.id+' wrong collision');
            for(let x=-5;x<=5;x+=.5)for(let z=-5;z<=5;z+=.5){
                const px=x+tower.x,pz=z+tower.z;
                assert.equal(grid.point(px,pz),m.nav.walkClear24(px,pz),tower.id+' stale walk cell');
            }
        }
        assert.deepEqual(m.nav.arenaWalls160,permanent);
        assert.deepEqual(JSON.parse(g.ashBegin(opts)).map.walls23,board.walls23,'rematch geometry');
    }
});

test('2.5.6 Unity shares hero skills but keeps solo-only assistance out of 40 Hz rooms',()=>{
    const g=engine(true);
    const options={map:forest,grandSanctuary:true,team:'A',hero:'eyja',summons:['flash','heal'],training:true};
    const original=vm.runInContext('settings.heroes.dionysus.skills[0].range',g);
    g.ashBeginSolo87(options);
    const match=vm.runInContext('battle',g);
    assert.equal(match.c.pcOffline256,true);
    assert.equal(match.c.heroes.dionysus.skills[0].range,16);
    assert.equal(match.c.heroes.nearl2.mechanics167.q.base[0],80);
    assert.equal(g.ashOrder({type:'training176',action:'controls',ai:false,minions:false,jungle:false,
        clearMinions:true,clearJungle:true}),'ok');
    for(let i=0;i<103;i++)g.ashLocalTick();
    const me=match.players.find(p=>p.id==='local');
    Object.assign(me,{x:0,z:0,level:18,skillLv:[5,5,3]});
    match.stats(me);me.mp=me.maxMp;
    const phase=()=>JSON.parse(g.ashTeamView('A')).units.find(u=>u.id==='local').spring125?.phase;
    const cast=()=>assert.equal(g.ashOrder({type:'skill',i:2,p:{x:12,z:0}}),'ok');
    cast();assert.equal(phase(),1);
    for(let i=0;i<28;i++)g.ashLocalTick();
    assert.equal(phase(),2);
    cast();assert.equal(phase(),3);
    const start=me.x;
    assert.equal(g.ashOrder({type:'moveTo',x:start-.8,z:me.z}),'ok');
    for(let i=0;i<4;i++)g.ashLocalTick();
    assert.ok(me.x<start-.5,'right-click move should work while mounted');
    g.ashBeginRoom({...options,training:false,pcOffline256:true,solo87:true});
    const room=vm.runInContext('battle',g);
    assert.equal(room.players.length,10);
    assert.ok(!room.c.pcOffline256);
    assert.equal(room.c.heroes.dionysus.skills[0].range,16);
    assert.equal(vm.runInContext('settings.heroes.dionysus.skills[0].range',g),original);
    assert.equal(room.c.heroes.nearl2.mechanics167.q.base[0],80);
    assert.equal(vm.runInContext('tickSeconds',g),.025);
    assert.equal(phase(),0);
    assert.equal(room.c.unitySkills256,true);
    assert.equal(room.units.filter(u=>u.springLamb125).length,0);
});

test('a remote Eyja can aim, recast, steer, and dismount on the 40 Hz owner',()=>{
    const g=engine(true);
    const seats=[{id:'local',team:'A',hero:'chen',name:'host'},
        {id:'guest',team:'E',hero:'eyja',name:'guest'}];
    g.ashBeginRoom({map:forest,grandSanctuary:true,team:'A',seats,hero:'chen',training:false});
    const room=vm.runInContext('battle',g);
    const p=room.players.find(v=>v.id==='guest');
    assert.equal(room.players.length,10);
    const advance=n=>{for(let i=0;i<n;i++)g.ashLocalTick();};
    advance(204);
    Object.assign(p,{x:0,z:0,level:18,skillLv:[5,5,3]});
    room.stats(p);p.mp=p.maxMp;
    let sequence=0;
    const send=order=>g.ashRemoteOrder({player:p.id,order,sequence:++sequence});
    const cast=()=>send({type:'skill',i:2,p:{x:12,z:0}});
    const view=()=>JSON.parse(g.ashUnityTeamView('E')).units;
    const me=()=>view().find(u=>u.id===p.id);
    assert.equal(me().spring125.phase,0);
    assert.equal(cast(),'ok');
    assert.equal(me().spring125.phase,1);
    assert.ok(view().some(u=>u.role==='costLamb' && u.spring125.phase===1));
    const foe=JSON.parse(g.ashUnityTeamView('A')).units.find(u=>u.id===p.id);
    assert.equal(foe?.spring125,undefined,'do not leak private recast state');
    advance(50);
    assert.equal(me().spring125.phase,2);
    const mp=p.mp;
    assert.equal(cast(),'ok');
    assert.equal(p.mp,mp,'recast is free');
    assert.equal(me().spring125.phase,3);
    assert.equal(view().some(u=>u.role==='costLamb'),false);
    assert.equal(cast(),'rejected');
    let x=p.x;
    assert.equal(send({type:'move',x:-1,z:0}),'ok');
    advance(4);
    assert.ok(p.x<x);
    advance(200);
    assert.equal(me().spring125.phase,0);
});
