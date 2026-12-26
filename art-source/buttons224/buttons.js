// Shared by the game shell and the separate map studio. No audio is made
// during loading. The first user gesture can also unlock the game's context.
function installButtons224() {
  'use strict';
  const key='ark-button-sound224', buffers=new Map(), playing=new Set();
  let enabled=true,level=55,context=null,engine=null,bus=null;
  let count=0,last='',failure='',parentClick=null;
  const read=value=>{
    try{
      const v=JSON.parse(value||'null');
      enabled=v?.enabled!==false;
      level=Number.isFinite(v?.level)?Math.max(0,Math.min(100,Math.round(v.level))):55;
    }catch{}
  };
  try{read(localStorage.getItem(key))}catch{}
  function volume(){
    if(bus)bus.gain.value=enabled?level*.0085:0;
  }
  function stop(){
    for(const s of playing){try{s.stop();s.disconnect()}catch{}}
    playing.clear();
  }
  function sync(){
    volume();
    if(!enabled||!level)stop();
    const toggle=document.getElementById('buttonSound224'),slider=document.getElementById('buttonLevel224');
    if(!toggle||!slider)return;
    toggle.checked=enabled;
    slider.value=String(level);slider.disabled=!enabled;
    document.getElementById('buttonValue224').textContent=enabled?level+'%':'关闭';
  }
  function save(){
    try{localStorage.setItem(key,JSON.stringify({enabled,level}))}catch{}
    sync();
  }
  function play(kind){
    if(!enabled||level===0||document.hidden)return;
    try{
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return;
      const ac=engine?engine():(context||(context=new AC()));
      if(!ac||ac.state==='closed')return;
      if((!engine&&ac.state==='suspended')||ac.state==='interrupted')ac.resume().catch(()=>{});
      if(!bus||bus.context!==ac){
        stop();buffers.clear();context=ac;
        bus=ac.createGain();bus.connect(ac.destination);volume();
      }
      if(!buffers.has(kind))buffers.set(kind,buttonVoice224(ac,kind));
      // A bounded number of short tails even when several fingers tap together.
      if(playing.size>=5){
        const oldest=playing.values().next().value;
        oldest.stop();oldest.disconnect();playing.delete(oldest);
      }
      const source=ac.createBufferSource();
      source.buffer=buffers.get(kind);source.connect(bus);
      source.onended=()=>{playing.delete(source);source.disconnect()};
      source.start();playing.add(source);count++;last=kind;failure='';
    }catch(err){failure=err.name||'AudioError'}
  }
  const action='button,[role="button"],[role="tab"],[role="switch"],input:is([type=button],[type=submit],[type=reset]),summary,.heroCard,.sumCard,.sumSlot,[data-eb-slot],a[href]:not([download]),#matchSummary';
  const press='#mobileAttack149o,.mobileSkill149o,#mobileSummon0,#mobileSummon1,.equipSlot212,.t202-skill,.amiyaForms1512 [data-form],.skillAction';
  const secondary='#equipmentMore212,#equipmentCancel212';
  const nativeDraft='[data-draft-hero149s],#draftSubmit149s,#draftRestart149s,#draftCancel149s,#startBtn';
  function valid(b){
    if(!b||!b.isConnected||b.matches(':disabled,[aria-disabled="true"],.ew195Disabled,.kaltsitUnavailable201')||
      b.closest('[hidden],[inert],#mobileStick149o'))return false;
    if(b.matches(nativeDraft))return false; // These have their own BP cues.
    if(b.id!=='draftAudio149s'&&b.closest('#draftPanel149s')&&
      document.getElementById('draftAudio149s')?.getAttribute('aria-pressed')==='false')return false;
    return true;
  }
  function classify(b){
    if(b.matches(press+',#mobileSummon2'))return 'combat';
    if(b.matches('.heroCard,[data-tool]:not(#tacticalTop *),.sumCard,.sumSlot,[data-map17],[data-item],[data-eb-slot],.skillLearn,.mobileLearn149o,.t202-plus'))return 'select';
    if(b.matches('[data-tab21],[data-scheme21],[data-speed21],[data-category],[data-mobile-pref],[data-draft-filter149s],[aria-pressed],[role=tab],[role=switch],select,input[type=checkbox],input[type=radio],summary,[id^="uRole221"]'))return 'tab';
    if(b.matches('.st21x,.storeClose,[data-draft-return149x]'))return 'back';
    const name=b.id+' '+(b.getAttribute('aria-label')||b.textContent||'').trim().slice(0,30);
    if(/close|back|cancel|exit|return|leave|undo|退出|取消|返回|后退|关闭|收起|撤销|离开|[×✕✖]/i.test(name))return 'back';
    if(/delete|reset|clear|删除|移除|清空|重置|还原/i.test(name))return 'alert';
    if(/confirm|start|create|save|apply|purchase|draftQuick|hostGo|lanJoin|lanReady|^play |确认|确定|开始|进入|准备就绪|购买|保存|应用|创建|部署|加入|演习|导出|完成/i.test(name))return 'confirm';
    return 'tap';
  }

  // Most controls use click, including keyboard and accessibility activation.
  // Only instant press/aim controls fire before click. Associate suppression
  // with the actual pointer and control, never a global double-click timeout.
  const handled=new WeakMap();
  function mark(b,e){handled.set(b,{id:e.pointerId,at:performance.now()})}
  window.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    const b=e.target.closest?.(action);
    if(!b)return;
    handled.delete(b);
    if((b.matches(press)||e.pointerType==='touch'&&b.matches('.t202-plus'))&&valid(b)){
      mark(b,e);play(classify(b));
    }
  },true);
  window.addEventListener('pointerup',e=>{
    if(e.pointerType==='mouse'||e.button!==0)return;
    const b=e.target.closest?.('.mobileLearn149o,#kaltsitPetStatus201,'+secondary);
    if(!b||!valid(b)||b.matches(secondary)&&e.isPrimary)return;
    const box=b.getBoundingClientRect();
    if(e.clientX<box.left||e.clientY<box.top||e.clientX>box.right||e.clientY>box.bottom)return;
    mark(b,e);play(classify(b));
  },true);
  window.addEventListener('click',e=>{
    if(e.button!==0)return;
    const b=e.target.closest?.(action);
    if(!valid(b)||b.closest('select,textarea,input[type=range]'))return;
    // A button can invoke a second .click() in its handler. eventPhase becomes
    // zero after dispatch; unrelated fast clicks must remain audible.
    if(!e.isTrusted&&parentClick?.eventPhase)return;
    parentClick=e;
    const prior=handled.get(b);
    if(e.isTrusted&&e.detail>0&&prior&&
       (e.pointerId==null||prior.id==null||prior.id===e.pointerId||
        (prior.id===-1&&performance.now()-prior.at<800)))return;
    if(!e.isTrusted)mark(b,e);
    play(classify(b));
  },true);
  window.addEventListener('keydown',e=>{
    if(!e.repeat&&e.target.id==='matchSummary'&&['Enter',' '].includes(e.key)&&valid(e.target))play('tap');
  },true);
  window.addEventListener('change',e=>{
    const b=e.target;
    if(b.id==='buttonSound224'){
      enabled=b.checked;if(enabled&&!level)level=55;
      save();if(enabled)play('tab');return;
    }
    if(b.id==='buttonLevel224'){
      level=Number(b.value);save();play('select');return;
    }
    if(b.matches?.('select,input[type=checkbox],input[type=radio]')&&valid(b))play('tab');
  },true);
  window.addEventListener('input',e=>{
    if(e.target.id!=='buttonLevel224')return;
    level=Number(e.target.value);sync();
  },true);
  window.addEventListener('storage',e=>{if(e.key===key||e.key===null){read(e.newValue);sync()}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  window.addEventListener('pagehide',stop);
  return Object.freeze({
    use(getContext){engine=getContext;return context},
    sync,
    state:()=>({enabled,level,count,last,active:playing.size,cached:buffers.size,failure})
  });
}
