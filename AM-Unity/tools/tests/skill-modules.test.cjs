'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {compileOperator} = require('../../game/skills/Catalog.cjs');
const {generate,assembleCore} = require('../build-skills.cjs');
const {SkillKit} = require('../../game/lan-core.cjs');
const config = require('../../game/lan-config.json');
const {create} = require('./brush-fixture.cjs');
const {near} = require('./windows-match-fixture.cjs');
const root = path.resolve(__dirname,'../..');
const definition = id => structuredClone(require('../../game/skills/operators/'+id+'.json'));

test('Every shipped ability has a unique source and reproducible host and Unity artifacts', () => {
    const {out,index,operators} = generate();
    assert.equal(operators,Object.keys(config.heroes).length);
    assert.equal(index.length,new Set(index.map(row=>row.id)).size);
    assert.ok(index.some(row=>row.group==='extra202'));
    assert.ok(index.some(row=>row.group==='extra'));
    assert.ok(index.some(row=>row.group==='medic'));
    for (const [file,contents] of out) {
        assert.ok(fs.readFileSync(path.join(root,file)).equals(Buffer.from(contents)),file);
    }
    for (const row of index) {
        const projected = SkillKit.find(config,row.ownerId,row.id);
        assert.ok(projected,row.id);
        assert.ok(row.modules.length,row.id);
        assert.equal(projected.key??projected.id,row.key);
        assert.doesNotMatch(projected.desc,/\{\{|\}\}|NaN|undefined/);
    }
});

test('Reject duplicated identities, malformed curves, undefined aliases and invalid timing before export', () => {
    const invalid = [
        d=>d.skills[2].skillId=d.skills[0].skillId,
        d=>d.skills[1].key=d.skills[0].key,
        d=>d.talents[0].talentId=d.skills[1].skillId,
        d=>d.talents[0].modules.references=['mechanics152.pasive'],
        d=>d.skills[0].modules.timing.cooldowns.pop(),
        d=>d.skills[1].modules.damage.physical.push(7),
        d=>d.skills[0].modules.cost.manaCost=-1,
        d=>delete d.skills[0].modules.cost.manaCost,
        d=>d.skills[2].modules.sequence.tickCount=2.5,
        d=>d.skills[2].modules.sequence.interval=0,
        d=>d.skills[2].modules.sequence.duration=.8,
        d=>d.skills[2].modules.targeting.raidus=2,
        d=>d.skills[1].mechanism.links.width='unknown',
        d=>d.skills[1].modules.damage.magicAd=NaN,
        d=>d.skills[0].desc='{{owner.unknown}}',
        d=>d.skills[2].desc='{{entry.mana|unknown}}'
    ];
    for (const edit of invalid) {
        const d=definition('chen');
        edit(d);
        assert.throws(()=>compileOperator(d,config.heroes.chen),String(edit));
    }
    assert.throws(()=>assembleCore("'use strict';"),/Unbound|Missing/);
});

test('Compile aliases, curves, description references and summary from a single authoring field', () => {
    const d=definition('chen'), q=d.skills[0].modules;
    q.timing.cooldowns[0]=0;
    q.cost.manaCost=0;
    q.damage.baseDamage[0]=1;
    q.targeting.castRange=7;
    const h=compileOperator(d,config.heroes.chen);
    assert.equal(h.skills[0].cd,0);
    assert.equal(h.skills[0].mana,0);
    assert.equal(h.skills[0].range,7);
    assert.equal(h.mechanics152.q.range,7);
    assert.equal(h.mechanics152.q.base[0],1);
    assert.match(h.skills[0].desc,/半径7单位、.*1\/100\/130\/160\/190.*消耗0点法力值，冷却时间0\/8\.5\/8\/7\.5\/7秒/);
    assert.equal(h.desc[1],h.skills[0].desc);
    q.damage.baseDamage[0]=99;
    assert.equal(h.mechanics152.q.base[0],1);
    assert.notEqual(config.heroes.chen.mechanics152.q.base[0],1);
});

