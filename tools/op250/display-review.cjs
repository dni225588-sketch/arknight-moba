'use strict';
// Review contact sheets contain only crops of the original hashed frames.
// Keep the complete screenshots and reports available for inspecting context.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('../browser-dependencies.cjs'),W=require('../workflow.cjs');
const [tag,...pick]=process.argv.slice(2),root=path.resolve(__dirname,'../..');
process.chdir(root);
assert(/^b[1-9]\d*$/.test(tag));
const dir='reports/op250/'+tag,source=JSON.parse(fs.readFileSync('.local/op250/'+tag+'.json'));
const out=dir+'/display-review',ids={qiubai:'仇白',hellagur:'赫拉格',chongyue:'重岳',crownslayer:'弑君者'};
const base=Object.keys(ids).flatMap(h=>['pc-'+h,'mobile-'+h]);
const keys=pick.length?pick:base;
const selection=['prts','industrial','champion'];
const rows=[],render=[];
for(const key of keys){
  assert(base.includes(key));
  const prefix=dir+'/display-'+key;
  const report=prefix+'/report.json',d=JSON.parse(fs.readFileSync(report));
  assert(d.passed && d.servedSHA256===source.fingerprint.runtimeSHA256 && d.runtimeSHA256===d.servedSHA256,key);
  assert.deepEqual(d.fingerprint,source.fingerprint);assert.deepEqual(d.errors,[]);
  assert.equal(d.segments,'roster,lobby,bp,battle');assert.equal(d.device+'-'+d.hero,key);
  assert.deepEqual(d.themes,selection);assert(d.voiceExit.closed && d.voiceExit.voice===0);
  const mobile=d.device==='mobile', names=['roster','lobby',...(mobile?['compact']:[]),'bp','seat','deployment','battle',d.hero==='crownslayer'&&!mobile?'learned':'aim'];
  const variants=[];
  for(const t of selection){
    const checks=Object.fromEntries(d.checks.filter(r=>r.t===t).map(r=>[r.name,r]));
    const files={};
    for(const name of names){
      const shot=d.shots.find(s=>s.name===name && s.theme===t);
      assert(shot,key+' '+t+' '+name);assert.equal(shot.path,prefix+'/'+name+'-'+t+'.png');assert.equal(shot.sha256,W.fileHash(shot.path));
      assert(checks[name],name);files[name]=shot.path;
    }
    assert(checks.voice.graph.peak>0&&checks.voice.graph.state==='running'&&checks.voice.last.href===d.voice);
    variants.push({t,checks,files});
  }
  render.push({key,label:ids[d.hero],mobile,view:d.view,variants});
  rows.push({key,report,reportSHA256:W.fileHash(report),harnessSHA256:d.harnessSHA256,frames:d.shots.length});
}
fs.mkdirSync(out,{recursive:true});
async function draw(sheet){
  const {label,view,mobile,key,variants}=sheet;
  const canvas=document.createElement('canvas');canvas.width=1900;canvas.height=987;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#121a22';ctx.fillRect(0,0,1900,987);
  ctx.textBaseline='middle';ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  function text(value,x,y,size=16,color='#d5dfeb',bold=false){
    ctx.font=(bold?'700 ':'500 ')+size+'px "Microsoft YaHei",sans-serif';ctx.fillStyle=color;ctx.fillText(value,x,y);
  }
  text(label+'     '+(mobile?'手机模拟':'电脑')+'   '+view.width+' × '+view.height,20,24,20,'#fafbff',true);
  text('原始截图局部   ·   编成及详情 / 房间 / 禁选 / 部署 / 对战',490,24,16,'#9cb2c6');
  for(const [x,name] of [[15,'主题'],[98,'编成与详情'],[249,'联机席位'],[380,'BP 席位 / 小地图'],[554,'禁选立绘与小人'],[1040,'精二部署'],[1242,'对战与技能'],[1550,'加点后 / 瞄准']])text(name,x,61,16,'#71d5e9',true);
  let y=84;
  for(const {t,checks,files} of variants){
    const im={};
    await Promise.all(Object.entries(files).map(async ([name,source])=>{
      const v=im[name]=new Image();v.crossOrigin='anonymous';v.src=source;await v.decode();
    }));
    ctx.fillStyle='#1c2935';ctx.fillRect(8,y-5,1884,295);
    text(({prts:'PRTS',industrial:'工业',champion:'冠军'})[t],15,y+29,17,'#fff',true);
    text('语音',15,y+82,14);
    text(checks.voice.last.duration.toFixed(2)+' s',15,y+106,14);
    text('峰值',15,y+153,14);
    text(checks.voice.graph.peak.toFixed(2),15,y+177,14);
    const crop=(key,rect,x,top,w,h,pad=0)=>{
      const i=im[key],r=rect||{x:0,y:0,width:i.width,height:i.height};
      const a=Math.max(0,Math.floor(r.x-pad)),b=Math.max(0,Math.floor(r.y-pad)),c=Math.min(i.width,Math.ceil(r.x+r.width+pad)),d=Math.min(i.height,Math.ceil(r.y+r.height+pad));
      if(!(c>a&&d>b))throw Error(key+' outside original frame');
      const scale=Math.min(w/(c-a),h/(d-b)),dw=(c-a)*scale,dh=(d-b)*scale;
      ctx.drawImage(i,a,b,c-a,d-b,Math.round(x+(w-dw)/2),Math.round(y+top+(h-dh)/2),dw,dh);
    };
    const r=checks.roster;
    crop('roster',r.icon.box,88,1,143,125,6);
    crop('roster',r.detail.box,88,139,143,123,14);
    crop('lobby',null,236,2,136,mobile?135:266);
    if(mobile)crop('compact',null,236,147,136,121);
    const seat=checks.seat.icon.box;
    crop('seat',{x:Math.max(0,seat.x-4),y:Math.max(0,seat.y-5),width:mobile?96:202,height:mobile?53:132},380,0,162,114);
    const {x,y:mapY,w,h}=checks.battle.draws[0];
    crop('battle',{x,y:mapY,width:w,height:h},392,135,140,137,17);
    if(mobile){
      crop('bp',{x:102,y:40,width:737,height:162},548,1,480,111);
      crop('seat',{x:243,y:80,width:599,height:282},548,119,480,161);
    }else crop('bp',{x:210,y:85,width:1020,height:512},548,0,480,265);
    crop('deployment',checks.deployment.box,1040,0,189,278,3);
    const aim=im.aim?'aim':'learned';
    if(mobile){
      crop('battle',{x:393,y:99,width:152,height:151},1237,0,139,139);
      crop('battle',{x:667,y:125,width:269,height:312},1380,1,159,267);
      crop('battle',{x:116,y:0,width:244,height:140},1237,151,139,110);
      crop(aim,{x:202,y:49,width:538,height:373},1546,5,339,251);
    }else{
      crop('battle',{x:610,y:308,width:226,height:224},1240,0,296,153);
      crop('battle',{x:512,y:724,width:431,height:176},1240,157,296,121);
      crop(aim,{x:460,y:202,width:607,height:498},1546,4,339,272);
    }
    y+=302;
  }
  return canvas.toDataURL('image/png').split(',')[1];
}
(async()=>{
 const b=await chromium.launch({headless:true,channel:'msedge'});
 try{
  const p=await b.newPage();
 
  for(const [i,sheet] of render.entries()){
   const sources={};
   for(const v of sheet.variants)for(const [name,src] of Object.entries(v.files)){
     const url='https://op250.invalid/'+name+'-'+v.t+'.png';sources[url]=src;v.files[name]=url;
   }
   await p.route('**/*',route=>route.fulfill({contentType:'image/png',headers:{'Access-Control-Allow-Origin':'*'},path:sources[route.request().url()]}));
   const encoded=await p.evaluate(draw,sheet);
   await p.unroute('**/*');
   const file=out+'/'+sheet.key+'.png';fs.writeFileSync(file,Buffer.from(encoded,'base64'));
   rows[i].sheet={path:file,sha256:W.fileHash(file)};
   console.log(file);
  }
  if(!pick.length)fs.writeFileSync(out+'/index.json',JSON.stringify({tag,runtimeSHA256:source.fingerprint.runtimeSHA256,rows},null,2)+'\n');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
