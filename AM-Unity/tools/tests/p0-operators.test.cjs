'use strict';
// node --test tools/tests/p0-operators.test.cjs
// MatchResources regenerates the packaged core and BP section. Read both sources
// directly so this suite can verify a worktree before the Unity import step.
const test = require('node:test');
const assert = require('node:assert/strict');
const {local,ids,g,duel,open,unlocked,arena,aim,upgrade,config,team,sanctuary,close,client}=require('./operator-duel.cjs');
function finite(p,stage) {
    for(const key of ['hp','maxHp','ad','ap','armor','mr','as','atkCd','range','speed','haste','maxMp','mp'])
        assert(Number.isFinite(p[key]),[p.hero,stage,key,p[key]].join(' '));
}
test('all 45 ordinary and unlocked operators have finite stats at spawn, tick, upgrade, death and respawn',()=>{
    assert.equal(ids.length,43);assert.equal(unlocked.length,45);
    const tested=new Set();
    for(const [lv,budget] of [[1,650],[6,3500],[11,8500],[18,18000]])for(let i=0;i<unlocked.length;i+=10){
        const names=unlocked.slice(i,i+10);
        const {m,dt}=open(names[0],{allies:names.slice(1,5),enemy:names[5],enemies:names.slice(6)});
        for(const p of m.players){finite(p,'spawn');tested.add(p.hero);}
        m.tick(dt);m.t=30;m.wave=999;
        for(const p of m.players){
            finite(p,'tick');
            upgrade(m,p,lv);finite(p,'level '+lv);
            assert.equal(p.items.length,0);p.gold=budget;
            for(let k=0;k<32;k++){
                const next=m.autoEquipNext171(p);
                if(!next.id)break;
                assert(m.purchase(p,next.id),p.hero+' purchase '+next.id);
            }
            assert(p.gold>=0 && !m.autoEquipNext171(p).id);
            m.stats(p);finite(p,'items '+lv);
        }
        // Force the state transition, as several kits and items prevent lethal damage.
        for(const p of m.players){p.hp=0;p.alive=false;p.respawn=dt;m.stats(p);finite(p,'death');assert.equal(p.hp,0,p.hero);}
        m.tick(dt);m.tick(dt);
        for(const p of m.players){assert(p.alive,p.hero+' revive');finite(p,'revive');}
    }
    assert.deepEqual([...tested].sort(),[...unlocked].sort());
    const {p,m}=open('hellagur');close(p.as,.76);close(p.atkCd,1/.76);
    p.hp=.4*p.maxHp;m.stats(p);close(p.as,.76*1.45);
    p.hp=0;m.stats(p);assert.equal(p.hp,0);
});
test('ordinary rank-up controls, explicit sources, cap, immunity, cleanse and fixed motion',()=>{
    for(const [hero,i,seconds] of [['ascln',1,.65],['chen',0,.7],['typhon',1,.6]]){
        for(const [defense,tenacity] of [[[],0],[[3111],.3],[[3111,3053],.5]]){
            const {m,p,u,skill,step,dt}=duel(hero,{defense});
            skill(i);
            if(hero==='typhon'){
                for(let j=0;j<3;j++){assert(m.attack(p,u));step(1.2);assert(!u.stun);}
                assert(m.attack(p,u));
            }
            for(let n=0;n<30&&!(u.stun>0);n++)step(dt);
            close(u.itemStats160.tenacity||0,tenacity);
            close(u.stun,seconds*(1-tenacity),dt+1e-7);
        }
    }
    for(const solo of [false,true]){
        // Arming a double shot must not hit a nearby enemy before an attack is released.
        const isolated=duel('typhon',{solo,defense:[3111]});
        isolated.u.x=2;isolated.u.z=3;
        isolated.order({type:'skill',i:1,p:{x:15,z:0}});
        close(isolated.u.stun||0,0);
        const {m,p,u,dt,step}=duel('typhon',{solo,defense:[3111,3053]});
        const ctrl=(k,n,mode)=>m.control23(u,k,n,p,mode);
        u.itemStats160.tenacity=.99;
        for(const k of ['stun','root23','silence23']){assert(ctrl(k,1));close(u[k],.4);}
        u.stun=u.root23=0;
        assert.equal(m.skill(u,0,aim(p)),false);
        step(.4+dt);close(u.silence23,0);
        p.buffs.epicBless163={key:'bossSami',t:20};u.buffs.epicBless163={key:'bossSami',t:20};
        u.buffs.tenacity23={t:20};
        for(const k of ['stun','root23','silence23']){
            ctrl(k,2);ctrl(k,1);close(u[k],2*.5*1.15*.8*.8);
        }
        const cleanse=m.c.items.find(it=>it.effects160?.active==='cleanse');
        u.items=[cleanse.id];m.stats(u);
        assert(m.itemActive160(u,0));assert(!u.stun&&!u.root23&&!u.silence23);
        u.shop160.stasis=m.t+1;assert(!ctrl('stun',4));assert(!u.stun);u.shop160.stasis=0;
        for(const mode of ['self','displacement']){ctrl('stun',1,mode);close(u.stun,1);u.stun=0;}
        m.air149y(p,u,1);close(u.stun,1);close(u.air149y.until,m.t+1);
    }
});
test('overlapping shields tick independently without refilling spent shield, including magic protection',()=>{
    for(const solo of [false,true])for(const absorbed of [0,100,300]){
        const {m,p,u,step,row}=duel('chen',{solo,level:1,summons:['barrier','heal']});
        m.shield23(p,p,400,4);assert(m.summon(p,0));close(p.shield,400);
        close(p.buffs.shield.t,4);
        if(absorbed)m.damage(u,p,absorbed,false,true,0);
        close(p.shield,400-absorbed);close(row().shield,p.shield);
        step(3.95);close(p.shield,400-absorbed);
        step(.05);close(p.shield,Math.max(0,257.4-absorbed));
        if(absorbed<257.4)close(p.buffs.shield.t,1);
        step(1);assert(!p.shield&&!p.buffs.shield&&!m.ordinaryShieldsP0.has(p));
    }
    const {m,p,u}=duel('chen');
    m.itemShield160(p,p,400,4);m.itemShield160(p,p,150,5);
    m.itemShield160(p,p,100,3,true);
    m.damage(u,p,80,true,false,0);
    assert(p.shop160.magicShield.n<100);close(p.shield,400);
    m.damage(u,p,150,false,true,0);close(p.shield,250);
    m.damage(u,p,1e7,false,true,0);assert(!p.alive&&!p.shield&&!m.ordinaryShieldsP0.has(p));
});
test('Nearl landing reads the per-match shield fraction at both cadences, cancellation grants nothing',()=>{
    for(const solo of [false,true])for(const [ratio,value] of [[.25,407.5],[.28,456.4]]){
        const catalog={...config,heroes:structuredClone(config.heroes)};
        catalog.heroes.nearl2.mechanics167.r.shield=ratio;
        const {m,p,step,skill}=duel('nearl2',{solo,catalog});
        const hero=m.c.heroes.nearl2;
        assert(hero.skills[2].desc.includes(Math.round(100*ratio)+'%最大生命值的护盾'));
        assert(hero.skills[2].desc.includes('110/95/80秒'));
        assert(hero.skills[0].desc.includes('80/110/140/170/200'));
        assert(hero.skills[1].desc.includes('110/150/190/230/270'));
        skill(2);step(3.25);close(p.maxHp,1630);close(p.shield,value);
        assert(m.events.some(e=>e.action==='rArrival'));
    }
    const {m,p,u,skill,step}=duel('nearl2');skill(2);step(.1);m.damage(u,p,100);step(3.2);
    assert(!p.shield&&!m.events.some(e=>e.action==='rArrival'));
    close(config.heroes.nearl2.mechanics167.r.shield,.25);
});
test('Typhon E and R share the slow opener per enemy, without suppressing hits',()=>{
    for(const solo of [false,true]){
        const {m,p,u,skill,step}=duel('typhon',{solo,distance:5});
        skill(1);
        assert(m.attack(p,u));step(.6);close(u.slowPct23,.2);assert(!u.stun);
        step(1);
        const v=m.players.find(q=>q.id==='E1');
        v.x=u.x+1;v.z=u.z;
        const before=u.hp;
        skill(2);step(.5);
        assert(u.hp<before && !u.slow && !u.stun);
        close(v.slowPct23,.2);assert(!v.stun);
    }
});

