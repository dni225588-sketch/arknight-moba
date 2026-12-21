'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require('./browser-dependencies.cjs');
const root=path.resolve(__dirname,'..'),[tag,port,label='packed-fx']=process.argv.slice(2);
assert(/^b\d+$/.test(tag)&&/^19\d{3}$/.test(port));
const receipt=JSON.parse(fs.readFileSync(path.join(root,'docs/releases/MAP-ART-001-'+tag+'-source.json')));
const game=path.join(root,receipt.game),assetDir=path.join(game,'assets'),url='http://127.0.0.1:'+port;
const sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const families={
  melee:['MELEE_SOURCE194','MELEE_SCENE194','JIAN_NATIVE193','CHEN_ORIGINAL_R190','ZUOLE_SHIELD_DATA194'],
  ranged:['RANGED_NATIVE194','EW_NATIVE_DATA195'],
  support:['SUPPORT_SOURCE194','SUPPORT_MATERIAL194','SUPPORT_ORDINARY194','HARUKA_MESH194','MUDROCK_NATIVE194']
};
const names=Object.values(families).flat(),bootstrap=fs.readFileSync(path.join(assetDir,receipt.bootstrap),'utf8');
const groups=JSON.parse(bootstrap.match(/const groups=(\[.*\]),pending=new Map\(\)/)[1]),objects=groups.flatMap(g=>g.objects).filter(r=>names.includes(r.name));
assert.equal(objects.length,names.length);const files=JSON.parse(fs.readFileSync(path.join(game,'assets-manifest.json')));
const inventory=JSON.parse(fs.readFileSync(path.join(root,'docs/releases/MAP-ART-001-'+tag+'-files.json')));
assert.equal(inventory.runtimeSHA256,receipt.runtimeSHA256);assert(/^[a-z0-9-]+$/.test(label));
const dest=path.join(root,'reports','mapart001','vfx-'+tag,label+'.json');
assert(!fs.existsSync(dest),'Keep previous evidence');fs.mkdirSync(path.dirname(dest),{recursive:true});
const report={passed:false,runtimeSHA256:receipt.runtimeSHA256,bootstrapSHA256:sha(bootstrap),families,bindings:{},registries:[],images:[],errors:[],visualAcceptance:false,
  scope:'Normal production bootstrap, actual take() values, byte fingerprints, browser-side image decoding for every distinct image URL in listed registries. No assertion that every skill was individually cast or visually approved.'};
