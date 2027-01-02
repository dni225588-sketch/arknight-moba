'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');

const root = path.join(__dirname, '../../unity/Assets/Resources');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const cfg = JSON.parse(read('Match/Config.bytes'));
const added = ['talulah','kaltsit','ray','magallan','lee','skadi','duke234','qiubai','hellagur','chongyue','crownslayer'];
const effects = [];
const locked = ['theresis','duke234'];
const four = ['talulah','chongyue','crownslayer'];
const engine = {exports:{}};
const math = Object.create(Math);
let seed=79527;
math.random = () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const api=new Function('module','Math',[
    read('Match/Core.bytes'),read('Match/Draft.bytes'),read('LocalMatch.js.txt'),
    'return {ashBegin,ashBeginRoom,ashCatalog,ashOrder,ashStep,ashLocalView,ashOpenReplay,ashReadChunk,ashReplayFrame,ashStartDraft,ashDraftUpdate,match:()=>battle}'
].join('\n'))(engine,math);
const server=read('../../../game/lan-server.cjs');
const projectWeb=new Function(server.slice(server.indexOf('function unityUnit('),server.indexOf('function unityEvent('))+
    '\nreturn unityView;')();
const roster=JSON.parse(api.ashCatalog(cfg));
const command = order => api.ashOrder(order)==='ok';
const begin = (hero,overrides={}) => {
    api.ashBegin({hero,training:true,team:'A',map:'prts-duel149h',dukeUnlocked:true,summons:['flash','heal'],...overrides});
    return api.match();
};

test('Unity bundles, card art, audio, skins and operator atlases',()=>{
    const assets=JSON.parse(read('BattleMedia.json')).heroes;
    const display=JSON.parse(read('FrontEnd/Roster.json'));
    const sounds=JSON.parse(read('BattleAudio.json')).heroes;
    const effects=JSON.parse(read('SkillFX/index.json')).entries;
    const styles=JSON.parse(read('SkillFX/styles.json')).entries;
    assert.equal(read('Match/Core.bytes'),read('../../../game/lan-core.cjs'));
    const source=JSON.parse(read('../../../game/lan-config.json'));
    assert.deepEqual(Object.keys(cfg.heroes).sort(),Object.keys(source.heroes).sort());
    assert.deepEqual(display.heroes.map(h=>h.id).sort(),Object.keys(cfg.heroes).sort());
    assert.equal(roster.heroes.length,43);
    assert(roster.heroes.some(h=>h.id==='patriot'));
    assert.deepEqual(cfg.heroes.jian.skills,source.heroes.jian.skills);
    assert.deepEqual(cfg.heroes.jian.skills.map(skill=>skill.maxLevel),[5,5,3]);
    assert.equal(cfg.heroes.jian.skills[1].range,44/3);
    assert.match(cfg.heroes.jian.skills[1].desc,/自动锁定14\.67单位内.*最远14\.67单位/);
    // The web client supplies these recommendations in BUILDS17 and SHOP_BUILDS160.
    assert.deepEqual(cfg.heroes.kaltsit.recommendedBuild149m,
        ['arena_3115','arena_3116','arena_3152','arena_3065','arena_3157','arena_3089']);
    for(const [id,base] of Object.entries({talulah:'ulpian',qiubai:'chen',hellagur:'chen',chongyue:'chen',crownslayer:'texas2'}))
        assert.deepEqual(cfg.heroes[id].recommendedBuild149m,cfg.heroes[base].recommendedBuild149m,id);
    for(const id of [...locked,'amiya','weedy'])assert(!roster.heroes.find(h=>h.id===id));
    for(const id of added){
        const hero=cfg.heroes[id],card=display.heroes.find(h=>h.id===id);
        assert.deepEqual(hero,source.heroes[id]);
        assert.deepEqual(card.skills,hero.skills.map(s=>s.name));
        assert(card.isNew && card.search && hero.recommendedBuild149m.length===6,id);
        for (const item of hero.recommendedBuild149m) assert(cfg.items.some(i=>i.id===item),id+' missing equipment '+item);
        const media=assets.find(h=>h.id===id);
        const resources=[media.icon+'.png','FrontEnd/Portraits/'+id+'.png',...media.audio.map(k=>k+'.wav')];
        for(let s=0;s<(four.includes(id)||id==='kaltsit'?4:3);s++)resources.push('SkillIcons/'+id+'_'+s+'.png');
        const sound=sounds.find(s=>s.id===id);
        for(let s=0;s<(four.includes(id)?4:3);s++){
            assert(styles.find(c=>c.hero===id && c.slot===s));
            for(const phase of ['cast','hit']){
                const clip=effects.find(c=>c.hero===id && c.slot===s && c.phase===phase);
                assert(clip,id+' '+s+' '+phase);
                resources.push('SkillFX/'+clip.name+'.png');
                resources.push(sound[phase][s+(phase==='hit'?1:0)]+'.wav');
            }
        }
        for(const name of resources)assert(fs.existsSync(path.join(root,name)),name);
    }
    for(const id of [...added,'mon3trPet','raySand','magallanDrone1','magallanDrone2','magallanDrone3','spawn234','amber234']){
        assert.equal(JSON.parse(read('Actors/'+id+'.json')).clips.length,8,id);
        for(const name of ['Actors/'+id+'.png','Operators/'+id+'.prefab','Operators/'+id+'.anim'])
            assert(fs.existsSync(path.join(root,name)),name);
    }
});