test('Typhon locks a visible hero at 23, warns at a static point, and splashes with no stun',()=>{
    for(const solo of [false,true])for(const map of [sanctuary,arena]){
        const {m,p,u,skill,row,step,frame,dt}=duel('typhon',{solo,map,distance:23.1,defense:[3111]});
        // At z=0 the target would be behind a Tide jungle wall.
        const ally=m.players.find(q=>q.id==='A1');ally.x=21;ally.z=u.z=p.z=map===arena?7:0;
        assert(m.visible(p.team,u));assert(!m.skill(p,2,u));
        close(row().range,13);close(row().attackReachP0,13);u.x=23;
        skill(2);close(row().typhonShotsP0,5);u.x=26.1;step(dt);
        close(p.range,26);close(row().range,26);close(row().attackReachP0,26);
        close(row().typhonShotsP0,5);assert(!m.attack(p,u));
        const v=m.players.find(q=>q.id==='E1');
        v.x=u.x=26;v.z=u.z+1;step(dt);
        close(frame().typhonFields[0].x,26);close(row().typhonShotsP0,4);
        step(.25);assert(!m.events.some(e=>e.type==='hit'&&e.from===p.id));
        step(.15);const hits=frame().events.filter(e=>e.type==='hit'&&e.from===p.id);
        for(const target of [u,v]){
            const shot=hits.filter(e=>e.to===target.id);
            assert.equal(shot.length,3);
            assert(shot.every(e=>e.hitKindP0==='skill'&&e.audioSlot===2&&e.settlementSlotP0===2));
            assert(!target.stun);
        }
        p.mp=0;skill(2);assert(!row().typhonShotsP0);close(row().range,13);close(p.skillCd[2],70);
    }
});