let browser;
(async()=>{
  const textureFiles=new Set();
  for(const row of objects){
    const name=path.basename(row.url),bytes=fs.readFileSync(path.join(assetDir,name)),hash=sha(bytes);
    assert.equal(inventory.files[row.url].sha256,hash);assert.equal(files[name].bytes,bytes.length);assert.equal(bytes.length,row.bytes);
    assert(name.includes(hash));row.canonical=sha(JSON.stringify(JSON.parse(bytes)));
  }
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
  const context=await browser.newContext({serviceWorkers:'block'}),page=await context.newPage();
  const fetched=new Map();
  page.on('response',response=>fetched.set(new URL(response.url()).pathname,response.status()));
  page.on('pageerror',error=>report.errors.push(String(error)));
  await page.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(['blob:','data:'].includes(u.protocol))return route.continue();
    if(u.origin!==url)return route.abort();
    if(u.pathname==='/assets/'+receipt.bootstrap||u.pathname==='/assets/'+receipt.runtime){
      const response=await route.fetch(),bytes=await response.body();
      assert.equal(sha(bytes),u.pathname.endsWith(receipt.runtime)?receipt.runtimeSHA256:report.bootstrapSHA256);
      return route.fulfill({response,body:bytes});
    }
    return route.continue();
  });
  await page.addInitScript(wanted=>{
    // Observe the value the real consumer receives. Do not modify its data or the script bytes.
    localStorage.setItem('ark-scheme-chosen','1');
    window.__auditPackedNative=new Map();
    Object.defineProperty(window,'__ARK_DATA1954',{configurable:true,set(api){
      const take=api.take;
      api.take=function(id){const value=take.call(this,id),key=id.split(':')[1];if(wanted.includes(key))window.__auditPackedNative.set(key,value);return value;};
      Object.defineProperty(window,'__ARK_DATA1954',{value:api,writable:true,configurable:true});
    }});
  },names);
  await page.goto(url+'/?expTest=1',{waitUntil:'domcontentloaded',timeout:120000});
  try{await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking,null,{timeout:65000});}
  catch(e){report.startupFailure=await page.evaluate(()=>({url:location.href,keys:[...window.__auditPackedNative.keys()],v23:window.__V23?.ready,blocking:window.__LOAD_UI?.blocking,err:document.querySelector('#err')?.textContent?.slice(0,350),boot:Object.keys(window).filter(k=>k.includes('BOOT')).map(k=>[k,window[k]?.phase,window[k]?.error]),text:document.body.innerText.slice(-300)}));throw e;}
  report.boot=await page.evaluate(()=>({keys:[...window.__auditPackedNative.keys()],melee:!!window.__MELEE_VFX194,
    ranged:!!window.__RANGED_VFX194,support:!!window.__SUPPORT_VFX194,bootScripts:[...document.scripts].map(s=>s.src).filter(Boolean).map(s=>s.split('/').at(-1))}));
  assert.equal(report.boot.keys.length,names.length,'Consumed groups '+JSON.stringify(report.boot));
  assert(report.boot.melee&&report.boot.ranged&&report.boot.support,'Renderers did not install');
  const browserData=await page.evaluate(async()=>{
    const result=[];
    for(const [name,data] of window.__auditPackedNative){
      const seen=new Set(),images=new Set(),digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)));
      function visit(v){if(typeof v==='string'){if(/^assets\/[\w.\-]+\.(?:png|jpe?g|webp)$/i.test(v))images.add(v);return;}
        if(!v||typeof v!=='object'||seen.has(v))return;seen.add(v);for(const child of Object.values(v))visit(child);}
      visit(data);
      const owners={};
      for(const [key,rows] of Object.entries(data.bindings||{})){const id=key.split(/[|:]/)[0];owners[id]=(owners[id]||0)+(Array.isArray(rows)?rows.length:1);}
      result.push({name,owners,heroes:Array.isArray(data.heroes)?data.heroes:Object.keys(data.heroes||{}),bindingCount:Object.values(owners).reduce((a,b)=>a+b,0),
        canonical:[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join(''),images:[...images].sort()});
    }
    return result;
  });
  for(const db of browserData){
    const row=objects.find(o=>o.name===db.name);assert.equal(db.canonical,row.canonical,'Live DB differs '+db.name);
    assert.equal(fetched.get('/'+row.url),200);for(const ref of db.images)textureFiles.add(ref);
    report.registries.push({name:db.name,path:row.url,bytes:row.bytes,sha256:inventory.files[row.url].sha256,liveCanonical:db.canonical,images:db.images.length});
    if(['MELEE_SOURCE194','RANGED_NATIVE194','SUPPORT_SOURCE194'].includes(db.name)){
      assert(db.bindingCount>500&&db.heroes.length>=7,db.name+' incomplete');
      for(const id of db.heroes)assert(db.owners[id]>0,'no bound row for '+id);
      report.bindings[db.name]={total:db.bindingCount,byHero:db.owners};
    }
  }
  const requests=[...textureFiles].sort().map(ref=>{const name=path.basename(ref),bytes=fs.readFileSync(path.join(assetDir,name));
    assert.equal(files[name].bytes,bytes.length,'Manifest bytes '+name);
    assert.equal(inventory.files[ref].sha256,sha(bytes),'Missing or changed texture '+name);
    return {ref,sha256:inventory.files[ref].sha256,bytes:bytes.length};});
  assert(requests.length>300);
  report.images=await page.evaluate(async rows=>{
    let i=0;const result=[];
    async function worker(){while(i<rows.length){const row=rows[i++],response=await fetch(row.ref);if(!response.ok)throw Error(row.ref+' '+response.status);
      const bytes=await response.arrayBuffer(),hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
      if(bytes.byteLength!==row.bytes||hash!==row.sha256)throw Error('Texture response differs: '+row.ref);
      const bitmap=await createImageBitmap(new Blob([bytes]));result.push({...row,width:bitmap.width,height:bitmap.height});bitmap.close();
    }}
    await Promise.all(Array.from({length:4},worker));return result.sort((a,b)=>a.ref.localeCompare(b.ref));
  },requests);
  assert(report.images.every(im=>im.width&&im.height));assert.equal(report.images.length,requests.length);assert.deepEqual(report.errors,[]);report.passed=true;
})().catch(e=>{report.error=String(e.stack||e);process.exitCode=1;}).finally(async()=>{await browser?.close();
  fs.writeFileSync(dest,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({passed:report.passed,bindings:report.bindings,images:report.images.length,error:report.error,dest}));});
