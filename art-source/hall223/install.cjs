'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const sheets=['common.css','prts-selection.css','prts-draft.css','prts-panels.css','prts-hud.css'];
const files=[...sheets,'hall.js','score.py','return-of-light.ogg'];
function apply(source,changes){
 let out=source;
 for(const [a,b,count=1] of changes){
   assert.equal(out.split(a).length-1,count,'UI-223 source changed at '+a.slice(0,96));
   out=out.replaceAll(a,()=>b);
 }
 return out;
}
function runtime(source,ogg){
 const Hall=read('hall.js').replace('__HALL_OGG__',ogg);
 const retired='summoners-rift-14-1',safe='sanctuary-forest-185';
 const get='document.documentElement.classList.contains("champion23")?"champion":document.documentElement.classList.contains("industrial20")?"industrial":"prts"';
 const getter='document.documentElement.classList.contains("sanctum223")?"sanctum":'+get;
 return apply(source,[

  ['MAP_CATALOG17_VISIBLE.filter(m=>!["chernobog-crossing"', 'MAP_CATALOG17_VISIBLE.filter(m=>!["'+retired+'","chernobog-crossing"'],
  ['function mapBy17(id){return MAP_CATALOG17_VISIBLE.find',`function mapBy17(id){
    if(id==='${retired}'){
       const q=new URLSearchParams(location.search);
       // Restore existing room and spectator links without relisting the arena.
       if(q.has('lan')||q.has('watch199'))return MAP_CATALOG17.find(m=>m.id===id);
       id='${safe}';
    }
    return MAP_CATALOG17_VISIBLE.find`],
  ['localStorage.setItem("ark-arena160-seen","1");return "summoners-rift-14-1";','localStorage.setItem("ark-arena160-seen","1");return "sanctuary-forest-185";'],
  ['try{return localStorage.getItem("ark-map17")}catch{return null}',`try{const m=localStorage.getItem("ark-map17");return m==='${retired}'?'${safe}':m}catch{return null}`],
  ['S.rooms=Array.isArray(data.rooms)?data.rooms:[];',`S.rooms=Array.isArray(data.rooms)?data.rooms.filter(room=>room.mapId!=='${retired}'):[];`],
  ['const UI20={key:"ark-ui-theme23",names:{industrial:"工业图鉴",prts:"PRTS 经典",champion:"PRTS 竞技"}}','const UI20={key:"ark-ui-theme223",names:{industrial:"工业图鉴",prts:"PRTS 终端",sanctum:"圣城精修",champion:"PRTS 竞技"}}'],
  ['<option value="prts">PRTS 经典</option>','<option value="prts">PRTS 终端</option><option value="sanctum">圣城精修</option>',5],
  ['（工业图鉴 / PRTS 经典）','（PRTS 终端 / 圣城精修 / 工业图鉴 / PRTS 竞技）'],
  ['label.querySelector("select").value='+get,'label.querySelector("select").value='+getter],
  ['get theme(){return '+get,'get theme(){return '+getter],
  ["if(theme)theme.value=document.documentElement.classList.contains('champion23')?", "if(theme)theme.value=document.documentElement.classList.contains('sanctum223')?'sanctum':document.documentElement.classList.contains('champion23')?"],
  ['function themeApply20(value){window.__LOCAL_THEME199?.sync(value);','function themeApply20(value){if(value!=="sanctum")window.__LOCAL_THEME199?.sync(value);'],
  ['const theme=["prts","industrial","champion"].includes(value)?value:"champion";','const theme=["prts","industrial","champion","sanctum"].includes(value)?value:"prts";document.documentElement.classList.toggle("sanctum223",theme==="sanctum");'],
  ['classList.toggle("industrial20",theme!=="prts");','classList.toggle("industrial20",theme==="industrial"||theme==="champion");'],
  ['(localStorage.getItem("ark-champion23")==="0"?(localStorage.getItem("ark-ui-theme20")||"industrial"):"champion");}catch{return "champion";}', '"prts";}catch{return "prts";}'],
  ['async function musicPrepare(){if(BGM.buffer)',Hall+'\nasync function musicPrepare(){if(BGM.buffer)'],
  ['async function musicSync(){if(!BGM.unlocked||!BGM.enabled||document.hidden){','async function musicSync(){if(hall223.route()||!BGM.unlocked||!BGM.enabled||document.hidden){'],
  ['const buf=await musicPrepare();if(!buf||!BGM.enabled','const buf=await musicPrepare();if(hall223.visible()||!buf||!BGM.enabled'],
  ['function enterMusic149u(){','function enterMusic149u(){hall223.enter();'],
  ['function leaveMusic149u(){if(!M.active)return;', 'function leaveMusic149u(){hall223.leave();if(!M.active)return;'],
  ['window.__EXPANSION.ready=true;scoreInit();prtsInit12();mapMenu17();industrialInit20();initReady23();','window.__EXPANSION.ready=true;scoreInit();prtsInit12();mapMenu17();industrialInit20();initReady23();hall223.mount();'],
  ['__PRESENTATION={music:()=>({','__PRESENTATION={hall:hall223.state,music:()=>({']
 ]);
}
function html(s){
 const css=sheets.map((k,i)=>i?read(k).replaceAll('html.ui221','html.ui221:not(.sanctum223)'):read(k)).join('\n');
 assert(!css.includes('</style>'));
 const early=`<script id="hallTheme223">(()=>{let t;try{t=localStorage.getItem("ark-ui-theme223")}catch{}const classes=document.documentElement.classList;classes.toggle("industrial20",t==="industrial"||t==="champion");classes.toggle("champion23",t==="champion");classes.toggle("sanctum223",t==="sanctum")})();</script>`;
 return apply(s,[['<meta name="viewport"',early+'<meta name="viewport"'],['<style id="ui221-theme">','<style id="hall223">'+css+'</style>\n<style id="ui221-theme">']]);
}
function editor(s){
 return apply(s,[['PRTS · 地图工作室 · 卡西米尔竞技场','PRTS · 地图工作室'],['<option value="summoners-rift-14-1">卡西米尔竞技场</option>','',2]]);
}
module.exports={runtime,html,editor,files};

