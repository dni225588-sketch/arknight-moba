'use strict';
// Local preview freeze only. This does not approve or build a release package.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('./workflow.cjs'),R=require('./repository.cjs');
const root=path.resolve(__dirname,'..'),DEV='docs/releases/HEX-007-dev-source.json',DEVINV='docs/releases/HEX-007-dev-files.json',GAME='.local/hex207/game-b1',SOURCE='docs/releases/HEX-007-b1-source.json',INV='docs/releases/HEX-007-b1-files.json',VALIDATION='reports/hex007/final-validation.json';
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p))),hash=p=>W.fileHash(path.join(root,p));
function names(dir,prefix=''){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{const p=path.join(dir,e.name);assert(!fs.lstatSync(p).isSymbolicLink(),'No links in candidate');return e.isDirectory()?names(p,prefix+e.name+'/'):[prefix+e.name];}).sort();}
function freeze(){
 const m=read(DEV),inv=read(DEVINV),v=read(VALIDATION),old=path.join(root,m.game),game=path.join(root,GAME);
 assert(m.preview&&!m.formalRelease&&m.mutableDevelopment);assert(v.passed&&v.visualReviewed);assert.equal(v.runtimeSHA256,m.runtimeSHA256);assert.equal(v.sourceSHA256,hash(DEV));
 for(const p of [GAME,SOURCE,INV])assert(!fs.existsSync(path.join(root,p)),'Preserve existing frozen '+p);
 for(const[p,h]of Object.entries(m.sourceBuildInputs))assert.equal(hash(p),h,'Authoring changed '+p);
 for(const e of v.reports){assert.equal(hash(e.path),e.sha256,e.path);const d=read(e.path);assert(d.passed,e.path);assert.equal(d.runtimeSHA256,m.runtimeSHA256,e.path+' final runtime');}
 for(const e of v.images)assert.equal(hash(e.path),e.sha256,e.path);
 assert.deepEqual(names(old),Object.keys(inv.files).sort());
 for(const[p,row]of Object.entries(inv.files)){assert.equal(fs.statSync(path.join(old,p)).size,row.bytes,p);assert.equal(W.fileHash(path.join(old,p)),row.sha256,p);}
 fs.mkdirSync(path.join(game,'assets'),{recursive:true});for(const p of R.rootFiles)fs.copyFileSync(path.join(old,p),path.join(game,p));
 const manifest=read(m.game+'/assets-manifest.json');for(const p of Object.keys(manifest)){const from=path.join(old,'assets',p),to=path.join(game,'assets',p);if(p===m.runtime||p===m.bootstrap)fs.copyFileSync(from,to);else fs.linkSync(from,to);}
 R.inspectGame(game);const rows=[];
 for(const[p,row]of Object.entries(inv.files)){assert.equal(fs.statSync(path.join(game,p)).size,row.bytes,p);assert.equal(W.fileHash(path.join(game,p)),row.sha256,p);rows.push({path:p,sha256:row.sha256,exactBy:'full-byte-hash'});}
 fs.copyFileSync(path.join(root,DEVINV),path.join(root,INV));
 const final={...m,game:GAME,mutableDevelopment:false,frozenAt:new Date().toISOString(),developmentSource:DEV,developmentSourceSHA256:hash(DEV),developmentInventory:DEVINV,developmentInventorySHA256:hash(DEVINV),sourceBuildInputs:{...m.sourceBuildInputs,'tools/freeze-hex007.cjs':W.fileHash(__filename)}};
 fs.writeFileSync(path.join(root,SOURCE),JSON.stringify(final,null,2)+'\n',{flag:'wx'});
 const equivalence={schema:1,id:'HEX-007-freeze-equivalence',passed:true,runtimeSHA256:m.runtimeSHA256,sourceRuntimeSHA256:m.runtimeSHA256,targetRuntimeSHA256:m.runtimeSHA256,source:DEV,sourceSHA256:hash(DEV),target:SOURCE,targetSHA256:hash(SOURCE),inventory:INV,inventorySHA256:hash(INV),scope:'All tested development and frozen game files verified with full byte hashes',files:rows,validation:{path:VALIDATION,sha256:hash(VALIDATION)},formalRelease:false};
 fs.writeFileSync(path.join(root,'reports/hex007/freeze-equivalence.json'),JSON.stringify(equivalence,null,2)+'\n');
 return{passed:true,game:GAME,source:SOURCE,sourceSHA256:hash(SOURCE),inventory:INV,inventorySHA256:hash(INV),runtimeSHA256:m.runtimeSHA256,files:rows.length,preview:true};
}
if(require.main===module){try{console.log(JSON.stringify(freeze()));}catch(e){console.error(e.stack);process.exitCode=1;}}
module.exports={freeze,GAME,SOURCE,INV};
