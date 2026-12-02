'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8');
const anchors = {REGISTER:'const MAP_CATALOG17=', CLIENT:'window.__EXPANSION.ready=true;scoreInit();'};

function stripRuntime(text) {
  for (const name of Object.keys(anchors)) {
    const start='\n/* SKADI210_'+name+'_BEGIN */\n', end='\n/* SKADI210_'+name+'_END */\n';
    const left=text.indexOf(start), right=text.indexOf(end);
    if(left<0 && right<0) continue;
    assert(left>=0 && right>left && left===text.lastIndexOf(start) && right===text.lastIndexOf(end),'Skadi patch boundary '+name);
    text=text.slice(0,left)+text.slice(right+end.length);
  }
  return text;
}
function patchRuntime(text,config) {
  const spec=config?.heroes?.skadi;
  assert(spec?.base && spec.skills?.length===3 && spec.talents?.length,'Pass the authored Skadi battle configuration');
  const clean=stripRuntime(text);
  const code={
    REGISTER:'const SKADI210_SPEC='+JSON.stringify(spec)+';\n'+read('client-register.js'),
    CLIENT:'(function installSkadi210(){\n'+['client-ui.js','client-fx.js','client-audio.js'].map(read).join('\n')+'\n})();'
  };
  let result=clean;
  for(const [name,needle] of Object.entries(anchors)) {
    const i=result.indexOf(needle);
    assert(i>=0 && i===result.lastIndexOf(needle),'Skadi runtime anchor '+name);
    result=result.slice(0,i)+'\n/* SKADI210_'+name+'_BEGIN */\n'+code[name]+'\n/* SKADI210_'+name+'_END */\n'+result.slice(i);
  }
  new vm.Script(result);
  assert.equal(stripRuntime(result),clean);
  return result;
}
module.exports={patchRuntime,stripRuntime};
