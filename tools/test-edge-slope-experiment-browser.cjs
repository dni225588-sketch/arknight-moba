'use strict';
// In-memory visual experiment; leaves all input and production files unchanged.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'test-city187-browser.cjs');let wrapper=fs.readFileSync(file,'utf8');
const needle="const runtimeFile=path.join(dir,'assets',runtime),runtimeBytes=fs.readFileSync(runtimeFile),runtimeSource=runtimeBytes.toString('utf8'),hook='\\ninitClient23();';";
const replacement="const runtimeFile=path.join(dir,'assets',runtime),runtimeOriginal=fs.readFileSync(runtimeFile,'utf8'),runtimeBytes=Buffer.from(require('D:/CodexBuild/ark-moba-sync197/art-source/sample202/edge-slope-experiment.cjs').patchRuntime(runtimeOriginal)),runtimeSource=runtimeBytes.toString('utf8'),hook='\\ninitClient23();';";
const fixture='const fixture=new Module(filename,module);';
const routeOld="if(u.origin!==origin){external.add(u.href);return route.abort();}";
const routeNew="if(u.origin!==origin){if(u.pathname==='/api/status')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({offline:true,rooms:[],maps:[],joinUrls:[]})});external.add(u.href);return route.abort();}";
const routeOld2="external.add(u.href);return route.abort();});";
const routeNew2="if(u.pathname==='/api/status')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({offline:true,rooms:[],maps:[],joinUrls:[]})});external.add(u.href);return route.abort();});";
const injection=`assert.equal(source.split(${JSON.stringify(needle)}).length,2);source=source.replace(${JSON.stringify(needle)},${JSON.stringify(replacement)});
if(source.includes(${JSON.stringify(routeOld)}))source=source.replace(${JSON.stringify(routeOld)},${JSON.stringify(routeNew)});
if(source.includes(${JSON.stringify(routeOld2)}))source=source.replace(${JSON.stringify(routeOld2)},${JSON.stringify(routeNew2)});
source=source.replace('report.city187Before=await run(',${JSON.stringify('report.edgeSlopeExperiment=await run("CHURCH186.lastReport?.edgeSlopeExperiment||null");report.city187Before=await run(')});`;
assert.equal(wrapper.split(fixture).length,2);wrapper=wrapper.replace(fixture,injection+'\n'+fixture);
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(wrapper,file);