test('Trial unlocks remain independent and the rival is restricted to the duel',()=>{
    for(const id of locked){
        assert.throws(()=>begin(id,{training:false,dukeUnlocked:id!=='duke234',unlocked:id!=='theresis'}));
        const trial=()=>begin('chen',{training:false,dukeUnlocked:false,trial:true,dukeTrial:id==='duke234'});
        trial();
        assert(!command({type:'training176',action:'level',value:18}));
        // Attempted dev commands invalidate a Theresis trial. Test completion
        // in a new, legitimate match with the normal protection gates intact.
        const game=trial();
        assert.equal(game.players.find(u=>u.bot).hero,id);
        assert.equal(game.players.length,2);
        assert.equal(game.map.teamSize,1);
        game.tick(.05);
        const base=game.units.find(u=>u.id==='baseE'),player=game.players.find(u=>u.id==='local');
        game.damage(player,base,50000,false,true);
        assert(base.alive,'the protected base must not grant an unlock');
        for(let n=0;n<4;n++){
            for(const tower of game.units.filter(u=>u.kind==='tower' && u.team==='E' && u.alive))
                game.damage(player,tower,50000,false,true);
        }
        game.damage(player,base,50000,false,true);
        game.tick(.05);
        const view=api.ashLocalView(game.snapshot('A'),'A');
        const result=id==='duke234'?view.dukeCompletion234:view.theresisTrial?.completion;
        assert.equal(view.winner,'A');
        assert.equal(result.playerId,'local');
        assert.equal(result.source,'baseDeath');
        assert.equal(result.winner,'A');
        assert(!(id==='duke234'?view.theresisTrial?.completion:view.dukeCompletion234));
        assert.equal(begin(id,{training:false,unlocked:id==='theresis',dukeUnlocked:id==='duke234'}).players[0].hero,id);
    }
});

test('BP permits banning locked operators and checks unlocks per seat',()=>{
    const seats=[{id:'a',hero:'chen',team:'A',dukeTrialUnlocked:true},{id:'e',hero:'eyja',team:'E',theresisTrialUnlocked:true}];
    const open=()=>JSON.parse(api.ashStartDraft({map:'prts-duel149h',seats}));
    let view=open();
    const choose=pick=>JSON.parse(api.ashDraftUpdate({player:view.turn.seatId,pick,revision:view.revision,draftId:view.id}));
    assert(locked.every(k=>view.available.includes(k)));
    for(const id of locked)view=choose(id);
    assert(locked.every(k=>!view.available.includes(k)));
    view=open();
    for(const id of ['ray','magallan'])view=choose(id);
    for(let i=0;i<2;i++){
        const duke=view.turn.seatId==='a';
        const allowed=duke?'duke234':'theresis';
        assert(view.available.includes(allowed));
        if(!i)assert.throws(()=>choose(duke?'theresis':'duke234'));
        view=choose(allowed);
    }
    assert.equal(view.phase,'confirm');
    const revision=view.revision;
    for(const seat of seats)view=JSON.parse(api.ashDraftUpdate({player:seat.id,revision,draftId:view.id,summons:['flash','heal']}));
    assert.equal(view.phase,'complete');
    const m=begin('chen',{training:false,draft:true});
    assert.equal(m.players.find(h=>h.id==='a').hero,'duke234');
    assert.equal(m.players.find(h=>h.id==='e').hero,'theresis');
});

