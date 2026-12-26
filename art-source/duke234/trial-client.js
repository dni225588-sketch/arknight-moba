/* DUKE_TRIAL234_CLIENT_BEGIN */
// Inside the existing local trial installer: share menu, deployment and debug
// controls. Keep the old trial session, objectives and save key separate.
function dukeEntry234(){
  const row=document.querySelector('#select .prtsSelectActions');
  if(!row || document.getElementById('dukeTrialEntry234'))return;
  if(!document.getElementById('dukeTrialStyle234')){
    const s=document.createElement('style');s.id='dukeTrialStyle234';
    s.textContent=`
    #dukeTrialEntry234{flex:0 0 auto;min-height:42px;padding:10px 14px;cursor:pointer;touch-action:manipulation;
      background:#39181f;color:#fff4e1;border:1px solid #9d5760;border-left:4px solid #ed5968;
      border-radius:0;font:700 14px/20px "Microsoft YaHei",sans-serif;white-space:nowrap}
    html #select#select .prtsSelectActions button#dukeTrialEntry234{
      color:#fff2de!important;background:linear-gradient(115deg,#5c1a29,#381823)!important;
      border:1px solid #a7525e!important;border-left:3px solid #e66876!important}
    #dukeTrialEntry234:hover{filter:brightness(1.25)}
    html.mobile149o #select#select .prtsSelectActions button#dukeTrialEntry234{
      order:4!important;display:flex!important;align-items:center;justify-content:center;
      flex:1 1 0!important;width:auto!important;min-width:0!important;height:48px;
      padding:4px 5px!important;margin:0!important;font-size:12px;line-height:1.15;white-space:normal!important}
    @media(max-width:1050px){
      html #select#select .prtsSelectActions button:is(#theresisTrialEntry,#dukeTrialEntry234){
        padding-inline:5px!important;white-space:normal!important;line-height:1.15!important}
    }
    html.ui221 #select#select #selectCards .heroCard.sel[aria-disabled="false"] :is([data-theresis-lock],[data-duke-lock]){display:none!important}
    /* Use the roster assets with separate gold and crimson trial accents. */
    #select#select#select .prtsSelectActions button:is(#theresisTrialEntry,#dukeTrialEntry234).bossEntry234{
      --accent234:#ffd58a;--tint234:#684d2c;
      position:relative!important;isolation:isolate;overflow:hidden!important;
      padding:0!important;color:white!important;text-shadow:0 1px 3px #0008;
      background:linear-gradient(108deg,var(--tint234),#283039 74%)!important;
      border:0!important;box-shadow:inset 0 -2px var(--accent234)!important;
      display:flex!important;gap:0!important;align-items:stretch!important;justify-content:flex-start!important;
      cursor:pointer;touch-action:manipulation}
    #select .prtsSelectActions button#dukeTrialEntry234.bossEntry234{--accent234:#ff7787!important;--tint234:#891b38!important}
    #select#select .prtsSelectActions .bossEntry234:is(:hover,:focus-visible){filter:brightness(1.2)}
    #select#select .prtsSelectActions .bossEntry234:focus-visible{outline:2px solid var(--accent234)!important;outline-offset:-2px}
    #select#select .prtsSelectActions .bossEntry234>*{pointer-events:none}
    #select#select .prtsSelectActions .bossEntry234 .trialArt234{
      display:block!important;position:relative!important;align-self:stretch!important;flex:none!important;
      width:clamp(38px,3.55vw,64px)!important;max-width:38%!important;overflow:hidden;
      background:var(--accent234);clip-path:polygon(0 0,100% 0,82% 100%,0 100%)}
    #select#select .prtsSelectActions .bossEntry234 .trialArt234 img{
      display:block!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;
      margin:0!important;object-fit:cover!important;object-position:50% 42%!important;
      background:linear-gradient(105deg,#171b23,var(--tint234));clip-path:polygon(0 0,96% 0,78% 100%,0 100%)}
    #select#select .prtsSelectActions .bossEntry234 .trialName234{
      display:flex!important;align-items:center!important;justify-content:center;align-self:stretch;
      flex:1 1 auto;min-width:0;padding:0 clamp(5px,.65vw,13px) 1px 2px!important;
      font:700 clamp(12px,1vw,16px)/1.15 "Microsoft YaHei",sans-serif!important;
      text-align:center;white-space:normal!important;color:#fff!important;letter-spacing:0!important}
    #select#select .prtsSelectActions .bossEntry234 .trialName234 b{display:block;word-break:keep-all;overflow-wrap:normal}
    html.mobile149o #select#select .prtsSelectActions .bossEntry234 .trialArt234{width:clamp(28px,4.7vw,52px)!important}
    html.mobile149o #select#select .prtsSelectActions .bossEntry234 .trialName234{font-size:clamp(10px,1.27vw,14px)!important;padding-inline:0 4px!important}
    html:not(.mobile149o) #select#select .prtsSelectActions .bossEntry234{min-width:100px;flex-shrink:1!important}
    @media(max-width:1150px){html:not(.mobile149o) #select#select .prtsSelectActions .bossEntry234 .trialArt234{width:34px!important}}`;
    document.head.appendChild(s);
  }
  const b=document.createElement('button');
  b.id='dukeTrialEntry234';b.type='button';b.textContent='血魔大君的试炼';
  b.title='猩红长廊 · 单路对决。击破大君之触与大君之赐，摧毁敌方水晶。';
  b.onclick=dukeStart234;
  row.insertBefore(b,row.querySelector('#theresisTrialEntry')?.nextSibling ?? null);
  for(const [entry,key] of [[row.querySelector('#theresisTrialEntry'),'theresis'],[b,'duke234']]){
    if(!entry||!AVATARS[key])continue;
    const title=entry.textContent,art=document.createElement('span'),face=new Image(),caption=document.createElement('span'),text=document.createElement('b');
    entry.classList.add('bossEntry234');entry.setAttribute('aria-label',title);
    art.className='trialArt234';face.alt='';face.draggable=false;face.src=AVATARS[key];art.append(face);
    caption.className='trialName234';text.append(title.slice(0,4),document.createElement('wbr'),title.slice(4));caption.append(text);
    entry.replaceChildren(art,caption);
  }
}
function dukeStart234(){
  if(pending || local23 || LAN.active || LAN.room || LAN.token || window.__REPLAY165?.active){
    notice('请先回到主菜单，再开始试炼');return false;
  }
  const chosen=selHeroKey,h=HEROES[chosen];
  if(!h || h.disabled || h.previewOnly || h.implemented===false ||
     ['weedy','amiya'].includes(chosen) || chosen==='theresis'&&!unlocked()){
    notice('请选择已解锁的可用干员参加试炼');return false;
  }
  if(MAP.id!==MAP_ID || !sanguineActive231()){
    const u=new URL(location.href);
    for(const k of ['theresisTrial','training176','hex206','lan','demo','dbg'])u.searchParams.delete(k);
    u.searchParams.set('map',MAP_ID);u.searchParams.set('mapArt184','sanguine231');
    u.searchParams.set('hero',chosen);u.searchParams.set('draft149s','skip');
    u.searchParams.set('dukeTrial234','1');
    try{sessionStorage.setItem('ark-loadout17',JSON.stringify(summons));}catch{}
    location.assign(u.href);return true;
  }
  const c=CORE23.DukeTrial234.createConfig(window.__EXPANSION.config());
  const seats=[
    {id:'local23',team:'A',hero:chosen,name:'博士',bot:false,connected:true,summons:summons.slice()},
    {id:'duke-trial-ai',team:'E',hero:'duke234',name:'AI',bot:true,connected:false,summons:['flash','heal']}
  ];
  const m=new CORE23.Match(c,seats,{fillAI:false});
  session=null;local23=m;acc23=0;
  Object.assign(LAN,{active:false,token:null,room:null,id:'local23',lastEvent:0,lastRx:performance.now()});
  closeTrialConsole();debugUi();m.tick(.001);
  LAN.snapshot=m.snapshot('A');pending=true;
  try{attachOfflineReplay165(m);}catch{}
  offlineDeploy81(LAN.snapshot,()=>{
    if(local23!==m){pending=false;return;}
    initializing23=true;
    try{lanStartView(m.snapshot('A'));}finally{initializing23=false;pending=false;}
    gameSpeed=1;syncLocal23();
    notice('猩红长廊 · 突破大君之触与大君之赐，摧毁敌方水晶');
  });
  return true;
}
Object.defineProperty(window,'__DUKE_TRIAL234',{value:Object.freeze({
  start:dukeStart234,state(){
    const m=local23?.c?.dukeTrial234?.enabled?local23:null;
    return {active:!!m,phase:m?(pending?'deployment':m.result?'ended':'playing'):'menu',
      map:m?.map.id,matchId:m?.c.dukeTrial234.matchId,winner:m?.result,time:m?.t};
  }
}),configurable:true});
if(new URLSearchParams(location.search).get('dukeTrial234')==='1' &&
   new URLSearchParams(location.search).get('theresisTrial')!=='1'){
  const requested=new URLSearchParams(location.search).get('hero');
  if(HEROES[requested])selHeroKey=requested;
  setTimeout(()=>{
    if(!local23 && !LAN.active && !dukeStart234()){
      const sel=document.getElementById('select');if(sel)sel.style.display='flex';
    }
  },0);
}
/* DUKE_TRIAL234_CLIENT_END */
