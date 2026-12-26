'use strict';
// Additional projected triangle-level constraint; convex hull area alone does
// not guarantee that an individual mesh face overlap is not increased.
const fs=require('fs'),path=require('path'),Module=require('module'),assert=require('assert/strict');
const file=path.join(__dirname,'experiment-pit-panel-fit.cjs');let s=fs.readFileSync(file,'utf8');
s=s.replaceAll('sr-wall-025','sr-wall-038').replace("closure=all.find(x=>x.role==='pit-test-closure'),items=[closure,...all.filter(x=>x!==closure)]","items=all")
 .replace('[10,17,27,28]','[13]').replaceAll('pit-smooth4-panel-fit-options.json','pit-smooth4-dragon-triangle-fit-options.json');
s=s.replace('for(const depthFactor of [1,.95,.9,.85,.8])','for(const widthFactor of [1,.97,.94,.9,.85,.8,.75])for(const depthFactor of [1,.95,.9,.85,.8])').replace('sz:old.sz*depthFactor','sz:old.sz*depthFactor,sx:old.sx*widthFactor').replace('if(d<.21)','if(d<.16)').replace('depthFactor,margin:d','depthFactor,widthFactor,margin:d').replace('(1-a.depthFactor)*2','(1-a.depthFactor)*2+(1-a.widthFactor)*2').replace('(1-b.depthFactor)*2','(1-b.depthFactor)*2+(1-b.widthFactor)*2');
const anchor='const results=[];';assert.equal(s.split(anchor).length,2);
s=s.replace(anchor,`function tris(item){const m=models.find(x=>x.id===item.modelId),t=item.transform,co=Math.cos(t.yaw),si=Math.sin(t.yaw),p=[];for(let i=0;i<m.positions.length;i+=3){const x=m.positions[i]*t.sx,z=m.positions[i+2]*t.sz;p.push({x:t.x+co*x-si*z,z:t.z+si*x+co*z})}const out=[];for(let i=0;i<m.indices.length;i+=3)out.push(m.indices.slice(i,i+3).map(j=>p[j]));return out;}
function maxOverlap(a,b){let max=0;for(const x of a)for(const y of b)max=Math.max(max,intersection(x,y));return max;}
`+anchor);
const needle='choices.push({dx:+dx.toFixed(4)';assert.equal(s.split(needle).length,2);
s=s.replace(needle,"if(others.some(q=>maxOverlap(tris({...target,transform:t}),tris(q.item))>maxOverlap(tris(target),tris(q.item))+1e-6))continue;"+needle);
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(s,file);
