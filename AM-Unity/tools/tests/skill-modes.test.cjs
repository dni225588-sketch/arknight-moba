'use strict';
// Exercise the actual Unity rule installation and both authoritative tick rates.
const test = require('node:test');
const assert = require('node:assert/strict');
const {config, open, duel, upgrade, close} = require('./operator-duel.cjs');

const catalogCopy = () => ({...config, heroes:structuredClone(config.heroes)});
function incoming({m,p,u}) {
    const damage=m.damage, hits=[];
    m.damage=function(from,to,value,...args) {
        if(from===p && to===u)hits.push(value);
        return damage.call(this,from,to,value,...args);
    };
    return hits;
}

test('Unity overrides merge individual slots, replace curves and never persist into the next match',()=>{
    const catalog=catalogCopy();
    const {dionysus,nearl2,crownslayer}=catalog.heroes;
    dionysus.modeOverrides.unity.skills[0].range=11.5;
    nearl2.modeOverrides.local.mechanics167.q.cd=[0,5,4,3,2];
    nearl2.modeOverrides.unity.mechanics167.q.reward=0;
    crownslayer.modeOverrides.unity.extraSkill202.baseDamage=[4,5,6,7,8];
    const before=structuredClone(catalog.heroes);
    const {m}=open('dionysus',{catalog,allies:['nearl2','crownslayer']});
    const heroes=m.c.heroes;
    assert.deepEqual(heroes.dionysus.skills.slice(1),dionysus.skills.slice(1));
    assert.equal(heroes.dionysus.skills[0].range,11.5);
    assert.match(heroes.dionysus.skills[0].desc,/长度11\.5单位，宽度1\.8单位/);
    assert.equal(heroes.nearl2.skills[0].cd,0);
    assert.match(heroes.nearl2.skills[0].desc,/冷却时间0\/5\/4\/3\/2秒/);
    assert.match(heroes.nearl2.talents[0].desc,/永久获得0点攻击力/);
    assert.match(heroes.crownslayer.extraSkill202.desc,/4\/5\/6\/7\/8（\+80\/90/);
    assert.equal(heroes.crownslayer.extraSkill202.structureMultiplier,crownslayer.extraSkill202.structureMultiplier);
    heroes.crownslayer.extraSkill202.baseDamage[0]=900;
    assert.deepEqual(catalog.heroes,before);
    assert.equal(open('dionysus').m.c.heroes.dionysus.skills[0].range,16);
});

test('Unity melee damage and descriptions read the same overridden numbers, including zero',()=>{
    const catalog=catalogCopy();
    const {crownslayer,viviana}=catalog.heroes;
    Object.assign(crownslayer.modeOverrides.unity.skills[0].finisher,{
        baseDamage:[111,222,333,444,555],bonusAdRatio:0
    });
    Object.assign(viviana.modeOverrides.unity.mechanics196.q,{damage:[13,14,15,16,17],ap:0});
    for(const id of ['crownslayer','viviana']){
        const x=duel(id,{catalog,distance:3,level:18});
        const hits=incoming(x);
        x.skill(0);
        x.step(.2);
        if(id==='crownslayer')x.skill(0);
        x.step(.5);
        const hero=x.m.c.heroes[id];
        if(id==='crownslayer'){
            assert.deepEqual(hits,[555]);
            assert.match(hero.skills[0].desc,/111\/222\/333\/444\/555（\+0%额外攻击力/);
            assert.deepEqual(hero.skills[0].finisher.controls,crownslayer.skills[0].finisher.controls);
        }else{
            assert.equal(hits[0],17);
            assert.match(hero.skills[0].desc,/13\/14\/15\/16\/17（\+0%源石技艺强度/);
            assert.equal(hero.mechanics196.base.hp,hero.base.hp);
        }
    }
});

test('Silence standing heal can be disabled without removing the manual cast',()=>{
    for(const autoHeal of [false,true]){
        const catalog=catalogCopy();
        catalog.heroes.silence2.modeOverrides.unity.skills[0].autoHeal=autoHeal;
        const {m,p,skill,step,row}=duel('silence2',{catalog});
        p.hp-=500;
        const start=p.hp;
        skill(0,p);
        step(1);
        assert.equal(!!row().healing128,autoHeal);
        assert.equal(m.c.heroes.silence2.skills[0].desc.includes('站定自动治疗'),autoHeal);
        close(p.hp-start,autoHeal?p.ad*m.c.heroes.silence2.mechanics1512.q.heal:0);
    }
});

test('Non-standard Nearl landing keeps the historical applied fraction separate from the displayed legacy field',()=>{
    for(const solo of [false,true])for(const ratio of [.25,.37]){
        const catalog=catalogCopy();
        if(ratio!==.25)catalog.heroes.nearl2.mechanics167.r.nonStandardShield=ratio;
        const {m,p,u,skill,step,dt}=open('nearl2',{solo,catalog,options:{grandSanctuary:false}});
        m.tick(dt);m.t=30;m.wave=9999;
        for(const hero of [p,u])upgrade(m,hero,6);
        p.x=p.z=u.z=0;u.x=6;m.tick(dt);
        assert.equal(m.c.balanceP0,false);
        assert.equal(m.c.heroes.nearl2.mechanics167.r.shield,.28);
        skill(2);
        step(3.25);
        close(p.shield,p.maxHp*ratio);
    }
});

test('Eyja rush, guard and overlapping volleys read their own ranks and limits in rooms and solo',()=>{
    for(const solo of [false,true]){
        const catalog=catalogCopy();
        const spell=catalog.heroes.eyja.modeOverrides.unity.skills[2];
        spell.range=5.35;
        const ride=spell.springRide;
        Object.assign(ride,{speed:10,baseDamage:[1,2,3],artsRatio:0,stun:[0,0,0],speedAndReductionRatio:[0,0,0]});
        Object.assign(ride.guard,{maxHp:[100,110,120],sourceMaxHealthRatio:0,baseDamage:[1,2,3],artsRatio:0,firstAttackDelay:2});
        Object.assign(ride.volcano,{maxHits:3,firstDelay:.05,interval:.1,flightTime:.25,
            baseDamage:[8,12,16],artsRatio:0,maxTargets:1});
        const x=duel('eyja',{catalog,solo,level:18,distance:4});
        const {m,p,row,skill,step}=x, hits=incoming(x);
        skill(2);
        step(.65);
        const lamb=m.units.find(u=>u.springLamb125);
        assert.equal(row().spring125.phase,2);
        close(lamb.x,spell.range);
        assert.equal(lamb.maxHp,120);
        assert.equal(lamb.ad,3);
        assert.deepEqual(hits,[3]);
        skill(2);
        step(.8);
        assert.equal(row().spring125.phase,3);
        close(p.x,spell.range);
        assert.deepEqual(hits,[3,16,16,16]);
    }
});