function arena(id){
    const m=begin(id,{map:'sanctuary-forest-185'});
    const p=m.players.find(u=>u.id==='local');
    // Hit-dependent combos need a target whose opening shield cannot
    // absorb the entire hit. Keep all other actors on their spawn tiles.
    const enemy=m.players.find(u=>u.team==='E' && u.hero!=='mudrock') || m.players.find(u=>u.team==='E');
    const ally=m.players.find(u=>u.team==='A' && u!==p);
    m.ai=()=>{};
    assert(command({type:'training176',action:'level',value:18}));
    for(const i of [0,1,2])assert(command({type:'learn',i}));
    m.tick(.05);
    // Move past the opening fountain leash before constructing the lane encounter.
    m.t=60;m.wave=120;
    Object.assign(p,{x:0,z:0});
    Object.assign(enemy,{x:3,z:3,hp:Math.round(enemy.maxHp*.22)});
    Object.assign(ally,{x:-3,z:-3,hp:ally.maxHp*.5});
    m.tick(.05);
    assert(m.visible(p.team,enemy));
    return {m,p,enemy,ally};
}
const aim=u=>({x:u.x,z:u.z,target:u.id});
for(const id of added){
    test(id+' deployment, casts and team presentation',()=>{
        for(const i of four.includes(id)?[0,1,2,3]:[0,1,2]){
            const {m,p,enemy,ally}=arena(id);
            const q=i===2 && (id==='lee'||id==='skadi') ? aim(ally) : aim(enemy);
            if(id==='duke234'){
                assert.equal(p.maxMp,168);
                assert.equal(p.mp,168);
            }
            const cast=(i,q)=>command({type:'skill',i,slot:i,p:q,target:q.target});
            if(id==='ray' && i===1)assert(cast(0,{x:2,z:2}));
            if(id==='chongyue' && i===0)assert(cast(4,{}));
            const accepted=id==='talulah' && i===3 ? command({type:'talulahExtra',target:ally.id}) : cast(i,q);
            assert(accepted,id+' slot '+i);
            if(id==='talulah' && i===1)assert(cast(i,q),'counter slash');
            if(id==='ray' && i===2)assert(cast(i,q),'mark a target');
            m.tick(.05);
            const snapshot=m.snapshot('A');
            const frame=api.ashLocalView(snapshot,'A');
            const web=projectWeb(snapshot,'A');
            const self=frame.units.find(u=>u.id==='local');
            const state={talulah:'talulah202',kaltsit:'kaltsit201',skadi:'skadi210',duke234:'duke234',
                ray:'trio209',magallan:'trio209',lee:'trio209'}[id]||'op250';
            assert(self[state],id+' state');
            assert.deepEqual(web.units.find(u=>u.id==='local')[state],self[state]);
            assert.deepEqual(web.trioSummons209,frame.trioSummons209);
            if(id==='kaltsit'){
                const pet=web.units.find(u=>u.role==='kaltsit-mon3tr');
                assert.equal(pet.owner,'local');
                const fog=projectWeb({...snapshot,units:[pet]},'E');
                assert.equal(fog.units[0].owner,undefined);
            }
            if(id==='kaltsit')assert(frame.units.find(u=>u.role==='kaltsit-mon3tr' && u.owner==='local'));
            // Optional real frames consumed by the Unity presentation regression.
            if(process.env.ASH_OPERATOR_FIXTURES){
                const events=frame.events.filter(e=>(e.from==='local' || e.owner==='local') && e.time>=60);
                effects.push({hero:id,slot:i,frame:{time:frame.time,events,units:frame.units.filter(u=>u.id==='local' ||
                    u.owner==='local' || events.some(e=>e.to===u.id))}});
            }
            if(id==='magallan' && i===1)assert(frame.trioSummons209.some(u=>u.kind==='drone'));
            if(id==='ray' && i===0)assert(frame.trioSummons209.some(u=>u.kind==='sandbeast'));
            if(id==='duke234' && i===1)assert(frame.units.some(u=>u.kind==='spawn234'));
            for(let n=0;n<24;n++)m.tick(.05);
            assert(Number.isFinite(p.hp+p.mp+p.x+p.z));
            assert(!m.snapshot('E').units.some(u=>u.id===p.id && u.hp>u.maxHp));
        }
    });
}

