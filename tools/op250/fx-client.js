(function fx250(){
'use strict';
const c=uctx, art=window.__OP250_ASSETS.heroes, PI=Math.PI, TAU=2*PI;
const styles={
 qiubai:['#0e2944','#82eaff','#edfaff','#ff884d',600],
 hellagur:['#442033','#ec9949','#fff7e5','#ff4432',350],
 chongyue:['#321d16','#e58a35','#fff5c2','#ffe169',104],
 crownslayer:['#21192b','#a71738','#ffc798','#f6464d',210]
};
let fields=[],events={},draws={},sounds={},clock=0,last=0,heroes=[],effects=[];
const playing=new Set(),images=new Map(),clips=new Map(),recent=new Map();
function inc(t,k){t[k]=(t[k]||0)+1}
function warm(k){
 preload250(k);
 for(const [part,src] of Object.entries(art[k].fx))if(!images.has(part)){
   const img=new Image();img.decoding='async';img.src=src;images.set(part,img);
 }
}
function stop(){
 for(const s of playing){try{s.stop()}catch{}s.onended?.()}
 playing.clear();
}
function reset(){
 stop();recent.clear();hot250.clear();played250={};fallback250={};fields=[];heroes=[];clock=last=0;events={};draws={};sounds={};effects=[];
}
const clear=combatClear,start=lanStartView,frame=lanFrame;
combatClear=function(){reset();return clear.apply(this,arguments)};
lanStartView=function(){reset();for(const u of arguments[0]?.units||[])if(styles[u.hero])warm(u.hero);return start.apply(this,arguments)};
lanFrame=function(dt){
 clock=Math.max(clock,Math.min(last+.15,clock+Math.min(.15,dt||0)*(Number(gameSpeed)||1)));
 if(playing.size&&(!LAN.active||document.hidden||gameResult))stop();
 return frame.apply(this,arguments);
};
// User-supplied battle clips, distinct from the CN battle lines. Index slots by
// their wire values (Q, W/Space or E, R, extra E), not their screen position.
const native250={
 qiubai:{
  attack:['p_atk_swordclose_n',.098],far:['p_atk_swordfar_n',.19],stab:['p_atk_swordclosestab_n',.105],strong:['p_atk_swordfar_h',.15],
  hit:['p_imp_swordclose_n',.13],hitFar:['p_imp_swordfar_n',.125],hitStab:['p_imp_swordclosestab_n',.135],
  qiubaiQ:['p_atk_swordfar_h',.195],hit0:['p_imp_swordtie',.135],
  qiubaiE:['p_atk_swordcut_d',.105],hit1:['p_imp_swordcut_d',.096],sheath:['p_imp_swordcutexplode',.177],
  qiubaiR:['b_char_atkboost',.14],hit2:['p_imp_swordfar_h',.109],snow:['p_imp_swordcutexplode',.162]
 },
 hellagur:{
  attack:['p_atk_falchion_n',.18],strong:['p_atk_falchion_s',.13],hit:['p_imp_falchion_n',.112],
  hellagurQ:['p_atk_falchion_h',.17],hit0:['p_imp_falchion_s',.12],
  hellagurE:['b_char_atkboost',.125],block:['p_imp_falchion_s',.125],
  hellagurR:['p_skill_huirenzhan',.156],slash:['p_atk_falchion_s',.063],hit2:['p_imp_falchion_s',.078]
 },
 chongyue:{
  attack:['p_atk_cypunch_n',.69],strong:['p_atk_cypunch_s',.082],hit:['p_imp_cypunch_n',.205],
  chongyueQ:['p_atk_cypunch_d',.207],hit0:['p_imp_cypunch_d',.126],
  chongyueW:['p_atk_cypunch_h',.151],hit1:['p_imp_cypunch_n',.128],drop:['p_imp_cypunch_h1',.146],
  chongyueE:['b_char_atkboost',.135],finish:['p_atk_cypunch_s1',.15],hit3:['p_imp_cypunch_d',.079],
  chongyueR:['p_atk_cypunch_sboost',.131],grab:['p_atk_cypunch_d',.13],slam:['p_imp_cypunch_h',.152],hit2:['p_imp_cypunch_n',.118]
 },
 crownslayer:{
  attack:['p_atk_asndgr_n',.276],strong:['p_atk_asndgr_d',.203],hit:['p_imp_asndgr_n',.155],
  crownslayerQ:['b_char_atkboost',.113],cut:['p_atk_asndgr_d',.224],hit0:['p_imp_asndgr_d',.163],
  crownslayerW:['p_atk_asndgrbm',.175],land:['p_imp_asndgrbm',.094],hit1:['p_imp_asndgr_n',.09],
  crownslayerE:['p_atk_asndgrflh',.149],hit3:['p_imp_asndgr_d',.163],
  crownslayerR:['p_skill_asndgrsmk',.069],smoke:['p_imp_asndgrsmk',.077],moveSmoke:['p_skill_asndgrbm',.09],explode:['p_imp_asndgrbm',.11],hit2:['p_imp_asndgrsmk',.065]
 }
};
const bank250=new Map(),inflight250=new Map(),failed250=new Set(),hot250=new Set();
let played250={},fallback250={};
function preload250(h){
 const ctx=audioCtx;
 if(!ctx||ctx.state==='closed'||hot250.has(h))return;
 hot250.add(h);
 for(const [clip] of Object.values(native250[h])){
   const url=art[h].sfx[clip];
   if(bank250.has(url)||inflight250.has(url))continue;
   const task=fetch(url).then(r=>{if(!r.ok)throw Error(clip);return r.arrayBuffer()})
      .then(b=>ctx.decodeAudioData(b)).then(buf=>{bank250.set(url,buf);failed250.delete(url)})
      .catch(()=>failed250.add(url)).finally(()=>inflight250.delete(url));
   inflight250.set(url,task);
 }
}
function sample250(a,ctx,range){
 const h=a.hero,style=native250[h],u=heroes.find(v=>v.id===a.from);
 const distance=Math.hypot(a.x-a.ox,a.z-a.oz),far=distance>5,stab=distance<=3&&a.id%2;
 let choice=a.action==='cast'?a.key:a.action;
 if(choice==='smoke'&&a.migrated)choice='moveSmoke';
 if(choice==='hit'){
   if(a.slot!=null&&style['hit'+a.slot])choice='hit'+a.slot;
   else if(h==='qiubai')choice=far?'hitFar':stab?'hitStab':'hit';
 }else if(choice==='attack'){
   if(a.empowered||h==='chongyue'&&u?.op250?.activeE||h==='crownslayer'&&u?.op250?.activeQ)choice='strong';
   else if(h==='qiubai')choice=far?'far':stab?'stab':'attack';
 }
 const row=style[choice];if(!row)return false;
 const [clip,gain]=row,url=art[h].sfx[clip],buf=bank250.get(url);
 if(!buf)return false;
 const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf;
 g.gain.value=gain*(1-range/61)*(a.from===LAN.id?1:.68)/Math.sqrt(1+Math.max(0,playing.size-2)*.36);
 s.connect(g);g.connect(ctx.destination);
 s.onended=()=>{playing.delete(s);s.disconnect();g.disconnect()};
 s.start();playing.add(s);recent.set(a.key,ctx.currentTime);inc(sounds,a.key);inc(played250,h+'/'+clip);
 return true;
}
// The oscillator is used only if a clip is unavailable at the start of the event.

function play(a){
 const ctx=audioCtx,range=Math.hypot(a.x-charX,a.z-charZ),key=a.key;
 if(!ctx||ctx.state!=='running'||document.hidden||!(range<=54)||playing.size>=10||
    typeof REPLAY165!=='undefined'&&REPLAY165.active&&(REPLAY165.warming||REPLAY165.busy))return;
 if(ctx.currentTime-(recent.get(key)??-1)<.065)return;
 if(sample250(a,ctx,range))return;
 inc(fallback250,key);
 const hit=a.action==='hit',basic=a.action==='attack'||hit,thump=a.hero==='chongyue',swirl=a.hero==='crownslayer',big=a.slot===2&&!basic;
 let buf=clips.get(key);
 if(!buf){
   const hard=['block','slam','drop','explode','finish','snow','sheath','hit'].includes(a.action);
   const base=styles[a.hero][4]*(basic?1.38:[1,1.34,.76,1.15][a.slot])*(hard?.76:1);
   const dur=basic?.23:big?.77:hard?.36:.48;
   const rate=24000;buf=ctx.createBuffer(1,Math.ceil(dur*rate),rate);
   const wave=buf.getChannelData(0);
   let phase=0,seed=18034,lp=0,slow=0;
   for(let n=0;n<wave.length;n++){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     const t=n/rate,x=t/dur,m=Math.min(1,x*38)*(1-x)**2,attack=Math.exp(-t*(thump?28:16));
     const noise=seed/2147483648-1;lp+=.38*(noise-lp);slow+=.15*(lp-slow);
     phase+=TAU*base*(.68+(thump?1.8:.84)*attack+.09*Math.sin(x*6))/rate;
     const blade=Math.sin(phase)+.31*Math.sin(2.35*phase)+.21*Math.sin(3.69*phase);
     const air=(lp-slow)*(.32+.64*Math.sin(x*PI*1.2)**2);
     const ping=Math.sin(base*TAU*t*1.68)*Math.exp(-x*2.8);
     const tone=thump?.62*blade*attack+.5*slow:swirl?.9*slow+.11*blade*attack:.18*ping+.24*blade*attack;
     wave[n]=m*(tone+air*(thump?.54:1.04)+(hard?.45*lp*attack:0));
   }
   clips.set(key,buf);
 }
 const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf;g.gain.value=(hit?.075:basic?.12:big?.28:.21)*(1-range/61);
 s.connect(g);g.connect(ctx.destination);s.onended=()=>{playing.delete(s);s.disconnect();g.disconnect()};
 s.start();playing.add(s);recent.set(key,ctx.currentTime);inc(sounds,key);
}
function actor(id){
 if(id===LAN.id)return LAN.me?.alive?{x:charX,z:charZ}:null;
 const v=LAN.views.get(id);return v?.alive&&isVisible(v)?v:null;
}
window.__OP250_SNAPSHOT=function(snap,first){
 if(last>snap.time+.3)reset();
 last=snap.time||0;clock=Math.max(clock,last);
 fields=snap.units.find(u=>u.smokeAreas250?.length)?.smokeAreas250||[];
 if(fields.length&&!images.has('crosly_06'))warm('crownslayer');
 heroes=snap.units.filter(u=>styles[u.hero]&&u.kind==='hero'&&u.alive&&u.visible!==false);
 if(!heroes.length)return;
 for(const u of heroes)if(!hot250.has(u.hero))warm(u.hero);
 for(const e of snap.events||[]){
   if(e.id<=first||!(e.op250||e.type==='attack'||e.type==='hit')||e.silent)continue;
   const u=heroes.find(r=>r.id===e.from);if(!u||!actor(u.id))continue;
   if(e.type==='hit'&&!(e.n>0))continue;
   const basic=!e.op250,action=e.action||(basic?e.type:'cast'),key=action==='cast'?e.op250:u.hero+':'+action;
   const ox=e.ox??u.x,oz=e.oz??u.z,x=e.tx??e.x,z=e.tz??e.z;
   if(!Number.isFinite(x+z+ox+oz))continue;
   const life=action==='hit'?.21:e.type==='attack'?.32:action==='slash'?.32:Math.max(.39,Math.min(.84,(e.duration||.3)+.19));
   const a={...e,key,hero:u.hero,ox,oz,x,z,action,at:clock,life};
   if(effects.length>=80)effects.shift();
   effects.push(a);inc(events,key);play(a);
 }
};
function plane(x,z,height=0){
 const a=worldToScreen(x,height,z),b=worldToScreen(x+1,height,z),d=worldToScreen(x,height,z+1);
 c.transform(b.x-a.x,b.y-a.y,d.x-a.x,d.y-a.y,a.x,a.y);
}
function img(key,x,y,w,h,rot=0,alpha=1,half=-1){
 const b=images.get(key);if(!b?.complete||!b.naturalWidth)return;
 c.save();c.translate(x,y);c.rotate(rot);c.globalAlpha*=alpha;
 const ht=b.naturalHeight/(half<0?1:2);
 c.drawImage(b,0,half>0?ht:0,b.naturalWidth,ht,-w/2,-h/2,w,h);c.restore();
}
function stroke(w,color){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function ring(r,p,ratio=1,offset=0){
 c.beginPath();c.arc(0,0,r,offset,offset+TAU*ratio);stroke(.16,p[0]);stroke(.07,p[1]);
}
function burst(r,p,t,n=10){
 for(let i=0;i<n;i++){
  c.save();c.rotate(i*TAU/n+.24);const l=r*(.7+.3*Math.sin(73*i+1));
  c.translate(l*t,0);const w=.11*(1-t)+.025;
  c.beginPath();c.moveTo(-l*.16,0);c.lineTo(0,-w);c.lineTo(l*.21,0);c.lineTo(0,w);
  c.fillStyle=p[i%2?2:3];c.fill();c.restore();
 }
}
function lance(len,w,p){
 if(len<=.01)return;
 c.beginPath();c.moveTo(-.2,0);c.lineTo(len*.28,-w);c.lineTo(len,0);c.lineTo(len*.3,w*.58);c.closePath();
 c.fillStyle=p[0];c.fill();stroke(.062,p[1]);
 c.beginPath();c.moveTo(0,0);c.lineTo(len*.32,-w*.4);c.lineTo(len,0);c.lineTo(len*.39,w*.12);c.closePath();
 c.fillStyle=p[2];c.fill();
}
function crescent(r,w,p,a,angle){
 c.save();c.rotate(a);c.beginPath();c.arc(0,0,r,-angle,angle);
 c.quadraticCurveTo(2*(r-w)-r*Math.cos(angle),0,r*Math.cos(angle),-r*Math.sin(angle));
 c.fillStyle=p[1];c.fill();stroke(.07,p[0]);c.beginPath();c.arc(0,0,r-.08,-angle*.96,angle*.92);stroke(.12,p[2]);c.restore();
}
function blade(s,p,w){
 c.save();plane(s.x,s.z,.25);c.rotate(Math.atan2(s.ez-s.z,s.ex-s.x));
 const l=Math.hypot(s.ez-s.z,s.ex-s.x);
 lance(l,w,p);img('dilie_46',l*.5,0,l,1.1,0,.75,1);c.restore();
}
function projection(k,x,z,h,opacity,flip){
 const q=worldToScreen(x,.1,z),s=pxPerWorld(x,z)*h;
 c.save();c.translate(q.x,q.y);if(flip)c.scale(-1,1);
 img(k,0,-s*.45,s,s,0,opacity);c.restore();
}
function onScreen(x,z){
 const b=worldToScreen(x,0,z),pad=pxPerWorld(x,z)*19;
 return b.x>-pad&&b.y>-pad&&b.x<cssW+pad&&b.y<cssH+pad;
}
function smoke(r){
 const p=styles.crownslayer;
 if(r&&onScreen(r.x,r.z)){
  c.save();plane(r.x,r.z,.16);
  const g=c.createRadialGradient(0,0,0,0,0,r.r);g.addColorStop(0,'#190e2040');g.addColorStop(.82,'#150e2459');g.addColorStop(1,'#100b1e10');
  c.fillStyle=g;c.beginPath();c.arc(0,0,r.r,0,TAU);c.fill();
  img('crosly_06',0,0,r.r*2,r.r*2,clock*.31,.59);
  for(let i=0;i<5;i++){
    const k=clock*.52+i*TAU/5;
    img('crosly_11',7*Math.cos(k),7*Math.sin(k),11,7,-k,.29);
    ring(12,p,.125,k*.9+i*.125);
  }
  c.restore();
 }
}
function persistent(u){
 const s=u.op250,pos=actor(u.id);if(!s||!pos)return;
 const p=styles[u.hero];
 if(s.smoke)smoke(s.smoke);
 if(u.hero==='qiubai'){
  c.save();c.globalAlpha=.53;for(const a of s.slashes)blade(a,p,.14);c.restore();
 }
 for(const mark of s.marks||[]){
  const v=actor(mark.id);if(!v||!onScreen(v.x,v.z))continue;
  c.save();plane(v.x,v.z,.22);
  if(u.hero==='qiubai'){
   for(let i=0;i<5;i++){c.rotate(TAU/5);crescent(1.9,.55,p,clock*.55,.43)}
  }else for(let j=0;j<mark.n;j++)ring(2.2,p,.13,clock*.55+TAU*j/5);
  c.restore();
 }
 if(!onScreen(pos.x,pos.z))return;
 c.save();plane(pos.x,pos.z,.3);
 if(u.hero==='qiubai'&&s.activeR){
  for(let i=0;i<3;i++)ring(2.4,p,.24,clock*2+i*TAU/3);
  burst(3.2,p,(clock*.9)%1,6);
 }else if(u.hero==='hellagur'&&s.activeE){
  for(let i=0;i<2;i++)crescent(3,.46,p,clock*3+i*PI,1.38);
 }else if(u.hero==='chongyue'&&(s.activeE||s.empower)){
  img('char_chyue_huan',0,0,6,6,clock*2,.78);
 }else if(u.hero==='crownslayer'&&s.activeQ){
  for(let i=0;i<3-s.count;i++)ring(2.45,p,.17,clock*1.6+i*TAU/3);
 }
 c.restore();
}
function draw(a,t){
 const {x,z,ox,oz,action,key,hero:h}=a,p=styles[h];
 if(!onScreen(x,z)&&!onScreen(ox,oz))return;
 const theta=Math.atan2(z-oz,x-ox),len=Math.hypot(x-ox,z-oz),v=1-(1-t)**3;
 inc(draws,key);c.save();c.globalAlpha=Math.min(1,(1-t)*1.75);
 if(action==='hit'){
  plane(x,z,2.25);burst(2.1,p,v,6);c.rotate(theta-.48);c.translate(-.95,0);lance(2,.21,p);
 }else if(action==='attack'){
  const r=Math.min(len,7.6);
  plane(ox,oz,2.2);c.rotate(theta);
  if(h==='chongyue'){
   img('char_chyue_huan',r*v,0,3.7,3.7,v*PI,.95);lance(r,.47,p);
  }else{
   crescent(Math.max(1.55,r),.68,p,(v-.68)*(a.id%2?1:-1),.69);
   if(h==='crownslayer')img('crosly_10',r-.6,0,3.8,4.9,theta,.72);
   if(h==='hellagur')img('helage_03',r*.6,0,r*1.27,2.7,0,.7);
  }
 }else if(h==='qiubai'){
  if(action==='sheath'){
   for(const [i,b] of a.slashes.entries()){
    blade(b,p,.5);const n=a.slashes[(i+1)%a.slashes.length];
    if(a.slashes.length>1&&Math.hypot(n.x-b.ex,n.z-b.ez)>.08)blade({x:b.ex,z:b.ez,ex:n.x,ez:n.z},p,.32);
   }
   plane(x,z,.26);burst(4,p,v);
  }else if(a.slot===2){
   plane(x,z,.24);const r=action==='snow'?9:4;
   burst(r,p,v,18);ring(r*v,p);
   for(let i=0;i<3;i++)crescent(r*(.36+.64*v),.5,p,i*TAU/3+v*1.65,1);
  }else{
   if(a.slot===1)projection('qiubai_01',ox,oz,8.5,.68,x<ox);
   plane(ox,oz,a.slot===0?1.4:.7);c.rotate(theta);
   const l=len*Math.min(1,.44+v*2.5);img('dilie_46',l*.5,0,l,2.35,0,.65,0);lance(l,.59,p);
   img('dilie_46',l/2,0,l,1.46,0,.94,1);
   c.translate(l,0);burst(2.2,p,t,7);
  }
 }else if(h==='hellagur'){
  plane(ox,oz,a.slot===1?.41:1.55);c.rotate(theta);
  if(a.slot===1){
   ring(3*v,p);crescent(3.1,.75,p,v*TAU,1.5);if(action==='block')burst(5,p,v,12);
  }else if(a.slot===2&&action==='cast'){
   img('helage_03',len/2,0,len,1.6,0,.68);ring(2.6*(1-v)+.3,p);
  }else{
   const q=a.slot===0,progress=q?Math.min(1,t*a.life/Math.max(.1,a.duration||.47)):Math.min(1,3*v);
   const l=Math.max(.2,len*progress);
   img('helage_03',l*.5,0,l,4,0,.88);
   img(a.index%2?'helage_02':'helage_01',l-.9,0,6,6,(a.index%2?1:-1)*.43,.91);
   lance(l,.42,p);crescent(Math.max(1,l),.41,p,0,Math.min(1,2/l));
  }
 }else if(h==='chongyue'){
  const hit=action==='drop'||action==='slam',end=action==='finish',fist=a.slot===0;
  if(!hit)projection(['chyue_01','chyue_02','chyue_03','chyue_03'][a.slot],ox,oz,a.slot===2?11:8,.62,x<ox);
  if(hit){plane(x,z,.22);ring(4*v,p);burst(5,p,v,15);img('char_chyue_huan',0,0,8*v,8*v,v*2,.96);}
  else{
   plane(ox,oz,1.2);c.rotate(fist?Math.atan2(a.dz,a.dx):theta);
   if(fist||a.slot===2){
    const l=fist?len+3:len;
    if(fist)c.translate(len,0);
    const w=fist?3:l;
    lance(w,.64,p);img('char_chyue_huan',w*v,0,4.3,4.3,3*v,.87);c.translate(w,0);burst(2.1,p,t,8);
   }else if(a.slot===1||end){
    const r=end?8:a.r||7;const arc=end?PI/4:PI*55/180;
    for(let i=0;i<3;i++)crescent(r*(.42+v*.58-i*.14),.48,p,0,arc);
   }else{ring(3*v,p);img('char_chyue_huan',0,0,7,7,v*3,.98);}
  }
 }else{
  if(action==='smoke'||action==='land'||action==='explode'||a.slot===2){
   const r=action==='land'?4.5:12;
   plane(x,z,.15);ring(r*v,p);burst(r,p,v,16);
   img('crosly_06',0,0,r*2*v,r*2*v,-v*1.4,.75);
   if(action==='explode')for(let i=0;i<4;i++)crescent(12*(1-v*.7),.8,p,PI/2*i+v*2,.7);
  }else if(a.slot===0&&action==='cast'){
   projection('crosly_01',ox,oz,8,.65,false);
   plane(ox,oz,.25);img('crosly_11',0,0,8,6,t*1.2,.9);ring(2.8*v,p);
  }else{
   projection(a.slot===1?'crosly_02':'crosly_03',ox,oz,8,.58,x<ox);
   plane(ox,oz,1.6);c.rotate(theta);
   img('crosly_04',len/2,0,len,2.25,0,.91,1);
   img('crosly_04',len/2,0,len,1.6,0,.96,0);
   if(a.slot===1)img('crosly_05',len*v,0,2,4,PI*.5,.98);
   else{lance(len,.36,p);img('crosly_10',len,0,4,5,.7-v,.84)}
  }
 }
 c.restore();
}
function paint(){
 if(!LAN.active||!LAN.snapshot)return;
 if(!effects.length&&!heroes.length&&!fields.length)return;
 c.save();c.lineJoin='round';
 for(const r of fields)smoke(r);
 for(const u of heroes)persistent(u);
 for(let i=effects.length-1;i>=0;i--){
  const a=effects[i],t=(clock-a.at)/a.life;
  if(t>=1){effects.splice(i,1);continue}
  if(t>=0)draw(a,t);
 }
 c.restore();
}
window.__OP250_FX={paint,status:()=>({native:{played:{...played250},fallback:{...fallback250},pending:inflight250.size,missing:[...failed250]},events:{...events},draws:{...draws},sounds:{...sounds},active:effects.length,playing:playing.size,loaded:[...images].filter(([,v])=>v.naturalWidth>0).map(([k])=>k)})};
})();
