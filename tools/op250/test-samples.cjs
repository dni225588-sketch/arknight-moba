'use strict';
// Supplemental audio event replay. No declarations about natural play coverage.
const fs=require('node:fs'),assert=require('node:assert/strict');
const W=require('../workflow.cjs'),{chromium}=require('../browser-dependencies.cjs');
const tag=process.argv[2];assert(/^b\d+$/.test(tag));
const c=require('../../.local/op250/'+tag+'.json'),src=require('../../'+c.source);
const rt=fs.readFileSync(c.game+'/assets/'+src.runtime,'utf8'),code=fs.readFileSync(__dirname+'/fx-client.js','utf8');
assert(rt.includes(code));assert.equal(W.fileHash(c.game+'/assets/'+src.runtime),src.runtimeSHA256);
const assets=require('../../art-source/op250/metadata.json'),list=[],files=new Set();
for(const [h,row] of Object.entries(assets.heroes))for(const [name,url] of Object.entries(row.sfx)){
 assert.equal(W.fileHash(c.game+'/'+url),url.slice(7,-4));list.push(h+'/'+name);files.add(url);
}
assert.equal(list.length,42);assert.equal(files.size,38);
const dir='reports/op250/'+tag+'/';
const extra=[
 ['qiubai','attack',4,10,'p_atk_swordclose_n'],['qiubai','hit',4,12,'p_imp_swordclose_n'],
 ['qiubai','attack',2,13,'p_atk_swordclosestab_n'],['qiubai','hit',2,15,'p_imp_swordclosestab_n'],
 ['chongyue','attack',3,18,'p_atk_cypunch_s'],['crownslayer','smoke',0,19,'p_skill_asndgrbm']
];
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--autoplay-policy=no-user-gesture-required']});
 try{
 const p=await b.newPage();
 await p.route('**/*',r=>{
 const file=new URL(r.request().url()).pathname.slice(1);
 if(!file)return r.fulfill({contentType:'text/html',body:'<button>Start</button>'});
 if(files.has(file))return r.fulfill({contentType:'audio/wav',path:c.game+'/'+file});
 return r.abort();
 });
 await p.goto('http://localhost/');await p.click('button');
 await p.evaluate(async a=>{
 window.__OP250_ASSETS=a;window.audioCtx=new AudioContext();await audioCtx.resume();
 Object.assign(window,{uctx:{},charX:0,charZ:0,LAN:{id:1,me:{alive:true}},combatClear(){},lanStartView(){},lanFrame(){}});
 },assets);
 await p.addScriptTag({content:code});
 await p.evaluate(h=>lanStartView({units:h.map(hero=>({hero}))}),Object.keys(assets.heroes));
 await p.waitForFunction(()=>!__OP250_FX.status().native.pending);
 const result=await p.evaluate(async rows=>{
 const out=[];
 for(const [hero,action,x,id,name] of rows){
 const unit={hero,kind:'hero',alive:true,x:0,z:0,id:1,op250:{activeE:hero==='chongyue'?2:0}};
 const event={from:1,id,x,z:0,n:50,type:action,action};
 if(action==='smoke')Object.assign(event,{op250:'crownslayerR',slot:2,migrated:true});
 __OP250_SNAPSHOT({time:id,units:[unit],events:[event]},0);
 const {native,playing}=__OP250_FX.status();
 out.push({hero,event,name,playing,count:native.played[hero+'/'+name]});
 await new Promise(ok=>setTimeout(ok,170));
 }
 return {out,native:__OP250_FX.status().native};
 },extra);
 assert.deepEqual(result.native.missing,[]);assert.deepEqual(result.native.fallback,{});
 for(const row of result.out)assert(row.playing&&row.count===1,row.name);
 const natural=new Set(),reports=[];
 for(const h of Object.keys(assets.heroes))for(const d of ['pc','mobile']){
 const f=dir+'combat-'+d+'-'+h+'/report.json',r=JSON.parse(fs.readFileSync(f));
 assert(r.passed&&r.runtimeSHA256===src.runtimeSHA256);
 reports.push({path:f,sha256:W.fileHash(f)});for(const s of Object.keys(r.fx.native.played))natural.add(s);
 }
 const complete=new Set([...natural,...Object.keys(result.native.played)]);
 assert.deepEqual([...complete].sort(),list.sort());
 const proof={passed:true,runtimeSHA256:src.runtimeSHA256,testSHA256:W.fileHash(__filename),reports,combat:[...natural],replay:result,all:list.length,unique:files.size,method:'Edge muted AudioContext. Supplemental isolated snapshot fixtures sent to verbatim runtime FX function, not a live match.'};
 fs.writeFileSync(dir+'samples.json',JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
 console.log({combat:natural.size,replay:result.out.length,covered:complete.size,files:files.size});
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