test('all 42 AI choices have a route, with fixed seats, quick fill, BP and both sides covered',()=>{
    const pool=g.AI_POOL_P0;
    assert.equal(config.heroes.patriot.excludeFromAIPool,true);
    const aiIds=ids.filter(id=>id!=='patriot');
    assert.equal(aiIds.length,42);
    assert.deepEqual(pool.eligible(config.heroes).sort(),[...aiIds].sort());
    assert(aiIds.every(id=>pool.roles.some(role=>pool.lanes[role].includes(id))));
    assert(pool.pool(config.heroes,'jungle').includes('jian'));
    for(const [hero,role] of [['jian','top'],['talulah','top'],['kaltsit','support']]){
        assert.equal(pool.laneOf(hero),role);assert.equal(g.AI_POOL167.laneOf(hero),'mid');
        for(const side of ['A','E'])for(const fixed of [false,true]){
            const lane=fixed?'mid':role;
            const seat={id:'local',name:'test',team:side,hero,lane163:fixed?lane:null,summons:['heal','flash']};
            const opts={team:side,hero,map:side==='A'?sanctuary:arena,grandSanctuary:true,seats:[seat],summons:seat.summons};
            g.ashBeginRoom(opts);
            const m=g.match();
            const own=m.players.filter(p=>p.team===side);
            assert.equal(own.find(p=>p.id==='local').draftRole163,lane,hero+' quick');
            assert.equal(new Set(own.map(p=>p.draftRole163)).size,5);
            assert(own.filter(p=>p.bot).every(p=>aiIds.includes(p.hero)));
            let bp=JSON.parse(g.ashStartDraft({...opts,draft:true}));
            while(bp.turn){
                const id=bp.turn.seatId, locked=id==='local'&&bp.turn.kind==='pick';
                const choice=locked?hero:bp.available.find(h=>h!==hero&&h!=='theresis'&&h!=='duke234');
                bp=g.bp().choose(id,choice);
            }
            assert.equal(bp.seats.find(s=>s.id==='local').lane163,lane,hero+' BP');
        }
    }
});
test('P0 does not bleed into hex, training, duel or old sanctuary',()=>{
    for(const options of [{hexMode:true},{grandSanctuary:false},{training:true,seats:undefined},{map:'prts-duel149h',seats:undefined}]){
        const {m,p,row}=open('typhon',{options});
        assert(!m.c.balanceP0);assert(!row().attackReachP0);
        close(m.c.heroes.nearl2.mechanics167.r.shield,.28);
        assert(!m.ordinaryShieldsP0);
    }
    const {m}=open('typhon');assert(m.c.balanceP0);
    close(m.c.heroes.nearl2.mechanics167.r.shield,.25);
});
test('workshop copies cannot inherit the ordinary map gate even when they use its content and version',()=>{
    for (const base of [sanctuary,arena]) {
        const catalog=structuredClone(config);
        g.ashCatalog(catalog);
        const draft=JSON.parse(g.ashEditMap(base));
        const key=JSON.parse(g.ashValidateMap(draft)).id;
        assert.equal(key,'custom-'+base);
        for(const solo of [false,true]){
            const seats=[...team('A',['typhon'],['flash','heal']),...team('E',['chen'],['flash','heal'])];
            const opts={map:key,grandSanctuary:true,team:'A',hero:'typhon',seats};
            g[solo?'ashBeginSolo87':'ashBeginRoom'](opts);
            assert.equal(g.match().map.id,key);
            assert.equal(g.match().c.balanceP0,false);
            assert.equal(g.match().ordinaryShieldsP0,undefined);
        }
    }
    assert.equal(open('typhon').m.c.balanceP0,true);
});

