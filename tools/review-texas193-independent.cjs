'use strict';
// Independent installed-byte review. No adapters or product writes.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),U=require('./jian186-patch-utils.cjs'),A=require('./add-theresis.cjs');
const root=path.resolve(__dirname,'..'),arg=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.slice(n.length+3),game=path.resolve(arg('game')||path.join(root,'game')),out=path.resolve(arg('out')||path.join(root,'reports/texas193-independent-review.json'));
const runtime=U.linkedRuntime(fs.readFileSync(path.join(game,'moba_single.html'),'utf8')),files=['lan-core.cjs','lan-config.json','assets/'+runtime],hashes=()=>Object.fromEntries(files.map(f=>[f,U.sha256(fs.readFileSync(path.join(game,f)))])),before=hashes(),rawCore=fs.readFileSync(path.join(game,files[0]),'utf8'),rawRuntime=fs.readFileSync(path.join(game,files[2]),'utf8'),cfg=JSON.parse(fs.readFileSync(path.join(game,files[1]),'utf8'));
const report={passed:false,installedOnly:true,game,runtime,before,checks:[]},near=(a,b,e=1e-6)=>assert(Math.abs(a-b)<e,`${a} != ${b}`);
function engine(text,client){const math=Object.create(Math);math.random=()=>.999999;const c={module:{exports:{}},console,require,Math:math};if(client){const r=A.browserCoreRange(text);text=text.slice(r.bodyStart,r.bodyEnd);}vm.runInNewContext(text+';globalThis.api=module.exports',c,{timeout:20000});return c.api;}
function make(Core){const c=structuredClone(cfg);delete c.theresisTrial;c.heroes.chen.base={...c.heroes.chen.base,hp:100000,hpPer:0};const m=new Core.Match(c,[{id:'p',hero:'texas2',team:'A'},{id:'q',hero:'chen',team:'E'}],{fillAI:false});m.t=20;m.wave=1e8;m.ai=()=>{};m.nav=new Core.Navigator([],84);m.visible=()=>true;const[p,q]=m.players;for(const u of[p,q]){u.x=u===p?0:8;u.z=0;u.level=18;u.skillLv=[5,5,3];u.skillCd=[0,0,0];u.items=[];u.buffs={};m.stats(u);u.hp=u.maxHp;u.mp=u.maxMp;u.target=u.path=u.dest=null;u.input={x:0,z:0};u.cd=999;}q.hp=q.maxHp;m.units=[p,q];return{m,p,q};}
function step(m,seconds){for(let t=0;t<seconds-1e-8;t+=.01)m.tick(Math.min(.01,seconds-t));}
const events=(m,phase)=>m.events.filter(e=>e.type==='texas193'&&e.phase===phase);
function check(engine,name,fn){try{const evidence=fn();report.checks.push({engine,name,passed:true,evidence});console.log('PASS '+engine+' '+name);}catch(e){report.checks.push({engine,name,passed:false,error:e.stack,evidence:e.evidence});console.log('FAIL '+engine+' '+name+': '+e.message);}}
function expect(value,message,evidence){if(!value){const error=Error(message);error.evidence=evidence;throw error;}}
for(const[label,Core]of[['server',engine(rawCore,false)],['CORE23',engine(rawRuntime,true)]]){
  for(const slot of[0,1,2])check(label,'Native magic-only item shield permits '+['Q silence','E MR debuff','R stun'][slot],()=>{
    const{m,p,q}=make(Core);q.x=slot===2?14:9;const shield=m.itemShield160(q,q,5000,20,true),old=q.shop160.magicShield.n,hp=q.hp;
    assert(m.intent(p.id,{type:'skill',i:slot,p:slot===2?{x:10,z:0}:{x:q.x,z:q.z}}));if(slot===0)step(m,.23);
    const phase=['qSlash','eHit','rImpact'][slot],ev=events(m,phase).at(-1),evidence={oldMagicShield:old,remainingMagicShield:q.shop160.magicShield.n,hpBefore:hp,hp:q.hp,silence:q.silence23||0,mrSources:q.texasMr193||null,stun:q.stun||0,event:ev};
    expect(q.shop160.magicShield.n<old,'Fixture must really absorb magic damage',evidence);near(q.hp,hp);
    expect(ev.hitTargets.includes(q.id),'A real absorbed spell hit must remain a landed hit',evidence);
    expect(slot===0?q.silence23>0:slot===1?!!q.texasMr193?.[p.id]:q.stun>0,'Pure damage shield incorrectly blocks skill control/debuff',evidence);return evidence;
  });
  check(label,'R 600 pre-mitigation cap also counts damage absorbed by native magic shield',()=>{
    const{m,p,q}=make(Core);q.x=14;p.ap=9000;assert(m.intent(p.id,{type:'skill',i:2,p:{x:10,z:0}}));m.itemShield160(q,q,10000,20,true);const old=q.shop160.magicShield.n;step(m,5.02);const actual=old-q.shop160.magicShield.n,rows=events(m,'rRainTick'),evidence={absorbed:actual,ticks:rows.length,remaining:q.shop160.magicShield.n,rainEvents:rows};
    assert.equal(rows.length,5);expect(actual>0,'Fixture must receive real rain shield damage',evidence);expect(actual<=600+1e-6,'Rain exceeded the per-target 600 raw cap through magic shield',evidence);return evidence;
  });
  check(label,'Native item extra hits consume only one passive stack per actual attack',()=>{
    const{m,p,q}=make(Core);q.x=5;p.items=['arena_3124','arena_3115','arena_3074'];m.stats(p);p.mp=p.maxMp;
    assert(m.intent(p.id,{type:'skill',i:0,p:{x:10,z:0}}));step(m,.23);p.skillCd[0]=0;assert(m.intent(p.id,{type:'skill',i:0,p:{x:10,z:0}}));step(m,.23);assert.equal(p.texas193.stacks,2);
    const old=events(m,'passiveHit').length;p.cd=0;assert(m.attack(p,q));step(m,.8);assert.equal(p.texas193.stacks,1);assert.equal(events(m,'passiveHit').length-old,1);return{stacks:p.texas193.stacks,hits:events(m,'passiveHit').length-old,items:p.items};
  });
  check(label,'Ordinary shield absorbed Q hit correctly silences without HP loss',()=>{
    const{m,p,q}=make(Core);q.x=9;m.shield23(q,q,5000,20);const old=q.shield,hp=q.hp;assert(m.intent(p.id,{type:'skill',i:0,p:q}));step(m,.23);near(q.hp,hp);assert(q.shield<old);assert(q.silence23>0);return{shieldBefore:old,shield:q.shield,hp:q.hp,silence:q.silence23};
  });
  check(label,'Genuine sixth Guinsoo attack adds on-hit item damage without double passive consumption',()=>{
    const{m,p,q}=make(Core);q.x=5;p.items=['arena_3124','arena_3115'];m.stats(p);p.mp=p.maxMp;
    let attacks=0;for(let n=0;n<5;n++){p.cd=0;assert(m.attack(p,q));step(m,1);attacks++;}
    assert(m.intent(p.id,{type:'skill',i:0,p:{x:10,z:0}}));step(m,.23);p.skillCd[0]=0;assert(m.intent(p.id,{type:'skill',i:0,p:{x:10,z:0}}));step(m,.23);assert.equal(p.texas193.stacks,2);
    const old=events(m,'passiveHit').length,seq=m.eventSeq;p.cd=0;assert(m.attack(p,q));step(m,1);attacks++;
    assert.equal(p.texas193.stacks,1);assert.equal(events(m,'passiveHit').length-old,1);
    const proc=m.events.filter(e=>e.id>seq&&e.type==='hit'&&e.from===p.id&&e.to===q.id&&e.slot===3);
    expect(proc.length>=2,'Actual fully stacked Guinsoo fixture must produce extra item hits',{attacks,proc,shop:p.shop160});return{attacks,stacks:p.texas193.stacks,passiveEvents:events(m,'passiveHit').length-old,itemHits:proc.length};
  });
  check(label,'All three skill paths exclude an actual enemy tower',()=>{
    const{m,p,q}=make(Core);const tower={id:'native-structure-target',kind:'tower',team:'E',alive:true,x:4,z:0,hp:10000,maxHp:10000,armor:0,mr:0,buffs:{},items:[],cd:999};m.units.push(tower);
    for(const slot of[0,1,2]){p.skillCd=[0,0,0];p.mp=p.maxMp;assert(m.intent(p.id,{type:'skill',i:slot,p:{x:8,z:0}}));step(m,.23);assert.equal(tower.hp,10000);}return{towerHP:tower.hp};
  });
  check(label,'E reward is one-time per initial cast and cleared on actual death tick',()=>{
    const{m,p,q}=make(Core);assert(m.intent(p.id,{type:'skill',i:1,p:q}));m.damage(p,q,1e6,false,true,null,true);assert(p.texas193.eRecastAvailable);p.hp=1;q.alive=true;q.hp=q.maxHp;q.x=p.x+1;q.team='E';m.damage(q,p,1e6,false,true,null,true);assert(!p.alive);step(m,.01);assert(!p.texas193.eRecastAvailable);assert.equal(p.texas193.eRecastUntil,0);assert.equal(p.texas193.stacks,0);return{alive:p.alive,recast:p.texas193.eRecastAvailable,stacks:p.texas193.stacks};
  });
  check(label,'Real spellshield correctly blocks damage and debuff, unlike a magic damage shield',()=>{
    for(const slot of[0,1,2]){const{m,p,q}=make(Core);q.x=slot===2?14:9;q.items=['arena_3102'];m.stats(q);q.hp=q.maxHp;const hp=q.hp;assert(m.intent(p.id,{type:'skill',i:slot,p:slot===2?{x:10,z:0}:q}));if(slot===0)step(m,.23);near(q.hp,hp);assert(!q.silence23&&!q.stun&&!q.texasMr193?.[p.id]);assert(!events(m,['qSlash','eHit','rImpact'][slot]).at(-1).hitTargets.includes(q.id));}return{slots:3,spellshieldItem:'arena_3102'};
  });
}
report.after=hashes();report.sourceUnchanged=JSON.stringify(before)===JSON.stringify(report.after);report.passed=report.sourceUnchanged&&report.checks.every(c=>c.passed);fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:report.passed,checks:report.checks.length,failed:report.checks.filter(c=>!c.passed).length,out}));if(!report.passed)process.exitCode=1;
