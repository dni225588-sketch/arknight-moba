'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

module.exports = async function exerciseTouch({page, out, root, sha, runtime, served, fixture, errors, failed}) {
  const screenshots = [];
  const tap = i => page.locator('#mobileSkill' + i).tap({timeout:10000});
  const step = t => page.evaluate(t => window.skadiFixture.step(t), t);
  const wait = (action, count = 1) => page.waitForFunction(
    ({action,count}) => window.skadiFixture.trace.filter(e => e.action === action).length >= count,
    {action,count}, {timeout:12000});
  async function capture(name) {
    const file = path.join(out, name+'.png');
    const bytes = await page.screenshot({path:file});
    screenshots.push({file:path.relative(root,file),sha256:sha(bytes)});
  }
  await page.evaluate(() => {
    window.__PRESENTATION.test.freeze(true);
    const f = window.skadiFixture;
    for (const u of f.m.players) if(u!==f.p && u!==f.ally && u!==f.enemy) {u.x=64;u.z=64;}
    f.ally.hp = .7 * f.ally.maxHp;
    f.sync();
  });
  await tap(0); await step(.05); await wait('qStart');
  await capture('touch-q');
  const ranks = await page.evaluate(() => window.skadiFixture.p.skillLv.slice());
  const hits=[];
  for(let i=1; i<=3; i++){
    await page.evaluate(() => {
      const f=window.skadiFixture;
      Object.assign(f.enemy,{alive:true,hp:f.enemy.maxHp,x:f.p.x+2,z:f.p.z});
      f.p.target=f.p.dest=null;f.sync();
    });
    if(i===1){
      const cdp=await page.context().newCDPSession(page);
      const box=await page.locator('#mobileSkill1').boundingBox();
      const point={x:box.x+box.width/2,y:box.y+box.height/2,id:1,radiusX:5,radiusY:5};
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
      await page.waitForFunction(()=>window.__MOBILE_CONTROLS188.state().owners.some(b=>b.id==='mobileSkill1'));
      await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
      await capture('touch-e-aim');
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await cdp.detach();
    } else await tap(1);
    await step(.025); await wait('eSlash',i);
    const stage=await page.evaluate(() => window.skadiFixture.trace.filter(e=>e.action==='eHit').at(-1)?.stage);
    assert.equal(stage,i);hits.push(stage);
    if(i===1) await capture('touch-e');
    await step(.35);
  }
  await page.evaluate(() => {
    const f=window.skadiFixture;
    f.p.target=f.p.dest=null;
    Object.assign(f.ally,{x:f.p.x+3,z:f.p.z+3,hp:f.ally.maxHp});
    f.sync();
  });
  await tap(2); await step(.05); await wait('rStart');
  const channel=await page.evaluate(() => {
    const f=window.skadiFixture;
    return {id:f.read().state?.targetId,buffs:f.read().auras};
  });
  assert.equal(channel.id,fixture.ally);assert.equal(channel.buffs.filter(k=>k.startsWith('shield/')).length,2);
  await capture('touch-r');
  await page.evaluate(() => {window.skadiFixture.ally.x+=1;});
  await step(2.4);await wait('rEnd');
  const finish=await page.evaluate(() => {
    const f=window.skadiFixture;
    return {distance:Math.hypot(f.p.x-f.ally.x,f.p.z-f.ally.z),auras:f.read().auras,events:f.trace.map(e=>e.action).filter(Boolean)};
  });
  assert(finish.distance<.15);assert(!finish.auras.some(k=>k.startsWith('shield/')));
  const audio=await page.evaluate(()=>window.__HERO_AUDIO194.status('skadi'));
  assert(audio.played.length>0);assert.deepEqual(audio.errors,[]);assert.deepEqual(failed,[]);assert.deepEqual(errors,[]);
  const report={passed:true,runtime,runtimeSHA256:served,device:'mobile-simulated',renderer:'software',viewport:page.viewportSize(),
    input:'Touch events on the live Q/E/R buttons; deterministic combat fixture after normal training entry.',ranks,hits,channel,finish,screenshots,audio:{played:audio.played,loaded:audio.loaded}};
  fs.writeFileSync(path.join(out,'touch.json'),JSON.stringify(report,null,2)+'\n');
  console.log('Skadi touch PASS');
};
