'use strict';
// Reuse the independent source-triangle audit for the new pit closing panel.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),Module=require('module');
const file=path.join(__dirname,'audit-edge-061-native-triangles.cjs');let s=fs.readFileSync(file,'utf8');
const id=process.env.PIT_AUDIT_ID||'sr-wall-025';
function rep(a,b){assert.equal(s.split(a).length,2,'anchor '+a);s=s.replace(a,b);}
rep("const wall=map.walls23.find(x=>x.id==='sr-wall-061'),core=plan.points,items=pic.church186Before.metadata.instances.filter(x=>x.wallId==='sr-wall-061'&&x.role==='wall-bay-custom');if(!wall||items.length!==6)throw Error('missing wall or six panels');", "const wall=map.walls23.find(x=>x.id==="+JSON.stringify(id)+"),core=pic.church186Before.metadata.walls.find(x=>x.id==="+JSON.stringify(id)+").solidBodyPoints,all=pic.church186Before.metadata.instances.filter(x=>x.wallId==="+JSON.stringify(id)+"),items=[...all.filter(x=>x.role==='pit-test-closure'),...all.filter(x=>x.role!=='pit-test-closure')];if(!wall||!items.length)throw Error('missing pit panels');");
rep('for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){','for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){if(i!==0)continue;');
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(s,file);
