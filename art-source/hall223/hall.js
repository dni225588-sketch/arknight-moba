// Inside the existing client closure. One streamed voice on the game's
// AudioContext. Only the original engine decides when to play BP/battle.
const hall223 = (() => {
  const get = id => document.getElementById(id);
  const el = document.createElement('audio');
  el.id='hallTrack223'; el.preload='none'; el.loop=true; el.hidden=true;
  el.src='assets/__HALL_OGG__'; document.body.append(el);
  const key='ark-hall-music223';
  let enabled=BGM.enabled && BGM.volume>0, level=Math.round((BGM.volume||.35)*100);
  try {
    const state=JSON.parse(localStorage.getItem(key)||'null');
    if (state && typeof state.enabled==='boolean') enabled=state.enabled;
    if (Number.isFinite(state?.level)) level=Math.max(1,Math.min(70,state.level));
  } catch {}
  let ready=false, gone=false, bp=false, gain, stream, stopping=0, pending=false;
  let failure='', version=0;
  const player=document.createElement('div'); player.id='hallPlayer223';
  const button=document.createElement('button');button.type='button';button.id='hallMusic223';
  button.innerHTML='<svg aria-hidden="true" viewBox="0 0 26 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 10v4m5-8v12m5-16v20m5-15v10m5-7v4"/><path class="hallSlash223" d="M2 22 24 2"/></svg><span>穹光回流</span>';
  const volume=document.createElement('input');
  volume.type='range';volume.id='hallVolume223';volume.min='1';volume.max='70';volume.step='1';
  volume.value=String(level);volume.setAttribute('aria-label','主界面音乐音量');
  player.append(button,volume);
  function label(){
    const state=failure?'重试播放':!enabled?'开启主界面音乐':!BGM.unlocked?'首次操作后播放':'关闭主界面音乐';
    button.title='穹光回流 · '+state;button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-pressed',String(enabled)); button.dataset.playing=String(!el.paused&&!failure);
    volume.title='主界面音量 '+Math.round(level/70*100)+'%';
    volume.style.setProperty('--progress223',Math.round(level/70*100)+'%');
  }
  function save(){
    try{localStorage.setItem(key,JSON.stringify({enabled,level}))}catch{}
    label();
  }
  function place(){
    const head=(document.documentElement.classList.contains('mobile149o')&&get('mobileSelectHead152'))||document.querySelector('#select>h2');
    if(!head||head===player.parentNode)return;
    head.insertBefore(player,head.querySelector(':scope > .themeControl20,:scope > label,:scope > button')||null);
  }
  function visible(){
    const sel=get('select'),deploy=get('matchDeployment');
    return ready&&!bp&&sel&&!sel.hidden&&sel.style.display!=='none'&&
      (!deploy||deploy.hidden)&&!document.documentElement.classList.contains('draftOpen149s');
  }
  function adjust(value,seconds){
    if(gain){
      const t=gain.context.currentTime, a=gain.gain;
      if(a.cancelAndHoldAtTime)a.cancelAndHoldAtTime(t);
      else{const last=a.value;a.cancelScheduledValues(t);a.setValueAtTime(last,t)}
      a.linearRampToValueAtTime(value,t+seconds);
    }else el.volume=value;
  }
  function stop(now=false){
    if(!now&&stopping)return;
    version++;pending=false;clearTimeout(stopping);stopping=0;
    if(el.paused)return;
    if(now||!gain){el.pause();adjust(0,.008);label();return}
    adjust(0,.24);
    stopping=setTimeout(()=>{stopping=0;el.pause();label()},280);
  }
  function start(){
    if(pending)return;
    if(stopping){clearTimeout(stopping);stopping=0;adjust(level/100,.26)}
    if(!el.paused)return;
    const current=++version;
    try{
      const ac=ensureAudio();
      if(!gain&&ac&&ac.createMediaElementSource){
        gain=ac.createGain();gain.gain.value=0;
        stream=ac.createMediaElementSource(el);stream.connect(gain);gain.connect(ac.destination);
      }
      if(!gain)el.volume=level/100;
      pending=true;
      el.play().then(()=>{
        if(version!==current)return;
        pending=false;failure='';adjust(level/100,.68);label();
      },err=>{
        if(version!==current)return;
        pending=false;failure=err.name==='NotAllowedError'?'':err.name;label();
      });
    }catch(e){pending=false;failure=e.name;label()}
  }
  function route(){
    const home=visible();
    if(!home||document.hidden||gone||!BGM.unlocked||!enabled)stop(document.hidden||gone||!enabled);
    else start();
    // Suppress battle music during entry as well, including the first tap
    // on the scheme picker while the web client is still booting.
    return !ready||home||gone;
  }
  button.onclick=()=>{
    enabled=failure?true:!enabled;
    BGM.unlocked=true;failure='';save();musicSync();
  };
  volume.oninput=()=>{
    level=Number(volume.value);enabled=true;BGM.unlocked=true;failure='';
    if(!el.paused)adjust(level/100,.055);save();musicSync();
  };
  function retry(e){
    if(!e.isTrusted||button.contains(e.target)||!visible())return;

    if(enabled&&el.paused&&!pending&&!failure){BGM.unlocked=true;musicSync()}
  }
  for(const e of ['pointerup','touchend','keydown'])document.addEventListener(e,retry,{capture:true,passive:true});
  el.addEventListener('pause',label);el.addEventListener('playing',label);
  window.addEventListener('pagehide',()=>{gone=true;stop(true)});
  window.addEventListener('pageshow',()=>{gone=false;if(ready)musicSync()});
  function mount(){
    ready=true;place();label();
    const sel=get('select');
    const refresh=()=>{place();musicSync()};
    const watch=new MutationObserver(refresh);
    watch.observe(sel,{attributes:true,attributeFilter:['style','hidden']});
    watch.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    const deployment=()=>{
      const panel=get('matchDeployment');
      if(panel){watch.observe(panel,{attributes:true,attributeFilter:['hidden']});refresh();return true}
      return false;
    };
    if(!deployment()){
      const added=new MutationObserver(()=>{if(deployment())added.disconnect()});
      added.observe(document.body,{childList:true});
    }
    new MutationObserver(place).observe(sel,{childList:true});
    musicSync();
  }
  return {mount,route,visible,enter(){bp=true;stop()},leave(){bp=false},
    state:()=>({enabled,level,playing:!el.paused,failure,duration:el.duration||0})};
})();

