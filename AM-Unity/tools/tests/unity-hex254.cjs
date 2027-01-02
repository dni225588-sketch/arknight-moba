'use strict';
// node --no-maglev tools/tests/unity-hex254.cjs [result.json]
// Exercise the embedded VM only. Clock jumps and prepared card fixtures are
// called out separately from the live offer, payment and seat paths.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),
  vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../unity/Assets/Resources');
const game=vm.createContext({module:{exports:{}}}),digest={};
const read=file=>{
    const bytes=fs.readFileSync(path.join(root,file));
    digest[file]=crypto.createHash('sha256').update(bytes).digest('hex');
    return bytes.toString();
};
for(const file of ['Match/Core.bytes','Match/Draft.bytes','Match/Studio.bytes','LocalMatch.js.txt'])
    vm.runInContext(read(file),game,{filename:file});
const config=JSON.parse(read('Match/Config.bytes'));
game.ashCatalog(config);
const get=expr=>vm.runInContext(expr,game);
get('Math.random=(()=>{let seed=42205;return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);})();');
const results={digest,scope:'Unity embedded rules in Node VM. Not a renderer or a socket test.',steps:[]};
const mark=name=>results.steps.push(name);
const defaults={hero:'chen',team:'A',map:'sanctuary-forest-185',hexMode:true,summons:['flash','heal']};
const begin=opts=>{
    game.ashBegin({...defaults,...opts});
    return get('battle');
};
const local=(n=0)=>JSON.parse(game.ashStep(n));
const row=(frame,id='local')=>frame.units.find(u=>u.id===id);
const aug=(frame,id='local')=>row(frame,id).hex254;
const order=(offer,index=0)=>({type:'hexSelect206',round:offer.round,token:offer.token,cardId:offer.cards[index]});
const seat=(team,player)=>JSON.parse(game.ashUnitySeatView({team,player}));
const noSecret=(packet,except=null)=>{
    const text=JSON.stringify(packet);
    for(const p of get('battle').players)if(p.id!==except && p.hex206?.offer)
        assert(!text.includes('"'+p.hex206.offer.token+'"'),'offer shared with '+except+' for '+p.id);
};
const shared=side=>{
    for(const getter of [game.ashUnityTeamView,game.ashTeamView]){
        const f=JSON.parse(getter(side));assert(f.hexMode);
        noSecret(f);
        for(const u of f.units)assert(!u.hex254?.token && !u.hex254?.cards && !u.hex206?.offer);
    }
};
for(const opts of [{hexMode:false},{hexMode:'true'},{map:'prts-duel149h'},{training:true},{trial:true},{trial:true,dukeTrial:true}]){
    assert(!begin(opts).hex206.enabled);
    const snap=local();assert(!snap.hexMode && snap.units.every(u=>!u.hex254));
    assert.equal(game.ashOrder({type:'hexSelect206',token:'x',round:0,cardId:'C01'}),'rejected');
}
mark('normal, training, both trials, 1v1 excluded');
const seats=[
  {id:'local',team:'A',hero:'chen',summons:['flash','heal']},
  {id:'guest1',team:'A',hero:'eyja',summons:['flash','heal']},
  {id:'guest2',team:'E',hero:'exusiai',summons:['flash','heal']}];