const ticks=(m,n)=>{for(let i=0;i<n;i++)m.tick(.05);};
const fire=(i,q)=>command({type:'skill',i,slot:i,p:q,target:q.target});
function skillView(m,team='A'){
    const snapshot=m.snapshot(team);
    const local=api.ashLocalView(snapshot,team),web=projectWeb(snapshot,team);
    for(const key of ['cqbwObjects1514','swireTraps158','swireShots158'])assert.deepEqual(local[key],web[key],key);
    for(const row of local.units){
        if(row.id!=='local'&&!row.smokeAreas250)continue;
        const other=web.units.find(u=>u.id===row.id);
        for(const key of ['trio209','op250','talulah202','duke234','smokeAreas250','cqbw1514','swire158','skillStock'])
            assert.deepEqual(row[key],other[key],key);
    }
    return local;
}
const caster=(m,team)=>skillView(m,team).units.find(u=>u.id==='local');

test('marks follow confirmed visible targets and leave both team projections with them',()=>{
    for(const id of ['lee','talulah','qiubai','chongyue']){
        const {m,enemy}=arena(id);
        if(id==='talulah')assert(fire(1,aim(enemy)));
        assert(fire(id==='talulah'?1:0,aim(enemy)));
        if(id==='lee'){
            ticks(m,1);
            const shots=caster(m).trio209.shots;
            assert.equal(shots.length,3);
            for(const shot of shots){
                assert.deepEqual(Object.keys(shot).sort(),['dx','dz','x','z']);
                assert(Math.abs(Math.hypot(shot.dx,shot.dz)-1)<1e-5);
            }
            ticks(m,2);
            assert.equal(caster(m).trio209.shots.length,0);
        }else ticks(m,3);
        const marks=()=>{
            const row=caster(m);
            return (row.trio209||row.talulah202||row.op250).marks||[];
        };
        const tag=marks().find(v=>v.id===enemy.id);
        assert(tag&&tag.n===(id==='lee'?3:1)&&tag.remaining>0,id);
        Object.assign(enemy,{x:118,z:134});
        // With a short windup a melee counterattack can already have landed.
        // That attack grants temporary vision even outside normal sight.
        const reveal=(enemy.revealed?.A||0)-m.t;
        if(reveal>0){
            assert(m.visible('A',enemy) && marks().some(v=>v.id===enemy.id),id+' combat reveal');
            ticks(m,Math.floor(reveal/.05)+1);
        }
        assert.equal(m.visible('A',enemy),false);
        assert(!marks().some(v=>v.id===enemy.id),id+' concealed mark');
        Object.assign(enemy,{x:3,z:3});
        assert(marks().some(v=>v.id===enemy.id),id+' still marked on return');
    }
});

test('Ray aims privately and the shot ends on the first blocker',()=>{
    const {m,enemy}=arena('ray');
    Object.assign(enemy,{x:12,z:0,hp:enemy.maxHp});
    const blocker=m.players.find(u=>u.team==='E'&&u!==enemy);
    Object.assign(blocker,{x:6,z:0});
    assert(fire(2,aim(enemy)));
    assert(caster(m).trio209.selectRemaining>9);
    assert(fire(2,aim(enemy)));
    ticks(m,4);
    const aimState=caster(m).trio209;
    assert.equal(aimState.targetId,enemy.id);
    assert(Math.abs(aimState.aimRemaining-.55)<1e-6);
    const opponent=caster(m,'E').trio209;
    for(const key of ['targetId','selectRemaining','aimRemaining'])assert.equal(opponent[key],undefined);
    ticks(m,10);
    assert.equal(caster(m).trio209.shots.length,0);
    ticks(m,1);
    assert.equal(caster(m).trio209.ammo,9);
    const shot=caster(m).trio209.shots[0];
    assert(shot.x>0&&shot.x<blocker.x&&shot.dx===1&&!shot.end);
    ticks(m,4);
    assert.equal(caster(m).trio209.shots.length,0);
    assert(skillView(m).events.some(e=>e.action==='rayHit'&&e.to===blocker.id));
});

