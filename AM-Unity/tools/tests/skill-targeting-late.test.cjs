'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {create} = require('./brush-fixture.cjs');
const {near} = require('./windows-match-fixture.cjs');
const {compileOperator} = require('../../game/skills/Catalog.cjs');

function setup(id, edit) {
    const context = create(id);
    const {m,p,u} = context;
    const source = structuredClone(require('../../game/skills/operators/' + id + '.json'));
    edit(source);
    const hero = compileOperator(source, m.c.heroes[id]);
    m.c = {...m.c, heroes:{...m.c.heroes, [id]:hero}};
    for (const unit of m.players)
        Object.assign(unit, {bot:false, target:null, dest:null, goal:null, path:null});
    Object.assign(p, {x:0,z:0});
    Object.assign(u, {x:4,z:0});
    return {...context, hero};
}

test('Nearl projects cone radians and shares the sun radius with the deployed aura', () => {
    const {m,p,a,u,hero} = setup('nearl2', d => {
        d.skills[0].modules.targeting.castRange = 6;
        d.skills[0].modules.targeting.angleRadians = Math.PI/3;
        d.skills[1].modules.targeting.radius = 2;
        d.skills[1].mechanism.values.auraRadius = 5; // AI placement threshold, not the deployed aura
        d.skills[1].mechanism.values.reduction = 0.16;
    });
    const [q,e] = hero.skills;
    assert.equal(q.range, 6);
    assert.equal(q.radius, q.range);
    near(q.angle, 60, 'preview degrees');
    near(hero.mechanics167.q.angle, Math.PI/3, 'simulation radians');
    assert.match(q.desc, /前方半径6单位、夹角60°/);
    assert.equal(e.aoe, 2);
    assert.match(e.desc, /受到的非真实伤害降低16%/);
    assert.equal(e.radius, e.aoe);
    assert.match(e.desc, /半径2单位内的友方.*施放时对半径2单位/s);
    const hp = u.hp;
    Object.assign(a, {x:1.9,z:0});
    assert.equal(m.skill(p,1,p), true);
    assert.equal(u.hp, hp);
    assert.equal(m.nearlReduction167(a), hero.mechanics167.e.reduction);
    a.x = 2.1;
    assert.equal(m.nearlReduction167(a), 0);
});

test('Gladiia uses full hook width and independent whirlpool and finisher radii', () => {
    const {m,p,u,v,hero} = setup('gladiia', d => {
        Object.assign(d.skills[0].modules.targeting, {width:6, castRange:10});
        d.skills[2].modules.targeting.radius = 3;
        d.skills[2].mechanism.values.finalPull.catchRadius = 5;
    });
    assert.equal(hero.skills[2].aoe, 3);
    assert.equal(hero.mechanics171.r.radius, 3);
    assert.equal(hero.mechanics171.r.finalPull.catchRadius, 5);
    assert.match(hero.skills[0].desc, /前方挥出长10单位、宽6单位/);
    Object.assign(u,{x:4,z:2.6});
    Object.assign(v,{x:4,z:3.2});
    const hp = u.hp, outside = v.hp;
    assert.equal(m.skill(p,0,{x:9,z:0}), true);
    for (let i=0;i<6;i++) m.tick(.05);
    assert.ok(u.hp<hp);
    assert.equal(v.hp, outside);
});

test('Viviana separates the retreat from the follow-up cone and projects charge radii', () => {
    const {m,p,hero} = setup('viviana', d => {
        Object.assign(d.skills[0].modules.targeting, {radius:6, angleDegrees:5});
        Object.assign(d.skills[1].modules.targeting, {castRange:2, radius:11, angleDegrees:72});
        d.skills[2].modules.targeting.radius = 9;
        d.skills[2].mechanism.values.minimumRadius = 3;
    });
    const [q,e,r] = hero.skills;
    const rules = hero.mechanics196;
    assert.equal(q.range, 6);
    assert.equal(q.range, rules.q.radius);
    assert.equal(q.angle, 5);
    assert.equal(rules.q.angle, 5);
    assert.equal(e.range, 2);
    assert.equal(rules.e.radius, 11);
    assert.equal(rules.e.angle, 72);
    assert.equal(r.radius, 9);
    assert.equal(rules.r.maximumRadius, 9);
    assert.match(r.desc, /随蓄力从3单位增至9单位/);
    assert.equal(m.skill(p,1,{x:4,z:0}), true);
    near(p.x,-2,'retreat');
});

