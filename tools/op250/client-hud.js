const opStyle=document.createElement('style');
opStyle.id='op250-controls';
opStyle.textContent=[
  '#op250Resource{position:fixed;z-index:10000;box-sizing:border-box;min-width:158px;min-height:24px;padding:3px 10px;background:linear-gradient(90deg,#85531f var(--power250,0%),#12242aeb var(--power250,0%));border:1px solid #7caaad;color:#eafdff;line-height:16px;font:600 12px/16px system-ui;white-space:nowrap;font-variant-numeric:tabular-nums;pointer-events:none;touch-action:manipulation}',
  '#op250Resource[hidden]{display:none!important}',
  '#op250Resource[data-interactive=true]{pointer-events:auto;cursor:pointer;border-color:#deb465;color:#ffe5b0;min-height:26px}',
  '#op250Resource[aria-pressed=true]{color:white;box-shadow:inset 0 0 0 1px #ffe9ad,0 0 8px #f3ba65aa;background:linear-gradient(90deg,#a55613 var(--power250,0%),#4e341d var(--power250,0%))}',
  '#talulah202-preview-hud[data-op250] .t202-state{font-size:10px;right:1px;top:auto;bottom:2px;white-space:nowrap;color:#ffe3a1}',
  '#talulah202-preview-hud[data-op250] .op250-name{position:absolute;top:calc(100% + 6px);left:50%;transform:translateX(-50%);font:600 10px/14px system-ui;white-space:nowrap;color:#fff;text-shadow:0 1px 2px #000,0 0 3px #000;pointer-events:none}',
  '#talulah202-preview-hud[data-op250] button{touch-action:none;user-select:none}',
  '#talulah202-preview-hud[data-op250] .t202-skill[aria-disabled=true]{cursor:default}',
  'html.noMana250 #combatDock .vital.mana{visibility:hidden!important}',
  '@media(max-height:550px),(pointer:coarse){#op250Resource{font-size:11px;min-width:135px;height:27px;padding:2px 7px}#talulah202-preview-hud[data-op250] .op250-name{display:none}#talulah202-preview-hud[data-op250] .t202-state{right:5px;bottom:13px;font:700 9px/11px system-ui}}'
].join('\n');
document.head.appendChild(opStyle);
const meter=document.createElement('button');
meter.type='button';meter.id='op250Resource';meter.hidden=true;meter.tabIndex=-1;
document.body.appendChild(meter);
meter.addEventListener('pointerdown',e=>e.stopPropagation());
meter.onclick=e=>{
  e.stopPropagation();
  if(hero.key!=='chongyue'||!ours()||!canInput()||!LAN.me.alive)return;
  lanCmd({type:'skill',i:4});
};
const rootClass=document.documentElement.classList;
const buttons=[];
function write(el,value){if(el.textContent!==String(value))el.textContent=String(value);}
function data(el,key,value){if(el.dataset[key]!==String(value))el.dataset[key]=String(value);}
function attribute(el,name,value){if(el.getAttribute(name)!==String(value))el.setAttribute(name,value);}
function createElement(type,css,parent) {
  const el=document.createElement(type);el.className=css;parent.appendChild(el);
  if(type==='button')el.type='button';
  return el;
}
function setupButtons(){
  // Bind each button once: mobileCapture installs pointer-up fallbacks on window.
  for(const i of [0,1,3,2]){
    const wrap=document.createElement('div');wrap.className='t202-wrap';
    const button=createElement('button','t202-skill',wrap);
    button.dataset.op250Slot=String(i);
    const item={i,wrap,button};
    for(const k of ['key','cd','state','rank201'])item[k]=createElement('span','t202-'+k,button);
    if(i!==3){
      const plus=item.plus=createElement('button','t202-plus',wrap);
      plus.dataset.op250Learn=String(i);plus.textContent='+';
      plus.addEventListener('pointerdown',e=>e.stopPropagation());
      plus.onclick=e=>{e.stopPropagation();if(four()&&canInput()&&canLearn(i))skillTryLearn21(i);};
    }
    const pips=item.pips=createElement('span','t204-rank-pips',wrap);
    for(let p=0;p<(i===2?3:5);p++)createElement('i','',pips);
    item.name=createElement('span','op250-name',wrap);
    function activate(){
      if(!four()||!canInput())return;
      if(i!==3&&!rank(i)){if(canLearn(i))skillTryLearn21(i);return;}
      beginAim(i);
    }
    mobileCapture149o(button,e=>{
      if(!four()||!canInput())return false;
      if(!MOBILE149O.enabled){activate();return false;}
      return mobileAimStart149o(e,'skill',i,button);
    },e=>mobileAimMove149o(e),(e,cancelled)=>mobileAimRelease149o(e,cancelled));
    button.onclick=e=>{e.stopPropagation();if(e.detail===0&&!MOBILE149O.enabled)activate();};
    buttons.push(item);
  }
}
function renderButton(item,s){
  const {i,button,plus,pips}=item, sk=api.skill(hero,i),key=keyName(i);
  const level=rank(i), max=i===2?3:5, cd=cool(i,s), again=recast(i,s), blocked=unavailable(i);
  const active=again||hero.key==='chongyue'&&i===3&&s.activeE>0;
  const state=!level?'unlearned':aiming===i?'aiming':active?'active':cd>.001?'cooldown':blocked==='法力不足'?'mana':blocked?'disabled':'ready';
  if(button.dataset.url250!==hero.icons[i]){
    button.style.backgroundImage='url("'+hero.icons[i]+'")';
    button.dataset.url250=hero.icons[i];
  }
  write(item.name,sk.name);write(item.key,key);write(item.rank201,level+'/'+max);
  const text=again?(i===0?'Ⅱ·'+s.count:i===2?'Ⅱ':'终'):chargeSlot(i)&&level?'×'+s.charges:abilityCost(i)||'';
  write(item.state,text);
  write(item.cd,level&&cd>.001?cd>=10?Math.ceil(cd):cd.toFixed(1):'');
  data(button,'state201',state);data(button,'active201',active);data(button,'cooldown201',cd>.001);
  data(button,'rank201',level);data(button,'autoRank201',i===3);
  data(pips,'max',max);
  if(pips.dataset.rank!==String(level)){
    data(pips,'rank',level);
    [...pips.children].forEach((p,j)=>p.classList.toggle('on',j<level));
  }
  const label=key+' · '+sk.name+'　'+level+'/'+max+'　'+(i===3?'自动成长':'Ctrl + '+key+' 升级')+'　'+tacticalStatus(i);
  attribute(button,'aria-disabled',!!blocked);attribute(button,'aria-label',label);
  const cost=abilityCost(i);
  attribute(button,'title',label+'\n'+sk.desc+'\n'+(cost?'法力 '+cost+'　':'')+'冷却 '+(skillCdBase(i)*cdMult()).toFixed(1)+' 秒');
  if(plus){
    plus.hidden=!canLearn(i);
    attribute(plus,'title','升级'+sk.name+' · Ctrl + '+key);
    attribute(plus,'aria-label',plus.title);
  }
}
function paintMeter(s,desktopRect,phone){
  const interactive=hero.key==='chongyue';
  let text='';
  if(interactive){
    const power=Math.floor(s.power||0),limit=Math.floor(s.powerMax||0);
    text='蓄势 '+power+'/'+limit+'　'+(s.empower?'强化下一招':'保留');
    meter.style.setProperty('--power250',Math.min(100,power*100/Math.max(1,limit))+'%');
  }else{
    meter.style.removeProperty('--power250');
    if(hero.key==='hellagur')text=(s.newMoon?'新月已就绪':'新月 '+Math.min(3,s.count||0)+'/3')+'　'+(s.activeE>0?'格挡中':s.counter>0?'反击 '+s.counter.toFixed(1)+'s':'弦月 ×'+(s.charges||0))+(rank(2)?'　满月 '+s.slashesReady+'斩':'');
    if(hero.key==='qiubai')text='落英 '+(s.count||0)+'/4　剑痕 '+(s.slashes?.length||0)+'/5'+(s.activeR>0?'　问雪 '+s.activeR.toFixed(1)+'s':'');
    if(hero.key==='crownslayer'&&s.activeQ>0)text='收刀 '+['减速','强减速','定身','眩晕'][Math.min(3,s.count||0)]+'　'+s.activeQ.toFixed(1)+'s';
    if(hero.key==='crownslayer'&&s.smoke)text+=(text?'　':'')+'烟幕 '+Math.max(0,s.activeR||0).toFixed(1)+'s';
  }
  meter.hidden=!text;
  if(meter.hidden)return;
  data(meter,'interactive',interactive);
  meter.tabIndex=interactive?0:-1;
  if(interactive)attribute(meter,'aria-pressed',!!s.empower);else meter.removeAttribute('aria-pressed');
  attribute(meter,'title',interactive?'点击切换是否消耗蓄势强化下一招，取消瞄准可保留选择':text);
  write(meter,text);
  if(phone){
    const r=document.getElementById('mobileMinimap149o')?.getBoundingClientRect();
    const left=Math.max((r?.right||0)+8,innerHeight*.28);
    // Align with the shop row, below the fountain and passive indicators.
    const top=Math.max((r?.bottom||0)+6,innerHeight*.28,106);
    Object.assign(meter.style,{left:left+'px',top:top+'px',transform:'none'});
  }else{
    const x=desktopRect?.width?desktopRect.left+desktopRect.width/2:innerWidth/2;
    const y=desktopRect?.height?desktopRect.top:innerHeight-112;
    Object.assign(meter.style,{left:x+'px',top:Math.max(0,y-39)+'px',transform:'translateX(-50%)'});
  }
}
let previousKey='',lastHudAt=0;
api.paint=function(field,combat){
  const s=combat&&ours(),key=s?hero.key:'',custom=!!(key&&four());
  if(!key&&!previousKey)return false;
  if(previousKey!==key){
    previousKey=key;lastHudAt=0;
    rootClass.toggle('noMana250',key==='hellagur'||key==='chongyue');
    if(!custom&&field.hasAttribute('data-op250')){field.removeAttribute('data-op250');field.replaceChildren();}
  }
  if(!key){meter.hidden=true;return false;}
  if(custom){
    rootClass.add('talulah-preview-active');
    if(!buttons.length)setupButtons();
    if(field.dataset.op250!==key){
      data(field,'op250',key);
      field.replaceChildren(...buttons.map(b=>b.wrap));
      field.style.display='flex';
    }
  }
  const now=performance.now();
  if(now-lastHudAt<45&&lastHudAt)return custom;
  lastHudAt=now;
  const phone=matchMedia('(max-height:550px),(pointer:coarse)').matches;
  const rect=!phone&&document.querySelector('.dockSkills')?.getBoundingClientRect();
  paintMeter(s,rect,phone);
  if(!custom)return false;
  for(const item of buttons)renderButton(item,s);
  if(phone)Object.assign(field.style,{left:'0',top:'0',bottom:'0',transform:'none'});
  else if(rect?.width&&rect?.height){
    Object.assign(field.style,{left:(rect.left+rect.width/2)+'px',top:(rect.top+(rect.height-74)/2)+'px',bottom:'auto',transform:'translateX(-50%)'});
  }
  return true;
};