test('Shared sequence supports catch-up, snapshots, a single strike and weighted totals', () => {
    const data={tickCount:4,windup:.2,interval:.15,duration:.8};
    const seq=SkillKit.sequence(data,10);
    data.tickCount=1;
    let i=0,total=0;
    while (SkillKit.due(seq,i,10.61)) total+=SkillKit.split(100,seq,i++,2);
    assert.equal(i,3);
    assert.equal(total,60);
    assert.equal(SkillKit.final(seq,i),true);
    assert.equal(SkillKit.split(100,seq,i,2),40);
    assert.equal(SkillKit.split(100,SkillKit.sequence({tickCount:1,interval:0}),0,5),100);
    assert.throws(()=>SkillKit.sequence({tickCount:0,interval:1}));
    assert.throws(()=>SkillKit.sequence({tickCount:2,interval:.1,duration:.05}));
    assert.equal(SkillKit.amount({baseDamage:[1,5],attackDamageRatio:1.5,abilityPowerRatio:.3},2,40,10),68);
});

function match(id,edit){
    const {m,p,u}=create(id);
    const def=definition(id);
    edit(def);
    const hero=compileOperator(def,m.c.heroes[id]);
    m.c={...m.c,heroes:{...m.c.heroes,[id]:hero}};
    for(const unit of m.players)Object.assign(unit,{bot:false,target:null,dest:null,goal:null,path:null});
    Object.assign(p,{x:0,z:0});
    Object.assign(u,{x:3,z:0});
    const calls=[],damage=m.damage;
    m.damage=function(actor,target,n,magic,real,slot,...args){
        if(actor===p&&target===u)calls.push({n,magic,slot});
        return damage.call(this,actor,target,n,magic,real,slot,...args);
    };
    const advance=n=>{for(let j=0;j<n;j++)m.tick(.05);};
    const events=type=>m.events.filter(e=>e.type===type && e.from===p.id);
    return {m,p,u,calls,advance,events,hero};
}

test('Chen uses the configured regular packet count, one final arts strike and real hit stacks',()=>{
    const {m,p,u,advance,calls,events,hero}=match('chen',def=>{
        def.shared.mechanics152.passive.stacksPerHit=3;
        Object.assign(def.skills[2].modules.sequence,{tickCount:4,windup:.05,interval:.07,duration:.45});
    });
    m.damage(p,u,1,false,false,0);
    assert.equal(p.chen152.stacks,3);
    calls.length=0;
    p.chen152.stacks=hero.mechanics152.passive.max;
    assert.ok(m.skill(p,2,u));
    advance(11);
    assert.equal(p.chen152.stacks,0);
    assert.deepEqual(calls.map(c=>c.magic),[false,false,false,true]);
    assert.deepEqual(Array.from(events('chen152').filter(e=>e.action==='slash'),e=>e.final),[false,false,false,true]);
    assert.match(hero.skills[2].desc,/连续斩击4次.*若有多段斩击，末段前的每段造成.*物理伤害。末段造成.*源石技艺伤害/s);
    assert.equal(p.chen152.cast,null);
});

test('Zuo Le preserves total damage on a shorter sequence and tells the client which hit ends it',()=>{
    const {m,p,u,advance,calls,events,hero}=match('zuole',def=>{
        Object.assign(def.skills[2].modules.sequence,{tickCount:3,windup:.1,interval:.1});
        def.skills[2].modules.damage.finalWeight=3;
    });
    const expected=p.ad*(hero.skills[2].coneAdRatio+hero.skills[2].coneAdGrowth*2);
    assert.ok(m.skill(p,2,u));
    advance(10);
    assert.deepEqual(Array.from(events('skillPulse'),e=>e.final),[false,false,true]);
    assert.equal(calls.length,3);
    near(calls[2].n,calls[0].n*3,'weighted final hit');
    near(calls.reduce((sum,c)=>sum+c.n,0),expected,'total cone damage');
    assert.match(hero.skills[2].desc,/连续斩击3段.*末段.*3倍/);
});

