'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('../browser-dependencies.cjs'),W=require('../workflow.cjs');
process.chdir(path.resolve(__dirname,'../..'));
const root='reports/rel253/b1/fx/';
const rows={
 basic:['pc-hellagur','mobile-hellagur','pc-crownslayer','mobile-crownslayer','pc-chongyue','mobile-chongyue','pc-qiubai','mobile-qiubai'],
 shield:['pc-theresis','mobile-theresis'],
 duke:['desktop-duke-q','mobile-simulated-duke-q','desktop-duke-e','mobile-simulated-duke-e']
};
const type=process.argv[2];
const all=rows[type].map(id=>{
 const r=JSON.parse(fs.readFileSync(root+id+'/report.json','utf8'));
 assert(r.passed,id);return {id,images:r.shots.filter(s=>!['before-learn','learned','idle'].includes(s.label)).map(s=>{
  const p=s.file||s.path;assert.equal(W.fileHash(p),s.sha256);
  return {label:s.label,src:'data:image/png;base64,'+fs.readFileSync(p,'base64')};
 })};
});
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});try{
 const page=await b.newPage();
 const data=await page.evaluate(async({all,type})=>{
 const c=document.createElement('canvas'),n=Math.max(...all.map(r=>r.images.length)),w=type==='duke'?500:381,h=type==='duke'?320:231;
 c.width=w*n;c.height=(h+22)*all.length;const g=c.getContext('2d');
 g.fillStyle='#14161c';g.fillRect(0,0,c.width,c.height);g.fillStyle='#fff';g.font='14px Arial';g.imageSmoothingQuality='high';
 for(const [i,row] of all.entries())for(const [j,f] of row.images.entries()){
   const im=new Image();im.src=f.src;await im.decode();const dx=j*w,dy=i*(h+22);
   const sw=type==='duke'?Math.min(910,im.width):Math.min(515,im.width);
   const sh=Math.min(im.height,sw*h/w);
   const sx=(im.width-sw)*.5+(type==='basic'?52:0),sy=Math.max(0,(im.height-sh)/2-(row.id.startsWith('mobile')?16:44));
   g.drawImage(im,sx,sy,sw,sh,dx,dy,w-1,h);
   g.fillText(row.id+'   '+f.label,dx+4,dy+h+16);
 }
 return c.toDataURL('image/png').split(',')[1];
 },{all,type});
 fs.writeFileSync(root+type+'.png',Buffer.from(data,'base64'));
 }finally{await b.close()}
})()
