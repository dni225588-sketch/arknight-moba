'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* PRESENTATION203_NATIVE_AVATARS_BEGIN */',END='/* PRESENTATION203_NATIVE_AVATARS_END */',ANCHOR='window.__EXPANSION.ready=true;scoreInit();';
const META=Object.freeze({theresis:{src:'assets/88581363b96ccb6e42dc5a0e8a375a04523ff87e7263ab3a9a8c31b79d0c328c.png',width:180,height:180,fit:'contain',position:'50% 50%'},kaltsit:{src:'assets/6a64cf1f991db756140ce4914419670a97be0745bd9d207f5cdfcf9e14d5b64b.png',width:180,height:180,fit:'contain',position:'50% 50%'}});
function install(meta){
 // The 1511 native-avatar renderer predates these two heroes. Register their
 // native 180px heads here, without replacing full-art PORTRAITS19 or DRAFT.
 const urls=Object.fromEntries(Object.entries(meta).map(([key,m])=>[key,m.src]));Object.assign(OFFICIAL_AVATARS1511,urls);Object.assign(AVATARS,urls);
 const style={position:'absolute',inset:'0',left:'0',top:'0',width:'100%',height:'100%','max-width':'none','max-height':'none',margin:'0',padding:'0',border:'0','border-radius':'0',transform:'none','object-fit':'contain','object-position':'50% 50%'};
 const css=Object.entries(style).map(([key,value])=>key+':'+value+'!important').join(';'),escape=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const previousStyle=portraitStyle19,previousImage=portraitImage19;
 portraitStyle19=function(key){return meta[key]?'':previousStyle.apply(this,arguments);};
 portraitImage19=function(key,name=''){const m=meta[key];return m?'<img class="portraitImage19 nativeAvatar1511 nativeAvatar203" data-portrait19="'+key+'" data-avatar203="'+key+'" src="'+m.src+'" width="'+m.width+'" height="'+m.height+'" style="'+css+'" alt="'+escape(name)+'" draggable="false">':previousImage.apply(this,arguments);};
 // Existing menu cards were created before this late registration. Update only
 // the two image nodes in place: no card rebuild, selection/scroll/focus loss.
 for(const key of Object.keys(meta))for(const img of document.querySelectorAll('img.portraitImage19[data-portrait19="'+key+'"]')){const m=meta[key];img.src=m.src;img.width=m.width;img.height=m.height;img.classList.add('nativeAvatar1511','nativeAvatar203');img.dataset.avatar203=key;for(const [name,value]of Object.entries(style))img.style.setProperty(name,value,'important');}
}
function stripRuntime(source){const a=source.indexOf(BEGIN);if(a<0){assert(!source.includes(END),'Orphan avatar marker');return source;}const b=source.indexOf(END,a);assert(b>a&&source.indexOf(BEGIN,a+BEGIN.length)<0,'Broken avatar block');assert(source[a-1]==='\n'&&source[b+END.length]==='\n','Avatar boundaries changed');return source.slice(0,a-1)+source.slice(b+END.length+1);}
function patchRuntime(source){const base=stripRuntime(source),at=base.indexOf(ANCHOR);assert(at>=0&&base.indexOf(ANCHOR,at+ANCHOR.length)<0,'Unique late startup anchor');assert(base.includes('const OFFICIAL_AVATARS1511=')&&base.includes('function portraitStyle19(')&&base.includes('function portraitImage19('),'Expected original avatar routing');const code='\n'+BEGIN+'\n('+install.toString()+')('+JSON.stringify(META)+');\n'+END+'\n',out=base.slice(0,at)+code+base.slice(at);new vm.Script(out,{filename:'presentation203-avatar-runtime.js'});assert.equal(stripRuntime(out),base);return out;}
module.exports={META,install,patchRuntime,stripRuntime,BEGIN,END};
