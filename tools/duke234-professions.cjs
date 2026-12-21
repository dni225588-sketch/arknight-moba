'use strict';
// BOSS-234-13. Presentation only. Keep Match, AI lane assignments, item
// recommendations, favorites and lock state on their existing identifiers.
// 39 operators + BP preview Weedy checked against https://prts.wiki/w/档案信息一览
// Theresis and Duke are local trial classifications. Amiya starts as a caster.
const assert = require('node:assert/strict');
const classes = [
  ['vanguard','先锋',['ines','bagpipe']],
  ['guard','近卫',['ulpian','surtr','zuole','mlynar','chen','nearl2','jian','viviana','talulah','skadi','theresis']],
  ['defender','重装',['saria','hsguma','mudrock']],
  ['sniper','狙击',['wisdel','typhon','schwarz','cqbw','ray']],
  ['caster','术师',['eyja','logos','ceobe','amiya','gdglow','dusk','duke234']],
  ['medic','医疗',['mon3tr','kaltsit']],
  ['supporter','辅助',['dionysus','haruka','silence2','magallan']],
  ['specialist','特种',['ascln','exusiai','wang','swire2','gladiia','texas2','lee','weedy']]
];
const tabs = [['all','全部'], ...classes.map(([key,label])=>[key,label])];
const byHero = Object.fromEntries(classes.flatMap(([id,,keys])=>keys.map(key=>[key,id])));
assert.equal(Object.keys(byHero).length,classes.reduce((n,[,,keys])=>n+keys.length,0),'Duplicate profession');
const aliases = {ceobe:'刻俄伯 小刻',saria:'塞雷娅',ascln:'阿斯卡纶 Ascalon',ulpian:'Ulpianus',wisdel:'Wisadel Wiš’adel',hsguma:'Hoshiguma',eyja:'Eyjafjalla',cqbw:'W',gdglow:'Goldenglow',jian:'Degenbrecher',kaltsit:"Kal’tsit Kal'tsit",duke234:'Dukare Sanguinarch 杜卡雷',talulah:'Talulah'};

