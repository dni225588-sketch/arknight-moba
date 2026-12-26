'use strict';
// DEV-236. Run the original BOSS-235 matrix against the official 2.1.2 candidate.
// node tools/test-dev236-qr.cjs <tag> [network | control | core | column | all]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const W=require('./workflow.cjs'),root=path.resolve(__dirname,'..');
process.chdir(root);
const [tag,test='all']=process.argv.slice(2);
assert(/^b[2-9]\d$/.test(tag));
const source=require('../.local/duke234/'+tag+'.json'),ctx=W.context(root,source);
assert.equal(source.tag,tag);
assert.equal(ctx.meta.version,'2.1.2');
assert.equal(ctx.meta.formalRelease,true);
assert.equal(ctx.meta.preview,false);
assert.equal(ctx.meta.build,'ark-moba-release-2120');
assert.equal(ctx.meta.releaseId,'RELEASE-2120');
W.verifyGame(path.resolve(root,source.game),ctx,{full:false});
if(test!=='all'){
  assert(['network','control','core','column'].includes(test));
  const f=path.join(__dirname,'test-duke235-integration.cjs'),body=fs.readFileSync(f,'utf8');
  const expected="assert.equal(meta.previewId,'BOSS-235-'+tag);";
  assert.equal(body.split(expected).length,2);
  const release=body.replace(expected,"assert.equal(meta.releaseId,'RELEASE-2120');");
  new Function('require','__dirname','__filename',release)(require,__dirname,__filename);
} else {
  const dir='reports/DEV-236/qr-'+tag+'-'+Date.now();
  fs.mkdirSync(dir,{recursive:true});
  const run=(label,file,...args)=>new Promise((resolve,reject)=>{
    const log=path.join(dir,label+'.log');
    const fd=fs.openSync(log,'wx');
    const child=spawn(process.execPath,[file,tag,...args],{windowsHide:true,stdio:['ignore',fd,fd]});
    fs.closeSync(fd);
    child.on('error',reject);
    child.on('exit',code=>{
      console.log(label,code,log);
      if(code)reject(Error(label+': '+fs.readFileSync(log,'utf8').slice(-800)));else resolve();
    });
  });
  const scenario=name=>run(name,__filename,name);
  const visual=device=>run(device,'tools/test-duke235-visual.cjs',device);
  Promise.allSettled([
    scenario('network').then(()=>scenario('control')),
    visual('pc'),visual('mobile'),run('sound','art-source/duke234/sound-test.cjs'),
    scenario('core'),scenario('column'),run('combat','tools/test-duke235.cjs'),
    run('roster','tools/test-duke234-roster.cjs'),run('windup','tools/accept211-windup.cjs')
  ]).then(results=>{
    const failures=results.filter(r=>r.status==='rejected');
    if(failures.length){for(const f of failures)console.error(f.reason);process.exitCode=1;}
    else console.log('Automated scenarios passed. Review the screenshots and WAV files separately.');
  });
}
