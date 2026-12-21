'use strict';
(() => {
  const $ = s=>document.querySelector(s);
  const G=Hall, art=$('#art'), cv=$('canvas'), c=cv.getContext('2d');
  const nav=[...document.querySelectorAll('[data-id]')], keys=new Set();
  const tau=2*Math.PI, unit=(x,y)=>({x,y});
  const notes = [
    ['王座之下，单人赴战','从南侧入场，直面王座前的大君。外缘金线是走位边界，四角血棺负责引导血线。场内无兵线、塔和障碍。'],
    ['看准起手，向侧面走','大君朝你所在的位置挥出扇形斩。开始后方向锁定，横向离开红区。距离越远，需要走的路越长。'],
    ['离开交点，走向四边','对角的血棺两两相连，血线同时贯穿场心。往上、下、左、右走，避开两条斜线。'],
    ['先入内圈，再冲出去','外环先被血潮淹没，随后内圈爆发。以地上的金环为界，第一波过后立即换到外侧。']
  ];
  let id=0, step=0, mode='ready', p={...G.spawn}, dest=null, angle=G.lock(p);
  let battle=false, clean=false, frame=0, last=0, left=0, result=[], flash=0;
  let w,h,sc,sq,ox,oy,dpr,stencil;
  const at = a=>unit(ox+a.x*sc,oy+a.y*sc*sq);
  const world = a=>at(G.project(a));
  const plane = (x,y)=>G.unproject(unit((x-ox)/sc,(y-oy)/sc/sq));
  const pressed=(btn,flag)=>btn.setAttribute('aria-pressed',String(flag));
  const running=()=>mode==='playing';
  function resize(){
    w=cv.clientWidth; h=cv.clientHeight; if(!w||!h) return;
    dpr=Math.min(window.devicePixelRatio||1,2.5);
    cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
    // Align the upper and lower gold rims. Combat framing preserves vertical ground span.
    sq=battle?Math.sin(.78):1;
    sc=battle?Math.min(w/1080,h/(58.17*(425/22)*sq)):Math.min(w/1170,h/1180);
    ox=w/2-627*sc; oy=h/2-590*sc*sq;
    const pattern=document.createElement('canvas');
    pattern.width=pattern.height=12;
    const pen=pattern.getContext('2d');
    pen.strokeStyle='#ffe7bc50';pen.lineWidth=1;
    pen.moveTo(0,12);pen.lineTo(12,0);pen.stroke();
    stencil=c.createPattern(pattern,'repeat');
    schedule();
  }
  function line(path,color,width,dash=[]){
    c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=width;c.stroke(path);c.setLineDash([]);
  }
  function polygon(points,path=new Path2D()){
    points.forEach((v,i)=>{const q=world(v);i?path.lineTo(q.x,q.y):path.moveTo(q.x,q.y)});
    path.closePath();return path;
  }
  const polar=(o,r,a)=>unit(o.x+r*Math.cos(a),o.y+r*Math.sin(a));
  function circle(r,path){
    return polygon(Array.from({length:192},(_,i)=>polar(unit(0,0),r,tau*i/192)),path);
  }
  function hazard(){
    if(id===1){
      const points=[G.boss];
      for(let i=0;i<=64;i++) points.push(polar(G.boss,G.reach,angle+(i/32-1)*G.halfAngle));
      return polygon(points);
    }
    if(id===2){
      const a=G.R,k=G.halfBeam*Math.SQRT2;
      // Single outline for the beam union. No overlap seam or double hit in the middle.
      return polygon([[0,-k],[a,-a-k],[a,-a+k],[k,0],[a,a-k],[a,a+k],
        [0,k],[-a,a+k],[-a,a-k],[-k,0],[-a,-a+k],[-a,-a-k]].map(([x,y])=>unit(x,y)));
    }
    return step===0?circle(G.ring,circle(G.R)):circle(G.ring);
  }
  function drawWarning(bound){
    c.save();c.clip(bound);
    const z=hazard(), pct=running()?1-left/G.duration(id,step):0;
    c.fillStyle=mode==='done'?'#9b051855':'rgba(185,4,32,'+(.54+pct*.24)+')';c.fill(z,'evenodd');
    c.fillStyle=stencil;c.fill(z,'evenodd');
    if(flash>0 && mode==='done'){
      c.fillStyle='rgba(255,184,115,'+flash*.85+')';c.fill(z,'evenodd');
    }
    line(z,'#360410db',5);line(z,'#fa373d',3.2);line(z,'#fff2c2',1.4);
    if(running()){
      c.clip(z,'evenodd');
      // Only the moving fine line indicates time. The striped footprint is always authoritative.
      let trace;
      if(id===1){
        trace=new Path2D();
        for(let i=0;i<=64;i++){
          const a=world(polar(G.boss,G.reach*pct,angle+G.halfAngle*(i/32-1)));
          i?trace.lineTo(a.x,a.y):trace.moveTo(a.x,a.y);
        }
      } else if(id===2) trace=circle(G.R*(1-pct));
      else trace=circle(step===0?G.R-(G.R-G.ring)*pct:G.ring*pct);
      line(trace,'#fff4ccaf',2);
    }
    c.restore();
    if(id===2){
      for(const [x,y] of [[145,144],[1109,144],[143,1006],[1109,1006]]){
        const a=at(unit(x,y)), edge=G.R/Math.SQRT2;
        const b=world(unit(x<627?-edge:edge,y<590?-edge:edge));
        const ray=new Path2D();
        ray.moveTo(a.x,a.y);ray.lineTo(b.x,b.y);
        line(ray,'#510517ad',6);line(ray,'#fc3b3f',3);line(ray,'#fff2bd',1);
        const r=Math.max(10,sc*44);
        const glow=c.createRadialGradient(a.x,a.y,0,a.x,a.y,r);
        glow.addColorStop(0,'#fff7d6');glow.addColorStop(.28,'#ff2929ee');glow.addColorStop(1,'#f0012000');
        c.fillStyle=glow;c.fillRect(a.x-r,a.y-r,2*r,2*r);
      }
    }
  }
  function marker(pos,enemy,label){
    const a=world(pos), size=Math.max(.68,Math.min(1.35,sc*1.6))*(enemy?1.1:1);
    const fg=enemy?'#ffd69e':'#c8ffff', trim=enemy?'#ff3d46':'#32e5eb';
    c.save();c.translate(a.x,a.y);c.scale(size,size);
    const ground=new Path2D();
    ground.ellipse(0,0,20,20*sq,0,0,tau);
    c.shadowColor='#000b';c.shadowBlur=7;c.shadowOffsetY=2;
    c.fillStyle='#09081485';c.fill(ground);line(ground,'#000b',3);line(ground,trim,1.6);
    const badge=new Path2D();
    badge.arc(0,0,15,0,tau);c.fillStyle=enemy?'#510c1b':'#063140';c.fill(badge);
    c.shadowBlur=0;c.shadowOffsetY=0;line(badge,fg,1.2);
    const icon=new Path2D(enemy?'M-10 -6L-4 -2 0 -10 4 -2 10 -6 7 5 -7 5Z M-6 7H6V9H-6Z':'M0 -11L9 8 0 4 -9 8Z');
    c.fillStyle=fg;c.fill(icon);
    if(label){
      c.scale(1/size,1/size);
      const y=(enemy?-1:1)*(23*size+13);
      c.font='bold '+(w<500?'11':'13')+'px "Microsoft YaHei UI",sans-serif';
      c.textAlign='center';c.textBaseline='middle';
      const l=c.measureText(label).width/2+10;
      c.fillStyle='#0b0b11ed';c.fillRect(-l,y-11,l*2,22);c.fillStyle=trim;c.fillRect(-l,y+(enemy?10:-11),l*2,1.5);
      c.fillStyle=fg;c.fillText(label,0,y);
    }
    c.restore();
  }
  function paint(){
    if(!art.naturalWidth||!sc)return;
    c.setTransform(dpr,0,0,dpr,0,0);
    c.clearRect(0,0,w,h);
    const iw=1254*sc,ih=iw*sq;
    c.drawImage(art,ox,oy,iw,ih);
    // Blend the square artwork into the surrounding vignette on ultrawide screens.
    c.save();c.globalCompositeOperation='destination-in';
    const g=c.createLinearGradient(ox,0,ox+iw,0);
    g.addColorStop(0,'transparent');g.addColorStop(.087,'black');g.addColorStop(.913,'black');g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(0,0,w,h);c.restore();
    if(clean)return;
    const bound=circle(G.R);
    if(id)drawWarning(bound);
    line(bound,'#2d130bce',3.5);line(bound,'#ffdb98',1.4);
    if(dest){
      const a=world(p),b=world(dest),z=new Path2D();
      z.moveTo(a.x,a.y);z.lineTo(b.x,b.y);line(z,'#baffff',1.7,[5,4]);
      const cursor=new Path2D();cursor.ellipse(b.x,b.y,8,8*sq,0,0,tau);line(cursor,'#053943',4);line(cursor,'#afffff',2);
    }
    marker(G.boss,true,id?'':'血魔大君');
    marker(p,false,id?'':'干员');
    if(id&&mode!=='done') {
      const a=world(p), hit=G.inside(id,step,angle,p), dot=new Path2D();
      dot.arc(a.x,a.y,2.6,0,tau);line(dot,'#09111b',2);c.fillStyle=hit?'#ff5544':'#25edbf';c.fill(dot);
    }
  }
  function text(node,value){if(node.textContent!==value)node.textContent=value}
  function update(){
    const danger=G.inside(id,step,angle,p);
    const state=$('#state'),phase=$('#phase'),done=mode==='done';
    const t=G.duration(id,step),hurt=result.filter(Boolean).length;
    let msg='自由走位',meta='开场间距 20',kind='',bar=1;
    if(id){
      msg=danger?'处于红区':'当前安全';kind=danger?'bad':'good';
      meta=(id===3?(step?'内圈 ':'外环 '):'')+(running()?left:t).toFixed(2)+' s';
      if(running()){
        bar=left/t;
        if(step===1)msg=(result[0]?'首波命中':'首波躲开')+' · '+msg;
      } else if(done){
        msg=hurt?(id===3?'被击中 '+hurt+' 波':'被击中'):(id===3?'两波均已避开':'成功避开');
        kind=hurt?'bad':'good';meta='判定结束';bar=0;
      } else msg='预演 · '+msg;
    }
    state.dataset.kind=kind;text(state,msg);text(phase,meta);
    $('#bar').style.transform='scaleX('+bar+')';
    text($('#play'),!id?'试走第一招':running()?'停止预演':done?'再试一次':'开始躲避');
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(tick)}
  function move(dt){
    const held=(a,b)=>Number(keys.has(a)||keys.has(b));
    let dx=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),dy=held('KeyS','ArrowDown')-held('KeyW','ArrowUp');
    const manual=!!(dx||dy);
    if(manual)dest=null;
    else if(dest){dx=dest.x-p.x;dy=dest.y-p.y}
    else return;
    const d=Math.hypot(dx,dy),dist=dt*G.speed;
    if(!manual&&d<=dist){p=dest;dest=null}
    else if(d>0)p=G.clamp(unit(p.x+dx*dist/d,p.y+dy*dist/d));
  }
  function tick(now){
    frame=0;
    let dt=last?Math.max(0,(now-last)/1000):0;
    last=now;
    // Resolve movement exactly to each hit instant even across long frames.
    while(dt>0){
      const part=running()?Math.min(dt,left):dt;
      move(part);dt-=part;flash=Math.max(0,flash-part);
      if(!running())break;
      left-=part;
      if(left<=1e-8){
        result.push(G.inside(id,step,angle,p));
        if(id===3&&!step){step=1;left=G.duration(id,step)}
        else{mode='done';flash=.32}
      }
    }
    if(mode==='ready')angle=G.lock(p);
    paint();update();
    if(running()||dest||keys.size||flash>0)schedule();else last=0;
  }
  function showClean(val){
    clean=val;pressed($('#clean'),clean);text($('#clean span'),clean?'显示标记':'纯净地图');
    if(clean){keys.clear();dest=null;if(running())select(id,true)}
    schedule();
  }
  function select(next,keepClean=false){
    if(!keepClean)showClean(false);
    id=next;step=0;mode='ready';flash=0;result=[];angle=G.lock(p);left=0;
    nav.forEach((btn,i)=>pressed(btn,i===id));
    text($('#tip'),notes[id][0]);text($('#desc'),notes[id][1]);
    update();schedule();
  }
  function play(){
    if(running()){select(id);return}
    select(id||1);mode='playing';last=performance.now();left=G.duration(id,0);schedule();
  }
  function reset(){p={...G.spawn};keys.clear();dest=null;select(id)}
  function view(flag){
    battle=flag;pressed($('#battle'),flag);pressed($('#plan'),!flag);resize();
  }
  function aim(e){
    if(clean)return;
    const rect=cv.getBoundingClientRect();
    dest=G.clamp(plane(e.clientX-rect.left,e.clientY-rect.top));keys.clear();
    if(!last)last=performance.now();schedule();
  }
  cv.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0){cv.setPointerCapture(e.pointerId);aim(e)}});
  cv.addEventListener('pointermove',e=>{if(cv.hasPointerCapture(e.pointerId))aim(e)});
  nav.forEach((btn,i)=>btn.onclick=()=>select(i));
  $('#play').onclick=play;$('#reset').onclick=reset;
  $('#battle').onclick=()=>view(true);$('#plan').onclick=()=>view(false);
  $('#clean').onclick=()=>showClean(!clean);
  // A quick drag can suppress the next synthetic click on touch screens.
  // Handle taps once on release, while leaving native mouse and keyboard clicks intact.
  document.querySelectorAll('button').forEach(btn=>{
    let from;
    btn.addEventListener('touchstart',e=>{from=e.touches.length===1?e.touches[0]:null},{passive:true});
    btn.addEventListener('touchcancel',()=>{from=null});
    btn.addEventListener('touchend',e=>{
      const start=from,end=e.changedTouches[0];from=null;
      if(!start||!end||e.touches.length||!e.cancelable||start.identifier!==end.identifier)return;
      const rect=btn.getBoundingClientRect();
      if(Math.hypot(start.clientX-end.clientX,start.clientY-end.clientY)>12||
        end.clientX<rect.left||end.clientX>rect.right||end.clientY<rect.top||end.clientY>rect.bottom)return;
      e.preventDefault();btn.click();
    },{passive:false});
  });
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    if(/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)){
      e.preventDefault();if(clean)return;
      keys.add(e.code);if(!last)last=performance.now();schedule();return;
    }
    if(e.repeat)return;
    if(/^Digit[0-3]$/.test(e.code))select(Number(e.code.slice(-1)));
    if(e.code==='KeyR')reset();
    if(e.code==='Escape')select(0);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>keys.clear());
  document.addEventListener('visibilitychange',()=>{last=0;keys.clear()});
  art.addEventListener('load',schedule);new ResizeObserver(resize).observe(cv);
  resize();select(0);
})();
