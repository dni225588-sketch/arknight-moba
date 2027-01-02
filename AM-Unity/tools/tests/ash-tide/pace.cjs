'use strict';
// Run with node tools/tests/ash-tide/pace.cjs. One catalog, multiple matches.
const assert=require('node:assert/strict');
const {game,battle,normal,tick,reseed,near,config}=require('../windows-match-fixture.cjs');
const tide='ash-tide-11',forest='sanctuary-forest-185';
const before=JSON.stringify([config.heroes,config.items,config.world1517]);
function start(map){
    reseed(17);
    const summons=['flash','smite'];
    const seats=['chen','exusiai','ray','hellagur','zuole','logos','ceobe','jian','wang','silence2']
        .map((hero,i)=>({id:i?'player'+i:'local',hero,team:i<5?'A':'E',name:hero,
            connected:true,bot:false,summons:i?normal.summons:summons}));
    game.ashBeginSolo87({...normal,hero:'chen',map,summons,seats,record:false,grandSanctuary:true});
    const m=battle(),p=m.players.find(h=>h.id==='local');
    assert.equal(m.map.id,map);
    m.wave=1e6;
    return {m,p};
}
function baseline(){
    const {m,p}=start(forest);
    m.fountainSpeedCancel159g(p);
    m.spawnWave();
    const u=m.units.find(v=>v.camp==='blue');
    return [p.speed,m.c.items.find(i=>i.id==='arena_1001').ms,m.units.find(v=>v.kind==='minion').speed,
        u.xp163,u.first163,u.repop163,m.units.filter(v=>v.kind==='crab').map(v=>v.respawn).join('/')];
}
const control=baseline();
assert.equal(control[2],5.8);
{
    const {m,p}=start(tide);
    near(p.speed,10.81,'homeguard');
    m.fountainSpeedCancel159g(p);
    near(p.speed,6.9,'base');
    p.items=['arena_1001'];m.stats(p);near(p.speed,7.4,'boots');
    m.spawnWave();
    for(const u of m.units.filter(v=>v.kind==='minion'))near(u.speed,7,'first wave');
    m.spawnWave();
    for(const u of m.units.filter(v=>v.kind==='minion'&&!v.firstWave93))
        near(u.speed,u.lane==='mid'?7:9.22,'second wave');
}
for(const route of [['blue','gromp','wolf','raptor','red','golem'],['red','golem','raptor','wolf','blue','gromp']]){
    const {m,p}=start(tide),friend=m.players.find(h=>h.team===p.team&&h!==p);
    assert(m.purchase(p,'arena_1103'));
    tick(1344); // All ordinary camps are live. Passive XP has not started.
    const levels=[];
    for(const camp of route){
        const u=m.units.find(v=>v.camp===camp);
        assert(u.alive && !u.waiting163);
        Object.assign(friend,{x:u.x,z:u.z});
        Object.assign(p,{x:u.x+.5,z:u.z});
        m.damage(p,u,1e7,false,true,null,true);
        assert(!u.alive);levels.push(p.level);
        near(friend.xp,0,'no proximity split');
        near(u.respawn,['red','blue'].includes(camp)?300:135,'camp timer');
    }
    assert.deepEqual(levels,[2,2,3,3,3,4]);
    near(p.xp,71,'1211 total first-clear XP');
    assert.equal(m.snapshot('A').campTimers163.length,6);
    assert.equal(m.snapshot('E').campTimers163.length,0);
}
{
    const {m,p}=start(tide);
    const crabs=m.units.filter(u=>u.kind==='crab');
    assert.equal(crabs.length,2);
    tick(3502);
    const kill=u=>{assert(u.alive);m.damage(p,u,1e7,false,true,null,true);assert(!u.alive);};
    kill(crabs[0]);assert.equal(crabs[0].respawn,0);
    kill(crabs[1]);assert.equal(crabs.filter(u=>u.respawn===150).length,1);
    tick(3002);assert.equal(crabs.filter(u=>u.alive).length,1);
}
assert.deepEqual(baseline(),control,'forest after Tide');
assert.equal(JSON.stringify([config.heroes,config.items,config.world1517]),before,'shared catalog');
console.log('PASS Tide movement, waves, both jungle routes, team timers, river and map isolation');
