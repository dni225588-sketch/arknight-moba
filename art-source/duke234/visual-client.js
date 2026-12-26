(function registerRedCourt234(){
 'use strict';
 const files=/* ASSETS_DUKE234 */null;
 const motion={},rigs=new Map(), effects=[], sources=new Set(), buffers=new Map(), tally={};
 let pending=null, last=-1, clock=0, sounds=0;
 const base=files.rigs.duke234,TAU=Math.PI*2;
 MODELS.duke234=base;
 // Idle silhouettes in the supplied straight-alpha pages, measured at ground level.
 // The asymmetric cape must not move the operator off the world origin.
 const metrics={
  duke234:[482,0,0],amber234:[270,-5,0],spawn234:[144,-1,5],
  touch:[193,-5,0],gift:[595,-10,0]
 };
 const poses={
  attack:['A_Attack',.86,1.98,1.9], q:['A_Skill_1',.95,2.57,2],
  e:['A_Skill_2',1.62,3.35,2.1],r:['B_Skill_2_3',6.666667,8.5,2]
 };
 // Reuse the game's native binary loader and its mobile model cache. Only this
 // skeleton needs aliases for the engine's literal Idle / Move commands.
 const oldLoad=loadModel;
 async function loadNative(key){
  const rig=await oldLoad(files.rigs[key]),data=rig.data;
  const [height,bottom,centerX]=metrics[key],ref=MODEL_HEIGHT153.chen;
  const world=key==='duke234'?ref.height*ref.scale:TARGET_H;
  Object.assign(rig,{bottom,centerX,scale:world/height});
  if(key==='duke234'){
   for(const name of ['Idle','Move','Attack','Die']){
    const clip=data.findAnimation('A_'+name);
    if(!clip)throw Error('Missing boss A_'+name);
    if(!data.findAnimation(name))data.animations.push(new spine.Animation(name,clip.timelines,clip.duration));
   }
   for(const [name] of Object.values(poses))if(!data.findAnimation(name))throw Error('Missing cast '+name);
   MODEL_HEIGHT153.duke234={height,scale:rig.scale,centerX,bottom,expansion1517:true};
  }
  rig.state.setAnimation(0,key==='duke234'?'A_Idle':'Idle',true);
  rig.state.apply(rig.skeleton);rig.skeleton.updateWorldTransform();
  return [key,rig];
 }
 async function loadCourt(){
  warmCourtSound234();prepareMasks();
  if(rigs.has('duke234'))return rigs.get('duke234');
  if(pending)return pending;
  pending=Promise.all(Object.keys(metrics).map(loadNative)).then(rows=>{
   for(const [key,rig] of rows)rigs.set(key,rig);
   models.duke234=rigs.get('duke234');
   return models.duke234;
  }).finally(()=>{pending=null});
  return pending;
 }
 loadModel=function(cfg){return cfg===base?loadCourt():oldLoad.apply(this,arguments)};
 const oldAll=loadModels23;
 loadModels23=async function(){const value=await oldAll.apply(this,arguments);if(!RESOURCE_ON_DEMAND197||MOBILE177.current==='duke234')await loadCourt();return value};
 const oldMobile=mobileLegacyHero177;
 mobileLegacyHero177=async function(h){if(h==='duke234'){models.duke234=await loadCourt();return models.duke234}return oldMobile.apply(this,arguments)};
 const type=HERO_UNITS.hu_duke234;
 if(type)Object.assign(type,{modelKey:'duke234',buildKey:undefined,idle:'A_Idle',move:'A_Move',attack:'A_Attack',die:'A_Die',sizeMul:1,barY:8.2});

 // Summons are in LAN.views for client picking, health bars, interpolation and normal fog.
 function bindSummons(snapshot){
  for(const [id,v] of LAN.views){
   if(!v.court234||snapshot.units.some(u=>u.id===id&&u.alive))continue;
   // A missing enemy in a snapshot can simply be hidden by fog. Only animate
   // disappearance on confirmed death or loss of our own always-visible pet.
   if(v.alive&&isVisible(v)&&!gameResult&&(v.team==='A'||snapshot.units.some(u=>u.id===id&&!u.alive)||snapshot.events?.some(e=>e.type==='duke234'&&e.action==='amberBreak'&&e.from===id))){
    window.__MINIONS194?.courtCorpse234({...v,courtTroop234:{rig:rigs.get(v.net.kind)}});
   }
   const i=enemies.indexOf(v);if(i>=0)enemies.splice(i,1);
   LAN.views.delete(id);
  }
  for(const u of snapshot.units){
   if((u.kind!=='amber234'&&u.kind!=='spawn234')||!u.alive||LAN.views.has(u.id))continue;
   const rig=rigs.get(u.kind);if(!rig)continue;
   const gem=u.kind==='amber234',sizeMul=gem?.82:.56;
   const view={...instanceMob(rig),x:u.x,z:u.z,id:enemySeq++,net:u,court234:true,alive:true,face:u.face||1,hp:u.hp,mark:0,
    sizeMul,barY:6*sizeMul+(gem?.60:.40),dieT:0,team:u.team===LAN.me?.team?'A':'E',noBar23:true,
    type:{id:u.kind,name:gem?'血珀':'新生血裔',hp:u.maxHp,range:u.range||0,ad:u.ad||0,atkCd:1,armor:u.armor||0,mr:u.mr||0,
     color:u.team===LAN.me?.team?'#7ae7c1':'#ee5266',sizeMul,gold:0,isHero:false,idle:'Idle',move:'Move',attack:'Attack',die:'Die'}};
   mobPlay(view,'Idle',true);
   if(gem){const s=view.state.setAnimation(1,'Start',false);s.timeScale=1.8;view.state.addEmptyAnimation(1,.08,.95);}
   LAN.views.set(u.id,view);enemies.push(view);
  }
 }
 const oldMobPlay=mobPlay;
 mobPlay=function(v,name,loop){
  if(!v?.court234)return oldMobPlay.apply(this,arguments);
  if(v.anim===name)return;
  const prev=v.state.getCurrent(0);
  if(name==='Idle'&&v.anim==='Attack'&&prev&&!prev.isComplete())return;
  v.anim=name;
  const clip=v.type.id==='amber234'?'Idle':name==='Attack'?'Combat':name;
  const next=v.state.setAnimation(0,clip,loop!==false);
  if(clip==='Combat')next.timeScale=1.8;
 };
 const oldSync=lanSync;
 lanSync=function(s){
  if(!s?.units)return oldSync.apply(this,arguments);
  if(s.time<last-.5)reset();
  last=s.time;
  clock=Math.max(clock,Number(s.time)||0);
  if(rigs.size)bindSummons(s);
  const first=LAN.lastEvent||0;
  const result=oldSync.apply(this,arguments);
  if(LAN.me?.duke234?.possessed&&models.duke234?.state.getCurrent(1))models.duke234.state.clearTrack(1);
  for(const e of s.events||[])if(e.id>first&&e.type==='duke234')event(e,s);
  return result;
 };
 const oldFrame=lanFrame;
 lanFrame=function(dt){
  if(last>=0)clock=Math.max(clock,Math.min(last+.12,clock+Math.min(.12,dt||0)*(Number(gameSpeed)||1)));
  return oldFrame.apply(this,arguments);
 };
 function reset(){
  effects.length=0;last=-1;clock=0;
  for(const src of sources){try{src.stop()}catch(_){}src.onended?.();}
  sources.clear();resetCourtSound234();
  for(const key of Object.keys(motion))delete motion[key];
  rigs.get('duke234')?.state.clearTrack(1);
 }
 const oldClear=combatClear;
 combatClear=function(){reset();return oldClear.apply(this,arguments)};
 const oldStart=lanStartView;
 lanStartView=function(){reset();if(arguments[0]?.units?.some(u=>u.hero==='duke234'))warmCourtSound234();return oldStart.apply(this,arguments)};


 const clips={amberBreak:[.34,1030,97,.67,.16],attack:[.24,435,108,.32,.13],hit:[.19,182,44,.44,.14],guard:[.83,145,315,.13,.23],
  q:[1.2,177,66,.56,.19],e:[.74,77,268,.19,.22],stun:[.35,470,240,.10,.11],r:[.97,72,350,.24,.25],
  take:[.85,350,72,.3,.21],return:[.66,225,54,.46,.22],drain:[.28,160,245,.13,.07]};
 const audioAt={};
 /* NATIVE_COURT_SOUND */
 function sound(action,e){
  if(playCourtSound234(action,e))return;
  const ctx=audioCtx,row=clips[action];if(!ctx||!row||ctx.state!=='running'||sources.size>=10)return;
  const [length,from,to,grit,level]=row;
  const range=Math.hypot(e.x-charX,e.z-charZ);
  if(range>55||ctx.currentTime-(audioAt[action]??-1)<.06)return;
  audioAt[action]=ctx.currentTime;
  let buf=buffers.get(action);
  if(!buf){
   buf=ctx.createBuffer(1,Math.floor(22050*length),22050);
   const d=buf.getChannelData(0);
   let phi=0,noise=0,seed=413077;
   for(let i=0;i<d.length;i++){
    const t=i/22050,f=t/length,b=action==='r'?Math.max(0,t-.35):t;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    noise=.58*noise+.42*(seed/2147483648-1);
    const hz=action==='r'&&b>0?65+255*Math.exp(-b*11):from+(to-from)*(1-Math.exp(-f*4));
    phi+=TAU*hz/22050;
    const env=Math.min(1,t*110)*Math.exp(-f*3.6)*(1-f);
    const chord=.38*Math.sin(phi)+.22*Math.sin(phi*1.498)+.14*Math.sin(phi*2.01);
    d[i]=(chord+grit*noise)*env+(action==='r'&&b>0?Math.min(1,b*150)*Math.exp(-b*8)*(.48*Math.sin(phi)+noise):0);
   }
   buffers.set(action,buf);
  }
  const src=ctx.createBufferSource(),gain=ctx.createGain();
  gain.gain.value=level*(1-range/65);src.buffer=buf;src.connect(gain);gain.connect(ctx.destination);
  trackCourtVoice234(src,gain,action);
  src.start();sounds++;
 }
 function event(e,snap){
  const key=e.action;
  if(!Number.isFinite(e.tx+e.tz+e.x+e.z))return;
  if(key==='rHit'||key==='take'){
   for(let i=effects.length-1;i>=0;i--){
    const a=effects[i];if(a.from!==e.from)continue;
    if(a.action!=='r')continue;
    // A snapshot can deliver both events at once. Match them on the simulation clock.
    const age=Number.isFinite(e.time)&&Number.isFinite(a.time)?e.time-a.time:clock-a.at;
    if(age>.22&&age<.66){
     a.tx=e.tx;a.tz=e.tz;break;
    }
   }
   if(key==='rHit')return;
  }
  const life=key==='take'?.85:key==='r'?.86:Math.max(.08,e.duration||.4);
  if(effects.length>=128)effects.splice(effects.findIndex(a=>a.life<1),1);
  // The paired attack event comes first, immediately before our own visual event.
  const ammo=key==='attack'&&snap.events?.some(b=>b.type==='attack'&&b.from===e.from&&b.to===e.to&&b.hexProjectile206&&b.id<e.id&&b.time===e.time);
  if(!ammo)effects.push({...e,at:clock,life});
  tally[key]=(tally[key]||0)+1;
  sound(key,e);
  const pose=poses[key];
  if(pose){
   const model=e.from===LAN.id?battle:LAN.views.get(e.from);
   if(model?.skeleton?.data&&model.skeleton.data===models.duke234?.data){
    const [name,start,end,rate]=pose;
    // The shared basic attack controller owns track 0. Don't layer a
    // second copy of that animation over the active skill.
    if(key==='attack'){
     const current=model.state.getCurrent(0);
     if(current?.animation?.name===name){
      current.trackTime=Math.max(current.trackTime,start);
      motion[key]=name;
     }
     return;
    }
    const entry=model.state.setAnimation(1,name,false);
    entry.animationStart=start;entry.animationEnd=end;entry.timeScale=rate;
    entry.mixDuration=.055;
    model.state.addEmptyAnimation(1,.1,end-start-.07);
    motion[key]=name;
   }
  }
 }
 const c=uctx,clamp=n=>Math.max(0,Math.min(1,n));
 const dot=(x,y,r,fill)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill()};
 const arc=(x,y,r,a,b,w,color)=>{c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=w;c.strokeStyle=color;c.stroke()};
 function line(x,y,X,Y,w,color){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=w;c.strokeStyle=color;c.stroke()}
 function glow(x,y,r,paint){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,paint);g.addColorStop(1,'rgba(169,0,32,0)');
  dot(x,y,r,g);
 }
 // Faceted thorns echo the silhouette of the original dseed. The dark
 // underpainting keeps thin highlights readable on pale tiles and red carpet.
 function shard(x,y,a,l,w,dark,bright){
  const dx=Math.cos(a),dy=Math.sin(a),mx=x+dx*l*.27,my=y+dy*l*.27;
  c.beginPath();c.moveTo(x,y);c.lineTo(mx+dy*w,my-dx*w);c.lineTo(x+dx*l,y+dy*l);
  c.lineTo(mx-dy*w*.64,my+dx*w*.64);c.closePath();c.fillStyle=dark;c.fill();
  c.beginPath();c.moveTo(mx+dy*w,my-dx*w);c.lineTo(x+dx*l,y+dy*l);
  c.lineTo(mx,my);c.fillStyle=bright;c.fill();
 }
 function crescent(r,w,start,span,dark,bright){
  c.save();c.rotate(start);
  c.beginPath();c.arc(0,0,r,0,span);
  const mid=2*(r-w*.72)-(r-w*.5)*Math.cos(span*.5);
  c.quadraticCurveTo(Math.cos(span*.5)*mid,Math.sin(span*.5)*mid,r-w,0);
  c.closePath();c.fillStyle=dark;c.fill();
  arc(0,0,r,.01,span*.84,w*.27,bright);c.restore();
 }
 function crown(x,y,r){
  c.save();c.translate(x,y);c.scale(r,r);glow(0,0,1.9,'#db003b');
  for(const s of [-1,1]){
   c.save();c.scale(s,1);
   shard(.02,.72,-.97,2.03,.36,'#320b20','#ff334b');
   shard(.08,.62,-.45,1.15,.23,'#8f082d','#ffb293');c.restore();
  }
  shard(0,.94,-Math.PI*.5,2.37,.61,'#500421','#ff254d');
  shard(0,.46,-Math.PI*.5,1.36,.30,'#ff5a66','#fff6ed');c.restore();
 }
 function floor(x,z,r){
  const a=worldToScreen(x,.12,z),b=worldToScreen(x+r,.12,z),d=worldToScreen(x,.12,z+r);
  c.transform(b.x-a.x,b.y-a.y,d.x-a.x,d.y-a.y,a.x,a.y);
 }
 // The six masks were decoded from the attachment's shared effects bundle.
 // Cache one colour pass per texture, never read pixels during an animation.
 const masks=Object.create(null);
 const tints={AVG_blood_07:'#fc2240',AVG_flow_01:'#63041e',trail_05:'#ff3959',star_05:'#ffe4da',ray_78_2:'#f70332',trail_47_AVG:'#ff8f92'};
 let loadingMasks;
 function prepareMasks(){
  if(typeof document==='undefined'||loadingMasks)return;
  loadingMasks=Promise.allSettled(Object.entries(files.materials).map(async ([key,src])=>{
   const img=await loadImage(src),m=document.createElement('canvas');
   m.width=img.width;m.height=img.height;
   const ctx=m.getContext('2d');ctx.drawImage(img,0,0);
   if(key.startsWith('AVG_')){
    const pixels=ctx.getImageData(0,0,m.width,m.height),d=pixels.data;
    for(let i=0;i<d.length;i+=4){
     const x=(i>>2)%m.width,y=Math.floor((i>>2)/m.width);
     const edge=Math.min(x,m.width-1-x,y,m.height-1-y);
     d[i+3]=d[i]*1.85*clamp(edge/15);
    }
    ctx.putImageData(pixels,0,0);
   }
   ctx.globalCompositeOperation='source-in';ctx.fillStyle=tints[key];ctx.fillRect(0,0,m.width,m.height);
   masks[key]=m;
  }));
 }
 function stamp(key,x,y,w,h,angle=0,opacity=1){
  const mask=masks[key];if(!mask)return;
  c.save();c.globalAlpha*=opacity;c.translate(x,y);c.rotate(angle);c.drawImage(mask,-w*.5,-h*.5,w,h);c.restore();
 }
 function smoke(x,y,w,h,angle){
  stamp('AVG_flow_01',x,y,w,h,angle);
 }
 function fracture(x,y,r,f,count){
  const t=1-(1-f)*(1-f);
  glow(x,y,r*(1.18-.47*t),'rgba(255,6,58,.77)');
  for(let i=0;i<count;i++){
   const k=i*2.4+.33,dist=r*t*(.32+.23*Math.sin(i*4));
   shard(x+Math.cos(k)*dist,y+Math.sin(k)*dist+f*f*r*.32,k+.18*f,
    r*(.4+.65*(i%3))*(1-.74*t),r*(.13-.08*t),i%2?'#40021e':'#bd0125',i%2?'#ff234e':'#ffbcb5');
  }
  if(f<.58){
   stamp('star_05',x,y,r*3.5,r*3.5,.41,.94);
   shard(x-r*.7,y+r*.48,-.6,r*1.9,r*.12,'#ff4652','#fff7df');
   glow(x,y,r*(.56-f*.7),'#fffbe7');
  }
 }
 // Pool at ground level, leave the centre translucent and trace only the live boundary.
 function fog(a,t,f){
  const alpha=clamp(t*7)*clamp((1-f)*7),r=a.radius||4.5,h=pxPerWorld(a.tx,a.tz);
  const beat=t*2%1,pulse=Math.pow(1-beat,2);
  c.save();floor(a.tx,a.tz,r);c.globalAlpha=alpha;
  const grad=c.createRadialGradient(0,0,0,0,0,1);
  grad.addColorStop(0,'#2e001124');grad.addColorStop(.45,'#5f011d61');
  grad.addColorStop(.77,'#360016b2');grad.addColorStop(1,'#61001910');
  dot(0,0,1,grad);
  c.save();c.clip();
  for(let i=0;i<8;i++){
   const k=i*2.4+t*.72,d=.51+.23*Math.sin(i*5+t*3);
   c.globalAlpha=alpha*(.40+.19*Math.sin(k+t*2));
   smoke(Math.cos(k)*d,Math.sin(k)*d,1.39,.63,k+1.05);
   if(i%2===0)stamp('AVG_blood_07',Math.cos(k)*d,Math.sin(k)*d,1.14,.74,k-.5,.30+.27*pulse);
  }
  c.restore();
  arc(0,0,.99,0,TAU,.018,'#3e0018aa');
  arc(0,0,.997,0,TAU,.008,'#ff645fb8');
  for(let i=0;i<3;i++){
   const k=i*TAU/3+t*1.8+.21*Math.sin(beat*TAU);
   c.globalAlpha=alpha*(.55+.45*pulse);
   crescent(.974,.073+.055*pulse,k,1.46,'#350011','#e00d31');
   crescent(.91,.032,k+.36,.79,'#8c001c','#ff615d');
  }
  c.restore();
  // Spiny sweeps break into scattered drops rather than a bright star on each tick.
  for(let i=0;i<11;i++){
   const u=(t*1.12+i*.381)%1,k=i*2.4+t*.79,D=r*(.85-.26*u);
   const v=worldToScreen(a.tx+Math.cos(k)*D,(2.2+.74*Math.sin(i))*u,a.tz+Math.sin(k)*D);
   c.globalAlpha=alpha*Math.sin(Math.PI*u)*(.7+.28*pulse);
   if(i%3===0)smoke(v.x,v.y-.55*h,3.5*h,h*2.7,.47*Math.cos(k));
   const l=h*(.35+(1.1+pulse)*(1-u));
   shard(v.x,v.y,-1.7+.61*Math.sin(k),l,h*.1,'#210513','#bc001f');
   dot(v.x+h*.22,v.y-l,h*.055+.32,'#ff514b');
  }
 }
 function convertWave(a,t,f){
  const radius=Math.max(.05,(a.radius||12)*(1-Math.pow(1-clamp(f*1.3),3)));
  const fade=clamp((1-f)*1.45)*clamp(t*14);
  c.save();floor(a.x,a.z,radius);c.globalAlpha=fade;
  arc(0,0,.996,0,TAU,.009,'#9d041bb5');
  for(let i=0;i<4;i++){
   const k=i*TAU/4+f*2.03;
   crescent(.99,.105,k,1.31,'#390214','#ea1428');
   crescent(.972,.03,k+.21,.71,'#92001a','#ff9b86');
   stamp('AVG_flow_01',Math.cos(k+.42)*.84,Math.sin(k+.42)*.84,1.19,.38,k+1.98,.82);
   stamp('AVG_blood_07',Math.cos(k+.31)*.89,Math.sin(k+.31)*.89,.78,.24,k-1.26,.64);
   for(let j=0;j<3;j++){
    const rad=k+.24*j;
    shard(.83*Math.cos(rad),.83*Math.sin(rad),rad+1.13,.19+.035*j,.019,'#260014','#c20b28');
   }
  }
  c.restore();
 }
 function bloodLance(p,q,h,f){
  const dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);
  // Offset from the hand in projection; never overshoot a point-blank target.
  const start=Math.min(1.6*h,len*.39),u=f+start/Math.max(1,len)*(1-f);
  const r=.47*h,l=Math.min(Math.max(0,len*u-start),8*r);
  c.save();c.translate(p.x+dx*u,p.y+dy*u-h*.63*Math.sin(u*Math.PI));
  c.rotate(Math.atan2(dy-1.98*h*Math.cos(u*Math.PI),dx));
  stamp('AVG_flow_01',-.42*l,0,l+3*r,3.7*r,0,.76);
  for(const side of [-1,1]){
   c.beginPath();c.moveTo(-l,side*r*(1.2+.52*Math.sin(f*7)));
   c.bezierCurveTo(-.6*l,-side*r*.79,-l*.3,side*1.6*r,0,0);
   c.quadraticCurveTo(-l*.23,side*r*.08,-l,side*r*.4);c.closePath();
   c.fillStyle=side<0?'#290413':'#880019';c.fill();
  }
  glow(0,0,3.7*r,'#f5002ca8');
  shard(-l,0,0,l+r*.86,r*.82,'#420012','#d40a2a');
  dot(0,0,r*.79,'#21010d');arc(0,0,r*.81,-2.24,2.2,.12*r,'#ff583f');
  shard(-r*1.31,r*.27,0,r*3.06,r*.25,'#9b001b','#ff6552');
  c.restore();
 }
 function bloodImpact(x,y,h,f){
  const k=1-Math.pow(1-f,3);
  stamp('AVG_blood_07',x,y,h*(3+3*k),h*(2+3*k),-.77,1-k*.56);
  glow(x,y,h*2.8,'#d30927aa');
  for(let i=0;i<10;i++){
   const a=2.4*i-.6,d=h*k*(.64+.29*(i%4));
   shard(x+Math.cos(a)*d,y+Math.sin(a)*d+h*f*f,a-.15,h*(3.1-.53*(i%4))*(1-k*.66),h*.16,
    i%2?'#3f0014':'#140716',i%3?'#bd001f':'#ff4541');
  }
  if(f<.34)shard(x-h*1.55,y+h*.53,-.33,3.6*h,h*.105,'#ff2e3b','#ffb389');
 }
 // The same world endpoints drive the telegraph, stream and terminal burst.
 // Keep all axial strokes inside the first-hit point, even on very short casts.
 function column(a,t,f,h){
  const p=worldToScreen(a.x,3.4,a.z),q=worldToScreen(a.tx,3.4,a.tz);
  const dx=q.x-p.x,dy=q.y-p.y,len=Math.max(.01,Math.hypot(dx,dy)),b=t-.35;
  c.translate(p.x,p.y);c.rotate(Math.atan2(dy,dx));
  if(b<0){
   const z=clamp(t/.35);
   c.globalAlpha=.42+.58*z;
   for(const side of [-1,1]){
    const y=h*side*(1.06-.25*z);
    line(0,y,len,y,2.4,'#5b031d');line(0,y,len,y,1.1,'#ff7e66');
    for(let i=0;i<4;i++){
     const d=(i+1-z)*len/4;
     shard(d,y,Math.PI,Math.min(d,2*h),h*.14,'#740520','#ff253f');
    }
   }
   glow(0,0,h*(2+1.27*z),'#f10035');
   for(let i=0;i<8;i++){
    const k=i*2.4+z,r=(4-3.6*z)*h;
    shard(Math.cos(k)*r,Math.sin(k)*r,k+2.84,r*.66,h*.25,'#4b0222','#ff3351');
   }
   shard(-.8*h,0,0,h*(1.1+1.9*z),h*.86,'#9b052a','#ff8388');
   dot(0,0,(.12+z*.36)*h,'#fff4d6');return;
  }
  const reach=len*clamp(.4+b*12),width=Math.max(.75,h*1.25*(1-.82*clamp(b/.51)));
  c.globalAlpha=clamp((1-f)*3.6);
  c.lineCap='butt';
  stamp('trail_47_AVG',reach/2,0,reach,width*5.55,0,.89);
  line(0,0,reach,0,width*3.08,'rgba(218,0,48,.24)');
  // Swept red silhouette and negative spaces replace the old spiral.
  for(let i=0;i<24;i++){
   const side=i%2?1:-1,u=(i*.618+b*(1.35+(i%5)*.23))%1;
   const y=side*width*(.28+1.32*((i*.372)%1)),x=u*reach;
   const l=Math.min(reach-x,(.10+.38*((i*.627)%1))*reach);
   const s=side*width*(.28+.37*Math.sin(i*3.8));
   c.beginPath();c.moveTo(x,y+s);c.lineTo(x+l*.23,y-s*.71);c.lineTo(x+l,y*.81);
   c.lineTo(x+l*.38,y+s*.48);c.closePath();
   c.fillStyle=['#32051b','#990024','#4d071f','#fd1341','#ef4462','#7f0528'][i%6];c.fill();
  }
  for(const [v,color] of [[1.77,'#47061d'],[1.24,'#b90028'],[.83,'#f91237'],[.39,'#ff6772'],[.16,'#ffe0a2']])line(0,0,reach,0,width*v,color);
  for(let i=0;i<10;i++){
   const x=reach*((i*.465+b*2.72)%1),y=width*(i%2?1:-1)*(.24+(i%3)*.32);
   shard(x,y,0,Math.min(reach-x,width*(2+i%5)),width*.14,'#ff183a','#ffefd8');
  }
  glow(0,0,width*2.5,'#ff0b36');
  for(const side of [-1,1]){
   shard(0,0,side*1.68,width*3.22,width*.28,'#e4063a','#ffd8c5');
   shard(reach,0,side*1.89,width*4.62,width*.57,'#800024','#ff2f48');
  }
  fracture(reach,0,2.9*h,clamp(b/.51),14);
 }
 function trail(p,q,h,f,action){
  const progress=clamp(f*(action==='take'?2:1)),r=h*(action==='take'?.70:action==='drain'?.24:.44);
  const dx=q.x-p.x,dy=q.y-p.y,X=p.x+dx*progress,Y=p.y+dy*progress-h*Math.sin(progress*Math.PI);
  const direction=Math.atan2(dy-Math.PI*h*Math.cos(progress*Math.PI),dx);
  const l=Math.min(Math.hypot(dx,dy)*progress,r*8);
  c.save();c.translate(X,Y);c.rotate(direction);
  for(const side of [-1,1]){
   c.beginPath();c.moveTo(-l,side*r*1.88);c.quadraticCurveTo(-l*.46,side*r*.16,0,side*r);
   c.lineTo(r,0);c.quadraticCurveTo(-l*.37,side*r*.12,-l,side*r*1.88);
   c.fillStyle=side<0?'#65011d':'#ae042d';c.fill();
  }
  glow(0,0,3.8*r,'#ff1439');
  stamp('trail_05',-l*.27,0,l+r*4.3,r*4.1);
  shard(-l,0,0,l+r*1.9,r*1.4,'#51031b','#ff3051');
  shard(-r*2,0,0,r*3.85,r*.8,'#f40e3b','#fff7ef');
  c.restore();
 }
 function draw(a,t,f){
  const h=Math.max(1,pxPerWorld(a.tx,a.tz)),action=a.action;
  if(action==='q')return fog(a,t,f);
  if(action==='r')return column(a,t,f,h);
  if(action==='e')return convertWave(a,t,f);
  const end=['attack','guard','stun','drain','hit'].includes(action)?pointOf(a.to):null;
  const dest=end||{x:a.tx,z:a.tz};
  const p=worldToScreen(a.x,action==='drain'?1.7:action==='attack'?5.3:4.15,a.z);
  const y=action==='stun'?7.25:action==='amber'||action==='spawn'?1.2:action==='amberBreak'?2.25:3;
  const q=worldToScreen(dest.x,y,dest.z);
  c.globalAlpha=clamp((1-f)*2.6);
  if(action==='attack'){
   if(!a.painted){a.painted=true;tally.basicPaint=(tally.basicPaint||0)+1}
   c.globalAlpha=clamp((1-f)*9);
   bloodLance(p,q,h,f);
  }else if(action==='drain'||action==='take'){
   trail(p,q,h,f,action);
   if(action==='take'&&f>.4)crown(q.x,q.y-2*h,h*(2.22-1.17*f));
  }else if(action==='guard'){
   glow(q.x,q.y,4*h,'rgba(255,26,71,.45)');
   c.translate(q.x,q.y);
   for(let i=0;i<4;i++){
    crescent(h*3.5,h*.54,t*2+i*TAU/4,1.44,'#680123','#ff5569');
    crescent(h*3.74,h*.18,t*2+i*TAU/4+.5,.78,'#ff3353','#ffd5cf');
   }
  }else if(action==='stun'){
   c.translate(q.x,q.y);c.scale(1,.47);
   arc(0,0,1.5*h,0,TAU,1.8,'#ffc977');
   for(let i=0;i<3;i++){const k=5*t+TAU*i/3;dot(Math.cos(k)*1.5*h,Math.sin(k)*1.5*h,h*.35,'#fe993c')}
  }else if(action==='amber'||action==='spawn'){
   const e=action==='spawn',k=clamp(f*3),r=h*(e?3.5:2.2);
   // Crystal splinters open at the converted seed, even when the new
   // creature has already started tracking an enemy.
   for(let i=0;i<7;i++){
    const dir=-2.86+2.52*i/6,dx=Math.cos(dir)*r*f*.8;
    shard(q.x+dx,q.y+h*.7,dir,r*k*(.63+.55*(i%2))*(1-f*.5),h*(.16+.24*(1-f)),'#55051e',i%2?'#ff1239':'#ff8b91');
   }
   stamp('AVG_blood_07',q.x,q.y-r*.36,r*1.52,r*1.72,0,.89);
   glow(q.x,q.y,r,'#fa244e');
  }else if(action==='amberBreak'){
   fracture(q.x,q.y,h*3.2,f,13);
  }else if(action==='hit'){
   bloodImpact(q.x,q.y,h,f);
  }else if(action==='return'){
   fracture(q.x,q.y,h*3.2,f,12);
  }
 }
 function pointOf(id){
  if(id===LAN.id)return LAN.me?.alive?{x:charX,z:charZ}:null;
  const v=LAN.views.get(id);return v?.alive&&isVisible(v)?v:null;
 }
 function paint(){
  const snap=LAN.snapshot;
  if(!snap||!LAN.active||!rigs.size)return;
  c.save();c.lineJoin=c.lineCap='round';
  for(let i=effects.length-1;i>=0;i--){
   const a=effects[i],t=Math.max(0,clock-a.at),f=t/a.life;
   if(f>=1||a.action==='q'&&a.from===LAN.id&&(!LAN.me?.alive||LAN.me.duke234?.possessed)){effects.splice(i,1);continue}
   c.save();draw(a,t,f);c.restore();
  }
  const mark=LAN.me?.skillCd?.[2]<=.05&&LAN.me?.duke234?.targetId;
  for(const u of snap.units){
   if(u.alive&&u.dukeWave234==='touch'&&u.anim==='move'){
    const body=pointOf(u.id);
    if(body){
     const p=worldToScreen(body.x,.16,body.z),h=pxPerWorld(body.x,body.z);
     if(p.x>-64&&p.x<cssW+64&&p.y>-64&&p.y<cssH+64){
      stamp('AVG_flow_01',p.x-h*.6*(u.face||1),p.y,3.8*h,h,.12*Math.sin(clock*5),.53);
     }
    }
   }
   if(!u.alive||!(mark===u.id||u.badBlood234||u.duke234?.possessed||u.kind==='amber234'||u.kind==='spawn234'))continue;
   const pos=pointOf(u.id);if(!pos)continue;
   const h=pxPerWorld(pos.x,pos.z),v=LAN.views.get(u.id),height=v?.barY||8.2;
   const p=worldToScreen(pos.x,height*CHAR_SCALE,pos.z);
   if(p.x<-90||p.x>cssW+90||p.y<-90||p.y>cssH+90)continue;
   if(v?.court234){
    const gem=u.kind==='amber234',ratio=clamp(u.hp/Math.max(1,u.maxHp));
    const w=Math.round(gem?Math.min(54,Math.max(30,h*3.3)):Math.max(16,h*1.8)),bh=gem?Math.max(4,Math.min(6,Math.round(h*.36))):3;
    const x=Math.round(p.x-w/2),y=Math.round(p.y-bh);
    if(gem){
     // Health drains 4%/s. Show an impact and a trailing segment only for
     // losses above that normal decay, allowing for snapshot HP rounding.
     if(v.courtHP234!==u.hp){
      const prev=v.courtHP234,elapsed=Math.max(0,snap.time-v.courtTime234);
      if(prev-u.hp>1.05+elapsed*.04*u.maxHp){
       v.struck234=clock;v.before234=clamp(prev/u.maxHp);
      }
      v.courtHP234=u.hp;v.courtTime234=snap.time;
     }
     const hit=clock-(v.struck234??-1),base=worldToScreen(pos.x,0,pos.z);
     c.save();floor(pos.x,pos.z,1.69);
     const pulsing=.54+.12*Math.cos(clock*4.8);
     c.globalAlpha=pulsing;glow(0,0,1.18,'#92042f');
     for(let i=0;i<3;i++)crescent(.90,.10,i*TAU/3+.18,1.81,'#3a071d','#f1314b');
     c.restore();
     if(hit<.28){c.save();c.globalAlpha=1-hit/.28;fracture(base.x,base.y-h*2.1,h*1.65,hit/.28,6);c.restore();}
    }
    c.fillStyle='#140f19';c.fillRect(x-1,y-1,w+2,bh+2);
    c.fillStyle='#47202c';c.fillRect(x,y,w,bh);
    if(gem&&clock-v.struck234<.54){
     c.fillStyle='#ffdfb5';c.fillRect(x,y,w*(ratio+(v.before234-ratio)*clamp((.54-clock+v.struck234)*2.7)),bh);
    }
    c.fillStyle=v.team==='A'?'#75e6bf':'#fe5653';c.fillRect(x,y,w*ratio,bh);
    c.fillStyle='rgba(255,255,255,.54)';c.fillRect(x,y,w*ratio,1);
   }
   if(u.badBlood234){
    const r=Math.min(4,Math.max(2,h*.18));
    for(let i=0;i<u.badBlood234;i++){
     const x=p.x+(i-(u.badBlood234-1)/2)*r*3;dot(x,p.y+8,r+1.1,'#55031a');dot(x,p.y+8,r,'#ff5669');
    }
   }
   if(mark===u.id||u.duke234?.possessed)crown(p.x,p.y-30,Math.max(8,Math.min(15,h*.78)));
   if(u.duke234?.possessed){
    c.save();floor(pos.x,pos.z,2.7);arc(0,0,1,0,TAU,.075,'#9c0435');
    for(let i=0;i<8;i++)arc(0,0,.87,clock+i*TAU/8,clock+i*TAU/8+.51,.058,'#fdd37f');
    c.restore();
   }
  }
  c.restore();
 }
 window.__DUKE234_VISUAL={paint,note:k=>{tally[k]=(tally[k]||0)+1},rig:key=>rigs.get(key),status:()=>({
  materials:Object.keys(masks),nativeAudio:courtSoundStatus234(),motion:{...motion},ready:[...rigs.keys()],events:{...tally},active:effects.length,sounds,playing:sources.size,
  summons:[...LAN.views.values()].filter(v=>v.court234).length,
  minions:minions.filter(v=>v.courtTroop234).map(v=>v.minion194.key)
 })};
})();
