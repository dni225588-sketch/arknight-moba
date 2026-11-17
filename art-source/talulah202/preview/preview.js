'use strict';
// Isolated visual study: real operator Spine plus traced black-snake textures,
// recomposed by hand; this is not a recreation of Unity particle simulation.
(function(){
 const W=1000,H=560,U=17,hero={x:300,y:339},ally={x:485,y:300},foe={x:425,y:340},scene=document.getElementById('scene');
 const ground=document.getElementById('ground').getContext('2d'),back=document.getElementById('backfx').getContext('2d'),front=document.getElementById('frontfx').getContext('2d');
 const el={stage:document.getElementById('stage'),phase:document.getElementById('phase'),desc:document.getElementById('description'),label:document.getElementById('sceneLabel'),meter:document.getElementById('meter'),clock:document.getElementById('clock')};
 const names=['star_21','fire_29','smoke_26','trail_05','star_02','star_56'],textures={},actors={},state={skill:null,started:0,manual:null,ready:false,failed:[],spec:null};
 const durations={Q:2.4,W:3.2,E:2.1,R:8.5};
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),fade=(v,d)=>clamp(1-Math.abs(v)/d),ease=t=>1-Math.pow(1-clamp(t),3);
 function loadImage(n){return new Promise((resolve,reject)=>{const i=new Image;i.onload=()=>{textures[n]=i;resolve()};i.onerror=()=>reject(Error('缺少纹理 '+n));i.src='fx/'+n+'.png';});}
 function actor(id,variant){return new Promise((resolve,reject)=>{const canvas=document.getElementById(id),gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});if(!gl)return reject(Error('WebGL 不可用'));const renderer=new spine.webgl.SceneRenderer(canvas,gl),assets=new spine.webgl.AssetManager(gl),prefix=variant==='ally'?'units/ally/char_4098_vvana':variant==='enemy'?'units/enemy/enemy_1212_mtrfol_2':'../assets/model/'+variant+'/char_4247_oxi';assets.loadBinary(prefix+'.skel');assets.loadTextureAtlas(prefix+'.atlas');function wait(){if(assets.hasErrors())return reject(Error(JSON.stringify(assets.getErrors())));if(!assets.isLoadingComplete())return requestAnimationFrame(wait);try{const atlas=assets.get(prefix+'.atlas'),data=new spine.SkeletonBinary(new spine.AtlasAttachmentLoader(atlas)).readSkeletonData(assets.get(prefix+'.skel')),skeleton=new spine.Skeleton(data),animation=new spine.AnimationState(new spine.AnimationStateData(data)),a={canvas,gl,renderer,data,skeleton,animation,current:null,last:performance.now()};setAnim(a,'Idle',true);animation.apply(skeleton);skeleton.updateWorldTransform();const off=new spine.Vector2(),size=new spine.Vector2();skeleton.getBounds(off,size);if(!(size.x>0&&size.y>0))throw Error('模型尺寸为空');a.fitSize=size;renderer.camera.position.x=off.x+size.x/2;renderer.camera.position.y=off.y+size.y/2;renderer.camera.zoom=Math.max(size.x/canvas.width,size.y/canvas.height)*1.48;actors[id]=a;resolve();}catch(e){reject(e)}}wait();});}
 function setAnim(a,name,loop){if(!a)return;if(!a.data.findAnimation(name))name='Idle';const key=name+':'+loop;if(a.current===key)return;a.current=key;a.skeleton.setToSetupPose();a.animation.setAnimation(0,name,loop);}
 function moveActor(id,x,y){const e=document.getElementById(id),isEnemy=id==='enemy',half=isEnemy?112:140,foot=isEnemy?194:id==='ally'?245:217;e.style.left=((x-half)/W*100)+'%';e.style.top=((y-foot)/H*100)+'%';}
 function renderActors(now){for(const a of Object.values(actors)){const dt=Math.min(.05,(now-a.last)/1000);a.last=now;a.animation.update(dt);a.animation.apply(a.skeleton);a.skeleton.updateWorldTransform();a.renderer.resize(spine.webgl.ResizeMode.Expand);a.renderer.camera.zoom=Math.max(a.fitSize.x/a.canvas.width,a.fitSize.y/a.canvas.height)*1.48;a.gl.clearColor(0,0,0,0);a.gl.clear(a.gl.COLOR_BUFFER_BIT);a.renderer.begin();a.renderer.drawSkeleton(a.skeleton,false);a.renderer.end();}}
 function floor(){const c=ground;c.clearRect(0,0,W,H);let g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#e9e9e2');g.addColorStop(.52,'#d9ddd8');g.addColorStop(1,'#b9c4c1');c.fillStyle=g;c.fillRect(0,0,W,H);c.save();c.translate(80,-140);c.rotate(-.42);for(let y=-500;y<1200;y+=48)for(let x=-500;x<1700;x+=72){c.fillStyle=((Math.floor(x/72)+Math.floor(y/48))%5===0)?'#bac6c37a':'#f3f2e973';c.fillRect(x+1,y+1,70,46);c.strokeStyle='#7184814a';c.lineWidth=.65;c.strokeRect(x+1,y+1,70,46);}c.restore();c.strokeStyle='#667f83';c.lineWidth=5;c.beginPath();c.moveTo(-80,515);c.lineTo(1010,25);c.stroke();c.strokeStyle='#e5d0a0';c.lineWidth=1;c.beginPath();c.moveTo(-80,508);c.lineTo(1010,18);c.stroke();c.strokeStyle='#fbfcf5aa';c.lineWidth=1;c.beginPath();c.moveTo(110,550);c.lineTo(1000,150);c.stroke();c.fillStyle='#34535118';c.fillRect(0,0,W,26);}
 function shadow(c,x,y,r=38){c.save();c.beginPath();c.ellipse(x,y+2,r,r*.25,0,0,Math.PI*2);c.fillStyle='#11211e48';c.fill();c.restore();}
 function ellipse(c,x,y,rx,ry,color,width=1,dashed=false){c.save();c.strokeStyle=color;c.lineWidth=width;if(dashed)c.setLineDash([6,5]);c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.stroke();c.restore();}
 function sprite(c,name,x,y,w,h,alpha=1,rotation=0,cell=null){const img=textures[name];if(!img||alpha<=0)return;c.save();c.globalCompositeOperation='screen';c.globalAlpha=clamp(alpha);c.translate(x,y);c.rotate(rotation);if(cell!=null){const cw=img.width/4,ch=img.height/4,ix=(cell%4)*cw,iy=Math.floor(cell/4)*ch;c.drawImage(img,ix,iy,cw,ch,-w/2,-h/2,w,h);}else c.drawImage(img,-w/2,-h/2,w,h);c.restore();}
 function bubble(c,x,y,alpha=1){c.save();let g=c.createRadialGradient(x-24,y-38,12,x,y-35,86);g.addColorStop(0,'#f7dfae08');g.addColorStop(.65,'#f8d59a26');g.addColorStop(.89,'#fff1cb95');g.addColorStop(1,'#dc874300');c.fillStyle=g;c.beginPath();c.ellipse(x,y-46,72,84,0,0,Math.PI*2);c.globalAlpha=alpha;c.fill();c.strokeStyle='#ffe6b8b0';c.lineWidth=2;c.stroke();c.strokeStyle='#f0a062b0';c.lineWidth=1;c.beginPath();c.ellipse(x,y-46,62,73,0,.2,Math.PI*1.43);c.stroke();c.restore();}
 function targetCircle(c,x,y,r){c.save();c.fillStyle='#ec955422';c.beginPath();c.ellipse(x,y,r,r*.36,0,0,Math.PI*2);c.fill();ellipse(c,x,y,r,r*.36,'#f5ac6bd0',1.5,true);c.restore();}
 function cone(c,x,y,r,angle){c.save();c.translate(x,y);c.scale(1,.45);c.fillStyle='#e76f4121';c.strokeStyle='#c26639c0';c.setLineDash([7,5]);c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-angle/2,angle/2);c.closePath();c.fill();c.stroke();c.restore();}
 function phase(title,desc){el.phase.textContent=title;el.desc.textContent=desc;el.stage.textContent=title;el.label.textContent=title;}
 function render(t){back.clearRect(0,0,W,H);front.clearRect(0,0,W,H);let x=hero.x,y=hero.y;const k=state.skill,s=state.spec;if(!s)return;moveActor('ally',ally.x,ally.y);document.getElementById('ally').style.visibility=k==='E'?'visible':'hidden';document.getElementById('enemy').style.visibility=k==='E'?'hidden':'visible';setAnim(actors.ally,'Idle',true);if(!k){setAnim(actors.operator,'Idle',true);phase('待机','选择技能查看范围与阶段。');shadow(back,x,y);shadow(back,foe.x,foe.y,28);moveActor('operator',x,y);return;}
  if(k==='Q'){const strike=t<1.05?t-.48:t-1.48;setAnim(actors.operator,(t<.33||t>2)?'Idle':'Attack',t<.33||t>2);targetCircle(back,foe.x,foe.y,s.q.radius*U);ellipse(back,hero.x,hero.y,8*U,8*U*.36,'#6a878777',1,true);phase(t<.35?'强化准备':t<1.05?'第一击 · 范围命中':t<1.35?'再次挥击':'第二击 · 范围命中','两次普攻各在目标周围造成范围伤害，实际命中后叠加标记。');const f=fade(strike,.42);sprite(front,'star_02',foe.x,foe.y-30,130,100,f*.8);sprite(front,'star_21',foe.x,foe.y-34,160,140,f);sprite(front,'fire_29',foe.x,foe.y-35,150,130,f,0,Math.floor(clamp((strike+.18)/.55)*11));sprite(front,'trail_05',foe.x-20,foe.y-52,180,82,f,-.3);}
  else if(k==='W'){const release=t>=1.75;setAnim(actors.operator,release&&t<2.65?'Skill_1':'Idle',!release||t>=2.65);cone(back,hero.x,hero.y,s.w.coneRange*U,s.w.coneAngle*Math.PI/180);if(!release){bubble(front,hero.x,hero.y,Math.min(1,t*4));sprite(front,'star_02',hero.x,hero.y-60,150,140,.24);phase('护盾 · 蓄势','护盾持续期间储存部分实际受击伤害。');}else{const f=fade(t-2.05,.65);phase('二段 · 扇形斩击','向前扇区释放储存伤害，护盾按原时限结束。');sprite(front,'trail_05',hero.x+105,hero.y-43,250,130,f,-.3);sprite(front,'star_21',hero.x+120,hero.y-45,160,135,f);sprite(front,'fire_29',hero.x+112,hero.y-36,180,145,f,0,Math.floor(clamp((t-1.8)/.6)*10));}}
  else if(k==='E'){const travel=ease((t-.25)/.5);x=hero.x+(ally.x-hero.x-70)*travel;y=hero.y+(ally.y-hero.y)*travel;setAnim(actors.operator,t<.85?'Skill_2_Attack':'Idle',t>=.85);ellipse(back,hero.x,hero.y,s.extra.range*U,s.extra.range*U*.36,'#f5ad69af',1.5,true);back.strokeStyle='#e79a55a0';back.lineWidth=2;back.setLineDash([7,6]);back.beginPath();back.moveTo(hero.x,hero.y);back.lineTo(ally.x,ally.y);back.stroke();back.setLineDash([]);ellipse(back,ally.x,ally.y,37,14,'#69c7cc',2);const f=fade(t-.55,.55);sprite(back,'trail_05',x-70,y-34,210,80,f,.05);if(t>.6){bubble(front,ally.x,ally.y,clamp((t-.6)*3));sprite(front,'star_21',ally.x,ally.y-45,110,100,fade(t-.7,.45));}phase(t<.8?'冲向友军':'护盾 · 反击标记','指向范围内友军；路径受墙体约束，抵达后提供护盾。');}
  else if(k==='R'){const launched=t>=s.r.channel;setAnim(actors.operator,launched?'Skill_3_Loop':'Skill_3_Begin',true);const ry=s.r.width*U*.45;back.save();back.fillStyle='#b52f2635';back.strokeStyle='#be5548bd';back.setLineDash([9,6]);back.lineWidth=2;back.beginPath();back.moveTo(hero.x,hero.y-ry);back.lineTo(W,hero.y-ry);back.lineTo(W,hero.y+ry);back.lineTo(hero.x,hero.y+ry);back.closePath();back.fill();back.stroke();back.restore();if(!launched){const strength=.45+.1*Math.sin(t*5);bubble(front,hero.x,hero.y,.4);sprite(back,'smoke_26',hero.x,hero.y-35,220,165,strength);sprite(front,'star_02',hero.x,hero.y-50,170,150,.4);for(let i=0;i<5;i++)sprite(front,'fire_29',hero.x-58+i*27,hero.y-45-(i%2)*28,85,85,.65,0,(Math.floor(t*6)+i)%12);phase('引导 · '+Math.max(0,s.r.channel-t).toFixed(1)+' 秒','原地引导，可被控制或位移打断；范围向指定方向延伸。'); }else{
   phase('火雨 · 定向推进','多波预警、冲击与余烬沿方向穿过判定带；地面判定以虚线边界为准。');
   // Traced source textures, recomposed manually; not original particle simulation.
   const elapsed=t-s.r.channel,speed=s.r.speed*U;
   back.save();back.beginPath();back.rect(hero.x,hero.y-ry,W-hero.x,2*ry);back.clip();
   for(let wave=0;wave<s.r.waves;wave++){
    const age=elapsed-wave*s.r.interval,wx=hero.x+age*speed;
    if(age>=-.5&&age<0){
     const warn=clamp((age+.5)/.5),px=hero.x+65;
     back.fillStyle='rgba(255,128,55,'+(warn*.12)+')';back.fillRect(px,hero.y-ry,W-px,2*ry);
     back.strokeStyle='rgba(255,189,100,'+(warn*.6)+')';back.lineWidth=1.4;back.setLineDash([12,9]);
     for(let row=1;row<4;row++){const py=hero.y-ry+row*ry*.5;back.beginPath();back.moveTo(px,py);back.lineTo(W,py);back.stroke();}back.setLineDash([]);
    }
    if(age<0||wx<hero.x||wx>W+300)continue;
    const lead=Math.min(W,wx),tail=Math.max(hero.x+50,wx-340);
    if(lead>tail){
     const glow=back.createLinearGradient(tail,0,lead,0);glow.addColorStop(0,'#df4d1800');glow.addColorStop(.6,'#f4551835');glow.addColorStop(1,'#ffd59c88');back.fillStyle=glow;back.fillRect(tail,hero.y-ry,lead-tail,ry*2);
     back.strokeStyle='#ffcf8b77';back.lineWidth=2;for(let row=0;row<5;row++){const py=hero.y-ry+(row+.5)*ry*2/5;back.beginPath();back.moveTo(tail,py);back.lineTo(lead,py);back.stroke();}
     // Individual falling embers spread behind the wave front; keep their footprints inside the lane.
     for(let col=0;col<6;col++)for(let row=0;row<4;row++){
      const ix=lead-col*55-20-(row%2)*18,py=hero.y-ry+(row+.5)*ry*.5;
      if(ix<tail||ix<hero.x+80)continue;
      const opacity=.25+.2*(1-col/6);
      sprite(back,'fire_29',ix,py-10,90,70,opacity,0,(Math.floor(age*10)+col*2+row)%12);
      sprite(back,'star_21',ix,py,70,38,opacity);
     }
    }
    for(let row=0;row<5;row++){
     const py=hero.y-ry+(row+.5)*ry*2/5,ix=wx-(row%2)*24;if(ix<hero.x+65||ix>W+90)continue;
     sprite(back,'star_21',ix,py,95,54,.65);sprite(back,'fire_29',ix,py-15,104,82,.78,0,(Math.floor(age*10)+row*2)%12);
     back.strokeStyle='#ffe2aa99';back.lineWidth=2;back.beginPath();back.ellipse(ix,py,29,8,0,0,Math.PI*2);back.stroke();
    }
   }back.restore();
   // Impact centres stay inside the actual width; elevated streaks do not cover the caster.
   front.save();front.beginPath();front.rect(hero.x+100,hero.y-ry-100,W-hero.x-100,2*ry+100);front.clip();
   for(let wave=0;wave<s.r.waves;wave++){
    const age=elapsed-wave*s.r.interval,wx=hero.x+age*speed;if(age<0||wx>W+300)continue;
    for(let row=0;row<5;row++){
     const py=hero.y-ry+(row+.5)*ry*2/5,ix=wx-(row%2)*24;if(ix<hero.x+65||ix>W+90)continue;
     front.strokeStyle='rgba(255,224,171,.72)';front.lineWidth=2.5;front.beginPath();front.moveTo(ix+38,py-82);front.lineTo(ix,py-8);front.stroke();
     front.strokeStyle='rgba(251,119,49,.38)';front.lineWidth=8;front.beginPath();front.moveTo(ix+38,py-82);front.lineTo(ix,py-8);front.stroke();sprite(front,'star_02',ix,py-7,65,45,.45);
    }
   }front.restore();
  }
  }
  shadow(back,x,y);if(k!=='E')shadow(back,foe.x,foe.y,28);if(k==='E')shadow(back,ally.x,ally.y);moveActor('operator',x,y);moveActor('enemy',foe.x,foe.y);el.meter.style.width=(clamp(t/durations[k])*100)+'%';el.clock.textContent=t.toFixed(1).padStart(4,'0')+' / '+durations[k].toFixed(1).padStart(4,'0');
 }
 function play(k){if(!state.ready||!durations[k])return;state.skill=k;state.manual=null;state.started=performance.now();for(const b of document.querySelectorAll('[data-skill]'))b.classList.toggle('active',b.dataset.skill===k);}
 function frame(now){if(state.ready){const k=state.skill,t=k?(state.manual==null?((now-state.started)/1000)%durations[k]:state.manual):0;render(t);renderActors(now);}requestAnimationFrame(frame);}
 document.querySelectorAll('[data-skill]').forEach(b=>b.addEventListener('click',()=>play(b.dataset.skill)));document.getElementById('replay').onclick=()=>state.skill&&play(state.skill);window.addEventListener('keydown',e=>{if(!e.repeat&&durations[e.key.toUpperCase()])play(e.key.toUpperCase());});
 window.preview202={state,play,seek(t){state.manual=Number(t);render(state.manual);},snapshot(){return{skill:state.skill,phase:el.phase.textContent,label:el.label.textContent,hero:document.getElementById('operator').style.cssText,errors:state.failed,ready:state.ready}}};
 Promise.all([fetch('../spec.json').then(r=>{if(!r.ok)throw Error('技能数据未加载');return r.json()}),...names.map(loadImage),actor('operator','front'),actor('ally','ally'),actor('enemy','enemy')]).then(([s])=>{state.spec=s;state.ready=true;floor();moveActor('operator',hero.x,hero.y);moveActor('ally',ally.x,ally.y);moveActor('enemy',foe.x,foe.y);phase('待机','选择技能查看范围与阶段。');requestAnimationFrame(frame);}).catch(e=>{state.failed.push(String(e));el.stage.textContent='资源加载失败';el.desc.textContent=String(e);console.error(e)});
})();
