'use strict';
// Preload for pure legacy installer proofs only. No fs reads or inputs passed
// into Match/CORE23 are replaced. All original gameplay assertions still run.
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');if(!process.argv.some(a=>a.startsWith('--root=')))process.argv.push('--root='+root);
require('./ai198-test-compat.cjs');
const L=require('./client199-proof-layers.cjs'),file=require.resolve('./viviana196-test-compat.cjs'),T=require(file),evidence=T.evidence;
const H=require('../art-source/feedback199/heroes.cjs'),configAuthors=['ew195','logos195'].map(role=>{const filename=require.resolve('../art-source/'+role+'/patch.js');return{role,filename,original:require(filename)};});
function core(source,operation){return L.core(source,s=>T.core(s,operation));}
function runtime(source,operation){return L.runtime(source,s=>T.runtime(s,operation));}
function install(options){const restore=T.install(options),bfile=require.resolve('./bounty1953-test-compat.cjs'),B=require(bfile),pfile=require.resolve('../art-source/bounty1953/patch.js'),P=require(pfile);require.cache[bfile].exports={...B,core:(s,fn)=>core(s,x=>B.core(x,fn)),runtime:(s,fn)=>runtime(s,x=>B.runtime(x,fn))};require.cache[pfile].exports={...P,patchCore:s=>core(s,P.patchCore),patchRuntime:s=>runtime(s,P.patchRuntime)};
 const saved=configAuthors.map(({role,filename,original})=>{const previous=require(filename);require.cache[filename].exports={...previous,patchConfig(s,...args){const out=original.patchConfig(s,...args);if(s!==options?.configSource||!s.includes('ark-moba-release-199'))return out;const rebuilt=H.patchConfig(out);assert.equal(rebuilt,s,'Only the exact declared 199 hero metadata and final LF may follow a legacy config installer');evidence.push({scope:'pure-config-installer-proof-199',role,exactDeclared199Reapply:true});return rebuilt;}};return{filename,previous};});
 return()=>{for(const{filename,previous}of saved)require.cache[filename].exports=previous;require.cache[bfile].exports=B;require.cache[pfile].exports=P;restore();};}
require.cache[file].exports={...T,core,runtime,install,evidence};
// PR8's exact-owner probes predate the explicitly authored 199 windup override.
// Peeling/reapplying the complete exact 199 module is restricted to these pure
// patch APIs. Unpatch APIs intentionally return the old negative-case reference.
const pr8file=require.resolve('../art-source/upstream/pr8/core-adapter.js'),P=require(pr8file);
require.cache[pr8file].exports={...P,patchCore:s=>L.core(s,P.patchCore),patchRuntime:s=>L.runtime(s,P.patchRuntime),unpatchCore:s=>P.unpatchCore(L.peel199Core(s).bare),unpatchRuntime:s=>P.unpatchRuntime(L.peel199Runtime(s).bare)};
const clientFile=require.resolve('../art-source/upstream/pr8/patch-client.cjs'),client=require(clientFile);
require.cache[clientFile].exports={...client,patchRuntime:s=>L.runtime(s,client.patchRuntime)};
for(const relative of ['../art-source/jian193/logic-fixes.js','../art-source/jian193/visuals.js','../art-source/combat194/patch.js','../art-source/controls194/patch.js','../art-source/minions194/patch.js']){
 const filename=require.resolve(relative),original=require(filename),next={...original};
 for(const name of ['patchCore','transformCore'])if(typeof original[name]==='function')next[name]=s=>L.core(s,original[name]);
 for(const name of ['patchRuntime','transformRuntime'])if(typeof original[name]==='function')next[name]=s=>L.runtime(s,original[name]);
 require.cache[filename].exports=next;
}
module.exports={core,runtime,install,evidence};
