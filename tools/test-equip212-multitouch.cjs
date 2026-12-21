'use strict';
const assert = require('node:assert/strict');

module.exports = async function verifyMultitouch({page,fixture,check,shots,command,equipStatus,viewport,screenshot,report}) {
  const session = await page.context().newCDPSession(page);
  const send = (type,touchPoints) => session.send('Input.dispatchTouchEvent',{type,touchPoints});
  const locate = selector => page.locator(selector);
  const movement = () => page.evaluate(() => {
    const {stick,vector} = window.__PORTRAITS_MOBILE1511.state();
    return {stick,vector};
  });
  async function center(selector) {
    const bounds = await locate(selector).boundingBox();
    assert(bounds,'Missing touch control '+selector);
    return {x:bounds.x+bounds.width/2,y:bounds.y+bounds.height/2};
  }
  const initial = {...await center('#mobileStick149o'),id:5};
  const left = {...initial,x:initial.x+24,y:initial.y-8};
  await send('touchStart',[initial]);
  await send('touchMove',[left]);
  const held = await movement();
  assert(held.stick != null && Math.hypot(held.vector.x,held.vector.y)>.1);
  await page.evaluate(() => {
    window.equipDualEvents=[];
    for(const type of ['pointerdown','pointerup','pointercancel']) {
      window.addEventListener(type,e => window.equipDualEvents.push({type,id:e.pointerId,primary:e.isPrimary,target:e.target?.closest?.('button,canvas')?.id||e.target?.id}),true);
    }
  });
  async function rightTap(point) {
    assert(point.x>=0 && point.y>=0 && point.x<viewport.width && point.y<viewport.height);
    const right = {...point,id:13};
    await send('touchStart',[left,right]);
    // Chromium releases the listed contact while the first finger stays down.
    await send('touchEnd',[right]);
    assert.deepEqual(await movement(),held);
  }
  const tap = async selector => rightTap(await center(selector));
  const target = id => page.evaluate(id => window.__SKADI210_CLIENT.screenPoint(id),id);
  async function use(id) {
    const selector = '#dockActiveEquipment194 [data-item="'+id+'"]';
    if(!await locate(selector).isVisible()) {
      await tap('#equipmentMore212');
      assert((await equipStatus()).expanded,'Secondary finger failed to open the inventory');
    }
    await tap(selector);
  }

  await use('arena_3146');
  assert.equal((await equipStatus()).pending?.kind,'gunblade');
  const cancelHit = await locate('#equipmentCancel212').evaluate(b => {
    const rect=b.getBoundingClientRect();
    return {rect:rect.toJSON(),hit:document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)?.id};
  });
  assert.equal(cancelHit.hit,'equipmentCancel212');
  await screenshot('held-stick-cancel');
  await tap('#equipmentCancel212');
  assert.equal((await equipStatus()).pending,null);
  assert.equal((await shots()).length,0);
  check('Continuous joystick and secondary-finger cancellation',{held,cancelHit});

  await use('arena_3146');
  await rightTap(await target(fixture.enemy));
  const hit=await command(0,1);
  assert.equal(hit.target,fixture.enemy);
  assert.equal((await equipStatus()).pending,null);
  check('Continuous joystick and secondary-finger hostile targeting',hit);

  await use('arena_3109');
  assert.equal((await equipStatus()).pending?.kind,'vow');
  await rightTap(await target(fixture.ally));
  const ally=await command(1,3);
  assert.equal(ally.target,fixture.ally);
  assert.equal(await page.evaluate(()=>eqFixture.p.shop160.partner),fixture.ally);
  check('Continuous joystick and secondary-finger ally selection',ally);

  await use('arena_2065');
  check('Continuous joystick and secondary-finger instant activation',await command(2,4));
  await send('touchEnd',[left]);
  const released=await movement();
  assert.deepEqual(released,{stick:null,vector:{x:0,y:0}});
  const events=await page.evaluate(()=>window.equipDualEvents);
  assert(events.some(e=>e.type==='pointerup'&&!e.primary),'No secondary touch was observed');
  check('Joystick releases cleanly after item activations',{released,events});
  assert.deepEqual(report.errors,[]);
  assert.deepEqual(report.assetFailures,[]);
};