function once(text,from,to){
  assert.equal(text.split(from).length,2,'Expected unique BOSS-234-13 anchor '+from.slice(0,60));
  return text.replace(from,()=>to);
}
function patchProfessions(runtime){
  const replace=(from,to)=>{runtime=once(runtime,from,to)};
  const anchor='const HEROES={ulpian:';
  replace(anchor,`/* OPERATOR_PROFESSIONS234 */
const profession234=${JSON.stringify(byHero)},professionLabels234=${JSON.stringify(Object.fromEntries(tabs))};
const jobName234=key=>professionLabels234[profession234[key]]||'';
const activeJob234=h=>h.key==='amiya'&&h.amiyaForm1512?professionLabels234[h.amiyaForm1512]||jobName234(h.key):jobName234(h.key);
const jobAlias234=${JSON.stringify(aliases)};
function jobSearch234(key,name){
 const id=profession234[key];
 return [name,key,jobName234(key),id,jobAlias234[key],id==='caster'?'术士':''].join(' ').toLowerCase();
}
`+anchor);
  replace('card.setAttribute("aria-label",h.name+" "+h.role);',
    'card.dataset.profession234=profession234[k];card.dataset.search234=jobSearch234(k,h.name);card.setAttribute("aria-label",h.name+" "+jobName234(k));');
  replace(`class="hcRole">'+h.role+`, `class="hcRole">'+jobName234(k)+`);
  replace(`class="ddRole">'+h.role+`, `class="ddRole">'+jobName234(selHeroKey)+`);
  replace('tacticalText(u.role,hero.role)','tacticalText(u.role,activeJob234(hero))');
  replace(`定位</span> <span class="v">'+hero.role+`, `职业</span> <span class="v">'+activeJob234(hero)+`);
  // Replace only the legacy presentation lookup and registrations. Never
  // write to the role fields in HEROES or the server's lane table.
  const old=runtime.match(/const roleFilters=\[\['all','全部'\].*?;\s*const heroRoles=\{[^\n]+?\};/g);
  assert.equal(old?.length,1);
  replace(old[0],'const roleFilters=Object.entries(professionLabels234);');
  replace("heroRoles.texas2=['assassin','mage'];",'');
  replace("heroRoles.duke234=['mage'];",'');
  const preview=runtime.match(/const previewRoles149x=\{[^\n]*?\};/g);
  assert.equal(preview?.length,1);
  replace(preview[0],'');
  replace('const draftRoles149x=key=>heroRoles[key]||previewRoles149x[key]||[];','');
  replace("draftRoles149x(key).includes(C.filter)","profession234[key]===C.filter");
  replace("[key,h.name,h.role||'',key==='ceobe'?'刻俄伯 小刻 刻俄柏':''].join(' ').toLocaleLowerCase().includes(query)",
    "jobSearch234(key,h.name).includes(query)");
  replace("esc(h.role||'')","esc(jobName234(key))");
  replace("esc(h.name+' · '+label+(preview?", "esc(h.name+' · '+jobName234(key)+' · '+label+(preview?");
  replace('aria-label="干员定位筛选"','aria-label="干员职业筛选"');
  replace('placeholder="搜索干员" aria-label="搜索干员名称或英文 ID"', 'placeholder="干员或职业" aria-label="搜索干员名称、英文 ID 或职业"');
  return runtime;
}

function patchProfessionHTML(html){
  const replace=(from,to)=>{html=once(html,from,to)};
  const old=html.match(/const roles=\[\['全部',\/\.\*\/\].+?\];/g);
  assert.equal(old?.length,1);
  replace(old[0],'const roles='+JSON.stringify(tabs)+';');
  replace('for(const [i,[title]] of roles.entries())','for(const [i,[,title]] of roles.entries())');
  replace('current=roles[role][1]','current=roles[role][0]');
  replace('current.test(item.role)',"(current==='all'||current===item.card.dataset.profession234)");
  replace("text:[name,key,role].join(' ').toLowerCase()","text:card.dataset.search234||[name,key,role].join(' ').toLowerCase()");
  replace("input.placeholder='搜索干员或定位';input.setAttribute('aria-label','搜索干员或定位')",
    "input.placeholder='干员或职业';input.setAttribute('aria-label','搜索干员或职业')");
  replace("row.setAttribute('aria-label','按定位筛选')","row.setAttribute('aria-label','按职业筛选')");
  // Retain the original sigils for the corresponding professions, adding a
  // lance and medic cross in the same line weight for the two new slots.
  const icons=html.match(/#uRole221-\d+\{--sigil221:url\("data:image\/svg\+xml;base64,[^"]+"\)\}/g);
  assert.equal(icons?.length,7);
  const icon=path=>'#uRole221-0{--sigil221:url("data:image/svg+xml;base64,'+
    Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path stroke="white" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" d="'+path+'"/></svg>').toString('base64')+'")}';
  const vanguard=icon('M3 21 16 8M10 10 12 6 22 2 18 12 14 14ZM4 12 12 20');
  const medic=icon('M9 2H15V9H22V15H15V22H9V15H2V9H9Z');
  replace(icons.join(''),[icons[0],vanguard,icons[1],icons[6],icons[2],icons[3],medic,icons[4],icons[5]]
    .map((svg,i)=>svg.replace(/#uRole221-\d+/,'#uRole221-'+i)).join(''));
  // Flex cells shrink to two Chinese characters before narrow panes scroll.
  // Preserve the existing mobile pool toggle and theme colors.
  replace('<script id="ui221-behavior">',`<style id="operator-professions234">
html.ui221 #select#select #uFilters221 #uRoles221{flex:1 1 auto!important;min-width:0!important;max-width:none!important;gap:2px!important;touch-action:pan-x}
html.ui221 #select#select #uFilters221 #uRoles221 button{flex:1 1 0!important;justify-content:center!important;padding-inline:2px!important;min-width:2.65em!important;white-space:nowrap!important;gap:4px!important}
html.ui221 #select#select #uFilters221 #uQuery221{flex:0 1 clamp(120px,12vw,196px)!important;min-width:112px!important}
html.ui221.mobile149o #select#select #uFilters221 #uRoles221 button{font-size:clamp(10px,1.3vw,12px)!important;min-width:32px!important}
html.ui221.mobile149o #select#select #uFilters221 #uQuery221{flex:0 1 115px!important;min-width:88px!important}
html #draftPanel149s#draftPanel149s#draftPanel149s .draftFilters149s{flex-wrap:nowrap!important;gap:2px!important;overflow-x:auto!important;scrollbar-width:none;touch-action:pan-x}
html #draftPanel149s#draftPanel149s#draftPanel149s .draftFilters149s button{flex:1 1 0!important;min-width:32px!important;white-space:nowrap!important;padding-inline:1px!important}
</style>
<script id="ui221-behavior">`);
  return html;
}
module.exports={patchProfessions,patchProfessionHTML,classes,tabs,byHero};
