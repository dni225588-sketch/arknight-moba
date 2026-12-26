'use strict';
// Isolated global follow-up: reuse the independently reviewed sampling and
// clipping helpers, but scan all eligible church walls and longer axis runs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'plan-edge-more-jungle-samples.cjs');let s=fs.readFileSync(file,'utf8');
function change(a,b){assert.equal(s.split(a).length,2,'anchor: '+a.slice(0,60));s=s.replace(a,b);}
change('edge-combined-candidate-map.json','edge-visible-candidate-map.json');change('edge-combined-candidate-manifest.json','edge-visible-candidate-manifest.json');
change("for(const id of ['sr-wall-035','sr-wall-036'])",`const oldReport=JSON.parse(fs.readFileSync('reports/sanctuary/edge-visible-pc.json'));
const padWalls=new Set((oldReport.church186Before?.preservedPads||[]).map(p=>p.wallId));
const facility=[current.allyBase,current.enemyBase,...current.towersA,...current.towersE].filter(Boolean);
const eligible=current.walls23.filter(w=>{const kind=w.layout185?.kind,p=w.points;if(!p?.length||w.sanctuarySeal183||['highground','perimeter'].includes(kind)||['sr-wall-044','sr-wall-045'${process.env.EDGE_INCLUDE_061==='1'?'':",'sr-wall-061'"}].includes(w.id)||padWalls.has(w.id))return false;const xs=p.map(v=>v.x),zs=p.map(v=>v.z),building=Math.max(...xs)-Math.min(...xs)<=22&&Math.max(...zs)-Math.min(...zs)<=22&&facility.some(q=>inside(q,p));return !building}).map(w=>w.id);
for(const id of eligible)`);
change('i+13','i+31');change('edge-more-jungle-samples-plan.json',process.env.EDGE_INCLUDE_061==='1'?'edge-global-with061-plan.json':'edge-global-church-stairs-plan.json');
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(s,file);
