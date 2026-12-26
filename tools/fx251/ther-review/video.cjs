'use strict';
// Export a silent comparison using the browser's local H.264 software encoder.
// One continuous no-B-frame AVC track; sample order must stay chronological.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('../../workflow.cjs'),{chromium}=require('../../browser-dependencies.cjs'),{pathToFileURL}=require('node:url');
const out='reports/fx251/ther-review/',file=out+'特雷西斯普攻_五款同屏.mp4';
process.chdir(path.resolve(__dirname,'../../..'));
const review=JSON.parse(fs.readFileSync(out+'preview.json'));assert(review.passed);
assert.equal(W.fileHash(review.html),review.htmlSHA256);
const w=1504,h=816,fps=30;
const text=s=>Buffer.from(s,'ascii'),pad=n=>Buffer.alloc(n),cat=(...b)=>Buffer.concat(b);
const u=n=>{let q=pad(4);q.writeUInt32BE(n);return q},s=n=>{let q=pad(2);q.writeUInt16BE(n);return q};
const box=(t,...p)=>cat(u(8+p.reduce((a,b)=>a+b.length,0)),text(t),...p),full=(name,flags,...p)=>box(name,u(flags),...p);
function mux(stream,cfg){
 const count=stream.length,rate=fps*1000,dur=count*1000;
 const id=cat(u(65536),u(0),u(0),u(0),u(65536),u(0),u(0),u(0),u(1073741824));
 const ftyp=box('ftyp',text('isom'),u(512),text('isomiso2avc1mp41'));
 const mvhd=full('mvhd',0,pad(8),u(rate),u(dur),u(65536),s(256),pad(10),id,pad(24),u(2));
 const tkhd=full('tkhd',7,pad(8),u(1),u(0),u(dur),pad(16),id,u(w*65536),u(h*65536));
 const mdhd=full('mdhd',0,pad(8),u(rate),u(dur),s(21956),pad(2));
 const hdlr=full('hdlr',0,u(0),text('vide'),pad(12),text('VideoHandler\0'));
 const dinf=box('dinf',full('dref',0,u(1),full('url ',1)));
 const avc=box('avc1',pad(6),s(1),pad(16),s(w),s(h),u(72*65536),u(72*65536),u(0),s(1),pad(32),s(24),s(65535),box('avcC',cfg));
 const stsd=full('stsd',0,u(1),avc),stts=full('stts',0,u(1),u(count),u(1000)),stsc=full('stsc',0,u(1),u(1),u(count),u(1));
 const stsz=full('stsz',0,u(0),u(count),...stream.map(x=>u(x.bytes.length)));
 const keys=stream.flatMap((x,n)=>x.key?[n+1]:[]);assert.equal(keys[0],1);
 const stss=full('stss',0,u(keys.length),...keys.map(u));
 const header=offset=>{
  const stbl=box('stbl',stsd,stts,stss,stsc,stsz,full('stco',0,u(1),u(offset)));
  const minf=box('minf',full('vmhd',1,pad(8)),dinf,stbl);
  return box('moov',mvhd,box('trak',tkhd,box('mdia',mdhd,hdlr,minf)));
 };
 const moov=header(ftyp.length+header(0).length+8);
 return cat(ftyp,moov,box('mdat',...stream.map(c=>c.bytes)));
}
async function encode({w,h,fps}){
 seek(29);view(false);
 if(!combatIntensity)throw Error('Use 70% for the comparison');
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const c=canvas.getContext('2d'),sheet=document.createElement('canvas');sheet.width=960;sheet.height=576;
 const str=(label,x,y,font,color='#fff3e5')=>{c.fillStyle=color;c.font=font;c.fillText(label,x,y)};
 const parts=[];
 function b64(u){let s='';for(let i=0;i<u.length;i+=0x4000)s+=String.fromCharCode(...u.subarray(i,i+0x4000));return btoa(s)}
 let failure,cfg=null;
 const encoder=new VideoEncoder({
  output(chunk,metadata){
   const u=new Uint8Array(chunk.byteLength);chunk.copyTo(u);
   parts.push({key:chunk.type==='key',stamp:chunk.timestamp,data:b64(u)});
   if(metadata.decoderConfig?.description)cfg=b64(new Uint8Array(metadata.decoderConfig.description));
  },error(e){failure=String(e)}
 });
 encoder.configure({codec:'avc1.420028',width:w,height:h,framerate:fps,bitrate:6700000,hardwareAcceleration:'prefer-software',latencyMode:'realtime',avc:{format:'avc'}});
 const timeline=[
  [30,0],[99,.5],[50,1],[50,1],[198,.25],[50,1],[50,1],[32,0]
 ];
 let n=0;
 for(const [count,speed] of timeline)for(let i=0;i<count;i++){
  const f=speed?Math.floor(i*2*speed):29;
  c.fillStyle='#171218';c.fillRect(0,0,w,h);
  c.drawImage(document.querySelector('.mark'),20,13,55,55);
  str('特雷西斯  /  普通攻击特效',94,50,'bold 30px Microsoft YaHei UI');
  str('灰烬交汇    ·    2.5.0 实战动作    /    仅供审核    ·    未正式发布',925,43,'19px Microsoft YaHei','#e0b88a');
  for(let j=0;j<5;j++){
   const x=20+(j%3)*492,y=85+Math.floor(j/3)*360;
   c.fillStyle='#2b2127';c.fillRect(x,y,480,348);
   paint(sheet,j,f);c.drawImage(sheet,x,y,480,288);
   str(pad(j+1),x+14,y+327,'italic bold 28px Georgia',cards[j][3]);
   str(cards[j][0],x+67,y+327,'bold 22px Microsoft YaHei UI');
   str(cards[j][1]+' · '+cards[j][2],x+173,y+325,'16px Microsoft YaHei UI','#dfc9bc');
  }
  const x=1004,y=445;
  c.fillStyle='#2b2127';c.fillRect(x,y,480,348);
  str('实战强度    70%     /     同场景  ·  同动作',x+31,y+51,'18px Microsoft YaHei UI','#e6b482');
  const speedText=speed===0?'命中定格':speed===1?'原速  1×':speed===.5?'慢放  0.5×':'慢放  0.25×';
  str(speedText,x+31,y+123,'bold 39px Microsoft YaHei UI');
  str((f<15?'待机':f<23?'起剑':f<26?'挥斩':f<=29?'命中':f<58?'收剑':'复位')+'    '+pad(f+1)+' / 99',x+32,y+167,'20px Microsoft YaHei UI','#d9c8b9');
  c.fillStyle='#53404a';c.fillRect(x+32,y+191,411,5);c.fillStyle='#e8b27d';c.fillRect(x+32,y+191,411*f/98,5);c.fillRect(x+32+411*26/98,y+186,2,15);
  str('请从 01 至 05 中选一款。',x+31,y+255,'bold 22px Microsoft YaHei UI');
  str('可在离线预览页放大、逐帧或切换强度。',x+31,y+301,'17px Microsoft YaHei UI','#d9c8b9');
  const frame=new VideoFrame(canvas,{timestamp:Math.round(n*1e6/fps),duration:Math.round(1e6/fps)});
  encoder.encode(frame,{keyFrame:i===0||n%60===0});frame.close();n++;
  while(encoder.encodeQueueSize>6&&!failure)await new Promise(r=>setTimeout(r,4));
  if(failure)throw Error(failure);
 }
 await encoder.flush();encoder.close();
 return {cfg,parts,n};
}
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage();await p.goto(pathToFileURL(path.resolve(review.html)).href);
  await p.waitForSelector('body[data-ready="1"]');
  const {parts,cfg,n}=await p.evaluate(encode,{w,h,fps});
  console.log(n,'frames');assert.equal(parts.length,n);assert(cfg);
  const packets=parts.map((x,i)=>{assert.equal(x.stamp,Math.round(i*1e6/fps));return {bytes:Buffer.from(x.data,'base64'),key:x.key}});
  fs.writeFileSync(file,mux(packets,Buffer.from(cfg,'base64')));
  const q=await b.newPage({viewport:{width:w,height:h}});
  await q.goto(pathToFileURL(path.resolve(file)).href);
  const proof=await q.evaluate(async()=>{
   const v=document.querySelector('video');if(!v)throw Error('No video');
   v.pause();v.muted=true;v.removeAttribute('controls');
   return {width:v.videoWidth,height:v.videoHeight,duration:v.duration,samples:[]};
  });
  for(const t of [.5,3.18,6.2,9.63,13.2,proof.duration-.4]){
    await q.evaluate(async t=>{const v=document.querySelector('video');await new Promise((res,rej)=>{const timer=setTimeout(()=>rej(Error('seek timeout')),4000);v.onseeked=()=>{clearTimeout(timer);res()};v.currentTime=t})},t);
    await q.waitForTimeout(60);
    const bytes=await q.screenshot({type:'png'});proof.samples.push([t,W.sha(bytes)]);
  }
  assert.equal(proof.width,w);assert.equal(proof.height,h);assert(Math.abs(proof.duration-n/fps)<.01);
  assert(new Set(proof.samples.map(s=>s[1])).size>=4);
  await q.screenshot({path:out+'video-proof.png'});
  fs.writeFileSync(out+'video.json',JSON.stringify({preview:true,htmlSHA256:review.htmlSHA256,sha256:W.fileHash(file),file,fps,frames:n,codec:'H.264',strength:.7,audio:false,...proof},null,2)+'\n');
  console.log(file,proof);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
