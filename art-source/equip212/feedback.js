// Active equipment art lives on the existing transparent combat overlay. Every cue
// comes from an accepted simulation event, including recorded spectator frames.
(function installEquipmentFeedback212(){
  const cue=(shape,color,clip,life,radius)=>({shape,color,clip,life,radius});
  const heal=cue('heal','#87f2bd','p_atk_heal_n',.68,3.2);
  const boost=cue('lift','#f7b768','b_char_atkboost',.58,3.4);
  const ward=cue('ward','#6de3dd','p_atk_mechaxbow_n',.58,2.5);
  const slash=cue('slash','#fac08a','p_imp_slice_n',.41,7);
  const haste=cue('haste','#a3e7ef','p_atk_wrrsrd_n',.51,3.5);
  const skins={
    potion:heal, refill:heal, ironElixir:cue('shield','#e5bc76','b_char_defboost',.7,3.2),
    artsElixir:cue('lift','#c2adff','p_skill_firebuff',.6,3.4), wrathElixir:boost, actualize:cue('lift','#a8b6ff','p_skill_mgcqilpnsd',.67,3.8),
    rally:haste, ghostblade:haste, stasis:cue('crystal','#ffd479','b_char_defboost',2.5,3.4),
    ravenous:slash, tiamat:slash, profane:cue('slash','#dd9df3','p_imp_wrrsrd_h',.43,7),
    stride:cue('slash','#ffa174','p_imp_wrrsrd_n',.42,7), titanic:cue('lift','#f5a36e','b_char_atkboost',.58,3.4),
    randuin:cue('shock','#a9dbea','p_aoe_shieldatk_n',.56,12),
    locket:cue('shield','#edd69b','b_char_defboost',.67,5),
    cleanse:cue('cleanse','#b9f1ee','b_char_healboost',.61,3.1), mikael:cue('cleanse','#8cebc0','b_char_healboost',.61,3.1),
    gunblade:cue('bolt','#ffbb75','p_imp_mechaxbow_h',.32,2.2), rocket:cue('haste','#ffac70','p_atk_smksndrt_n',.42,3.4),
    vow:cue('bond','#9ad8ff','p_atk_wtrbatnchr_n',.62,2.9),
    redemption:cue('target','#94debd','p_skill_mechaxbow_s_aimboost',2.5,8),
    healArea:cue('field','#acf3c5','b_char_healboost',.7,8),
    ward, controlWard:ward, supportWard:ward, farWard:ward, sweep:ward
  };
  const ground=new Set(['redemption','healArea','ward','controlWard','supportWard','farWard']);
  const aimedUnit=new Set(['gunblade','mikael','vow']);
  const live=[],voices=new Set(),seen=new Set(),recent=[];
  const test=new URLSearchParams(location.search).has('expTest');
  let epoch=0,matchKey=null,lastTime=-Infinity,clock=0,timeAt=0,localItems=null;
  const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
  function trace(row,phase){if(test){recent.push({id:row.event.id,kind:row.event.kind,phase,x:row.x,z:row.z});if(recent.length>100)recent.shift();}}
  function muted(){return document.hidden||!LAN.active||!!gameResult||(typeof REPLAY165!=='undefined'&&REPLAY165.active&&(REPLAY165.warming||REPLAY165.busy));}
  function stopVoice(v){if(!voices.delete(v))return;v.source.onended=null;try{v.source.stop();}catch{}v.source.disconnect();v.gain.disconnect();}
  function clear(){epoch++;live.length=0;seen.clear();for(const v of voices)stopVoice(v);matchKey=localItems=null;lastTime=-Infinity;clock=0;}
  function available(u){return !!u&&u.visible!==false;}
  function actor(s,id){return id!=null?s?.units?.find(u=>u.id===id&&available(u)):null;}
  function omniscient(){return (typeof REPLAY165!=='undefined'&&REPLAY165.active&&REPLAY165.vision==='all')||(LAN.spectator&&!(LAN.snapshot?.vision?.length));}
  function groundVisible(s,p){return omniscient()||(s.vision||[]).some(v=>Math.hypot(v.x-p.x,v.z-p.z)<=v.r);}
  function ownTarget(row){return row.event.from===LAN.id&&(row.event.kind==='redemption'||row.event.kind==='healArea');}
  function canShow(row,s){return s&&available(actor(s,row.event.from))&&(row.anchor==null||available(actor(s,row.anchor)))&&(!row.isGround||ownTarget(row)||groundVisible(s,row));}
  function warmInventory(s){
    if(!audioCtx||audioCtx.state!=='running'||muted())return;
    const items=actor(s,LAN.id)?.items||[],signature=items.join('|');
    if(localItems===signature)return;
    localItems=signature;
    for(const id of items){
      const kind=SHOP_ITEMS.find(item=>item.id===id)?.effects160?.active;
      if(skins[kind]){void loadClip37(skins[kind].clip);if(kind==='redemption')void loadClip37(skins.healArea.clip);}
    }
  }
  function listener(s){
    if(typeof REPLAY165!=='undefined'&&REPLAY165.active&&point(REPLAY165.camera))return REPLAY165.camera;
    if(LAN.spectator){
      const forward=camera.getWorldDirection(new THREE.Vector3()),step=-camera.position.y/forward.y;
      if(Number.isFinite(step))return {x:camera.position.x+step*forward.x,z:camera.position.z+step*forward.z};
    }
    return s?.units?.find(u=>u.id===LAN.id)||{x:charX,z:charZ};
  }
  function sound(row,snap){
    const ctx=audioCtx;
    if(muted()||!ctx||ctx.state!=='running')return;
    const ref=listener(snap);
    const ownerCast=ownTarget(row)&&row.event.kind==='redemption';
    if(!ownerCast&&Math.hypot(row.x-ref.x,row.z-ref.z)>52)return;
    const stamp=epoch,requestAt=performance.now();
    const start=buffer=>{
      if(!buffer||stamp!==epoch||ctx.state!=='running'||muted()||!canShow(row,LAN.snapshot)||performance.now()-requestAt>550)return;
      const pos=listener(LAN.snapshot),distance=Math.hypot(row.x-pos.x,row.z-pos.z);
      if(!ownerCast&&distance>52||voices.size>=6)return;
      const g=ctx.createGain(),source=ctx.createBufferSource(),t=ctx.currentTime;
      source.buffer=buffer;source.loop=false;
      const duration=Math.min(buffer.duration,.85),gain=.30*Math.max(ownerCast?.46:.09,1-distance/55);
      g.gain.setValueAtTime(gain,t);g.gain.setValueAtTime(gain,Math.max(t,t+duration-.045));g.gain.linearRampToValueAtTime(0,t+duration);
      source.connect(g);g.connect(ctx.destination);
      const v={source,gain:g,row};voices.add(v);
      source.onended=()=>{voices.delete(v);source.disconnect();g.disconnect();};
      source.start(t,0,duration);trace(row,'audio');
    };
    const clip=row.cue.clip,cached=sound37.buffers.get(clip);
    if(cached)start(cached);else loadClip37(clip).then(start);
  }
  function outcome(e,s){
    const skin=skins[e.kind],source=actor(s,e.from);
    if(!skin||!source||(!source.alive&&e.kind!=='redemption'&&e.kind!=='healArea'))return;
    const isGround=ground.has(e.kind);
    let anchor=source,p=source;
    if(isGround){
      anchor=null;p=e;
      if(!e.equip212&&e.kind.endsWith('Ward'))p=(s.wards160||[]).filter(w=>w.owner===source.id&&w.kind===e.kind).at(-1);
    }else if(aimedUnit.has(e.kind)){
      // Old servers labelled gunblade's target with the nearest ally. Their
      // hit event names the struck unit; never paint that ally as an enemy.
      const hit=e.kind==='gunblade'&&!e.equip212?(s.events||[]).filter(h=>h.type==='hit'&&h.from===e.from&&h.time===e.time&&h.id<e.id).at(-1):null;
      anchor=actor(s,hit?.to||e.to);
      if(!anchor||e.kind==='gunblade'&&anchor.team===source.team)return;
      p=e.equip212?e:anchor;
    }else if(e.equip212)p=e;
    if(!point(p))return;
    const row={event:e,cue:skin,x:p.x,z:p.z,anchor:anchor?.id,isGround,age:Math.max(0,s.time-e.time)};
    if(!canShow(row,s)||row.age>=skin.life)return;
    if(live.length>=28)live.shift();live.push(row);trace(row,'visual');sound(row,s);
  }
  const baseSync=lanSync;
  lanSync=function(s){
    const out=baseSync.apply(this,arguments);
    const key=[LAN.token||'',LAN.room?.code||'',LAN.id||'',LAN.replay||false,LAN.spectator||false].join('/');
    if(key!==matchKey||s.time+1e-5<lastTime){clear();matchKey=key;}
    lastTime=s.time;clock=s.time;timeAt=performance.now();
    warmInventory(s);
    for(const e of s.events||[]){
      if(e.type!=='equipment160'||!Object.hasOwn(skins,e.kind)||!Number.isFinite(e.id)||!Number.isFinite(e.time)||seen.has(e.id))continue;
      seen.add(e.id);if(seen.size>512)seen.delete(seen.values().next().value);
      if(!muted()&&s.time-e.time<.85&&e.time-s.time<.1)outcome(e,s);
    }
    for(const v of voices)if(!canShow(v.row,s))stopVoice(v);
    return out;
  };
  // Use vector paths over the world's projected ground plane. The sweep, shield,
  // cast telegraph and impact silhouettes remain distinct even without color.
  function stroke(c,points,close=false){c.beginPath();for(let i=0;i<points.length;i++)i?c.lineTo(...points[i]):c.moveTo(...points[i]);if(close)c.closePath();c.stroke();}
  function arc(c,r,a=0,b=2*Math.PI){c.beginPath();c.arc(0,0,r,a,b);c.stroke();}
  function art(row,s,t){
    const u=row.anchor&&actor(s,row.anchor), p=u||row;
    const a=worldToScreen(p.x,.16,p.z),vx=worldToScreen(p.x+1,.16,p.z),vz=worldToScreen(p.x,.16,p.z+1);
    if(!Number.isFinite(a.x)||!Number.isFinite(a.y)||a.x< -100||a.y< -100||a.x>cssW+100||a.y>cssH+100)return;
    const kind=row.cue.shape,r=row.cue.radius,color=row.cue.color,c=uctx,scale=Math.max(.1,Math.hypot(vx.x-a.x,vx.y-a.y));
    const fade=(kind==='target'||kind==='crystal')?Math.min(1,(1-t)*10):Math.min(1,(1-t)*2.4);
    c.save();c.translate(a.x,a.y);c.transform(vx.x-a.x,vx.y-a.y,vz.x-a.x,vz.y-a.y,0,0);
    c.strokeStyle=color;c.fillStyle=color;c.globalAlpha=.84*fade;c.lineWidth=Math.max(.11,1.8/scale);c.lineCap='round';c.lineJoin='round';
    const growth=.72+.28*t;
    if(kind==='slash'){
      for(let i=0;i<3;i++){const start=i*2.094+t*.9;arc(c,r*growth,start,start+1.25);arc(c,r*growth-.45,start+.3,start+1.21);}
    }else if(kind==='target'){
      c.setLineDash([.8,.5]);arc(c,r);c.setLineDash([]);c.lineWidth*=1.4;arc(c,r-.48,-Math.PI/2,-Math.PI/2+Math.max(.03,t)*Math.PI*2);
      stroke(c,[[-1,0],[1,0]]);stroke(c,[[0,-1],[0,1]]);
    }else if(kind==='ward'){
      arc(c,r*(.5+.65*t));stroke(c,[[0,-r*.57],[r*.54,0],[0,r*.57],[-r*.54,0]],true);
    }else if(kind==='field'||kind==='shock'){
      arc(c,r*(.25+.75*t));arc(c,r*(.18+.7*t));
      for(let i=0;i<4;i++){const angle=i*Math.PI*.5;c.save();c.rotate(angle);stroke(c,[[r*.55,-.3],[r*.73,0],[r*.55,.3]]);c.restore();}
    }else{
      arc(c,r*growth,Math.PI*.12,Math.PI*.9);arc(c,r*growth,Math.PI*1.12,Math.PI*1.9);
    }
    c.restore();
    const center=worldToScreen(p.x,2.2,p.z), sz=Math.max(7,Math.min(37,pxPerWorld(p.x,p.z)*2.0)),source=actor(s,row.event.from);
    c.save();c.strokeStyle=color;c.globalAlpha=.94*fade;c.lineWidth=1.9;c.lineCap='round';c.lineJoin='round';
    if((kind==='bond'||kind==='bolt')&&source&&source.id!==row.anchor){
      const from=worldToScreen(source.x,2.2,source.z);c.setLineDash(kind==='bond'?[5,4]:[]);stroke(c,[[from.x,from.y],[center.x,center.y]]);c.setLineDash([]);
    }
    c.translate(center.x,center.y);c.scale(sz,sz);c.lineWidth=1.9/sz;
    if(kind==='crystal'||kind==='shield'){
      const v=1+(kind==='crystal'?.05*Math.sin(t*11):t*.2);
      stroke(c,[[0,-1.42*v],[.84*v,-.89*v],[.71*v,.17*v],[0,.74*v],[-.71*v,.17*v],[-.84*v,-.89*v]],true);
      if(kind==='crystal')stroke(c,[[0,-1.42*v],[-.24*v,-.26*v],[0,.74*v],[.24*v,-.26*v]],true);
    }else if(kind==='heal'||kind==='cleanse'||kind==='field'){
      c.translate(0,-t*.48);stroke(c,[[-.38,0],[.38,0]]);stroke(c,[[0,-.38],[0,.38]]);
      if(kind==='cleanse')arc(c,.69,Math.PI*.2,Math.PI*1.8);
    }else if(kind==='haste'||kind==='lift'){
      for(const h of [0,-.55])stroke(c,[[-.4,h+.17-t*.35],[0,h-.15-t*.35],[.4,h+.17-t*.35]]);
    }else if(kind==='bolt'||kind==='bond'){
      stroke(c,[[0,-.55],[.35,0],[0,.55],[-.35,0]],true);
    }
    c.restore();
  }
  const baseDraw=drawUI;
  drawUI=function(){
    const out=baseDraw.apply(this,arguments);
    if(!live.length)return out;
    if(muted()){live.length=0;return out;}
    const speed=LAN.replay&&typeof REPLAY165!=='undefined'?(REPLAY165.playing?REPLAY165.speed:0):(local23?Math.max(0,gameSpeed):1);
    const now=clock+Math.min(.18,(performance.now()-timeAt)/1000)*speed,s=LAN.snapshot;
    for(let i=live.length-1;i>=0;i--){
      const row=live[i],t=Math.max(0,now-row.event.time)/row.cue.life;
      if(t>=1||!canShow(row,s)){live.splice(i,1);continue;}art(row,s,t);
    }
    return out;
  };
  const baseClear=combatClear;
  combatClear=function(){clear();return baseClear.apply(this,arguments);};
  document.addEventListener('visibilitychange',()=>{if(document.hidden){live.length=0;epoch++;for(const v of voices)stopVoice(v);}});
  window.addEventListener('pagehide',clear);
  if(test)window.__EQUIP_FEEDBACK212=Object.freeze({status:()=>({visuals:live.length,voices:voices.size,recent:recent.slice(),kinds:Object.keys(skins)})});
})();

