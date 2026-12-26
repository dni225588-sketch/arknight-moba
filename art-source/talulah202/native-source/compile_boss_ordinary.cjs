'use strict';
// Exact shared melee hierarchy/curves. Particle transforms are included as
// animation targets; they are not misrepresented as ordinary mesh renderers.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../..'),source=path.join(root,'art-source/vfx194/melee/ordinary/compile.cjs'),here=path.join(__dirname,'boss-ordinary');
let code=fs.readFileSync(source,'utf8');
const once=(a,b)=>{assert.equal(code.split(a).length,2,a);code=code.replace(a,b)};
once("for(const hero of ['chen','ascln','ulpian','zuole','bagpipe','mlynar']){","for(const hero of ['talulah']){");
once("const legacyRoutes=read('live-ordinary-routes.json'),supersededPaths=[];","const legacyRoutes={rows:[]},supersededPaths=[];");
once('const animatedNodeIDs=new Set(renderers.map(r=>r.node));for(const r of renderers)', 'const animatedRenderers=[...renderers,...p.trailRenderers.map(r=>({node:r.transformPathID}))];const animatedNodeIDs=new Set(animatedRenderers.map(r=>r.node));for(const r of animatedRenderers)');
new Function('require','__dirname','module','exports',code)(require,here,{exports:{}},{});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
fs.writeFileSync(path.join(__dirname,'boss-ordinary-compile-proof.json'),JSON.stringify({source:path.relative(root,source),sourceSHA256:sha(fs.readFileSync(source)),selectedCompilerSHA256:sha(code),output:'boss-ordinary/runtime-data.json',outputSHA256:sha(fs.readFileSync(path.join(here,'runtime-data.json'))),gameWrites:false,selection:'only three independently allowed ordinary melee prefabs; original particle transform animation targets retained',rejectedBundlesRead:false},null,2)+'\n');
