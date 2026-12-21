'use strict';
const assert=require('node:assert/strict');

// Only 2.5.2's native PC host wraps document navigations. Observe the
// browser's real fullscreen state on the persistent outer document.
async function view(page,base) {
  const node=await page.waitForSelector('iframe#game252',{state:'visible'});
  const frame=await node.contentFrame();
  assert(frame,'Missing match frame');
  assert.equal(frame.parentFrame(),page.mainFrame());
  assert.equal(new URL(frame.url()).origin,base);
  return frame;
}
async function start(page,record){
  await page.evaluate(()=>{
    if(document.fullscreenElement)throw Error('Unexpected automatic fullscreen');
    window.__nativeFullscreenEvents252=[];
    document.addEventListener('fullscreenchange',()=>{
      window.__nativeFullscreenEvents252.push(!!document.fullscreenElement);
    });
  });
  await page.keyboard.press('Alt+Enter');
  await page.waitForFunction(()=>window.__nativeFullscreenEvents252.length>0,null,{timeout:10000});
  await check(page,record,'roster');
}
async function check(page,record,stage){
  const state=await page.evaluate(()=>({
    active:document.fullscreenElement===document.documentElement,
    events:window.__nativeFullscreenEvents252
  }));
  assert(state.active,stage+' unexpectedly left fullscreen');
  assert.deepEqual(state.events,[true],stage);
  record.stages.push(stage);
  record.events=state.events;
}
module.exports={view,start,check};
