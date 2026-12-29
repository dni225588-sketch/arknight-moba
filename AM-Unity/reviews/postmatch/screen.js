(() => {
  'use strict';
  const {bg,icons,items}=PROOF;
  const games=PROOF.games.map(data=>{
    const rating=rate257(data);
    if(!rating)throw Error('Invalid complete QA report '+data.id);
    return {...data,players:rating.players.map((p,i)=>({...p,items:data.players[i].items}))};
  });
  const $=s=>document.getElementById(s);
  const fmt=n=>n.toLocaleString('en-US');
  const digits=n=>String(n).padStart(2,'0');
  const clock=s=>`${digits(Math.floor(s/60))}:${digits(s%60)}`;
  const esc=v=>String(v).replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[x]));
  const total=(xs,k)=>xs.reduce((a,p)=>a+p[k],0);
  const ratio=p=>p.participation<0?'—':p.participation+'%';
  const rgrade=p=>p.score10<0?'—':(p.score10/10).toFixed(1);
  const roles={top:'上路',jungle:'打野',mid:'中路',bot:'下路',support:'辅助',flex:'游走',duel:'单挑'};
  const honors={damage:'输出核心',assist:'助攻最多',tank:'承伤最多',siege:'破城先锋',epic:'控龙先锋',heal:'治疗最多',control:'控制最多'};
  const metrics={damage:'干员伤害',taken:'承受伤害',building:'建筑伤害',epic:'双龙伤害',heals:'队友治疗',shields:'新增护盾',control:'有效控制',participation:'参团率',cs:'补刀',worth:'经济',gold:'手持龙门币'};
  const glyphs={
    summary:'M4 4h16v16H4z M4 9h16M9 9v11M4 14h16',bars:'M4 20h16M6 16V9h2v7zM11 16V4h2v12zM16 16v-5h2v5z',
    details:'M12 2 22 10 18 21 6 21 2 10Z M12 7 18 12 15 17 9 17 6 13Z M12 2v5 M2 10l4 3 M22 10l-4 2 M6 21l3-4 M18 21l-3-4',
    self:'M12 1v5M12 18v5M1 12h5M18 12h5 M12 4a8 8 0 1 0 .01 0 M12 10a2 2 0 1 0 .01 0',
    right:'M6 6l6 6-6 6M12 6l6 6-6 6',back:'M18 6l-6 6 6 6M12 6l-6 6 6 6',
    prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',close:'M5 5l14 14M19 5 5 19',
    team:'M4 4 12 2 20 4v8q-1 6-8 10-7-4-8-10zM8 9l4 5 4-5M12 5v9',
    money:'M4 4h15v12H4zM7 19h14V8M12 7l3 3-3 3-3-3z',top:'M4 20V4h16l-5 5H9v6z M19 12v7h-7',
    mid:'M4 15 15 4h5v5L9 20H4ZM4 9V4h5 M15 20h5v-5',
    bot:'M4 20h16V4l-5 5v6H9ZM5 12V5h7',
    support:'M12 22 9 15 12 9 15 15Z M9 11 4 9 2 4l8 3M15 11l5-2 2-5-8 3',
    jungle:'M12 21 6 16 3 7l6 5 3 6M12 21l5-8 4-7-1 9zM12 18 8 3l5 6 2-5',
    flex:'M12 2 22 12 12 22 2 12Z M12 9 15 12 12 15 9 12Z',
    duel:'M3 3l4 1 12 13-2 2-13-12zM15 19l5-5M17 17l4 4M4 21l7-7M3 15l6 6M14 10l6-7-1 5-3 4',
    damage:'M4 20l5-5 M5 11l8 8 M8 13 17 4l4-1-1 5-9 8M4 5v4M2 7h4',
    tank:'M4 4 12 2 20 4v8q-1 6-8 10-7-4-8-10zM12 6v12M8 9l4-3 4 3',
    siege:'M6 21h12M8 20l1-9h6l1 9M6 5V2h3v4h6V2h3v7H6zM12 17v3',
    epic:'M3 5l6 3 3-5 3 5 6-3-2 9-7 7-7-7zM7 11l3 3M17 11l-3 3',
    assist:'M12 22 6 15l2-4-5-1-1-6 10 5 10-5-1 6-5 1 2 4zM12 9v8',
    heal:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    control:'M3 12l9-9 9 9-9 9zM12 8v8M8 12h8',swap:'M4 7h15l-3-3M20 17H5l3 3',
    crown:'M3 6l5 4 4-7 4 7 5-4-3 11H6zM7 21h10'
  };
  function icon(name){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[name]||glyphs.flex}"/></svg>`;}
  function fit(){
    const portrait=matchMedia('(max-width:900px) and (orientation:portrait)').matches;
    const size=portrait?innerWidth/988:Math.min(innerWidth/1434,innerHeight/842,1.82);
    document.documentElement.style.fontSize=size+'px';
  }
  fit();
  addEventListener('resize',fit);
  $('city').style.backgroundImage=`url("${bg}")`;
  $('stars').innerHTML=Array.from({length:220},(_,i)=>`<i style="left:${(i*423.47+36)%100}%;top:${(i*i*4.311+27)%100}%;opacity:${.26+(i*5%13)/17}"></i>`).join('');
  let game,focus,tab=0,modes=[0,0,0,0];
  function side(team){return game.players.filter(p=>p.team===team);}
  const solo=()=>game.players.length===2;
  const home=()=>game.players.find(p=>p.id==='local');
  const label=t=>t===game.self?'我方':'敌方';
  const axes=()=>['输出',solo()?'交锋':'协作','生存','推进','发育'];
  const groupOrder=()=>[...side(game.self),...side(game.self==='A'?'E':'A')];
  const note=p=>p.why==='short'?'对局不足 3 分钟':p.why?'有效贡献不足':'';
  const name=p=>esc(icons[p.hero].name);
  const face=p=>`<span class="avatar"><img draggable="false" src="${icons[p.hero].src}" alt=""><i>${p.level}</i></span>`;
  const mine=p=>p.id==='local'?'<span class="my">我</span>':'';
  const prof=p=>esc(icons[p.hero].spec);
  const crestTitle=p=>p.why?'未评级':p.award==='MVP'?'胜方最佳':p.award==='SVP'?'败方最佳':solo()?'个人表现':label(p.team)+'第 '+p.rank+' 名';
  function top(){
    const won=game.self===game.winner;
    document.body.classList.toggle('lose',!won);
    $('place').innerHTML=`${esc(game.map)}${game.tag.length<=4?'<em></em>'+game.tag:''}<em></em><time>${clock(game.seconds)}</time>`;
    $('source').textContent=game.ai?'对战内核 AI 模拟':'对战内核 · 无操作样本';
    const kills=team=>`<div class="v-count ${team}">${total(side(team),'kills')}<small>${label(team)}击杀</small></div>`;
    $('victory').innerHTML=kills(game.self)+`<div class="outcome">
    <svg class="wings" preserveAspectRatio="none" viewBox="0 0 496 119" fill="none" aria-hidden="true">
      <g stroke="currentColor" stroke-width="1.1">
        <path d="M83 61 H133 L154 83 H158 M86 57 H131 L154 35 H161 M147 88 165 105 H232 L248 114 264 105 H331 L349 88 M413 61 H363 L342 83 H338 M409 57 H365 L342 35 H335" opacity=".08"/>
        <path d="M125 39 107 59 125 79 M371 39 389 59 371 79 M157 101H227L248 108 269 101H339 M175 95H223 M273 95H321" opacity=".7"/>
        <path d="M118 48 131 59 118 70 107 59Z M378 48 365 59 378 70 389 59Z M242 103 248 97 254 103 248 109Z"/>
        <path fill="currentColor" d="M118 54 123 59 118 64 113 59Z M378 54 373 59 378 64 383 59Z M248 100 251 103 248 106 245 103Z"/>
        <path d="M82 59H107 M389 59H414 M87 54H104 M392 54H409 M137 59H151 M345 59H359"/>
      </g>
      <g fill="currentColor"><path d="M139 39 215 16 150 41 131 53Z M357 39 281 16 346 41 365 53Z" opacity=".85"/>
        <path d="M121 34 102 53 121 43 183 17Z M375 34 394 53 375 43 313 17Z M135 71 164 91 145 83Z M361 71 332 91 351 83Z" opacity=".46"/>
        <path d="m248 1 5 9-5 9-5-9zM218 12l19-5 3 3-3 3-13-2zM278 12l-19-5-3 3 3 3 13-2z"/>
      </g>
    </svg><h1>${won?'胜利':'失败'}</h1><span>${won?'VICTORY':'DEFEAT'}</span></div>`+kills(game.self==='A'?'E':'A');
  }
  function crest(p){
    const tone=p.why?'white':p.score10>=85||p.award==='MVP'?'gold':p.score10>=65||p.award?'silver':'white';
    const [light,base,rich,low,shine,stone]=tone==='gold'?['#fff6cf','#f6cf82','#bd7e34','#593313','#ffd569','#2e2119']:tone==='silver'?['#f3fcff','#b2defd','#6c96be','#284c6c','#9fdcff','#0d273e']:['#eeeff2','#c2cbcf','#71828a','#3a4958','#bbc4cf','#1b2831'];
    const tiers=p.why?0:p.score10>=85||p.award?4:p.score10>=65?3:2;
    const blades=Array.from({length:tiers},(_,i)=>{
      const y=i*16, dx=i*17;
      return `<g transform="translate(${dx} ${y})">
        <path d="M7 32 104 61 132 89 50 64 24 50Z" fill="url(#metal)" stroke="${rich}" stroke-width=".65"/>
        <path d="M7 32 106 61 116 72 25 44Z" fill="url(#facet)"/>
        <path d="M24 47 105 69 103 76 49 61Z" fill="${low}" opacity=".78"/>
        <path d="M17 38 70 54 36 46Z" fill="${light}"/>
        <path d="M49 62 90 73 103 81Z" fill="${base}"/>
      </g>`;
    }).join('');
    const ticks=Array.from({length:60},(_,i)=>`<path transform="rotate(${6*i} 177 83)" d="M177 7v${i%5?2:6}" stroke="${base}" opacity="${i%5?.33:.65}"/>`).join('');
    return `<div class="crest ${tone}"><svg aria-hidden="true" viewBox="0 0 354 233">
    <defs>
      <linearGradient id="metal" x1=".2" y1="0" x2=".68" y2="1">
        <stop stop-color="${base}"/><stop offset=".19" stop-color="${light}"/><stop offset=".34" stop-color="${rich}"/><stop offset=".45" stop-color="${base}"/><stop offset=".66" stop-color="${light}"/><stop offset=".78" stop-color="${rich}"/><stop offset="1" stop-color="${base}"/>
      </linearGradient>
      <linearGradient id="facet" x1="0" x2="1" y1="0" y2="0"><stop stop-color="${base}"/><stop offset=".36" stop-color="${light}"/><stop offset=".75" stop-color="${rich}"/><stop offset="1" stop-color="${low}"/></linearGradient>
      <linearGradient id="letter" x2=".15" y2="1"><stop stop-color="${light}"/><stop offset=".45" stop-color="${base}"/><stop offset=".8" stop-color="${rich}"/><stop offset="1" stop-color="${light}"/></linearGradient>
      <radialGradient id="halo"><stop stop-color="${shine}" stop-opacity=".62"/><stop offset="1" stop-color="${shine}" stop-opacity="0"/></radialGradient>
      <radialGradient id="glass" cx="45%" cy="30%" r=".75"><stop stop-color="${stone}"/><stop offset=".68" stop-color="#08121b"/><stop offset="1" stop-color="${low}"/></radialGradient>
      <g id="wing">${blades}<path d="M64 115 101 104 153 118 152 154 126 124 92 134 106 118Z" fill="url(#metal)"/><path d="M99 110 132 114 151 148 126 120 101 128 114 115Z" fill="${low}"/><path d="M85 137 121 129 153 157 129 148 118 134Z" fill="url(#facet)"/></g>
    </defs>
    <g class="insignia"><ellipse cx="177" cy="87" rx="175" ry="93" fill="url(#halo)" opacity=".58"/>
    <g stroke="${base}" fill="none" stroke-width=".65" opacity=".5"><circle cx="177" cy="83" r="66"/><circle cx="177" cy="83" r="79"/><path d="M54 88H300M177 5V156M74 85 177 20 280 85 177 149Z"/></g>
    ${ticks}
    <use href="#wing"/><use href="#wing" transform="translate(354 0) scale(-1 1)"/>
    <path d="M177 7 206 35 250 40 239 103 177 161 115 103 104 40 148 35Z" fill="url(#metal)" stroke="${base}"/>
    <path d="M177 19 212 45 242 44 221 108 177 151 133 108 112 44 142 45Z" fill="${low}" stroke="${light}" stroke-width=".8"/>
    <path d="M177 21 234 50 222 110 177 146 132 110 120 50Z" fill="url(#glass)" stroke="url(#metal)" stroke-width="4"/>
    <path d="M177 28 227 54 216 106 177 138 138 106 127 54Z" stroke="${base}" stroke-width=".8" opacity=".82" fill="none"/>
    <path d="M177 36 221 56 177 128 133 56ZM133 56 177 99 221 56 177 43Z" fill="${shine}" opacity=".075" fill-rule="evenodd"/>
    <g fill="url(#metal)" stroke="${rich}" stroke-width=".5"><path d="M151 26 147 10 168 29 177 5 186 29 207 10 203 26 177 39Z"/><path d="M113 65 121 76 119 95 107 82ZM241 65 233 76 235 95 247 82Z"/></g>
    <path d="M177 13 182 28 177 34 172 28Z" fill="${light}"/><path d="M177 13 177 34 182 28Z" fill="${rich}"/>
    <text x="${p.grade.length===1?177:175}" y="105" text-anchor="middle" font-size="${p.grade.length===1?75:56}" font-family="Georgia,serif" font-weight="bold" fill="url(#letter)" stroke="${base}" stroke-width=".6">${p.grade}</text>
    <path d="M153 109 168 117 177 115 186 117 201 109 177 129Z" fill="url(#metal)"/>
    <path d="M177 115 181 119 177 124 173 119Z" fill="${light}"/>
    </g><g fill="${base}" opacity=".92"><path d="M132 176H44L105 174 112 171 119 174Z M222 176H310L249 174 242 171 235 174Z"/><path d="M117 180 136 178 130 181ZM237 180 218 178 224 181Z"/></g>
    <g class="insignia"><path d="M127 39 128 49 140 50 128 51 127 63 126 51 115 50 126 49Z" fill="${light}"/>
    <circle cx="127" cy="50" r="18" fill="url(#halo)"/></g>
    </svg><b class="value">${rgrade(p)}</b><div class="title">${p.award?'<b>'+p.award+'</b>':''}${crestTitle(p)}</div></div>`;
  }
  function radar(p){
    let ref=solo()?game.players.filter(x=>x.id!==p.id&&!x.why):side(p.team).filter(x=>!x.why);
    const peer=axes().map((_,i)=>ref.length?Math.round(ref.reduce((s,v)=>s+v.points[i],0)/ref.length):0);
    const pt=(i,v)=>[Math.round(177+Math.sin(2*i*Math.PI/5)*v*.76),Math.round(107-Math.cos(2*i*Math.PI/5)*v*.76)];
    const wave=(data)=>axes().map((_,i)=>pt(i,data[i]??data).join(',')).join(' ');
    const pts=axes().map((a,i)=>pt(i,p.points[i]));
    const loc=[[177,18],[294,82],[255,189],[99,189],[60,82]];
    return `<div class="radar"><svg viewBox="0 0 354 209" role="img" aria-label="${p.why?note(p):axes().map((a,i)=>a+' '+p.points[i]).join('，')}">
      ${[100,80,60,40,20].map(x=>`<polygon points="${wave(x)}" fill="#d3e8ff" fill-opacity=".018" stroke="#8daebb" stroke-opacity="${x===100?.52:.23}" stroke-width=".85"/>`).join('')}
      ${axes().map((_,i)=>`<path d="M177 107L${pt(i,100).join(' ')}" stroke="#9eb8c5" stroke-opacity=".25" stroke-width=".7"/>`).join('')}
      ${ref.length?`<polygon points="${wave(peer)}" fill="#46bfff" fill-opacity=".18" stroke="#82d6ff" stroke-width="1.7" stroke-dasharray="4 3"/>`:''}
      ${!p.why?`<polygon points="${wave(p.points)}" fill="#dfac5e" fill-opacity=".34" stroke="#f3c984" stroke-width="2"/>
        ${pts.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3" fill="#ffe4a8" stroke="#94612e" stroke-width=".85"/>`).join('')}`:''}
      ${axes().map((a,i)=>`<text x="${loc[i][0]}" y="${loc[i][1]}" font-size="14" text-anchor="middle" fill="#c5d4df">${a} <tspan fill="#ffe4ae" font-weight="600">${p.why?'—':p.points[i]}</tspan></text>`).join('')}
    </svg></div><div class="graphkey"><span>${p.why?'未评级':p===home()?'我的表现':name(p)}</span>${ref.length?`<span>${solo()?'对手表现':'队伍均值'}</span>`:''}</div>`;
  }
  function profile(){
    const p=focus, badges=p.badges.slice(0,3);
    const secondary=solo()?`干员伤害 ${fmt(p.damage)}　建筑伤害 ${fmt(p.building)}`:`参团率 ${ratio(p)}　击杀贡献 ${p.kills+p.assists}`;
    $('profile').innerHTML=`<div class="portrait ${p.team}">${face(p)}<div>
      <h2>${name(p)}${mine(p)}</h2><p>${icon(p.role)}${roles[p.role]}　·　${prof(p)}</p></div>
      <span class="personal">${label(p.team)}</span></div><div class="filigree"><b></b></div>
      ${crest(p)}
      <div class="medals">${p.why?`<span class="plain">${note(p)}</span>`:badges.length?badges.map(k=>`<span class="ach" data-mark="${k}">${icon(k)}${honors[k]}</span>`).join(''):`<span class="plain">${secondary}</span>`}</div>
      ${radar(p)}
      <button type="button" class="more" id="zoom">${tab===2?'返回战绩总览':'查看评分明细'} ${icon(tab===2?'back':'right')}</button>`;
  }
  function row(p,extra){
    const eq=Array.from({length:Math.max(6,p.items.length)},(_,n)=>items[p.items[n]]);
    return `<button class="trow ${p===focus?'selected':''}" data-pid="${esc(p.id)}" aria-pressed="${p===focus}" aria-label="${name(p)}，${roles[p.role]}，${rgrade(p)} 分 ${p.award}。${eq.filter(Boolean).map(x=>esc(x.name)).join('、')}">
     <span class="who">${face(p)}<span><b>${name(p)}${mine(p)}</b>
       <small>${icon(p.role)}${roles[p.role]}<i></i>${prof(p)}</small></span></span>
     ${extra||`<span class="kda"><span>${p.kills}</span><i>/</i><span>${p.deaths}</span><i>/</i><span>${p.assists}</span></span>
      <span class="num">${p.cs}</span><span class="num cash">${fmt(p.worth)}</span>
      <span class="kit" style="--slots:${eq.length}">${eq.map((gear,i)=>gear?`<span class="item filled" data-gear="${esc(p.items[i])}"><img draggable="false" src="${gear.src}" alt="${esc(gear.name)}"></span>`:'<span class="item"></span>').join('')}</span>`}
      <span class="grade">${p.award?`<span class="award ${p.award.toLowerCase()}">${p.award}</span>`:'<span></span>'}
        <strong class="${p.award?'laurel '+p.award.toLowerCase():''}">${rgrade(p)}</strong><b class="${p.grade[0].toLowerCase()}">${p.grade}</b></span></button>`;
  }
  const groups=[['damage','taken'],['building','epic'],['heals','shields'],['participation','control']];
  const attribute=i=>groups[i][modes[i]];
  function compare(p){
    return groups.map((_,i)=>{
      const k=attribute(i), peak=Math.max(...game.players.map(r=>r[k]),0);
      const val=p[k];
      return `<span class="bar ${peak>0&&val===peak?'high':''}">${val<0?'—':fmt(val)+(k==='participation'?'%':'')}<em><i style="width:${peak?Math.max(0,100*val/peak):0}%"></i></em></span>`;
    }).join('');
  }
  function teamTable(t){
    const members=side(t), sum=total(members,'worth');
    const heads=tab===1?groups.map((_,i)=>`<button data-col="${i}" class="cycle ${modes[i]?'active':''}" title="点击切换到${metrics[groups[i][1-modes[i]]]}">${metrics[attribute(i)]}${icon('swap')}</button>`).join(''):
      `<span>击杀 / 死亡 / 助攻</span><span>补刀</span><span data-field="worth">经济</span><span>装备</span>`;
    return `<div class="squad ${t}">
       <div class="trow labels"><div class="ts">
         ${icon(game.winner===t?'crown':'team')}<b>${label(t)} · ${game.winner===t?'胜':'负'}</b>
         <em data-field="sum">${icon('money')}${fmt(sum)}</em></div>
       ${heads}<span>评分</span></div>
       ${members.map(p=>row(p,tab===1?compare(p):'')).join('')}</div>`;
  }
  function versus(){
    const a=home(),b=game.players.find(p=>p!==a);
    const ks=tab===0?['damage','taken','building','control','cs','worth','gold']:['damage','taken','building','control','worth','cs','gold'];
    return `<div class="duel-stats"><div class="nameplate"><span class="${a.team}">${name(a)}</span>对位数据<span class="${b.team}">${name(b)}</span></div>
     ${ks.map(k=>`<div class="row">${[a,b].map((p,i)=>`<section class="${p.team}"><strong>${fmt(p[k])}</strong><i><b style="width:${100*p[k]/Math.max(1,a[k],b[k])}%"></b></i></section>`).join(`<span>${metrics[k]}</span>`)}</div>`).join('')}
     <p class="plain">${game.mode==='duel'?'单挑':'试炼'}使用独立权重，不计算参团率和队内最佳。${game.mode==='duel'?'':'首领使用相同的单挑权重。'}</p></div>`;
  }
  function detail(){
    const p=focus, val=rgrade(p),duel=solo();
    const show=(k,u)=>`<span>${k}<b>${u}</b></span>`;
    const hints=[`对敌方干员造成 ${fmt(p.damage)} 点伤害`,
      duel?`击杀 ${p.kills} 次，阵亡 ${p.deaths} 次，控制 ${p.control} 次`:
        `参团 ${ratio(p)}，治疗 ${fmt(p.heals)}，控制 ${p.control} 次`,
      `承受 ${fmt(p.taken)} 点伤害，阵亡 ${p.deaths} 次`,
      `建筑伤害 ${fmt(p.building)}`+(duel?'':`，双龙伤害 ${fmt(p.epic)}`),
      `补刀 ${p.cs}，总经济 ${fmt(p.worth)}`];
    const raw=p.points.map((v,i)=>p.weights[i]*v/1000);
    const factors=axes().map((x,i)=>`<div class="rating-row">
      <span class="axis">${x}</span><span>${hints[i]}</span>
      <span class="base"><i><em style="width:${p.why?0:p.points[i]}%"></em></i><b>${p.why?'—':p.points[i]}</b></span>
      <span class="weight">${p.weights[i]}%</span><span class="delta">${p.why?'—':'+'+raw[i].toFixed(3)}</span></div>`).join('');
    const hi=raw.indexOf(Math.max(...raw));
    const reason=p.why?note(p)+'，本局仅展示战斗数据。':
       `<strong>${axes()[hi]}</strong> 贡献最高，计入 ${raw[hi].toFixed(3)} 分。${duel?'交锋按伤害交换、击杀与控制计算。':p.role==='support'?'辅助更看重协作和生存。':'胜负不加减个人分数。'}`;
    return `<div class="detail">
      <div class="dtop">
       <h2>${name(p)}<small>${roles[p.role]} · ${crestTitle(p)}</small></h2>
       <div class="subnav"><button data-dir="-1">${icon('prev')}上一位</button><button data-dir="1">下一位${icon('next')}</button></div>
      </div>
      <div class="metrics">
      ${show('击杀 / 死亡 / 助攻',p.kills+' / '+p.deaths+' / '+p.assists)}
      ${show(duel?'干员伤害':'参团率',duel?fmt(p.damage):ratio(p))}
      ${show(duel?'承受伤害':'队友治疗',fmt(duel?p.taken:p.heals))}
      ${show(duel?'建筑伤害':'新增队友护盾',fmt(duel?p.building:p.shields))}
      ${show('有效控制',p.control)}</div>
      <div class="rating-list"><div class="rating-row legend"><span>维度</span><span>本局表现</span><span>单项得分 / 100</span><span>分路权重</span><span>计入总分</span></div>${factors}</div>
      <div class="dfoot"><p>${reason}</p><span>${p.why?'未评级':raw.reduce((a,b)=>a+b,0).toFixed(3)+'　→　'+val+' 分'}</span></div>
    </div>`;
  }
  function render(){
    $('tip').hidden=true;
    profile();
    $('nav').innerHTML=[['summary','战绩总览'],['bars','数据对比'],['details','评分明细']].map(([pic,title],i)=>solo()&&i===1?'':`<button data-tab="${i}" class="${tab===i?'active':''}" aria-pressed="${tab===i}">${icon(pic)}${title}</button>`).join('');
    $('self').innerHTML=icon('self')+'定位自己';
    $('self').parentNode.classList.toggle('inspecting',tab===1);
    $('board').className=tab===1?'compare':tab===2?'details':'summary';
    const away=game.self==='A'?'E':'A';
    $('board').innerHTML=tab===2?detail():solo()?`<div class="duet">${teamTable(game.self)}${versus()}${teamTable(away)}</div>`:teamTable(game.self)+teamTable(away);
    $('speak').textContent=`${name(focus)}，${focus.why?note(focus):rgrade(focus)+' 分，'+focus.grade}`;
  }
  function rules(){
    const zones=[['top',23,19,27,17,14],['jungle',22,22,17,25,14],['mid',30,22,14,16,18],['bot',32,16,14,18,20],['support',12,40,28,12,8],['flex',23,23,20,18,16],['duel',29,19,19,21,12]];
    const cut=['S+','S','S−','A+','A','A−','B+','B','B−','C+','C','D'];
    $('manual').innerHTML=`<div class="manualhead"><h2 id="legend">评分规则<small>灰烬交汇　/　单局表现</small></h2><button aria-label="关闭" id="close">${icon('close')}</button></div>
    <div class="page">
      <h3>表现分怎样计算</h3>
      <p>每项 0–100 分。按本局分路乘以权重，五项相加后除以 10，四舍五入到一位小数。胜负不加减分，<strong>胜方最高分为 MVP，败方最高分为 SVP</strong>。同队同分共享名次。单挑、试炼只给个人分。</p>
      <div class="bands">${cut.map((g,i)=>`<span><b>${g}</b>${['≥9.5','≥9.0','≥8.5','≥8.0','≥7.5','≥7.0','≥6.5','≥6.0','≥5.5','≥5.0','≥4.0','＜4.0'][i]}</span>`).join('')}</div>
      <h3>分路权重</h3>
      <div class="formula-grid">${['位置','输出','协作 / 交锋','生存','推进','发育'].map(x=>`<div>${x}</div>`).join('')}${zones.map(z=>z.map((a,i)=>`<div class="${focus.role===z[0]?'live':''}">${i===0?roles[a]:a+'%'}</div>`).join('')).join('')}</div>
      <details class="credits"><summary>哪些贡献会被计入</summary>
      <p><strong>输出与生存</strong>　只统计对敌方干员造成和承受的有效伤害。补兵、护盾吸收和超出剩余生命的部分都不算。阵亡越频繁，承伤得到的分数越少。</p>
      <p><strong>协作与交锋</strong>　5V5 看参团率、队友有效治疗、净新增护盾及控制。同一人对同一目标 3 秒内重复控制只算一次。单挑与试炼改看伤害交换、击杀差和有效控制。</p>
      <p><strong>推进与发育</strong>　看对塔、核心与双龙的有效伤害，以及补刀和经济。经济按结算时持币加装备标价计算，可能与累计获得的龙门币不同。</p>
      </details>
      <p class="limit">不足 3 分钟或每分钟有效贡献不足 20 时不评级。未评级的干员没有排名和荣誉。没有队伍击杀时参团率显示为横线。旧记录没有全局统计时保留原战绩，不补算分数。</p>
      <details><summary>展开计算细节与防刷限制</summary>
        <p>单项分、参团率和相对分都四舍五入到整数并限定在 0–100。用时以整秒换算为分钟。相对分取 68 × √（个人值 ÷ 参考值）。参考值取全场人均值和每分钟下限乘时长两者中的较大值，避免在低活跃对局中少量伤害直接满分。</p>
        <p>输出以干员伤害计算，每分钟下限 260。辅助的参考人均值乘 0.65，下限 140。</p>
        <p>协作量为队友有效治疗、计分护盾及每次有效控制 250 点之和。计分护盾取新增值的 35%，全局上限为 150 乘分钟数。协作量相对分 U 的每分钟下限为 100。参团率按击杀与助攻之和除以队伍击杀数。参团分 P 为参团率百分数乘 1.6，封顶 100。无击杀取 0。辅助协作分为 0.4P 加 0.6U，其他位置为 0.6P 加 0.4 乘 U 和 0.75P 中的较大值。</p>
        <p>交锋分取 50 乘以输出伤害与承伤之比，分母至少为 100 乘分钟数。再加 16 乘每分钟击杀与阵亡之差，以及 10 乘每分钟有效控制次数，控制最多加 15 分。</p>
        <p>生存分取（62 加 0.38 乘承伤相对分）除以（1 加 2.4 乘每分钟阵亡数），承伤相对分每分钟下限 220。推进量为建筑伤害加 35% 双龙伤害。推进相对分下限为每分钟 60，辅助的参考人均值和下限都减半。</p>
        <p>发育分由 55% 经济相对分和 45% 补刀相对分组成。辅助按 80% 和 20% 计算。经济每分钟下限 140，辅助的经济参考人均值乘 0.7。补刀每分钟下限 1.5，辅助为 0.4。辅助和打野的补刀参考人均值分别乘 0.35 和 0.75。</p>
        <p>有效贡献取「输出伤害加协作量加推进量」与「击杀和助攻合计乘 500」中的较大值。每分钟低于 150 时，生存和发育两项按相应比例折减。队内单项荣誉只比较已评级者的正值，荣誉本身不加分。</p>
      </details></div>`;
    $('manual').showModal();$('manual').scrollTop=0;
    for(const pane of $('manual').querySelectorAll('details')){
      pane.addEventListener('toggle',()=>{
        if(pane.open){
          for(const other of $('manual').querySelectorAll('details'))if(pane!==other)other.open=false;
          const y=pane.offsetTop-$('manual').querySelector('.manualhead').offsetHeight;
          $('manual').scrollTo(0,Math.max(0,y-10));
        }else if(!$('manual').querySelector('details[open]'))$('manual').scrollTop=0;
      });
    }
  }
  function start(id){
    game=games.find(x=>x.id===id)||games[0];focus=home();tab=0;modes=[0,0,0,0];
    $('examples').value=game.id;
    top();render();
  }
  function move(by){
    const ps=groupOrder(),i=(ps.indexOf(focus)+by+ps.length)%ps.length;
    focus=ps[i];render();
  }
  function pointer(e){
    if(e.pointerType==='touch'&&e.type==='pointermove')return;
    const target=e.target.closest('[data-gear],[data-field],[data-mark]');
    if(!target||$('manual').open){$('tip').hidden=true;return;}
    const d=target.dataset,k=d.gear&&items[d.gear];
    const fld=d.field==='sum'?'队伍经济':'个人经济';
    const box=$('tip');
    box.innerHTML=k?`<strong>${esc(k.name)}</strong><b>${esc(k.kind||'装备')}　·　${fmt(k.cost)} 龙门币</b>${esc(k.tip||'')}`:
     d.mark?`<strong>${honors[d.mark]}</strong>${({damage:'对干员伤害',assist:'助攻次数',tank:'承受干员伤害',siege:'建筑伤害',epic:'双龙伤害',heal:'队友治疗',control:'有效控制次数'})[d.mark]}在本队已评级干员中最高。`:
      `<strong>${fld}</strong>${d.field==='sum'?'本队全员结算经济之和。':'持有的龙门币加上装备标价。'}`;
    box.hidden=false;
    const pos=target.getBoundingClientRect();
    box.style.left=Math.min(innerWidth-box.offsetWidth-9,Math.max(10,pos.left-box.offsetWidth/2+pos.width/2))+'px';
    box.style.top=(pos.bottom+box.offsetHeight+16<innerHeight?pos.bottom+10:Math.max(10,pos.top-box.offsetHeight-9))+'px';
  }
  document.addEventListener('pointermove',pointer);
  document.addEventListener('pointerout',e=>{if(!e.relatedTarget)$('tip').hidden=true;});
  document.addEventListener('click',e=>{
    const b=e.target.closest('button'),pid=b?.dataset.pid;
    if(!b){if(e.target===$('manual'))$('manual').close();return;}
    if(b.id==='close'){$('manual').close();return;}
    if(b.id==='rules'){$('tip').hidden=true;rules();return;}
    const d=b.dataset;
    if(d.color){
      document.body.dataset.theme=d.color;
      for(const btn of $('palettes').querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn===b));
      $('speak').textContent=b.title+' 配色';
      return;
    }
    if(pid)focus=game.players.find(p=>p.id===pid);
    else if(d.tab!=null)tab=Number(d.tab);
    else if(d.col!=null)modes[d.col]=1-modes[d.col];
    else if(d.dir)move(Number(d.dir));
    else if(b.id==='self')focus=home();
    else if(b.id==='zoom')tab=tab===2?0:2;
    else return;
    if(!d.dir)render();
    if(e.detail===0){
      const sel=pid?'button.selected':d.tab!=null?'button.active':d.dir?'[data-dir="'+d.dir+'"]':d.col!=null?'[data-col="'+d.col+'"]':'#'+b.id;
      document.querySelector(sel)?.focus({preventScroll:true});
    }else if(e.target.closest('[data-gear]')){
      const fresh=document.querySelector('.selected [data-gear="'+e.target.closest('[data-gear]').dataset.gear+'"]');
      if(fresh)pointer({target:fresh});
    }
  });
  document.addEventListener('keydown',e=>{
    if($('manual').open||e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='SELECT')return;
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();move(e.key==='ArrowUp'?-1:1);}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      const slots=solo()?[0,2]:[0,1,2];
      e.preventDefault();tab=slots[(slots.indexOf(tab)+(e.key==='ArrowLeft'?-1:1)+slots.length)%slots.length];render();
    }
    if(e.key==='Escape'){$('tip').hidden=true;tab=0;render();}
  });
  $('examples').innerHTML=games.map(x=>`<option value="${x.id}">${esc(x.title)}</option>`).join('');
  $('examples').addEventListener('change',e=>{start(e.target.value);e.target.blur();});
  start(games[0].id);

})();