test('Placement reuses the configured geometry and pays only for complete groups',()=>{
    const {m,p,hero}=match('swire2',def=>{
        def.skills[1].modules.placement.group=[[1,0],[-1,0]];
        def.skills[1].mechanism.values.axisSpacing=2;
    });
    const rule=hero.mechanics158.e;
    assert.equal(rule.bottlesPerCoin,2);
    assert.equal(rule.baseBottles,1);
    const blocked=SkillKit.placement({x:0,z:0},rule.pattern,2,3,20,pt=>pt.x<4);
    assert.equal(blocked.groups,1);
    assert.deepEqual(blocked.points,[{x:0,z:0},{x:2,z:0},{x:-2,z:0}]);
    const layout=m.swireLayout158(p,{x:p.x,z:p.z});
    assert.ok(layout.coins>0);
    assert.equal(layout.points.length,1+2*layout.coins);
});

test('Presentation totals follow hit offsets and angles follow combat radians',()=>{
    const d=definition('dusk');
    const q=d.skills[0].mechanism.values;
    q.segmentOffsets=[0,.11,.22];
    const rule=compileOperator(d,config.heroes.dusk).mechanics1517.q;
    assert.equal(rule.segments,3);
    assert.deepEqual(rule.totalBase,rule.segmentBase.map(n=>n*3));
    q.segmentOffsets.reverse();
    assert.throws(()=>compileOperator(d,config.heroes.dusk),/Invalid hit times/);
    const chen=definition('chen');
    chen.skills[0].modules.targeting.angleRadians=Math.PI/3;
    const h=compileOperator(chen,config.heroes.chen);
    near(h.skills[0].angle,60,'degrees');
    assert.match(h.skills[0].desc,/60°/);
});

test('Shared projectile parameters change both the emitted flight and the impact',()=>{
    const {m,p,u,events,advance,calls}=match('typhon',def=>{
        def.shared.basicProjectile={minFlightTime:.51,projectileSpeed:8};
    });
    p.cd=0;
    assert.ok(m.attack(p,u));
    for(let tick=0;tick<20&&!events('attack').length;tick++)advance(1);
    const shot=events('attack').find(e=>e.to===u.id);
    assert.ok(shot);
    near(shot.flight40,.51,'minimum travel');
    advance(10);
    assert.equal(calls.length,0);
    advance(2);
    assert.ok(calls.length);
});

test('Composed effects reject missing inputs, zero timers and stale entries before a match',()=>{
    const bad=definition('saria');
    bad.skills[1].effects.push('heallArea');
    assert.throws(()=>compileOperator(bad,config.heroes.saria),/Unregistered effect/);
    const guard=definition('hsguma');
    delete guard.skills[1].modules.sustain.damageReduction;
    assert.throws(()=>compileOperator(guard,config.heroes.hsguma),/Missing damageReduction for guard/);
    const repeated=definition('chen');
    repeated.shared.mechanics152.passive.interval=0;
    assert.throws(()=>compileOperator(repeated,config.heroes.chen),/repetition time/);
    const tiers=definition('zuole');
    tiers.skills[0].modules.special.healthThresholds.reverse();
    assert.throws(()=>compileOperator(tiers,config.heroes.zuole),/ascending health thresholds/);
});

test('Healing and damage curves are derived independently from each coefficient',()=>{
    const d=definition('saria');
    const e=d.skills[1].modules;
    e.sustain.healAdRatio=0;
    e.damage.damageAdRatio=2;
    e.damage.ratioGrowth=.1;
    const h=compileOperator(d,config.heroes.saria);
    assert.match(h.skills[1].desc,/0\/0\/0\/0\/0%/);
    assert.match(h.skills[1].desc,/200\/220\/240\/260\/280%/);
});

test('Jian R keeps precise combat reach and the two-decimal client projection',()=>{
    const d=definition('jian');
    const r=compileOperator(d,config.heroes.jian).skills[2];
    assert.equal(r.range,21.33);
    assert.equal(r.effectiveRange,64/3);
    d.skills[2].modules.targeting.castRange=19.6875;
    const next=compileOperator(d,config.heroes.jian).skills[2];
    assert.equal(next.effectiveRange,19.6875);
    assert.equal(next.range,19.69);
    assert.match(next.desc,/闪烁最多19\.69单位/);
});