for(const opts of [{},{map:'ash-tide-11'},{grandSanctuary:true}]){
    const match=begin({...opts,seats:structuredClone(seats)});
    const first=local(), offer=aug(first);
    assert(first.hexMode && offer.round===0 && offer.token && offer.cards.length===3);
    assert.equal(new Set(offer.cards).size,3);noSecret(first,'local');
    assert.equal(JSON.parse(game.ashDeltaStep(0)).frame.hexMode,true);
    shared('A');shared('E');
    for(const {team,id} of seats){
        const f=seat(team,id);noSecret(f,id);assert(aug(f,id).token && aug(f,id).cards.length===3);
        assert.deepEqual(aug(f,id).cards,Array.from(match.players.find(p=>p.id===id).hex206.offer.cards));
        assert.equal(game.ashUnitySeatView({team:team==='A'?'E':'A',player:id}),'');
    }
    const early=order(offer),g1=order(aug(seat('A','guest1'),'guest1'));
    for(const bad of [{...early,token:g1.token},{...early,round:1},{...early,cardId:'none'},g1]){
        assert.equal(game.ashOrder(bad),'rejected');
        assert.equal(aug(seat('A','local')).token,offer.token);
    }
    assert.equal(game.ashRemoteOrder({player:'guest1',order:g1}),'ok');
    assert.equal(game.ashRemoteOrder({player:'guest1',order:g1}),'rejected');
    const selected=aug(seat('A','guest1'),'guest1');assert.equal(selected.round,1);
    assert.deepEqual(selected.selected,[g1.cardId]);assert(!selected.token);
    assert.equal(game.ashOrder(early),'ok');assert.equal(game.ashOrder(early),'rejected');
    const delta=JSON.parse(game.ashDeltaStep(1));assert(delta.basis>0);
    assert.equal(aug(delta.frame).round,1);assert(!aug(delta.frame).token);
    const g2=order(aug(seat('E','guest2'),'guest2'));
    game.ashDisconnect('guest2');
    assert.equal(game.ashRemoteOrder({player:'guest2',order:g2}),'rejected');
    game.ashReconnect('guest2');
    assert.equal(aug(seat('E','guest2'),'guest2').token,g2.token);
    assert.equal(game.ashRemoteOrder({player:'guest2',order:g2}),'ok');
    const snap=local(44);
    assert(match.players.filter(p=>p.bot).every(p=>p.hex206.round===1));
    noSecret(snap);
}
mark('three 5v5 layouts; owner-only offers, team views, same-tick invalidation, delta, disconnect, stale/foreign cards, AI picks');
{
    const m=begin({team:'E'});const p=m.players.find(p=>p.id==='local');
    assert(p.team==='E');assert.deepEqual(Array.from(m.snapshot('E').hex206.weights),[26,22,18,15,11,8]);
    const rounds=[];
    for(let i=0;i<6;i++){
        if(i>0){
            m.t=i*180-.10;
            assert(!aug(local(1)).token,'early offer '+i);
        }
        const offer=aug(local(i===0?0:1));assert.equal(offer.round,i);
        assert(offer.token && offer.cards.length===3,'offer '+i);
        assert.equal(game.ashOrder(order(offer)),'ok');
        assert.equal(aug(local()).round,i+1);
        rounds.push({time:m.t,card:offer.cards[0]});
    }
    m.t=1200;assert(!aug(local(1)).token);assert.equal(aug(local()).round,6);
    results.rounds=rounds;
}
mark('side E simulated clock boundaries: 0,180,360,540,720,900, no seventh');
{
    const options={...defaults,draft:true,seats:structuredClone(seats)};
    game.ashStartDraft(options);
    const draft=get('draft');
    for(let i=0;i<40 && draft.snapshot().phase!=='complete';i++)draft.tick(Date.now()+60000*(i+1));
    assert.equal(draft.snapshot().phase,'complete');
    const m=begin(options);
    assert.equal(m.players.length,10);assert.equal(aug(local()).cards.length,3);
    assert.equal(game.ashOrder(order(aug(local()))),'ok');
    noSecret(seat('A','guest1'),'guest1');
}
mark('draft roster after automated BP turns');
{
    const m=begin({}),p=m.players.find(p=>p.id==='local');
    const base=p.gold;
    assert.equal(m.hexGrant206(p,'UP03-I'),true);assert.equal(p.gold-base,500);
    assert.equal(m.hexGrant206(p,'UP03-V'),true);assert.equal(p.gold-base,3000);
    assert.deepEqual(aug(local()).selected,['UP03-V']);
    const hammer=m.hexGrant206(p,'UC06');assert.equal(hammer,true);
    assert.equal(aug(local()).shopMultiplier,.5);
    const enemy=m.players.find(q=>q.team==='E');assert.equal(m.hexShopMultiplier206(enemy),1.2);
    assert.equal(game.ashOrder({type:'hexActive206',cardId:'S01',x:2,z:0}),'rejected');
}
mark('forced grants for investor difference, owner discount and enemy markup; unowned cast blocked');
for(const [cardId,mana,cooldown] of [['S01',30,30.2],['S02',50,55],['S03',60,70],['S04',50,65],['S05',100,100]]){
    const m=begin({}),p=m.players.find(p=>p.id==='local');
    p.mp=200;
    const command={type:'hexActive206',cardId,x:p.x+2,z:p.z};
    assert.equal(m.hexGrant206(p,cardId),true);
    const before=p.mp;
    assert.equal(game.ashOrder(command),'ok',cardId);
    const state=aug(local());
    assert.equal(p.mp,before-mana);
    assert.deepEqual(state.activeCards,[cardId]);assert.equal(state.readyAt[0],cooldown);
    if(cardId==='S01'||cardId==='S02'||cardId==='S03'){
        const [warning,impact,r,t]={
            S01:['waterWarning','waterCannon',6,.2],S02:['droneWarning','drone',5,.35],S03:['wolfWarning','wolf',4,.45]
        }[cardId];
        const cue=(frame,kind)=>frame.events.find(e=>e.from===p.id && e.cardId===cardId && e.kind===kind);
        const mark=cue(local(),warning);
        assert.equal(mark.r,r);assert.equal(mark.duration,t);
        const frame=local(10),event=cue(frame,impact);
        assert.equal(event.r,r);assert(Math.abs(event.time-t)<.001);
        if(cardId==='S01'){assert.equal(event.dx,1);assert.equal(event.dz,0);}
        if(cardId==='S02'){
            const field=frame.hexFields206.find(f=>f.kind==='drone');
            assert.equal(field.r,r);assert(Math.abs(field.end-field.start-4)<.001);
            assert(!local(80).hexFields206.some(f=>f.id===field.id));
        }
    }
    if(cardId==='S04'){
        assert(state.mirrorId);
        assert(row(local(),state.mirrorId).hexMirror206);
        assert.equal(game.ashOrder(command),'rejected');
        local(6);
        assert.equal(game.ashOrder(command),'ok');assert.equal(p.x,command.x);
    }else if(cardId==='S05'){
        assert.equal(state.foxUntil,4);assert(local().hexFields206.some(f=>f.kind==='fox'));
        assert.equal(game.ashOrder(command),'ok');assert.equal(aug(local()).foxUntil,0);
    }
    assert.equal(game.ashOrder(command),'rejected');
}
mark('prepared S01–S05 skills: real intents, costs, cooldowns, mirror swap, fox cancel');
{
    const m=begin({record:true});const initial=local(),offer=aug(initial);
    assert.equal(game.ashOrder(order(offer)),'ok');local(4);
    const meta=JSON.parse(game.ashFinishReplay()),chunk=JSON.parse(game.ashDrainReplay());
    game.ashOpenReplay(meta);game.ashReadChunk(chunk);
    const replay=JSON.parse(game.ashReplayFrame({time:0,previous:-1,team:'A'}));
    assert(replay.hexMode);assert(!aug(replay).token);noSecret(replay);
    const final=JSON.parse(game.ashReplayFrame({time:.2,previous:0,team:'A'}));
    assert.deepEqual(aug(final).selected,[offer.cards[0]]);
    assert(!JSON.stringify(chunk).includes(offer.token),'recorded a private offer');
}
mark('recording and replay omit live offer tokens while retaining acquired cards');
{
    // Prepare an in-range, visible target after the opening movement window.
    // No visual assertions here: confirm the native records the renderer binds to.
    const cards=JSON.parse(read('Hex254/catalog.json')).cards.filter(c=>c.category==='projectile');
    assert.equal(cards.length,14);
    const shots=[];
    for(const [i,card] of cards.entries()){
        const hero=['exusiai','ceobe','schwarz','typhon','gdglow','eyja','duke234'][i%7];
        const m=begin({hero,seats:[
            {id:'local',team:'A',hero,dukeTrialUnlocked:true,summons:['flash','heal']},
            {id:'stationary',team:'E',hero:'chen',summons:['flash','heal']}
        ]});m.t=9;
        const p=m.players.find(p=>p.id==='local'),u=m.players.find(q=>q.id==='stationary');
        assert.equal(p.hero,hero);
        p.x=0;p.z=0;p.cd=0;u.x=11;u.z=0;u.bot=false;
        assert.equal(m.hexGrant206(p,card.id),true);
        assert.equal(game.ashOrder({type:'attack',target:u.id}),'ok');
        let launch,hit,flight;
        for(let n=0;n<25 && !hit;n++){
            const frame=local(1);
            const cue=(type,kind)=>frame.events.find(e=>e.type===type && (!kind || e.kind===kind) && e.from===p.id && e.to===u.id);
            launch??=cue('attack');
            if(launch)flight??=frame.flyingProjectiles195.find(q=>q.id===launch.projectile195Id && q.owner===launch.from);
            hit=cue('hex206','projectileHit');
        }
        assert.equal(launch?.hexProjectile206,card.id,hero);
        assert(flight?.id,hero+' missing matching visible shot');
        assert.equal(hit?.cardId,card.id,hero+' missing impact');
        shots.push({hero,id:card.id,kind:flight.kind,launch:launch.time,hit:hit.time});
    }
    results.shots=shots;
}
mark('14 prepared ammunition cards, seven ranged operators: attack, bound visible projectile, impact');
begin({hexMode:false});assert(!local().hexMode);
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(results,null,2)+'\n');
console.log('UNITY_HEX254_PASS',results.steps.length,'groups',results.rounds.map(r=>r.card).join(','));
