'use strict';
// Reuse the production bootstrap/camera fixture without copying its 54 KB
// harness or altering the files delivered by the actual game.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const root=path.resolve(__dirname,'..'),filename=path.join(root,'tools/verification/verify-city187.cjs');
let source=fs.readFileSync(path.join(root,'tools/verification/verify-columns183.cjs'),'utf8');
function replace(before,after){assert(source.includes(before),'City187 fixture anchor missing: '+before.slice(0,80));source=source.replace(before,after);}
// Use the game's real draft-roster input so comparison runs have the same ten
// operators. Seeding Math.random alone is insufficient: Three.js UUID creation
// consumes a different number of random values when cosmetic meshes change.
replace('const watched=new Map(',`const fixtureRosterKeys187=[requestedHero,...['surtr','zuole','eyja','wisdel','mon3tr','mudrock','ines','gdglow','typhon','saria'].filter(k=>k!==requestedHero)].slice(0,10);
assert(fixtureRosterKeys187.every(k=>config.heroes[k]),'Unknown fixture operator');
const fixtureRuntimeHook187='\\nwindow.__HERO_SCENES179=s=>eval(s);\\n{const baseCityStart187=startLocal23;startLocal23=function(options={}){const roster='+JSON.stringify(fixtureRosterKeys187)+'.map((hero,i)=>({id:i===0?"local23":"city-review-"+i,name:i===0?"博士":"审核干员"+i,hero,team:i<5?"A":"E",bot:i!==0,summons:summons.slice()}));return baseCityStart187({...options,skipDraft149s:true,draftRoster149s:roster});};}\\ninitClient23();';
const watched=new Map(`);
const originalHook="'\\nwindow.__HERO_SCENES179=s=>eval(s);\\ninitClient23();'";
assert.equal(source.split(originalHook).length,3,'Both fixture and delivered-runtime hash must use identical instrumentation');
source=source.replaceAll(originalHook,'fixtureRuntimeHook187');
replace("assert.equal(report.initial.hero,requestedHero,'Actual player hero differs from requested hero');", "assert.equal(report.initial.hero,requestedHero,'Actual player hero differs from requested hero');report.fixtureRoster=await run('local23.players.map(p=>p.hero)');assert.deepEqual(report.fixtureRoster.slice().sort(),fixtureRosterKeys187.slice().sort(),'Actual draft roster differs from comparison fixture');");
replace("const requestedChurchArt=flag('church-art');", "const requestedChurchArt=flag('church-art');\nconst requestedCityArt=flag('city-art')||'all';assert(['all','sample','off'].includes(requestedCityArt),'Invalid city mode');");
replace("+(requestedChurchArt?'&church186='+encodeURIComponent(requestedChurchArt):'')", "+(requestedChurchArt?'&church186='+encodeURIComponent(requestedChurchArt):'')+'&city187='+requestedCityArt+'&city188='+encodeURIComponent(flag('material-art')||'all')+'&grass188='+encodeURIComponent(flag('grass-art')||'on')+'&board188='+encodeURIComponent(flag('board-art')||'on')+'&jungle188='+encodeURIComponent(flag('jungle-art')||'on')");
replace("const churchProbe=require('./probe-church186.cjs');", "const churchProbe=require('./probe-church186.cjs');\n const cityProbe=require(path.join(W,'tools/probe-city187.cjs'));report.requestedCityArt=requestedCityArt;");
replace("'boundary-east','boundary-north','wall026'", "'boundary-east','boundary-north','boundary-corner','boundary-front','core-a-gates','core-e-gates','wall026'");
replace("assert(report.sites.length>=8);report.allSites", "if(selectedSites.some(s=>['boundary-corner','boundary-front','core-a-gates','core-e-gates'].includes(s)))report.sites.push(...await run(cityProbe.sitesExpression()));\n assert(report.sites.length>=8);report.allSites");
replace("for(const [suffix,zoom]of [['normal',2.2],['close',3.2]]){", "for(const [suffix,defaultZoom]of [['normal',2.2],['close',3.2]]){const zoom=(suffix==='normal'?site.normalZoom:site.closeZoom)||defaultZoom;");
replace("${zoom});`);\n   await capture(site.name+'-'+suffix", "${zoom});if(${!!site.gateOverview})FOG.mesh.visible=false;`);\n   await capture(site.name+'-'+suffix");
replace("assert.equal(state.fogVisible,!far,name+': fog visibility differs.');", "assert.equal(state.fogVisible,!far&&!site.gateOverview,name+': fog visibility differs.');");
replace("const hud=suffix==='normal'&&['fountain','objective'].includes(site.kind);", "const hud=suffix==='normal'&&(['fountain','objective'].includes(site.kind)||(flag('hud-sites')||'').split(',').includes(site.name));");
replace("if(hasChurch186){report.church186Before=", "report.city187Before=await run(cityProbe.expression({phase:'before',expectedMode:requestedCityArt,expectedMobile:mobile}));\n if(hasChurch186){report.church186Before=");
if(process.argv.includes('--inspect-fog'))replace('report.city187Before=await run(',`report.fog188=await run(\`(()=>{const f=FOG.mesh,m=f.material;return {type:m.type,isShader:!!m.isShaderMaterial,vertexShader:m.vertexShader||null,fragmentShader:m.fragmentShader||null,uniforms:Object.keys(m.uniforms||{}),position:f.position.toArray(),rotation:f.rotation.toArray(),geometry:f.geometry.parameters};})()\`);\n report.city187Before=await run(`);
replace("const columnsProbe = require('./probe-columns183.cjs');\n report.columns183 = await run(columnsProbe.expression({cycles:4,warmup:2}));\n assert(report.columns183.passed);", "if(!report.city187Before.enabled){const columnsProbe=require('./probe-columns183.cjs');report.columns183=await run(columnsProbe.expression({cycles:4,warmup:2}));assert(report.columns183.passed);}");
replace("if(hasChurch186){report.church186=", "report.city187=await run(cityProbe.expression({phase:'after',expectedMode:requestedCityArt,expectedMobile:mobile}));\n if(hasChurch186){report.church186=");
if(process.argv.includes('--check-cosmetic-switch')){
  replace('report.sanctuary = await run(',`report.cosmeticSwitch187=await run(\`(()=>{
    if(!cityActive187())return {skipped:true};
    const mode=CITY187.mode,before=JSON.stringify({map:MAP,solids:SOLIDS}),textures=[...CITY187.textures.entries()];
    CITY187.mode='off';buildArena160();renderer.render(scene,camera);
    let root=mapDecor.getObjectByName('卡西米尔竞技场 / stadium');
    if(root.userData.city187||CITY_SURFACES187.enabledUniform.value!==0||!root.getObjectByName('Arena182 / low continuous perimeter wall')?.visible)throw Error('Cached city art survived off switch');
    CITY187.mode=mode;buildArena160();renderer.render(scene,camera);
    root=mapDecor.getObjectByName('卡西米尔竞技场 / stadium');
    if(!root.userData.city187||CITY_SURFACES187.enabledUniform.value!==1)throw Error('City art did not return after off switch');
    if(before!==JSON.stringify({map:MAP,solids:SOLIDS})||textures.some(([k,t])=>CITY187.textures.get(k)!==t))throw Error('Cosmetic switch changed map or shared resources');
    return {passed:true,oldBoundaryRestored:true,cachedGroundShaderDisabled:true,resourcesReused:true,collisionUnchanged:true};
  })()\`);\n report.sanctuary = await run(`);
}
if(process.argv.includes('--check-rebuild-resources')){
  replace('report.sanctuary = await run(',`report.rebuildResources=await run(\`(()=>{
    if(!cityActive187())return {skipped:true};
    const mode=CITY187.mode,before=JSON.stringify({map:MAP,solids:SOLIDS}),samples=[];
    for(let i=0;i<8;i++){
      CITY187.mode='off';buildArena160();renderer.render(scene,camera);
      CITY187.mode=mode;buildArena160();renderer.render(scene,camera);
      samples.push({geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures});
    }
    const tail=samples.slice(2);if(tail.some(x=>x.geometries!==tail[0].geometries||x.textures!==tail[0].textures))throw Error('renderer resources grow on repeated rebuild');
    if(before!==JSON.stringify({map:MAP,solids:SOLIDS}))throw Error('rebuild changed map or solids');
    return {passed:true,cycles:8,samples,scope:'in-page visual arena off/on rebuild; renderer tracked resources only'};
  })()\`);\n report.sanctuary = await run(`);
}
// GPU mode is an explicit comparative measurement option; the usual fixture
// stays software-rendered, low priority and entirely in the background.
if(process.argv.includes('--hardware-gpu')){
  source=source.replace("'--use-angle=swiftshader',", "'--use-angle=d3d11',");
  source=source.replace('hardwareFPSBenchmark:false','hardwareFPSBenchmark:false,hardwareRenderTiming:true');
}
if(process.argv.includes('--measure-frame-times')){
  replace('report.cache=await run(',`report.frameTiming=await run(\`(async()=>{
    const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
    const device=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
    const site={x:-30,z:-32};__HERO_POSE179(site,2.2);gameSpeed=0;stopAim();
    const cpu=[],intervals=[],base=renderer.render;let prior=0,frames=0;
    renderer.render=function(s,c){const at=performance.now(),r=base.apply(this,arguments);if(s===scene&&c===camera)cpu.push(performance.now()-at);return r;};
    try{await new Promise(resolve=>{const frame=t=>{if(frames++>30&&prior)intervals.push(t-prior);prior=t;if(frames<150)requestAnimationFrame(frame);else resolve();};requestAnimationFrame(frame);});}
    finally{renderer.render=base;}
    const stats=values=>{const a=values.slice().sort((x,y)=>x-y),n=a.length;return {samples:n,mean:a.reduce((x,y)=>x+y,0)/n,p50:a[Math.floor((n-1)*.50)],p95:a[Math.floor((n-1)*.95)],p99:a[Math.floor((n-1)*.99)]};};
    return {device,scope:'fixed production camera and ten existing units; paused simulation; main WebGL render CPU duration excludes Spine/postprocessing; RAF is refresh limited, not gameplay FPS',mainRenderMs:stats(cpu.slice(30)),frameIntervalMs:stats(intervals),render:window.__HERO_MAINRENDER179};
  })()\`);\n report.cache=await run(`);
}
const fixture=new Module(filename,module);fixture.filename=filename;fixture.paths=Module._nodeModulePaths(path.dirname(filename));fixture._compile(source,filename);
