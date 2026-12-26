'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* LOCAL_THEME199_BEGIN */',END='/* LOCAL_THEME199_END */';
const original="if(location.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&['prts','industrial','champion'].includes(value))fetch('/api/ui-theme',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({theme:value})}).catch(()=>{});";
const replacement='window.__LOCAL_THEME199?.sync(value);';
function install(){
 'use strict';
 let host=null,serial=0,lastResult='local-only';
 const endpoint=()=>window.__LOBBY_ENDPOINT199?.()||'',eligible=()=>location.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&!endpoint();
 async function nativeHost(){if(!host)host=fetch('/api/status',{cache:'no-store'}).then(async r=>{if(!r.ok)return false;const s=await r.json();return s.publicMode===false&&typeof s.build==='string'&&/^ark-moba-release-\d+$/.test(s.build);}).catch(()=>false);return host;}
 async function sync(theme){const ticket=++serial;if(!['prts','industrial','champion'].includes(theme)||!eligible()){lastResult='local-only';return false;}
  if(!await nativeHost()||ticket!==serial||!eligible()){lastResult='local-only';return false;}
  try{const r=await fetch('/api/ui-theme',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({theme})});lastResult=r.ok?'native-saved':'native-save-failed';return r.ok;}catch{lastResult='native-save-failed';return false;}
 }
 window.__LOCAL_THEME199=Object.freeze({sync,state:()=>({result:lastResult,localPreferencesAlwaysApplied:true})});
}
const block=()=> '\n'+BEGIN+'\n('+install.toString()+')();\n'+END+'\n';
function one(s,a,b){const i=s.indexOf(a);assert(i>=0&&s.indexOf(a,i+a.length)<0,'Unique local-theme anchor');return s.slice(0,i)+b+s.slice(i+a.length);}
function stripRuntime(s){if(!s.includes(BEGIN))return s;return one(one(s,block(),''),replacement,original);}
function patchRuntime(s){if(s.includes(BEGIN)){assert.equal(patchRuntime(stripRuntime(s)),s);return s;}s=one(s,original,replacement);s=one(s,'window.__EXPANSION.ready=true;',block()+'window.__EXPANSION.ready=true;');new vm.Script(s);return s;}
module.exports={BEGIN,END,patchRuntime,stripRuntime,patchCore:s=>s,stripCore:s=>s,install};
