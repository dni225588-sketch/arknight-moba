'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require('./browser-dependencies.cjs'),root=path.resolve(__dirname,'..'),tag=process.argv[2],port=Number(process.argv[3]);
assert(/^b\d+$/.test(tag)&&port>1023);
const meta=require('../docs/releases/MAP-ART-001-'+tag+'-source.json'),game=path.join(root,meta.game),url='http://127.0.0.1:'+port;
const sha=data=>crypto.createHash('sha256').update(data).digest('hex'),manifest=JSON.parse(fs.readFileSync(path.join(game,'assets-manifest.json')));
const inventory=require('../docs/releases/MAP-ART-001-'+tag+'-files.json').files, expectedHeroes=Object.keys(JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'))).heroes).sort();
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{
 const page=await browser.newPage({serviceWorkers:'block'}), errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));});
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(!['127.0.0.1','localhost'].includes(u.hostname)&&!['blob:','data:'].includes(u.protocol))return route.abort();
  if(u.pathname!=='/assets/'+meta.runtime)return route.continue();
 const b=fs.readFileSync(path.join(game,'assets',meta.runtime));assert.equal(sha(b),meta.runtimeSHA256);
  const anchor='window.__EXPANSION.ready=true;',src=b.toString();assert.equal(src.split(anchor).length,2);
  const inspect=function(){const refs=new Set(),seen=new WeakSet();function scan(obj){
    if(typeof obj==='string'){if(/^assets\/[^?#]+\.(?:png|jpg|webp|ogg|mp3|wav|json|atlas|skel)$/i.test(obj))refs.add(obj.slice(7));return;}
    if(!obj||typeof obj!=='object'||seen.has(obj))return;seen.add(obj);for(const value of Object.values(obj))scan(value);
  }
  const generic=SKILL_VFX_DATA,native=ORIGINAL_FX10.data;
  scan(generic);scan(native);scan(ORIGINAL_FX10.tex);
  const heroes=Object.keys(HEROES).map(id=>({id,name:HEROES[id].name,skills:(generic[id]||[]).map(s=>s.name||null),nativeRows:(native[id]||[]).length}));
  return {heroes,refs:[...refs].sort()};};
  return route.fulfill({contentType:'application/javascript; charset=utf-8',body:src.replace(anchor,()=>'window.__mapArt001Effects='+inspect.toString()+';'+anchor)});
 });
 await page.goto(url+'/?expTest=1',{waitUntil:'domcontentloaded'});try{await page.waitForFunction(()=>window.__V23?.ready&&window.__mapArt001Effects&&!window.__LOAD_UI?.blocking,null,{timeout:75000});}catch(e){console.error(errors,await page.evaluate(()=>[document.title,window.__V23?.ready,typeof window.__mapArt001Effects,window.__LOAD_UI?.blocking]));throw e;}
 const data=await page.evaluate(()=>window.__mapArt001Effects()), refs=data.refs, mismatches=[];
 for(const ref of refs){const file=path.join(game,'assets',ref),row=inventory['assets/'+ref];if(!row||manifest[ref]?.bytes!==row.bytes||!fs.existsSync(file)||row.sha256!==sha(fs.readFileSync(file)))mismatches.push(ref);}
 const report={runtimeSHA256:meta.runtimeSHA256,heroes:data.heroes,referencedAssets:refs.length,mismatches,errors,visualAcceptance:false,notes:'The generic and original-effect registries are inspected after normal boot. Several heroes also have dedicated renderers. Registry coverage measures bindings and file integrity only.'};
 const file=path.join(root,'reports/mapart001/vfx-'+tag,'registry.json');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({heroes:data.heroes.length,withSkills:data.heroes.filter(r=>r.skills.length).length,refs:refs.length,mismatches:mismatches.slice(0,5),errors}));assert.deepEqual(data.heroes.map(h=>h.id).sort(),expectedHeroes);assert(refs.length>0);assert.deepEqual(mismatches,[]);assert.deepEqual(errors,[]);
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
