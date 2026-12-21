'use strict';
// FX251-06. DRAFT149S owns selection speech. HERO_AUDIO194 owns a separate
// mixer for combat. Its "voices" collection also contains ordinary effects:
// never mute that mixer, the WebAudio destination or the boss buses.
const assert=require('node:assert/strict');
const begin='// Use the existing mute, actor visibility, subscription, cancellation and';
const end='})();\n/* OP250_CLIENT_INSTALL_END */';
const silent='/* FX251_NO_COMBAT_LINES */'+'\n'+
  '// Keep mixer ownership to suppress legacy demo cast sounds. The four\n'+
  '// operators play attacks, skills and impacts through sample250 only.\n'+
  'for(const key of Object.keys(specs))window.__HERO_AUDIO194.register({hero:key,clips:{}});\n\n';
function patch(raw){
  const a=raw.indexOf(begin),b=raw.indexOf(end,a);
  assert(a>0&&a===raw.lastIndexOf(begin)&&b>a&&b===raw.lastIndexOf(end),'Unexpected OP250 voice route');
  const block=raw.slice(a,b);
  assert(block.includes('const lines=art.heroes[key].battleVoices;'));
  assert(block.includes("a.request('voice'+line,e,")&&block.includes("tag:'voice250:'"));
  const out=raw.slice(0,a)+silent+raw.slice(b);
  assert(!out.includes('.battleVoices')&&!out.includes('voice250:'));
  assert(out.includes('async function selectionVoice149v(')&&out.includes('function sample250('));
  return out;
}
module.exports={patch};