test('fire columns, drone beams and blood mist use live origins and expire',()=>{
    {
        const {m,enemy}=arena('talulah');
        assert(fire(2,aim(enemy)));
        ticks(m,45);
        const state=caster(m).talulah202;
        assert(state.channelRemaining>0&&!state.rainActive);
        ticks(m,73);
        const rain=caster(m).talulah202.rain;
        assert.equal(rain.columns,7);
        assert.equal(rain.active.length,2);
        assert(rain.active[0].distance>rain.active[1].distance);
        assert.deepEqual(rain.origin,state.channel.origin);
        ticks(m,60);
        assert.equal(caster(m).talulah202.rainActive,false);
    }
    {
        const {m,enemy}=arena('magallan');
        assert(fire(0,{}));ticks(m,1);assert(fire(1,{x:5,z:2}));ticks(m,3);
        assert(fire(2,aim(enemy)));ticks(m,2);
        assert(!skillView(m).events.some(e=>e.action==='magLaser'));
        ticks(m,3);
        const frame=skillView(m),drone=frame.trioSummons209.find(u=>u.owner==='local');
        const beams=frame.events.filter(e=>e.action==='magLaser'&&e.from==='local');
        assert.equal(beams.length,2);
        assert(beams.some(e=>e.actor===drone.id&&e.x===drone.x&&e.z===drone.z));
        assert(caster(m).trio209.rechargeIn>14);
    }
    {
        const {m,p,enemy}=arena('duke234');
        assert(fire(0,aim(enemy)));ticks(m,1);
        const field=caster(m).duke234.zones[0];
        assert.equal(field.end-field.start,5);
        p.x-=3;ticks(m,14);
        assert.deepEqual(caster(m).duke234.zones[0],field);
        ticks(m,90);
        assert(!caster(m).duke234.zones?.length);
    }
});

test('Recast and ammo HUD follows the owner team over local and web projections',()=>{
    {
        const {m,p}=arena('jian');
        for(let n=0;n<4;n++){
            const point=n%2?{x:0,z:0}:{x:10,z:2.5};
            assert(fire(2,point));
            const s=caster(m).skillStock;
            assert.equal(s.r,3-n);
            assert(s.lockEnd>m.t && s.rEnd>s.lockEnd && p.skillCd[2]>100);
            assert.equal(caster(m,'E')?.skillStock,undefined);
            assert(!fire(2,{x:3,z:1}));
            ticks(m,11);
        }
        assert(!fire(2,{x:10,z:2}));
    }
    for(const [id,i] of [['bagpipe',1],['haruka',1],['gladiia',0],['dusk',0],['ines',0]]){
        const {m,enemy}=arena(id),before=caster(m).skillStock;
        assert(fire(i,aim(enemy)),id);
        ticks(m,1);
        const s=caster(m).skillStock;
        assert.equal(i?s.e:s.q,(i?before.e:before.q)-1,id);
        if(i===1)assert(s.eDelay>0 && s.eNext>0,id);
        if(id==='ines'){
            assert(!before.returnReady && s.returnReady);
            assert(fire(2,{}));
            assert.equal(caster(m).skillStock.r,1);
        }
        assert.equal(caster(m,'E')?.skillStock,undefined,id);
    }
    for(const [id,i] of [['wisdel',1],['ceobe',1],['schwarz',2]]){
        const {m,enemy}=arena(id);
        if(id==='wisdel'){
            assert(!fire(2,{}));
            assert(fire(0,aim(enemy)));ticks(m,1);
            assert.equal(caster(m).skillStock.q,1);
        }
        assert(fire(i,{}),id);
        ticks(m,1);
        const k=i===1?'eActive':'rActive';
        assert(caster(m).skillStock[k],id);
        assert(fire(i,{}),id);
        assert(!caster(m).skillStock?.[k],id);
    }
});

