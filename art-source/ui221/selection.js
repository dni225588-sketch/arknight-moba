// UI-221 / Filter only the rendered roster. Keep the original cards, listeners,
// loadout, operator availability rules, E2 presentation and native profiles.
(() => {
  const $=s=>document.querySelector(s);
  const el=(type,id,txt)=>{const n=document.createElement(type);n.id=id;if(txt)n.textContent=txt;return n};
  const graphic=(paths,w=24)=>'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+paths+'</svg>';
  const star=graphic('<path d="m12 2 3 6.5 7 1-5.1 4.8 1.3 7-6.2-3.4-6.2 3.4 1.3-7L2 9.5l7-1Z"/>',17);
  const lens=graphic('<circle cx="10" cy="10" r="6.6"/><path d="m15 15 6 6"/>',18);
  const close=graphic('<path d="m6 6 12 12M18 6 6 18"/>',17);
  const logo='<svg width="54" height="54" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="32" cy="32" r="24" stroke-dasharray="30 8"/><path d="M32 3 9 43h46ZM32 60 17 34l15-25 15 25Z"/><path stroke-width="3" d="M2 26h12l9 16m39-16H50l-9 16M6 33h9m43 0h-9"/><path fill="currentColor" stroke="none" d="m32 15 3 13 8 4-8 3-3 13-3-13-8-3 8-4Z"/></svg>';
  const icons={noticeBtn21:'<path d="M3 10v4l13 4V6Zm13-1q8 3 0 6M6 15l2 5h3l-1-4"/>',settingsToggle21:'<circle cx="12" cy="12" r="3"/><path d="m10 2-1 3-3 1-2 3 1 3-1 3 2 3 3 1 1 3h4l1-3 3-1 2-3-1-3 1-3-2-3-3-1-1-3Z"/>',fullscreenToggle8:'<path d="M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5"/>',replayLibraryButton165:'<path d="M4 5v5h5M4 10a8 8 0 1 1 1 7"/><path d="m11 9 4 3-4 3Z"/>'};
  const roles=[['全部',/.*/],['战士',/战士|近卫|上路|上单|斗士/],['射手',/狙击|射手|ADC/],['术师',/术士|术师|法师|法术/],['辅助',/辅助|支援|守护/],['特种',/特种|刺客|先锋|打野/],['重装',/重装|坦克/]];
  function mount(){
    const s=$('#select'),deck=$('#selectCards'),detail=$('#selDetail'),head=$('#select>h2');
    if(!deck||!detail||!head||$('#uFilters221'))return;
    let role=0,onlyFav=false,markSet=new Set(),hero='',items=[],startY=0;
    const storage='ark-ui221-stars';
    try{const raw=JSON.parse(localStorage.getItem(storage)||'[]');if(Array.isArray(raw))markSet=new Set(raw)}catch{}
    const bar=el('div','uFilters221'),row=el('div','uRoles221'),query=el('label','uQuery221'),input=el('input','uInput221'),counter=el('span','uCount221'),reset=el('button','uReset221'),starred=el('button','uFavorites221');
    bar.setAttribute('role','search');bar.setAttribute('aria-label','查找干员');
    input.type='text';input.autocomplete='off';input.spellcheck=false;input.placeholder='搜索干员或定位';input.setAttribute('aria-label','搜索干员或定位');
    reset.type='button';reset.innerHTML=close;reset.title='清空搜索';reset.setAttribute('aria-label',reset.title);reset.hidden=true;
    query.innerHTML=lens;query.append(input,reset);
    row.setAttribute('role','group');row.setAttribute('aria-label','按定位筛选');
    for(const [i,[title]] of roles.entries()){
      const n=el('button','uRole221-'+i,title);n.type='button';n.onclick=()=>{role=i;filter(true)};row.append(n);
    }
    starred.type='button';starred.innerHTML=star;starred.title='仅看收藏';starred.setAttribute('aria-label',starred.title);counter.setAttribute('aria-live','polite');
    starred.onclick=()=>{onlyFav=!onlyFav;filter(true)};
    bar.append(row,starred,query,counter);deck.before(bar);
    const empty=el('div','uEmpty221'),emptyText=el('span','uEmptyText221'),showAll=el('button','uAll221','显示全部');
    showAll.type='button';showAll.onclick=()=>{input.value='';onlyFav=false;role=0;filter(true)};empty.append(emptyText,showAll);
    function filter(restart){
      const key=input.value.trim().toLowerCase(),current=roles[role][1];let n=0;
      for(const item of items){
        const favorite=markSet.has(item.key),on=(!onlyFav||favorite)&&current.test(item.role)&&item.text.includes(key);
        item.card.toggleAttribute('data-ui-filtered',!on);
        item.card.toggleAttribute('data-ui-favorite',favorite);
        if(on)n++;
      }
      if(!n){
        emptyText.textContent=onlyFav&&!markSet.size?'暂无收藏，点击档案中的星标即可收藏。':'没有匹配的干员';
        deck.append(empty);
      }else empty.remove();
      [...row.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===role)));
      starred.setAttribute('aria-pressed',String(onlyFav));
      counter.textContent=n+' / '+items.length;reset.hidden=!input.value;
      if(restart)deck.scrollTop=0;
    }
    input.oninput=()=>filter(true);reset.onclick=()=>{input.value='';filter(true);input.focus()};
    input.onkeydown=e=>{
      e.stopPropagation();if(e.isComposing||e.keyCode===229)return;
      if(e.key==='Escape'){e.preventDefault();input.value='';filter(true);input.blur()}
      if(e.key==='Enter'){e.preventDefault();const match=items.find(i=>!i.card.hasAttribute('data-ui-filtered')&&i.card.getAttribute('aria-disabled')!=='true');if(match)match.card.click()}
    };
    input.onkeyup=e=>e.stopPropagation();
    const mark=el('span','uSeal221');mark.innerHTML=logo;head.prepend(mark);
    const title=el('span','uTitle221');title.innerHTML='<b>干员编成</b><small>OPERATOR SELECTION</small>';
    const tn=[...head.childNodes].find(n=>n.nodeType===3&&n.textContent.includes('干员编成'));if(tn)tn.replaceWith(title);else head.append(title);
    const replay=()=>{
      const r=$('#replayLibraryButton165');if(!r)return;
      const parent=s.style.display==='none'?document.body:(document.documentElement.classList.contains('mobile149o')?$('#mobileSelectHead152')||head:head);
      if(r.parentElement!==parent)parent.append(r);
      if(!r.querySelector('svg'))r.insertAdjacentHTML('afterbegin',graphic(icons.replayLibraryButton165,16));
    };
    function decorate(){
      // The fallback notice button may copy the settings button's class.
      head.querySelector('#noticeBtn21')?.classList.remove('settingsToggle21');
      for(const b of head.querySelectorAll('button')){
        const path=icons[b.id]||icons[b.classList[0]];
        if(path&&!b.querySelector('svg'))b.insertAdjacentHTML('afterbegin',graphic(path,16));
      }
    }
    decorate();
    new MutationObserver(decorate).observe(head,{childList:true});
    replay();
    if(!$('#replayLibraryButton165')){
      const ready=new MutationObserver(()=>{if($('#replayLibraryButton165')){ready.disconnect();replay()}});ready.observe(document.body,{childList:true});
    }
    new MutationObserver(replay).observe(s,{attributes:true,attributeFilter:['style']});
    function favoriteButton(btn){
      const is=markSet.has(hero);
      btn.title=is?'取消收藏':'收藏当前干员';btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-pressed',String(is));
    }
    function update(){
      items=[...deck.querySelectorAll('.heroCard')].map((card,i)=>{
        const key=card.querySelector('img')?.dataset.portrait19||card.querySelector('.hcName')?.textContent;
        const role=card.querySelector('.hcRole')?.textContent||'',name=card.querySelector('.hcName')?.textContent||'';
        card.dataset.uiNo=String(i+1).padStart(2,'0');card.title=name+' · '+role;
        card.querySelector('.prtsIndex')?.setAttribute('data-ui-no',card.dataset.uiNo);
        return {key,card,role,text:[name,key,role].join(' ').toLowerCase()};
      });
      filter(false);
      const selected=items.find(i=>i.card.classList.contains('sel'));if(!selected)return;
      const changed=hero!==selected.key;hero=selected.key;
      if(changed)detail.scrollTop=0;
      if(!detail.querySelector('#uBanner221')){
        const banner=el('div','uBanner221'),f=el('button','uMark221');
        f.type='button';f.innerHTML=star;favoriteButton(f);
        f.onclick=e=>{e.stopPropagation();if(markSet.has(hero))markSet.delete(hero);else markSet.add(hero);
          try{localStorage.setItem(storage,JSON.stringify([...markSet]))}catch{}
          favoriteButton(f);filter(false)};
        const art=el('img','uArt221');art.alt='';art.draggable=false;
        const status=el('span','uFile221','OP. '+selected.card.dataset.uiNo);
        banner.append(art,status,f);
        detail.prepend(banner);
        const def=window.__DEPLOYMENT_E2203?.definitions?.[hero];
        const bp=window.__DRAFT_PRESENTATION_RELEASE201?.portraits?.[hero];
        const fallback=window.__PORTRAIT_RELEASE201?.inspect?.().find(a=>a.key===hero&&!a.avatarFallback);
        const url=def?.pc||bp?.portrait||fallback?.src;
        if(typeof url==='string'&&url.startsWith('assets/')){
          art.src=url;art.onerror=()=>art.hidden=true;
          if(def?.eye)art.style.setProperty('--eye',Math.round(def.eye[1]*90)+'%');
        }else art.hidden=true;
        const name=detail.querySelector('.ddName');
        if(name)name.title=selected.card.title;
      }
      if(startY>0){deck.scrollTop=startY;startY=0}
    }
    const listen=new MutationObserver(changes=>{
      if(changes.some(c=>[...c.addedNodes,...c.removedNodes].some(n=>n.matches?.('.heroCard,.ddName'))))update();
    });
    listen.observe(deck,{childList:true});listen.observe(detail,{childList:true});
    deck.addEventListener('click',e=>{if(e.target.closest('.heroCard'))startY=deck.scrollTop},true);
    function skills(){
      for(const n of s.querySelectorAll('.sumCard,.sumSlot')){
        n.setAttribute('role','button');n.tabIndex=0;
        n.setAttribute('aria-label',n.title||n.textContent);
        if(n.matches('.sumSlot'))n.setAttribute('aria-pressed',String(n.classList.contains('sel')));
        n.onkeydown=e=>{if(e.code==='Enter'||e.code==='Space'){e.stopPropagation();e.preventDefault();n.click()}};
      }
    }
    new MutationObserver(skills).observe($('#summonPick'),{childList:true,subtree:true});skills();
    if($('#select .spTitle'))$('#select .spTitle').innerHTML='携带技能<small>选择栏位后更换</small>';
    update();
  }
  function start(){
    if(!window.__EXPANSION?.ready||!$('#selectCards .heroCard')||!$('#select .prtsSelectActions')){
      if(!window.__LOAD_UI?.failed && performance.now()<180000)setTimeout(start,80);
      return;
    }
    mount();
  }
  start();
})();
