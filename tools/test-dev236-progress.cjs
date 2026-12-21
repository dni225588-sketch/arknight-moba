'use strict';
// Additional test only. Check that genuine wins are still saved with developer access enabled.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),Module=require('node:module');
let source=fs.readFileSync(path.join(__dirname,'test-duke234-unlock.cjs'),'utf8');
function change(before,after){
 assert.equal(source.split(before).length,2,before);
 source=source.replace(before,()=>after);
}
change("'reports/duke234/unlock-'", "'reports/dev236/earned-'");
change("task:'BOSS-234-12'", "task:'DEV-236-01'");
const first=source.indexOf('  report.edge.locked='),end=source.indexOf('  const endpoint=',first);
assert(first>0&&end>first);
source=source.slice(0,first)+[
"  const toggle=async enabled=>{",
"    await page.locator('#select .settingsToggle21:not(#noticeBtn21)').first().click();",
"    await page.locator('#settings21 [data-tab21=general]').click();",
"    const switcher=page.locator('#bossDevToggle236');",
"    await switcher.click();assert.equal(await switcher.getAttribute('aria-checked'),String(enabled));",
"    await page.locator('#settings21 .st21x').click();",
"  };",
"  await toggle(true);assert.equal(await get(key),null);assert.equal(await get(ther),null);",
"  report.edge.enabled=true;",""].join('\n')+source.slice(end);
change("for(const scenario of ['exit','loss','victory'])","for(const scenario of ['victory'])");
change("await page.waitForFunction(()=>window.__DUKE_TRIAL234.unlocked(),null,{timeout:5000});","await page.waitForFunction(()=>localStorage.getItem('ark-duke234-trial-v1')&&localStorage.getItem('ark-boss-dev-v1')==='1',null,{timeout:10000});");
change("report.edge.reloaded=await showCard(true);","await toggle(false);assert.equal(await page.evaluate(()=>window.__THERESIS_TRIAL.unlocked()),false);report.edge.reloaded=await showCard(true);");
const start=source.indexOf('  // Reopen Edge'),stop=source.indexOf('  assert.deepEqual(report.errors',start);
assert(start>=0&&stop>start);
source=source.slice(0,start)+"  assert.equal((await get(key)).matchId,report.edge.victory.completion.matchId);\n"+source.slice(stop);
change('engines();await httpSuite();await browserSuite();','await browserSuite();');
const suite=new Module(__filename);suite.filename=__filename;suite.paths=module.paths;suite._compile(source,__filename);
