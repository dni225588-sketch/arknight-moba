// Included by fx.cjs after the standard Theresis menu/learn fixture. Shield is
// self-targeted and has no launch cue. Test its E recast sound after a real kill.
async function run(){
 await enter();
 if(mobile)await tap(page.locator('#mobileSkill1'));else await page.keyboard.press('e');
 await wait(()=>test250.lan.me.theresis?.shield?.value>0);
 await page.waitForTimeout(540);
 report.active=await page.evaluate(()=>({shield:test250.lan.me.theresis.shield,hp:test250.p.maxHp,fx:__THERESIS_CLIENT.state()}));
 assert(report.active.fx.effects>=1);assert(Math.abs(report.active.shield.value-report.active.hp*.5)<1);
 await shot('shield');
 report.hurt=await page.evaluate(()=>{
   const {p,q,m,sync,focus}=test250;
   const hp=p.hp; m.damage(q,p,100,false,false,0);sync();
   const after=p.hp;return {hp,after,value:test250.lan.me.theresis.shield.value};
 });
 assert(report.hurt.value<report.active.shield.value&&report.hurt.value>0);assert.equal(report.hurt.hp,report.hurt.after);
 await shot('shield-hit');
 await page.evaluate(()=>{
  const {p,q,m,sync}=test250;
  const foe=m.players.find(u=>u!==q&&u.team!==p.team&&u.alive&&!['surtr','ascln','skadi','crownslayer','mudrock','hellagur','duke234'].includes(u.hero));
  if(!foe)throw Error('no eligible additional target');
  Object.assign(foe,{hp:1,x:p.x-3,z:p.z});
  m.damage(p,foe,9999,false,true,1);sync();
 });
 await wait(()=>test250.log.some(e=>e.type==='theresisE'&&e.phase==='recastReady'));
 await page.waitForTimeout(200);
 await arm({type:'theresisE',phase:'orbLaunch',delay:.08});
 report.recast=await page.evaluate(()=>{
   const {p,q,m,sync}=test250;
   window.fxAudio250.length=0;
   const hp=q.hp;const ok=m.theresisSkill(p,1,{x:q.x,z:q.z});sync();return {hp,id:q.id,ok};
 });
 assert(report.recast.ok);
 await shotHeld('orb');
 await wait(()=>test250.log.some(e=>e.type==='theresisE'&&e.phase==='orbHit'));
 await shot('orb-hit');
 await page.waitForTimeout(450);
 report.impact=await page.evaluate(()=>({hp:test250.q.hp,events:test250.log.filter(e=>e.type==='theresisE'),audio:__THERESIS_AUDIO.status(),cues:fxAudio250.map(({buffer,...a})=>a)}));
 assert(report.impact.hp<report.recast.hp);
 for(const k of ['orbLaunch','orbHit'])assert(report.impact.audio.played.some(e=>e.key===k),k);
 await audioReview();
 assert(report.audio.rms>.0001&&!report.audio.clipped);
 await wait(()=>!test250.lan.me.theresis.shield?.value&&!__THERESIS_CLIENT.state().effects);
 report.end=await page.evaluate(()=>__THERESIS_CLIENT.state());await shot('expiry');
 assert(!report.end.effects&&!report.end.effectMeshes);assert.deepEqual(report.errors,[]);report.passed=true;
}
