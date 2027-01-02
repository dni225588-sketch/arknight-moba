'use strict';
// node tools/tests/ash-tide/respawn.cjs
// Windows-prepared core. Retain the same VM through rematches and map changes.
const assert=require('node:assert/strict');
const {game,battle,reseed,normal,tick,near}=require('../windows-match-fixture.cjs');
const tide='ash-tide-11',forest='sanctuary-forest-185';
function scene(level,t,hero='chen',map=tide,hex=false){
    reseed(17);
    game.ashBeginSolo87({...normal,map,hero,grandSanctuary:true,hexMode:hex,record:false});
    const m=battle(),p=m.players.find(u=>u.id==='local'),enemy=m.players.find(u=>u.team==='E');
    assert.equal(m.map.id,map);
    assert.equal(p.hero,hero);
    for(const u of m.players)u.bot=false;
    m.wave=1e6;
    m.t=t;
    Object.assign(p,{level,x:0,z:0,xp:0,shield:0});
    m.stats(p);p.hp=p.maxHp;
    if(hex)assert(m.hexGrant206(p,'UC11'));
    return {m,p,hit:()=>m.damage(enemy,p,1e7,false,true,null,true)};
}
function death(level,t,expected,hero='chen',map=tide,hex=false){
    const {m,p,hit}=scene(level,t,hero,map,hex);
    hit();
    assert(!p.alive && p.deaths===1);
    near(p.respawn,expected,hero+' L'+level+' at '+t);
    const view=m.snapshot('A');
    for(const list of [view.units,view.roster])near(list.find(h=>h.id===p.id).respawn,expected,'HUD');
    return {m,p};
}
death(10,2400,24,'chen',forest);
const table=[10,10,12,12,14,16,20,25,28,32.5,35,37.5,40,42.5,45,47.5,50,52.5];
table.forEach((n,i)=>death(i+1,600,n));
for(const [seconds,percent] of [[900,0],[900.05,.425],[930,.425],[930.05,.85],
        [1800,12.75],[1800.05,13.05],[2700,21.75],[2700.05,23.2],[3300,50],[5400,50]]){
    death(18,seconds,52.5*(1+percent/100));
}
death(13,1200,33.36,'skadi');
death(13,1200,34,'schwarz');
death(13,1200,20.85,'chen',tide,true);
{
    const {m,p,hit}=scene(10,1200);
    p.items=['arena_3026'];m.stats(p);hit();
    assert(p.alive && p.deaths===0 && p.shop160.reviving);
    near(p.shop160.stasis-m.t,4,'item revival');
}
{
    const {m,p}=death(10,1799.95,36.64375);
    tick(732);
    assert(!p.alive);
    near(p.respawn,.04375,'fixed wait even across the 30-minute mark');
    tick();
    assert(p.alive && p.hp>0 && p.respawn===0);
    const spawn=m.fountainSpawn165(p);
    assert(Math.hypot(p.x-spawn.x,p.z-spawn.z)<1);
}
{
    const {p}=death(18,3600,78.75);
    tick(1574);
    assert(!p.alive);
    near(p.respawn,.05,'last step');
    tick();
    assert(p.alive && p.respawn===0,'78.75 seconds exactly at 20 Hz');
}
death(1,20,14,'chen',normal.map);
death(10,2400,24,'chen',forest);
console.log('PASS Tide respawn: 18 levels, time bands, HUD, passives, hex, item revival, fountain, and map isolation');
