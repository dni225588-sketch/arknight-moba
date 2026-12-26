'use strict';
// Local fixture wrapper: same production renderer/camera, opt into sample.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const probe=require('./probe-city187.cjs'),baseExpression=probe.expression;
probe.expression=options=>{
 const text=baseExpression(options),a='jungle.ornaments.length===42',b='jungle.ornaments.length===42+(jungle.sample199?.ornaments||0)&&jungle.sample199?.ornaments>=4&&jungle.sample199.inlays.length>0&&jungle.sample199.inlays.every(i=>i.minimumClearance>=.15-2e-5)&&jungle.sample199.facades.length>0&&jungle.sample199.facades.every(i=>i.minimumClearance>=.15-2e-5)';
 assert.equal(text.split(a).length,2,'Jungle sample count fixture anchor changed');
 assert.equal(text.split('jungle?.drawCalls===1').length,2,'Jungle draw count fixture anchor changed');
 return text.replace(a,b).replace('jungle?.drawCalls===1','jungle?.drawCalls===1+(jungle?.sample199?.extraDrawCalls||0)').replace('jungle.originalChurchGeometryChanged===false','jungle.originalChurchGeometryChanged===true&&jungle.sample199.nativeBatchExtended');
};
const file=path.join(__dirname,'test-city187-browser.cjs');let source=fs.readFileSync(file,'utf8');
const routeStub=`const oldRoute="if(u.origin!==origin){external.add(u.href);return route.abort();}";
const newRoute="if(u.origin!==origin){external.add(u.href);if(u.pathname==='/api/status')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({offline:true,rooms:[],maps:[],joinUrls:[]})});return route.abort();}";
if(source.split(oldRoute).length!==2)throw Error('Route boundary differs');source=source.replace(oldRoute,newRoute);
const oldRoute2="external.add(u.href);return route.abort();});";const newRoute2="external.add(u.href);if(u.pathname==='/api/status')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({offline:true,rooms:[],maps:[],joinUrls:[]})});return route.abort();});";if(source.split(oldRoute2).length!==2)throw Error('Top route boundary differs');source=source.replace(oldRoute2,newRoute2);
`;
assert.equal(source.split('const originalHook=').length,2);source=source.replace('const originalHook=',routeStub+'const originalHook=');
const anchor="+'&city187='+requestedCityArt";
assert.equal(source.split(anchor).length,2,'Browser fixture query anchor changed');
source=source.replace(anchor,"+'&jungleSample=1&city187='+requestedCityArt");
const reportHook='const fixture=new Module(filename,module);';
const statement="report.jungleSample199=await run(\"(()=>{const r=CITY_JUNGLE188.lastReport;return r&&{drawCalls:r.drawCalls,triangles:r.triangles,collisionChanged:r.collisionChanged,originalChurchGeometryChanged:r.originalChurchGeometryChanged,sample:r.sample199};})()\");report.city187=await run(";
assert.equal(source.split(reportHook).length,2);
source=source.replace(reportHook,'source=source.replace('+JSON.stringify('report.city187=await run(')+','+JSON.stringify(statement)+');\n'+reportHook);
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(source,file);
