'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const A=require('./trio209-state.cjs'),B=require('./trio209-product.cjs'),W=require('./workflow.cjs');
process.chdir(B.root);
const state=B.read(B.stateFile),prev=state.candidate?.game===A.game?state.candidate:state.localPreviewHistory.findLast(c=>c.game===A.game);
assert(prev && prev.source===A.source && prev.inventory===A.inventory);
const ctx=W.context(B.root,prev),base=ctx.meta;W.verifyGame(path.resolve(A.game),ctx,{full:true});
const filename='moba_single.html',css='art-source/trio209-layout/roster.css',original=fs.readFileSync(path.join(A.game,filename),'utf8');
const style=fs.readFileSync(css,'utf8');assert.equal(original.split('</body>').length,2);assert(!original.includes('trio209-roster-layout'));
const fragment='<style id="trio209-roster-layout">\n'+style+'\n</style>\n',html=original.replace('</body>',fragment+'</body>');
assert.equal(html.replace(fragment,''),original);
const files={...ctx.inventory.files,[filename]:{bytes:Buffer.byteLength(html),sha256:W.sha(html)}};
const id='TRIO-209-b2',json=x=>JSON.stringify(x,null,2)+'\n';
function write(file,bytes){if(fs.existsSync(file))assert(fs.readFileSync(file).equals(Buffer.from(bytes)),file);else fs.writeFileSync(file,bytes,{flag:'wx'});}
fs.mkdirSync(path.join(B.game,'assets'),{recursive:true});
for(const f of Object.keys(files)){const dest=path.join(B.game,f);if(f===filename)write(dest,html);else if(!fs.existsSync(dest))fs.linkSync(path.join(A.game,f),dest);}
const inv=json({...ctx.inventory,previewId:id,files});
const dir=B.reports;fs.mkdirSync(dir,{recursive:true});const hashes={...base.sourceBuildInputs};for(const f of [css,'tools/build-trio209-b2.cjs','tools/trio209-product.cjs'])hashes[f]=W.fileHash(f);
const meta={...base,game:B.game,previewId:id,createdAt:fs.existsSync(B.source)?B.read(B.source).createdAt:new Date().toISOString(),fileInventorySHA256:W.sha(inv),roots:{...base.roots,[filename]:files[filename]},sourceBuildInputs:hashes,layers:[...base.layers,{name:css,sha256:hashes[css]}],priorCandidate:{source:A.source,sourceSHA256:prev.sourceSHA256,inventory:A.inventory,inventorySHA256:prev.inventorySHA256,fingerprint:ctx.fp}};
write(B.inventory,inv);write(B.source,json(meta));
const c={...prev,game:B.game,source:B.source,sourceSHA256:W.fileHash(B.source),inventory:B.inventory,inventorySHA256:W.fileHash(B.inventory),acceptance:B.acceptance,fingerprint:W.fingerprint(meta)};
const target=W.context(B.root,c);W.verifyGame(path.resolve(B.game),target,{full:true});
const changes=Object.keys(files).filter(f=>files[f].sha256!==ctx.inventory.files[f].sha256);assert.deepEqual(changes,[filename]);
write(dir+'/html-equivalence.json',json({passed:true,runtimeSHA256:target.fp.runtimeSHA256,sourceFingerprint:ctx.fp,fingerprint:target.fp,changed:changes,unchangedFiles:Object.keys(files).length-1,layout:css,layoutSHA256:hashes[css]}));
if(state.candidate.source!==B.source){
  const receipt=B.read(prev.acceptance);write(B.acceptance,json({...receipt,fingerprint:c.fingerprint,status:'draft'}));
  state.localPreviewHistory.push(prev);state.candidate=c;state.task.stage='building_preview';state.task.summary+=' 两个桌面主题的编成网格恢复内容行高。';
  state.updatedAt=new Date().toISOString();B.save(B.stateFile,state);
}
console.log(JSON.stringify({game:B.game,source:B.source,inventorySHA256:c.inventorySHA256,changes}));
