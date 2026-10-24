'use strict';
// Import the two reviewed source changes from PR #1, never its older generated
// runtime, manifest, map extension or embedded combat core.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {sha256,uniqueIndex,linkedRuntime,syntax,commitFiles}=require('./jian186-patch-utils.cjs');
const root=path.resolve(__dirname,'..');
const provenance={url:'https://github.com/dni225588-sketch/arknight-moba/pull/1',
  head:'92d4e16e0d2ec184d53e8b362b96269d12ad9617',
  blockSHA256:'afa26e8b21197203b408f4a6a2e4d97333753bf7d0e387ec9aea0af3e6d2ad38'};
function patch(source){
  const block=fs.readFileSync(path.join(root,'art-source/upstream/pr1-targeting181.js'),'utf8').trimEnd();
  assert.equal(sha256(block),provenance.blockSHA256,'Reviewed upstream block changed');
  const old='e.code==="KeyY"',replacement='e.code===actionKey21("recall")';
  let out=source;
  if(out.includes(old)){
    uniqueIndex(out,old,'Legacy recall key');out=out.replace(old,replacement);
  }else assert(out.includes(replacement),'Recall binding anchor missing');
  const begin='/* TARGETING181_BEGIN:',end='/* TARGETING181_END */';
  if(out.includes(begin)){
    const at=uniqueIndex(out,begin),tail=uniqueIndex(out,end)+end.length;
    assert.equal(out.slice(at,tail),block,'Existing upstream controls differ; review before replacing');
  }else{
    const anchor='/* TRAINING_UI176_END */',at=uniqueIndex(out,anchor)+anchor.length;
    out=out.slice(0,at)+'\n\n'+block+'\n'+out.slice(at);
  }
  return syntax(out,'runtime-with-reviewed-pr1.js');
}
function run(){
  const htmlFile=path.join(root,'game/moba_single.html'),manifestFile=path.join(root,'game/assets-manifest.json');
  const html=fs.readFileSync(htmlFile,'utf8'),old=linkedRuntime(html),source=fs.readFileSync(path.join(root,'game/assets',old),'utf8');
  const next=patch(source),bytes=Buffer.from(next),hash=sha256(bytes),name='runtime-05-'+hash.slice(0,20)+'.js';
  const manifest=JSON.parse(fs.readFileSync(manifestFile,'utf8'));
  if(name!==old)delete manifest[old];
  // Match the existing manifest schema instead of guessing a new asset type.
  const oldEntry=JSON.parse(fs.readFileSync(manifestFile,'utf8'))[old];manifest[name]={...oldEntry,bytes:bytes.length};
  const changes=[[path.join(root,'game/assets',name),bytes],[htmlFile,html.replaceAll(old,name)],
    [manifestFile,JSON.stringify(manifest)]];
  const removals=name===old?[]:[path.join(root,'game/assets',old)];
  commitFiles(changes,removals);
  const report={passed:true,...provenance,runtime:name,runtimeSHA256:hash,bytes:bytes.length,
    sourceChanges:['configured recall key','TARGETING181 minimap, camera and attack controls'],
    mapAndCombatSourcesReplaced:false,idempotent:patch(next)===next};
  fs.mkdirSync(path.join(root,'reports/sanctuary'),{recursive:true});
  fs.writeFileSync(path.join(root,'reports/sanctuary/github-pr1-applied188.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));return report;
}
if(require.main===module)run();
module.exports={patch,run,provenance};
