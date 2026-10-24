'use strict';
// Sequential integration; authors of combat, client and trial own bounded
// transforms, while this tool alone commits the linked runtime/manifest/HTML.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const U=require('./jian186-patch-utils.cjs');
const ROOT=path.resolve(__dirname,'..');
function prepare(root=ROOT){
 const game=path.join(root,'game'),assets=path.join(game,'assets'),read=n=>fs.readFileSync(path.join(game,n),'utf8');
 const html=read('moba_single.html'),manifest=JSON.parse(read('assets-manifest.json')),name=U.linkedRuntime(html),source=fs.readFileSync(path.join(assets,name),'utf8');
 const combat=require('./add-theresis.cjs'),client=require('./patch-theresis-client.cjs'),audio=require('./patch-theresis-audio.cjs'),trial=require('./patch-theresis-trial.cjs');
 const config=read('lan-config.json'),cfg=JSON.parse(config).heroes.theresis,meta=JSON.parse(fs.readFileSync(path.join(root,'heroes/theresis-client-assets.json'),'utf8')),audioMeta=JSON.parse(fs.readFileSync(path.join(root,'heroes/theresis-audio-assets.json'),'utf8'));
 if(!cfg)throw Error('Run add-theresis.cjs before integration');
 const core=trial.buildCore(combat.buildCore(read('lan-core.cjs'))),server=trial.buildServer(read('lan-server.cjs'));
 const build=s=>trial.buildRuntime(audio.buildRuntime(client.buildRuntime(combat.buildBrowserCore(s),cfg,meta).out,audioMeta));
 const next=build(source);if(build(next)!==next)throw Error('Combined runtime transforms must be byte-idempotent');
 new vm.Script(next,{filename:'integrated-theresis-runtime.js'});
 const entries=[];const visit=v=>{if(!v||typeof v!=='object')return;if(typeof v.file==='string'&&typeof v.bytes==='number')entries.push(v);else for(const x of Object.values(v))visit(x);};visit(meta);visit(audioMeta);
 for(const e of entries){const b=fs.readFileSync(path.join(assets,e.file));if(b.length!==e.bytes||U.sha256(b)!==e.file.split('.')[0])throw Error('New asset bytes/hash mismatch '+e.file);const ext=path.extname(e.file);manifest[e.file]={...(manifest[e.file]||{}),bytes:b.length,mime:({'.png':'image/png','.json':'application/json','.atlas':'text/plain','.skel':'application/octet-stream','.svg':'image/svg+xml','.ogg':'audio/ogg','.opus':'audio/ogg','.wav':'audio/wav','.mp3':'audio/mpeg'}[ext]||'application/octet-stream')};}
 const sha=U.sha256(next),nextName='runtime-05-'+sha.slice(0,20)+'.js',nextHtml=html.replaceAll(name,nextName),old=manifest[name];
 if(!old)throw Error('Linked runtime not in existing manifest');delete manifest[name];manifest[nextName]={...old,mime:'text/javascript',bytes:Buffer.byteLength(next)};
 const report={stage:'isolated integrated verification candidate',hero:'theresis',runtime:nextName,runtimeSHA256:sha,runtimeBytes:Buffer.byteLength(next),newAssets:[...new Set(entries.map(e=>e.file))],sourceRules:'reports/theresis-design-2026-10-23/theresis-spec.json',hooks:{combat:true,client:true,originalAudio:true,trial:true}};
 const changes=[[path.join(game,'lan-core.cjs'),core],[path.join(game,'lan-server.cjs'),server],[path.join(assets,nextName),next],[path.join(game,'moba_single.html'),nextHtml],[path.join(game,'assets-manifest.json'),JSON.stringify(manifest)+'\n'],[path.join(root,'reports/theresis-integration.json'),JSON.stringify(report,null,2)]];
 return{changes,removals:name===nextName?[]:[path.join(assets,name)],report};
}
function main(){const p=prepare();const n=U.commitFiles(p.changes,p.removals);console.log(JSON.stringify({changedFiles:n,...p.report}));}
if(require.main===module)main();module.exports={prepare};
