'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const ROOT=path.resolve(__dirname,'..');
function bounded(src,name,block,anchor){const start='/* '+name+'_BEGIN */',end='/* '+name+'_END */',at=src.indexOf(start);if(at>=0){if(src.indexOf(start,at+1)>=0)throw Error('duplicate '+start);const tail=src.indexOf(end,at);if(tail<0)throw Error('missing '+end);return src.slice(0,at)+block+'\n'+src.slice(tail+end.length).replace(/^\r?\n/,'');}const i=src.indexOf(anchor);if(i<0||src.indexOf(anchor,i+1)>=0)throw Error('anchor missing/duplicate '+anchor);return src.slice(0,i)+block+'\n'+src.slice(i);}
function buildRuntime(source,cfg,meta){
 if(!cfg||cfg.key!=='theresis')throw Error('Need server-authoritative heroes.theresis config first');
 const url=o=>o.url||'assets/'+o.file,model=o=>Object.fromEntries(['atlas','skel','png'].map(k=>[k,url(o[k])]));
 const h={...cfg,key:'theresis',avatar:'theresis',title:'卡兹戴尔的摄政王',role:cfg.role||'战士 · 刺客',range:9,base:{...cfg.base},battleModel:'theresis',walkModel:'theresis',atkAnim:'Attack',atkEnd:5.5,atkScale:8.4,sizeMul:1,barY:8.2,icons:meta.icons.map(url),desc:Array.isArray(cfg.desc)?cfg.desc:[cfg.desc||'红剑贯阵，卫护双生，尊主残影。'],skills:cfg.skills.map((s,i)=>({...s,animation:i===0?'Attack':'Idle',anim:i===0?'Attack':'Idle'}))};
 if(meta.shade?.key!=='trap_761_skzthx')throw Error('Original native trap761 shade is required; no body clone fallback');
 const assets={model:model(meta.model),chest:model(meta.chest),shade:{...meta.shade,model:model(meta.shade.model)},portrait:url(meta.portrait),avatar:url(meta.avatar),fx:{}};
 for(const[key,v]of Object.entries(meta.fx||{})){assets.fx[key]={...v,variants:{}};delete assets.fx[key].provenance;for(const[tier,m]of Object.entries(v.variants)){assets.fx[key].variants[tier]={...m,alpha:url(m.alpha),additive:url(m.additive)};}}
 const registration='/* THERESIS_CLIENT_20261023_BEGIN */\nconst THERESIS_CLIENT_ASSETS='+JSON.stringify(assets)+';\nHEROES.theresis='+JSON.stringify(h)+';AVATARS.theresis=THERESIS_CLIENT_ASSETS.avatar;\nconst THERESIS_BASE_20261023='+JSON.stringify(h.base)+';\n/* THERESIS_CLIENT_20261023_END */';
 let out=bounded(source,'THERESIS_CLIENT_20261023',registration,'const MAP_CATALOG17=');
 out=bounded(out,'THERESIS_MODELS_20261023',fs.readFileSync(path.join(ROOT,'heroes/theresis-client-models.block.js'),'utf8').trim(),'const MODEL_HEIGHT153=');
 const visuals=fs.readFileSync(path.join(ROOT,'heroes/theresis-client-visuals.block.js'),'utf8').trim();
 out=bounded(out,'THERESIS_VISUALS_20261023',visuals,'window.__EXPANSION.ready=true;');
 new vm.Script(out,{filename:'theresis-runtime.js'});return{out,models:assets.model,assets,hero:h};
}
function prepare(root=ROOT){const html=fs.readFileSync(path.join(root,'game/moba_single.html'),'utf8'),name=html.match(/assets\/(runtime-05-[^" ]+\.js)/)?.[1];if(!name)throw Error('Current linked runtime missing');const source=fs.readFileSync(path.join(root,'game/assets',name),'utf8'),cfg=JSON.parse(fs.readFileSync(path.join(root,'game/lan-config.json'),'utf8')).heroes.theresis,meta=JSON.parse(fs.readFileSync(path.join(root,'heroes/theresis-client-assets.json'),'utf8'));return{runtimeName:name,...buildRuntime(source,cfg,meta)};}
if(require.main===module){const result=prepare();if(buildRuntime(result.out,result.hero,JSON.parse(fs.readFileSync(path.join(ROOT,'heroes/theresis-client-assets.json'),'utf8'))).out!==result.out)throw Error('Patch not idempotent');console.log(JSON.stringify({mode:'check-only; no runtime/html/manifest writes',runtime:result.runtimeName,bytes:Buffer.byteLength(result.out),sha256:crypto.createHash('sha256').update(result.out).digest('hex')}));}
module.exports={buildRuntime,prepare,bounded};