test('Mana checks distinguish cast requirements, refunds, ranked skills and attack resources',()=>{
    for(const [id,slot,need] of [['qiubai',0,45],['crownslayer',3,40],['lee',0,50],['chen',2,100]]){
        const {m,p,enemy}=arena(id);
        if(id==='chen'){
            assert(!fire(2,aim(enemy)));
            p.chen152.stacks=15;
            assert.equal(caster(m).chen152.stacks,15);
        }
        p.mp=need-1;
        assert(!fire(slot,aim(enemy)),id+' too little mana');
        p.mp=need;
        assert(fire(slot,aim(enemy)),id+' exact cost');
        if(id==='qiubai')assert.equal(p.mp,15,'first root refunds mana after the gate');
    }
    {
        const {m,p,enemy}=arena('mlynar');
        p.shop160.buff.actualize={end:m.t+8};
        assert(caster(m).statusBuffs.some(b=>b.key==='item_actualize'));
        p.mp=119;assert(!fire(1,aim(enemy)));
        p.mp=120;assert(fire(1,aim(enemy)));
        assert.equal(p.mp,0);
    }
    {
        const {m,enemy}=arena('wang');
        assert.equal(caster(m).skillStock.q,7);
        assert(fire(0,aim(enemy)));
        assert.equal(caster(m).skillStock.q,6);
        assert(caster(m).skillStock.qNext>0);
        assert.equal(caster(m,'E')?.skillStock,undefined);
    }
    {
        const {m}=arena('dusk');
        assert(fire(0,{}));ticks(m,1);
        assert(caster(m).skillStock.edgeTime>0);
        assert(!fire(0,{}));
    }
});

test('Surtr and Mlynar follow-ups respect the exact input gate, consumption, fog and expiration',()=>{
    for(const [id,frames] of [['surtr',5],['mlynar',10]]){
        const {m,p,enemy}=arena(id);
        enemy.hp=enemy.maxHp;
        p.cd=30;
        assert(fire(1,aim(enemy)));
        const start=caster(m).skillStock;
        assert(start.eWindow>2.99 && Math.abs(start.eDelay-frames*.05)<.00001);
        assert.equal(caster(m,'E')?.skillStock,undefined);
        if(id==='surtr'){
            assert.equal(start.marks[0].id,enemy.id);
            assert.equal(start.marks[0].n,1);
            assert(p.skillCd[1]>10);
            const raw=m.snapshot('A');
            const without={...raw,units:raw.units.filter(u=>u.id!==enemy.id)};
            for(const v of [api.ashLocalView(without,'A'),projectWeb(without,'A')])
                assert(!v.units.find(u=>u.id==='local').skillStock.marks?.length);
        }else assert(start.edgeTime>4.9);
        p.mp=0;
        ticks(m,frames-1);
        assert(!fire(1,aim(enemy)));
        ticks(m,1);
        p.mp=0;
        assert(fire(1,id==='surtr'?aim(enemy):{x:-3,z:0}),id+' first permitted frame');
        assert(!caster(m).skillStock?.eWindow);
        assert(p.skillCd[1]>10);
        assert(!fire(1,aim(enemy)));
        if(id==='surtr'){
            assert.equal(caster(m).skillStock.marks[0].n,2);
            p.mp=100;
            assert(fire(0,aim(enemy)));
            assert(!caster(m).skillStock?.marks?.length);
        }
        const fresh=arena(id);
        fresh.p.cd=30;
        assert(fire(1,aim(fresh.enemy)));
        ticks(fresh.m,61);
        assert(!caster(fresh.m).skillStock?.eWindow);
        assert(!fire(1,aim(fresh.enemy)));
    }
    const {m}=arena('surtr');
    assert(fire(1,{x:-9,z:0}));
    assert(!caster(m).skillStock?.eWindow);
});

test('Dionysus has three directed pairs only after hero hits, Logos cancels without mana',()=>{
    {
        const {m,p,enemy}=arena('dionysus');
        Object.assign(enemy,{hp:enemy.maxHp,x:8,z:0});
        p.cd=30;
        for(let round=1;round<=3;round++){
            p.mp=44;
            assert(!fire(0,aim(enemy)));
            p.mp=45;
            assert(fire(0,aim(enemy)));
            assert.equal(caster(m).skillStock?.nextRound,round===3?undefined:round+1);
            assert.equal(p.mp,round===3?0:45);
            ticks(m,12);
        }
        assert.deepEqual(m.events.filter(e=>e.from==='local'&&e.type==='v23wave').map(e=>[e.round1511,e.pulse1511]),
            [[1,1],[1,2],[2,1],[2,2],[3,1],[3,2]]);
        assert(p.skillCd[0]>8);
    }
    for(const i of [0,1,2]){
        const {m,p,enemy}=arena('logos');
        assert(fire(i,aim(enemy)));
        ticks(m,2);
        const key=['Qactive','Eactive','Ractive'][i];
        assert(caster(m).logos195[key]);
        if(i>0)assert(!fire(3-i,aim(enemy)));
        p.mp=0;
        assert(fire(i,{}));
        assert(!caster(m).logos195[key]);
    }
});

