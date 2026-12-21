'use strict';
// Texture contact sheets, generated from the exact byte-addressed ZIP members.
const fs=require('node:fs'),path=require('node:path'),W=require('../workflow.cjs');
const assert=require('node:assert/strict'),{chromium}=require('../browser-dependencies.cjs');
const art='art-source/fx251/',dir='reports/fx251/media/';
process.chdir(path.resolve(__dirname,'../..'));
const {heroes}=JSON.parse(fs.readFileSync(art+'metadata.json')),sources={};
const audit=fs.existsSync(art+'provenance.json')?JSON.parse(fs.readFileSync(art+'provenance.json')).heroes:{};
function draw({h,r}){
 return (async()=>{
 const cols=6,dx=218,dy=182;
 const canvas=document.createElement('canvas');canvas.width=cols*dx;canvas.height=46+Math.ceil(r.length/cols)*dy;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#101b24';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.fillStyle='#f1f4f9';ctx.font='bold 21px Segoe UI';ctx.fillText(h.toUpperCase()+'    /    '+r.length+' PNG',12,30);
 ctx.font='15px Segoe UI';ctx.fillStyle='#95c4cd';ctx.fillText('FX251   /   PNG   /   default = 默认形象引用        variant = 皮肤引用        shared = 共用        unbound = 未解析引用',338,28);
 for(const [i,entry] of r.entries()){
  const x=i%cols*dx,y=46+dy*Math.floor(i/cols),im=new Image();
  im.crossOrigin='anonymous';im.src=entry.url;await im.decode();
  const ratio=Math.min(196/im.width,134/im.height),w=Math.round(im.width*ratio),height=Math.round(im.height*ratio);
  ctx.fillStyle=i%2===0?'#26323f':'#212f3a';ctx.fillRect(x+2,y+2,214,178);
  ctx.drawImage(im,x+Math.round((dx-w)/2),y+5+Math.round((134-height)/2),w,height);
  ctx.fillStyle='#f3f6f8';ctx.font='bold 14px Consolas';ctx.fillText(entry.name,x+9,y+155,200);
  ctx.font='13px Consolas';ctx.fillStyle=({default:'#73f2d4',shared:'#f8d36c',variant:'#bbabd9'})[entry.kind]||'#adbccf';
  ctx.fillText(im.width+'x'+im.height+'    '+entry.kind,x+9,y+173);
 }
 return canvas.toDataURL('image/png').split(',')[1];
 })();
}
(async()=>{
 fs.mkdirSync(dir,{recursive:true});
 const rows={},index=[];
 for(const [h,t] of Object.entries(heroes)){
  rows[h]=Object.entries(t).map(([name,src])=>{
   const file=art+'game/'+src,url='https://fx251.invalid/'+src;
   assert.equal(src,'assets/'+W.fileHash(file)+'.png');
   sources[url]=file;
   const kind=audit[h]?.textures[name]?.usage||'';
   return {name,url,kind};
  });
 }
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const pg=await browser.newPage();
  await pg.route('**/*',r=>r.fulfill({contentType:'image/png',path:sources[r.request().url()],headers:{'Access-Control-Allow-Origin':'*'}}));
  for(const [h,r] of Object.entries(rows)){
   const file=dir+h+'.png',data=await pg.evaluate(draw,{h,r});
   fs.writeFileSync(file,Buffer.from(data,'base64'));console.log(file);
   index.push({hero:h,file,sha256:W.fileHash(file),count:r.length});
  }
  fs.writeFileSync(dir+'index.json',JSON.stringify(index,null,2)+'\n');
 }finally{await browser.close()}
})()
