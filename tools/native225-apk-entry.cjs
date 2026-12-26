'use strict';
// Read assets from the signed APK. Only the Android appassets route and offline
// navigation are modelled; a desktop touch browser cannot validate Android's WebView.
const assert=require('node:assert/strict');
const cp=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const {once}=require('node:events');
const {chromium}=require('./browser-dependencies.cjs');
const W=require('./workflow.cjs');
const {profile} = require('./formal-release-profile.cjs').locate();
const root=path.resolve(__dirname,'..'),dir=path.join(root,profile.reports,'android');
const expectedOrigin='https://appassets.androidplatform.net';
const serverCode=String.raw`
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit,unquote
from zipfile import ZipFile
import sys,mimetypes
book=ZipFile(sys.argv[1])
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        name=unquote(urlsplit(self.path).path)
        if not name.startswith(('/game/','/shell/')) or '..' in name.split('/'):
            self.send_error(404); return
        try: data=book.read('assets'+name)
        except KeyError: self.send_error(404); return
        self.send_response(200)
        self.send_header('Content-Type',mimetypes.guess_type(name)[0] or 'application/octet-stream')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)
ThreadingHTTPServer.request_queue_size=128
http=ThreadingHTTPServer(('127.0.0.1',0),Handler)
print(http.server_port,flush=True)
http.serve_forever()
`;
async function run(){
  const proof=JSON.parse(fs.readFileSync(path.join(dir,'apk-integrity.json'),'utf8'));
  assert(proof.passed&&proof.mode==='release'&&W.fileHash(proof.apk)===proof.sha256);
  const meta=JSON.parse(fs.readFileSync(path.join(root,proof.source),'utf8'));
  const python=path.join(process.env.USERPROFILE,'AppData/Local/Programs/Python/Python312/python.exe');
  const server=cp.spawn(python,['-u','-c',serverCode,proof.apk],{windowsHide:true,stdio:['ignore','pipe','ignore']});
  let browser;
  try{
    const [line]=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('APK HTTP reader failed')})]);
    const port=Number(line.toString().trim());assert(port>0);
    browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
    const context=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:915,height:430},deviceScaleFactor:1});
    const page=await context.newPage();page.setDefaultTimeout(90000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const failedAssets=[];
    page.on('response',response=>{
      if(response.url().startsWith(expectedOrigin+'/game/assets/') && response.status()>=400){
        failedAssets.push({url:response.url(),status:response.status()});
      }
    });
    // Opening the new UI requests hundreds of hashed artwork files at once.
    // Bound host-side concurrency without changing URLs, response bytes or assertions.
    const pending=[];let slots=8;
    async function take(){if(slots>0){slots--;return;}await new Promise(resolve=>pending.push(resolve));}
    function release(){if(pending.length)pending.shift()();else slots++;}
    await context.route('**/*',async route=>{
      const url=new URL(route.request().url());
      if(url.origin!==expectedOrigin)return route.abort();
      if(url.pathname==='/offline')return route.fulfill({status:302,headers:{location:expectedOrigin+'/game/moba_single.html?mobile=1&client199=offline'}});
      if(/^\/(game\/)?api\//.test(url.pathname)){
        const statusRequest=/^\/(game\/)?api\/status$/.test(url.pathname)&&route.request().method()==='GET';
        return route.fulfill({status:statusRequest?200:503,
          json:statusRequest?{build:'Android离线版',offline:true,canHost:false,joinUrls:[],rooms:[],maps:[]}:{error:'手机离线模式无法开房，请先输入电脑房主地址连接'}});
      }
      await take();try {
      const res=await fetch('http://127.0.0.1:'+port+url.pathname);
      return await route.fulfill({status:res.status,contentType:res.headers.get('content-type')||'application/octet-stream',body:Buffer.from(await res.arrayBuffer())});
      }finally{release();}
    });
    await page.goto(expectedOrigin+'/shell/index.html',{waitUntil:'domcontentloaded'});
    await page.locator('.device').filter({hasText:'v'+meta.version}).waitFor({state:'visible'});
    const readRuntime=page.waitForResponse(r=>r.url()===expectedOrigin+'/game/assets/'+meta.runtime,{timeout:120000});
    await page.getByRole('link',{name:/离线作战/}).tap();
    assert.equal(W.sha(await(await readRuntime).body()),meta.runtimeSHA256);
    const card=page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:profile.operatorName})});
    await card.waitFor({state:'attached'});
    const scheme=page.locator('#schemePick21 button').first();if(await scheme.isVisible())await scheme.tap();
    await card.tap();
    await page.locator('#mobileDetails152').tap();
    const qDetail=page.locator('#selDetail').getByText(/冷却14\/12.5\/11\/9.5\/8秒/).last();
    await qDetail.waitFor({state:'visible'});
    const recallText=await qDetail.textContent();
    assert(recallText.includes('召回') && recallText.includes('14/12.5/11/9.5/8秒'),recallText);
    await page.locator('#mobileDetailClose152').tap();
    await page.locator('#draftQuick149s').tap();
    await page.locator('#matchDeployment .deployCard.mine[data-hero="'+profile.operator+'"]').waitFor({state:'visible'});
    await page.locator('#matchDeployment').waitFor({state:'hidden'});
    await page.waitForFunction(k=>window.__SKADI210_CLIENT?.status().hero===k&&!window.__LOAD_UI?.blocking,profile.operator);
    const q=page.locator('#mobileSkill0');await q.waitFor({state:'visible'});
    const localRank=()=>window.__EXPANSION.inspect().lan.snapshot.units.find(u=>u.id==='local23').skillLv;
    assert.deepEqual(await page.evaluate(localRank),[0,0,0]);
    const label=await q.getAttribute('aria-label');assert.equal(label,'Q 巡哨伙伴');
    await q.tap();await page.waitForFunction(()=>window.__EXPANSION.inspect().lan.snapshot.units.find(u=>u.id==='local23').skillLv[0]===1);
    const activeEquipment=profile.equipmentPanel ? await require('./verify-packaged-equipment.cjs').verifyEquipmentPurchase(page,true) : null;
    const image=path.join(dir,'apk-touch-entry.png');await page.screenshot({path:image});assert.deepEqual(errors,[]);assert.deepEqual(failedAssets,[]);
    const result={passed:true,environment:'Desktop Edge / SwiftShader / 915×430 touch emulation; appassets/Offline navigation adapter',actualAndroidDeviceTested:false,
      runtimeSHA256:meta.runtimeSHA256,apkSHA256:proof.sha256,entry:'APK shell -> Offline -> '+profile.operator+' -> quick battle -> Q rank 1',
      skillDetails:{q:label,rosterText:recallText},screenshot:{path:path.relative(root,image).split(path.sep).join('/'),sha256:W.fileHash(image)},errors,failedAssets,activeEquipment};
    if(['2.1.1','2.1.2','2.4.9','2.5.0','2.5.1','2.5.2','2.5.3'].includes(profile.version)){
      await page.close();
      const trial=await require(['2.1.2','2.4.9','2.5.0','2.5.1','2.5.2','2.5.3'].includes(profile.version)?'./native2120-entry.cjs':'./native2110-entry.cjs').trial(context,expectedOrigin,meta,dir,true);
      assert(trial.passed);
      result.trialEntry='trial-entry.json';
    }
    fs.writeFileSync(path.join(dir,'apk-touch-entry.json'),JSON.stringify(result,null,2)+'\n');
    console.log(result.entry);
  }finally{if(browser)await browser.close();server.kill();}
}
run().catch(error=>{console.error(error);process.exitCode=1});