test('The doctor and both pet commands use one deployment range, independent of the tap cone', () => {
    const {m,p,hero} = setup('kaltsit', d => {
        d.skills[0].modules.targeting.castRange = 3;
        Object.assign(d.skills[1].modules.targeting, {radius:2, angleDegrees:40});
        d.base.range = 13;
    });
    const [q,e] = hero.skills;
    const rules = hero.mechanics201;
    assert.equal(q.range, 3);
    assert.equal(q.radius, 3);
    assert.equal(e.range, 3);
    assert.equal(rules.pet.deployRange, 3);
    assert.equal(rules.doctor.range, 13);
    assert.equal(rules.e.coneRange, 2);
    assert.equal(e.radius, rules.e.coneRange);
    assert.equal(rules.e.coneAngle, 40);
    assert.equal(e.angle, rules.e.coneAngle);
    assert.match(e.desc, /半径2单位、夹角40°/);
    m.tick(.05);
    assert.equal(m.skill(p,0,{x:3.1,z:0,kaltsitMode:'deploy'}), false);
    assert.equal(m.skill(p,0,{x:2.9,z:0,kaltsitMode:'deploy'}), true);
});

test('Distance, angle and projectile count templates use their live sources', () => {
    const {hero:ray} = setup('ray', d => { d.skills[0].modules.targeting.rangeBonus = 1.25; });
    assert.ok(ray.skills[0].desc.includes('射程从'+ray.range+'单位延至'+(ray.range+1.25)+'单位'));
    const {hero:lee} = setup('lee', d => {
        Object.assign(d.skills[0].modules.special, {anglesRadians:[-.5,.2], maxMarks:4});
    });
    assert.match(lee.skills[0].desc, /掷出2枚.*最多同时贴4枚/);
    const {hero:skadi} = setup('skadi', d => {
        const e = d.skills[1];
        e.modules.targeting.radius = 8;
        e.mechanism.values.halfAngle = 33;
        Object.assign(e.mechanism.values.final, {radius:9, halfAngle:21});
        d.skills[2].modules.targeting.castRange = [10,11,15];
    });
    assert.equal(skadi.skills[1].range, 8);
    assert.match(skadi.skills[1].desc, /半径8单位、夹角66°.*半径9单位、夹角42°/);
    assert.match(skadi.skills[2].desc, /最远10\/11\/15单位/);
});

test('Talulah rain dimensions reach the actual wave, and the extra slot has its own targeting range', () => {
    const {m,p,u,v,hero} = setup('talulah', d => {
        const r = d.skills[2].modules;
        Object.assign(r.targeting, {castRange:9,width:11,impactRadius:.3});
        Object.assign(r.special, {columns:3,columnSlots:7});
        r.timing.channel = .1;
        d.extra202.modules.targeting.castRange = 3;
    });
    assert.match(hero.skills[2].desc, /长9单位、宽11单位.*每波分3列.*爆炸半径0\.3单位/);
    assert.match(hero.extraSkill202.desc, /冲向3单位内/);
    assert.equal(m.intent(p.id,{type:'talulahExtra',target:u.id}), false);
    assert.equal(m.skill(p,2,{x:15,z:0}), true);
    Object.assign(v,{x:10,z:0});
    const hp = u.hp, outside = v.hp;
    for (let i=0;i<8;i++) m.tick(.05);
    const wave = m.events.find(e=>e.from===p.id && e.phase==='rainWave');
    assert.equal(wave.width, 11);
    assert.equal(wave.length, 9);
    assert.equal(wave.columns, 3);
    assert.ok(u.hp<hp);
    assert.equal(v.hp, outside);
});

test('Self-centered damage, sword reach, dash length and post-dash punches use their own measurements', () => {
    for (const [id,slot,landing,label] of [
        ['duke234',1,0,/半径5单位内/], ['qiubai',0,0,/贯穿长5单位/],
        ['hellagur',0,3,/冲锋至多3单位，对长5单位/], ['chongyue',0,2,/突进至多2单位.*长2\.5单位/],
    ]) {
        const {m,p,u,v,hero} = setup(id,d=>{
            const {targeting,special} = d.skills[slot].modules;
            targeting.castRange = id==='chongyue'?2:5;
            if (id==='hellagur') special.dashRange = 3;
            if (id==='chongyue') special.punchLength = 2.5;
        });
        assert.match(hero.skills[slot].desc,label);
        Object.assign(v,{x:6,z:0});
        const hp = u.hp, outside = v.hp;
        assert.equal(m.skill(p,slot,{x:15,z:0}), true, id);
        for (let i=0;i<8;i++) m.tick(.05);
        near(p.x,landing,id+' landing');
        assert.ok(u.hp<hp,id+' hits at four units');
        assert.equal(v.hp,outside,id+' misses at six units');
    }
});
