'use strict';
// Apply the isolated palette to the full native-geometry verification, then
// additionally check changed colors stay in the one intended island.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const file=path.join(__dirname,'test-jungle188.cjs');let s=fs.readFileSync(file,'utf8');
const old="read('art-source/city187/jungle188.js'), context);",next="require('../art-source/sample202/stonecourt.cjs').patchRuntime(read('art-source/city187/jungle188.js')), context);";
assert.equal(s.split(old).length,2);s=s.replace(old,next);
const anchor="const g = mesh.geometry, p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal;";
assert.equal(s.split(anchor).length,2);
const verify=`
const colors=mesh.geometry.attributes.color, selected=report.nativeTiles.filter(t=>t.wallId==='sr-wall-036'), others=report.nativeTiles.filter(t=>t.wallId!=='sr-wall-036');
check(report.sampleStonecourt202?.wallId==='sr-wall-036'&&selected.length===report.sampleStonecourt202.tiles&&selected.length>2,'sample island not applied');
for(const t of selected)for(let i=t.vertexStart;i<t.vertexStart+t.vertexCount;i++)check(colors.getX(i)<.71&&colors.getY(i)<.76,'sample insufficiently dark');
for(const t of others)for(let i=t.vertexStart;i<t.vertexStart+t.vertexCount;i++)check(colors.getX(i)>.94,'another island changed');
console.log(JSON.stringify({sampleWall:report.sampleStonecourt202.wallId,tiles:selected.length,otherTiles:others.length,drawCalls:report.drawCalls}));
`;
s=s.replace(anchor,anchor+verify).replace('reports/sanctuary/jungle188-cpu.json','reports/sanctuary/sample202-stonecourt-cpu.json');
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(s,file);