test('Viviana quick, early, manual and maximum charge releases use real simulation stamps',()=>{
    for(const n of [0,5,30,60]){
        const {m,enemy}=arena('viviana');
        const start=m.t;
        assert(fire(2,{...aim(enemy),hold:n!==0}));
        ticks(m,n||1);
        const state=caster(m).viviana196.rCharge;
        if(n!==60)assert.equal(state.hold,n!==0);
        assert.equal(caster(m,'E')?.viviana196?.rCharge?.hold,undefined);
        if(n>0&&n<60){
            assert(fire(2,{x:0,z:0,release:true}));
            if(n<20)assert(caster(m).viviana196.rCharge.releaseQueued);
        }
        ticks(m,Math.max(1,21-(n||1)));
        assert(!caster(m).viviana196.rCharge);
        const events=skillView(m).events.filter(e=>e.type==='viviana196'&&e.phase==='rRelease');
        assert.equal(events.length,1);
        assert(Math.abs(events[0].time-start-Math.max(1,n/20))<.001);
        assert(!fire(2,{x:0,z:0,release:true}));
    }
});

test('Team replay restores only the observed skill state on repeat seeks',()=>{
    for(const id of ['viviana','lee','duke234','crownslayer','jian','cqbw','ray']){
        const {m,enemy}=arena(id),chunks=[];
        m.startReplay165((_meta,chunk)=>chunks.push(chunk),{mode:'unity'});
        if(id==='cqbw')Object.assign(enemy,{x:9,z:0});
        const slot=id==='lee'||id==='duke234'?0:id==='cqbw'?1:2;
        assert(fire(slot,id==='cqbw'?{x:2,z:-2}:{...aim(enemy),hold:true}),id);
        ticks(m,id==='crownslayer'?16:id==='cqbw'?8:4);
        const at=m.t, expected={};
        for(const team of ['A','E'])expected[team]=JSON.parse(JSON.stringify(skillView(m,team)));
        m.captureReplay165(true);
        ticks(m,2);
        const meta=m.finishReplay165('skill playback');
        api.ashOpenReplay(meta);api.ashReadChunk(chunks[0]);
        for(const team of ['A','E','A']){
            const frame=JSON.parse(api.ashReplayFrame({time:at,previous:-1,team}));
            assert.equal(frame.time,at);
            const local=frame.units.find(u=>u.id==='local');
            const live=expected[team].units.find(u=>u.id==='local');
            assert.equal(!!local,!!live,id);
            for(const key of ['trio209','duke234','op250','viviana196','skillStock'])
                assert.deepEqual(local?.[key],live?.[key],id+' '+team+' '+key);
            assert.deepEqual(frame.units.flatMap(u=>u.smokeAreas250||[]),expected[team].units.flatMap(u=>u.smokeAreas250||[]),id+' smoke');
            assert.deepEqual(frame.cqbwObjects1514||[],expected[team].cqbwObjects1514||[],id+' explosives');
            assert(!frame.skillRows165&&!frame.omitEvents165);
        }
    }
});

test('Duke blood quotes include forced conversion and match the authoritative HP payment',()=>{
    const {m,p,enemy}=arena('duke234');
    p.mp=0;
    const own=caster(m).duke234;
    assert.deepEqual(own.bloodCosts,[18,24,55]);
    assert.equal(own.hpCosts[1],Math.ceil(p.maxHp*.12));
    assert.equal(caster(m,'E').duke234.hpCosts,undefined);
    assert.equal(caster(m,'E').duke234.bloodCosts,undefined);
    const full=p.hp;
    p.hp=own.hpCosts[1];
    assert.equal(fire(1,{}),false);
    p.hp=full;
    assert(fire(1,{}));
    assert.equal(p.hp,full-own.hpCosts[1]);
    assert(caster(m).duke234.castRemaining>0);
    ticks(m,5);
    assert.equal(caster(m).duke234.castRemaining,0);
    enemy.hp=enemy.maxHp*.24;
    p.mp=60;
    assert.equal(caster(m).duke234.hpCosts[2],0);
    assert(fire(2,aim(enemy)));
    ticks(m,6);
    assert(!skillView(m).events.some(e=>e.action==='rHit'));
    ticks(m,1);
    const frame=skillView(m),hit=frame.events.find(e=>e.type==='duke234'&&e.action==='rHit');
    assert.equal(hit.to,enemy.id);
    assert.equal(hit.radius,1.2);
});

