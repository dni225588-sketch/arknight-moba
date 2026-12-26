'use strict';
// Real production-camera comparison. Runtime fog override is fixture-only and
// scoped to the overview capture; the delivered runtime does not include it.
const fs=require('fs'),path=require('path'),Module=require('module'),assert=require('assert/strict');
const file=path.join(__dirname,'test-city187-browser.cjs');let wrapper=fs.readFileSync(file,'utf8');
const candidate=process.env.ARCHITECTURE203_REVIEW_VARIANT==='candidate';
const farSetup='await run('+JSON.stringify('(()=>{window.__ARCHITECTURE203_OVERVIEW_FIXTURE=true;const f=fogTick;fogTick=function(){if(window.__ARCHITECTURE203_OVERVIEW_FIXTURE){FOG.mesh.visible=false;return;}return f.apply(this,arguments);};})()')+');';
const farRestore='await run('+JSON.stringify('window.__ARCHITECTURE203_OVERVIEW_FIXTURE=false;FOG.mesh.visible=true;')+');';
const injection=`
const routeOld="if(u.origin!==origin){external.add(u.href);return route.abort();}";
const routeNew="if(u.origin!==origin){if(u.pathname==='/api/status')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({offline:true,rooms:[],maps:[],joinUrls:[]})});external.add(u.href);return route.abort();}";
if(source.includes(routeOld))source=source.replace(routeOld,routeNew);
const routeOld2="external.add(u.href);return route.abort();});";
const routeNew2="if(u.pathname==='/api/status')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({offline:true,rooms:[],maps:[],joinUrls:[]})});external.add(u.href);return route.abort();});";
if(source.includes(routeOld2))source=source.replace(routeOld2,routeNew2);
const farAnchor="if(selectedShots.includes('far')){";
assert.equal(source.split(farAnchor).length,2);
source=source.replace(farAnchor,farAnchor+${JSON.stringify(farSetup)});
const farEnd="await capture('map-overview-far',run,overview,farZoom,{far:true});";
assert.equal(source.split(farEnd).length,2);source=source.replace(farEnd,farEnd+${JSON.stringify(farRestore)});
if(${candidate}){
 const rt="runtimeBytes=fs.readFileSync(runtimeFile),runtimeSource=runtimeBytes.toString('utf8')";
 const repl="runtimeBytes=Buffer.from(require('D:/CodexBuild/ark-moba-sync197/art-source/sanctuary203/index.cjs').patchRuntime(fs.readFileSync(runtimeFile,'utf8'))),runtimeSource=runtimeBytes.toString('utf8')";
 assert.equal(source.split(rt).length,2,'comparison runtime anchor');source=source.replace(rt,repl);
 const cfg="const configFile=path.join(dir,'lan-config.json'),configBytes=fs.readFileSync(configFile),config=JSON.parse(configBytes);";
 assert.equal(source.split(cfg).length,2,'comparison config anchor');source=source.replace(cfg,cfg+"config.maps17['sanctuary-forest-185'].map=require('D:/CodexBuild/ark-moba-sync197/art-source/sanctuary203/index.cjs').createMap(config.maps17['sanctuary-forest-185'].map);config.maps17['sanctuary-forest-185'].solids=config.maps17['sanctuary-forest-185'].map.solids23;");
 const probe="const cityProbe=require(path.join(W,'tools/probe-city187.cjs'));";
 assert(source.includes(probe));source=source.replace(probe,probe+"const raw203=cityProbe.expression;cityProbe.expression=o=>raw203(o).replace('mesh.geometry.boundingBox.min.y>=.028&&mesh.geometry.boundingBox.max.y<=.053','mesh.geometry.boundingBox.min.y>=.036&&mesh.geometry.boundingBox.max.y<=.061').replace('jungle.ornaments.length===42','jungle.ornaments.length===45');");
}
`;
const marker='const fixture=new Module(filename,module);';assert.equal(wrapper.split(marker).length,2);wrapper=wrapper.replace(marker,injection+'\n'+marker);
process.argv=[process.argv[0],file,'architecture203-'+(candidate?'candidate':'original')+'-comparison','--sites=seal-a-east,seal-a-north,seal-e-west,seal-e-south,baron-pit,dragon-pit','--shots=normal,far','--game=D:/CodexBuild/ark-moba-grass199-native-20261109/game'];
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(wrapper,file);
