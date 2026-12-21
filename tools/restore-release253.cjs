'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const W = require('./workflow.cjs');
const {verifyDirectory} = require('./restore-hex206-snapshot.cjs');

const root = path.resolve(__dirname, '..');
const source = 'docs/releases/2.5.3-source.json';
const sourceHash = 'e07e407a29dcd9e61e50cd13e45c14fae8780177e8747834cf8ee0b96693f4d5';
const baseDir = 'frozen/hex206-preview/game';
const deltaDir = 'frozen/release253/delta';
const inventoryPath = 'docs/releases/2.5.3-files.json';
const read = name => JSON.parse(fs.readFileSync(path.join(root,name),'utf8'));

function filesIn(directory){
  const paths=[];
  function walk(folder,prefix){
    for (const entry of fs.readdirSync(folder,{withFileTypes:true})) {
      const name=prefix+entry.name;
      if (entry.isDirectory()) walk(path.join(folder,entry.name),name+'/');
      else {
        assert(entry.isFile(),'Unexpected entry: '+name);
        paths.push(name);
      }
    }
  }
  walk(directory,'');
  return paths.sort();
}

function restore(verifyOnly){
  assert.equal(W.fileHash(path.join(root,source)),sourceHash,'Source identity changed');
  const meta=read(source);
  assert(meta.version==='2.5.3' && meta.formalRelease===true && meta.preview===false);
  assert.equal(meta.game,'.local/rel253/b1/game');
  assert.equal(W.fileHash(path.join(root,inventoryPath)),meta.fileInventorySHA256,'Inventory changed');
  const inventory=read(inventoryPath),base=read('docs/releases/HEX-007-b1-files.json').files;
  assert.equal(inventory.runtimeSHA256,meta.runtimeSHA256);
  const entries=Object.entries(inventory.files);
  for (const [name,hash] of Object.entries(meta.sourceBuildInputs)) {
    assert.equal(W.fileHash(path.join(root,name)),hash,'Build input changed: '+name);
  }
  const previous=read('docs/releases/2.0.13-files.json').files;
  // The previous release stores only its changes to the original snapshot.
  function sourceDir([name,info]) {
    if (base[name]?.sha256===info.sha256) return baseDir;
    if (previous[name]?.sha256===info.sha256) return 'frozen/release213/delta';
    return deltaDir;
  }
  const fromDelta=entry=>sourceDir(entry)===deltaDir;
  assert.deepEqual(filesIn(path.join(root,deltaDir)),entries.filter(fromDelta).map(([name])=>name).sort(),'Unexpected release delta file set');
  const inputs=entries.map(entry=>{
    const [name,info]=entry;
    const file=path.join(root,sourceDir(entry),name);
    const stat=fs.lstatSync(file);
    assert(stat.isFile() && stat.size===info.bytes && W.fileHash(file)===info.sha256,'Invalid release file: '+name);
    return {name,file};
  });
  if (!verifyOnly) {
    const target=path.join(root,meta.game);
    if (!fs.existsSync(target)) {
      fs.mkdirSync(path.dirname(target),{recursive:true});
      // Build beside the target. Readers never see a partially restored game.
      const stage=fs.mkdtempSync(path.join(path.dirname(target),'.restore-'));
      try {
        for (const {name,file} of inputs) {
          const output=path.join(stage,name);
          fs.mkdirSync(path.dirname(output),{recursive:true});
          fs.copyFileSync(file,output,fs.constants.COPYFILE_EXCL|fs.constants.COPYFILE_FICLONE);
        }
        verifyDirectory(stage,inventory);
        try { fs.renameSync(stage,target); }
        catch (error) { if(!fs.existsSync(target))throw error; }
      } finally {
        if (fs.existsSync(stage)) {
          assert.equal(path.dirname(fs.realpathSync.native(stage)),fs.realpathSync.native(path.dirname(target)));
          assert(path.basename(stage).startsWith('.restore-'));
          fs.rmSync(stage,{recursive:true});
        }
      }
    }
    verifyDirectory(target,inventory);
  }
  return {version:meta.version,runtimeSHA256:meta.runtimeSHA256,files:inputs.length,game:meta.game,verified:true};
}

if(require.main===module) {
  const args=process.argv.slice(2);
  assert(args.length<=1 && args.every(x=>['--verify-only','--start'].includes(x)),'Use --verify-only, --start or no argument');
  console.log(JSON.stringify(restore(args.includes('--verify-only'))));
  if(args.includes('--start')) {
    process.argv=[process.execPath,path.join(__dirname,'start-hex006.cjs'),'--source='+source,'--port=19053'];
    require('./start-hex006.cjs');
  }
}