test('an invalid explicit Ignite or Exhaust target never spends cooldown or redirects onto a neighbour',()=>{
    const {m,p,u}=duel('chen',{summons:['ignite','exhaust']});
    for(const slot of [0,1]){
        const v=m.players.find(q=>q.id==='E1');
        const hp=u.hp;
        for(const id of ['missing',v.id,p.id]){
            assert(!m.summon(p,slot,{x:u.x,z:u.z},id));close(p.sumCd[slot],0);close(u.hp,hp);assert(!u.slow);
        }
        v.x=7;v.z=1;
        const before=v.hp;assert(m.summon(p,slot,aim(u),u.id));close(v.hp,before);assert(!v.slow);
        if(slot===0){
            close(hp-u.hp,230);close(p.sumCd[slot],85);
            assert(m.events.some(e=>e.type==='hit'&&e.hitKindP0==='summon'&&e.to===u.id));
        }else{close(u.slow,4);close(p.sumCd[slot],80);}
        v.x=100;v.z=100;
    }
});
test('P0 bound tooltips track the runtime kit and the HUD uses the effective range',()=>{
    const {m}=open('eyja',{allies:['dionysus','silence2','crownslayer','viviana']});
    const ui=client('Battle/HUD/BattleBuffs.cs');
    for(const key of ['silence2','viviana','crownslayer','eyja','dionysus','nearl2']){
        const before=config.heroes[key],after=m.c.heroes[key],delta=before.textBindings.windows.standard;
        const rows=h=>[...h.talents,...h.skills,...(h.extraSkill202?[h.extraSkill202]:[])];
        assert.deepEqual(rows(after).map(r=>r.desc),rows(before).map(r=>delta[r.skillId??r.talentId]??r.desc),key);
    }
    assert.equal(m.c.heroes.eyja.skills[2].range,18);assert.equal(m.c.heroes.dionysus.skills[0].range,16);
    assert.match(m.c.heroes.eyja.skills[2].desc,/冲刺18单位/);
    assert.match(m.c.heroes.dionysus.skills[0].desc,/长度16/);
    assert(ui.includes('hero.Descriptions?.Skill'));
    assert(client('Battle/Environment/Battlefield.cs').includes('me.attackReachP0>0?me.attackReachP0'));
    assert(client('Battle/HUD/BattlefieldHud.cs').includes('hit.BasicContactP0'));
    assert(client('Battle/Touch/MobileAttacks.cs').includes('AttackReach(me)'));
});
test('stun/root/silence clear on time, Skadi is immune and Nearl can self-cleanse while silenced',()=>{
    for(const solo of [true,false]){
        const {m,p,u,dt,step}=duel('ascln',{enemy:'skadi',solo});
        assert(m.skill(u,0,aim(u))&&m.skadiGuard210(u));
        for(const k of ['stun','root23','silence23']){assert(!m.control23(u,k,1,p));assert(!u[k]);}
        m.air149y(p,u,.8);assert(!u.air149y);
        step(1.1);assert(m.skadiGuard210(u));step(1);assert(!m.skadiGuard210(u));
        u.items=['arena_3111'];m.stats(u);
        for(const k of ['stun','root23','silence23'])assert(m.control23(u,k,1,p));
        step(.7-dt);
        for(const k of ['stun','root23','silence23'])close(u[k],dt);
        step(2*dt);
        for(const k of ['stun','root23','silence23'])close(u[k],0);
        const n=duel('nearl2',{solo});
        for(const k of ['stun','root23','silence23'])assert(n.m.control23(n.p,k,1,n.u));
        assert.equal(n.m.skill(n.p,0,aim(n.u)),false);
        assert(n.m.skill(n.p,1,aim(n.p)));
        for(const k of ['stun','root23','silence23'])assert(!n.p[k]);
    }
});
test('dedicated shields, shield reduction and stunned recipients preserve ordinary layer semantics',()=>{
    const t=duel('theresis');
    t.skill(1,t.p);close(t.p.theresis.shield.value,570.5);
    t.m.shield23(t.p,t.p,400,4);t.m.damage(t.u,t.p,100,false,true,0);
    close(t.p.theresis.shield.value,470.5);close(t.p.shield,400);
    for(const item of ['arena_6695','shieldfang1511']){
        const {m,p,u,step}=duel('chen');
        u.items=[item];m.stats(u);
        m.shield23(p,p,400,1);m.shield23(p,p,250,2);
        m.control23(p,'stun',2,u);m.damage(u,p,20,false,true,0);
        const after=p.shield;
        assert(after<=190&&after>=180,item+' reduced current layer '+after);
        step(1);close(p.shield,after-75);step(1);assert(!p.shield&&!p.buffs.shield);
    }
});
test('Typhon basic, charged and hunting attack limits match the projected radius',()=>{
    for(const solo of [false,true])for(const auto of [false,true]){
        const {m,p,u,order,skill,row,step,dt}=duel('typhon',{solo,distance:13.01});
        assert.equal(g.ashOrder({type:'attack',action:'cursorAttack',target:u.id,p:aim(u)}),'rejected');
        p.items=['arena_3094'];p.shop160.energy=100;m.stats(p);
        close(row().attackReachP0,16.4);
        p.items=[];p.shop160.energy=0;m.stats(p);close(row().attackReachP0,13);
        skill(0);close(row().attackReachP0,19.5);
        const cmd=auto?{type:'attack',target199:u.id,autoAttack199:true,p:aim(u)}:
            {type:'attack',action:'cursorAttack',target:u.id,p:aim(u)};
        order(cmd);step(dt);
        assert.equal(p.attack188?.phase,'windup');assert.equal(p.attack188.target,u.id);
        close(p.x,0);close(p.z,0);
        m.control23(p,'stun',.5,u);step(.4);
        assert.equal(m.events.filter(e=>e.type==='attack'&&e.from===p.id).length,0);
        step(.2);skill(2);m.control23(p,'stun',.5,u);step(.4);close(row().typhonShotsP0,5);
    }
});
test('the heavy-shot status is visible on the field without projecting hidden units into the enemy roster',()=>{
    const {m,p,skill}=duel('typhon');
    skill(2);
    for(const v of m.players.filter(q=>q.team==='E')){v.x=85;v.z=85;}
    p.x=-85;p.z=-85;
    const enemy=JSON.parse(g.ashUnitySeatView({team:'E',player:'E0'}));
    assert(!enemy.units.some(q=>q.id===p.id));
    assert(!enemy.roster.find(q=>q.id===p.id)?.typhonShotsP0);
});
test('all 45 operators use the projected basic attack limit against the correct target type',()=>{
    for(const hero of unlocked){
        const {m,p,u,row,step}=duel(hero);
        // Kal'tsit has a healing basic attack. Mon3tr is tested separately.
        const heal=hero==='kaltsit';
        const target=heal?m.players.find(v=>v.id==='A1'):u;
        if(heal){target.hp-=200;target.z=0;}
        const r=row().attackReachP0;
        assert(Number.isFinite(r)&&r>0,hero);
        target.x=r+.01;assert(!m.attack(p,target),hero+' beyond range');
        target.x=r-.001;assert(m.attack(p,target),hero+' within range');
        step(1.15);
        const sent=m.events.filter(e=>e.from===p.id&&e.to===target.id).map(e=>e.type);
        assert(heal?sent.includes('combatHeal160'):sent.includes('attack')&&sent.includes('hit'),hero+' '+sent);
    }
});
test('guest cursor attack uses Ray’s target-specific reach and cannot fall back to a chase',()=>{
    const {m,p,u,step}=duel('ray',{distance:12.51});
    const cursor=()=>g.ashRemoteOrder({player:p.id,order:{type:'attack',action:'cursorAttack',target:u.id,p:aim(u)}});
    assert.equal(cursor(),'rejected');
    assert(m.skill(p,0,{x:9,z:0}));step(.35);
    const beast=p.trioState209.summons[0];
    Object.assign(beast,{x:10.55,z:0}); // both probes lie within detection
    u.x=16.51;assert.equal(cursor(),'rejected');
    u.x=16.5;assert.equal(cursor(),'ok');
    beast.anchor.x=10.55;
    step(1.15);
    assert(m.events.some(e=>e.from===p.id&&e.to===u.id&&e.type==='hit'));
});
test('Ray pursues to 12.5 and reaches 16.5 only inside the active sandbeast detection area',()=>{
    for(const solo of [false,true]){
        for(const auto of [false,true]){
            const {m,p,u,row,step,order}=duel('ray',{solo,distance:17.5});
            close(row().attackReachP0,12.5);assert(!row().rayMarkedReachP0);
            order(auto?{type:'attack',target199:u.id,autoAttack199:true,p:aim(u)}:
                {type:'attack',target:u.id,p:aim(u)});
            step(2);
            assert(Math.hypot(p.x-u.x,p.z-u.z)<=12.5);
            assert(m.events.some(e=>e.from===p.id&&e.to===u.id&&e.type==='hit'));
        }
        const {m,p,u,row,step}=duel('ray',{solo,distance:16.5});
        assert(m.skill(p,0,{x:9,z:0}));step(.35);
        close(row().attackReachP0,12.5);close(row().rayMarkedReachP0,16.5);
        u.x=-13;assert(!m.attack(p,u));
        const beast=p.trioState209.summons[0];
        Object.assign(beast,{x:10.55,z:0}); // inside detection, beyond shot range
        u.x=16.51;assert(!m.attack(p,u));
        u.x=16.5;
        beast.x=10.49;assert(!m.attack(p,u));
        beast.x=10.5;beast.anchor.x=10.5;assert(m.attack(p,u));step(1.15);
        assert(m.events.some(e=>e.from===p.id&&e.to===u.id&&e.type==='hit'));
        assert(m.skill(p,0,{x:0,z:0}));assert(!row().rayMarkedReachP0);
    }
    assert(client('Battle/Environment/Battlefield.cs').includes('OperatorTargeting.Spotted(current,me,target)'));
    assert(client('Battle/Touch/MobileAttacks.cs').includes('AttackReach(me,u)'));
});