test('concealed Crownslayer shows only the observed smoke footprint to the opposing team',()=>{
    const {m,enemy}=arena('crownslayer');
    assert(fire(2,aim(enemy)));ticks(m,12);
    assert(caster(m).op250.smoke);
    const opponent=skillView(m,'E');
    assert(!opponent.units.some(u=>u.id==='local'));
    assert.deepEqual(opponent.units.flatMap(u=>u.smokeAreas250||[]),[{x:0,z:0,r:12}]);
    Object.assign(enemy,{x:118,z:134});
    assert(!skillView(m,'E').units.some(u=>u.smokeAreas250?.length));
    assert(fire(2,{x:0,z:0}));ticks(m,1);
    assert(!caster(m).op250.smoke);
});

test('W can fire again during recharge, D12 sticks, hidden traps respect detection',()=>{
    {
        const {m,enemy}=arena('cqbw');
        assert(fire(0,aim(enemy)));
        ticks(m,1);
        const first=caster(m).cqbw1514;
        assert(first.qReadyGap>0&&first.qCharges===1&&first.qRecharge>10);
        assert(!fire(0,aim(enemy)));
        ticks(m,7);
        assert.equal(caster(m).cqbw1514.qReadyGap,0);
        assert(fire(0,aim(enemy)));
        assert.equal(caster(m).cqbw1514.qCharges,0);
    }
    {
        const {m,enemy}=arena('cqbw');
        Object.assign(enemy,{x:9,z:0});
        assert(fire(2,aim(enemy)));ticks(m,8);
        const src=m.snapshot('A');
        const objects=skillView(m).cqbwObjects1514;
        assert.equal(objects.length,3);
        assert.equal(objects.filter(o=>o.phase==='attached').length,1);
        for(const item of objects)
            for(const name of ['owner','to','tx','tz','ox','oz'])assert(!(name in item));
        const hidden={...src,units:src.units.filter(u=>u.id!==enemy.id)};
        assert(!api.ashLocalView(hidden,'A').cqbwObjects1514.some(o=>o.phase==='attached'));
        assert(!projectWeb(hidden,'A').cqbwObjects1514.some(o=>o.phase==='attached'));
        ticks(m,25);
        assert(!skillView(m).cqbwObjects1514?.length);
    }
    {
        const {m,enemy}=arena('cqbw');
        Object.assign(enemy,{x:9,z:0});
        assert(fire(1,{x:2,z:-2}));ticks(m,8);
        assert.equal(skillView(m).cqbwObjects1514[0].phase,'trap');
        assert(!skillView(m,'E').cqbwObjects1514?.length);
    }
});

test('Swire healing and bottle arming use the same resources and positions as play',()=>{
    const {m,p,ally}=arena('swire2');
    const hp=ally.hp;
    assert.equal(caster(m).swire158.coins,3);
    assert(fire(0,aim(ally)));ticks(m,6);
    assert(ally.hp>hp);
    assert.equal(caster(m).swire158.coins,2);
    const at={x:2,z:-2};
    const layout=m.swireLayout158(p,at);
    assert.equal(layout.coins,2);
    assert(fire(1,at));ticks(m,2);
    const bottles=skillView(m).swireTraps158;
    assert.equal(bottles.length,9);
    assert(bottles.every(b=>!b.armed));
    assert.deepEqual(bottles.map(({x,z})=>({x,z})),layout.points);
    ticks(m,12);
    assert(skillView(m).swireTraps158.every(b=>b.armed));
    assert.equal(caster(m).swire158.coins,0);
    assert(!fire(2,at));
});

if(process.env.ASH_OPERATOR_FIXTURES)test('Export Unity operator presentation fixtures',()=>{
    assert.equal(effects.length,36);
    fs.writeFileSync(process.env.ASH_OPERATOR_FIXTURES,JSON.stringify({effects}));
});
