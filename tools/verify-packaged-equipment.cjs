'use strict';
const assert = require('node:assert/strict');

// Start at the fountain in an ordinary, already-loaded battle on either native host.
async function verifyEquipmentPurchase(page, mobile, keyboard = page.keyboard) {
  const id = 'arena_2003';
  const shop = page.locator('#shop');
  const activate = control => mobile ? control.tap() : control.click();
  const bar = page.locator('#dockActiveEquipment194');
  const slot = bar.locator('button[data-item="'+id+'"]').first();
  const quantity = () => page.evaluate(key => {
    const p = window.__EXPANSION.inspect().lan.snapshot.units.find(u=>u.id==='local23');
    return p.items.filter(item=>item===key).length;
  }, id);
  const before = await quantity();
  if (mobile) await activate(page.locator('#mobileShop149o'));
  else {await page.evaluate(()=>document.activeElement?.blur());await keyboard.press('b');}
  await shop.locator('[data-category="消耗"]').waitFor({state:'visible'});
  await activate(shop.locator('[data-category="消耗"]'));
  await activate(shop.locator('.storeGrid [data-item="'+id+'"]').first());
  await activate(shop.locator('#storePurchase'));
  await page.waitForFunction(({id,before})=>window.__EXPANSION.inspect().lan.snapshot.units.find(u=>u.id==='local23').items.filter(v=>v===id).length===before+1,{id,before});
  if (await shop.isVisible()) await activate(shop.locator('[data-close]'));
  // The battle HUD remounts after the shop closes. On touch, the picker only
  // exists as an actionable button when there is more than one active item.
  await bar.waitFor({state:'visible'});
  await slot.waitFor({state:'attached'});
  if (mobile && !await slot.isVisible() && await bar.locator('#equipmentMore212').isVisible()) {
    await activate(bar.locator('#equipmentMore212'));
  }
  await slot.waitFor({state:'visible'});
  const label = await slot.getAttribute('aria-label');
  assert(label.includes('活玫瑰'),label);
  const previousEvent = await page.evaluate(()=>Math.max(0,...window.__EXPANSION.inspect().lan.snapshot.events.map(e=>e.id)));
  await activate(slot);
  const event = await page.waitForFunction(({id,before,previousEvent})=>{
    const snapshot=window.__EXPANSION.inspect().lan.snapshot;
    const player=snapshot.units.find(u=>u.id==='local23');
    if(player.items.filter(v=>v===id).length!==before)return false;
    return snapshot.events.find(e=>e.id>previousEvent && e.type==='equipment160' && e.from===player.id && e.kind==='potion') || false;
  },{id,before,previousEvent});
  const {kind,id:eventId} = await event.jsonValue();
  return {item:id,label,inventoryBefore:before,inventoryAfterPurchase:before+1,inventoryAfterUse:await quantity(),input:mobile?'tap':'click',effect:kind,eventId};
}
module.exports = {verifyEquipmentPurchase};
