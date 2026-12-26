'use strict';
// Drive the existing checks on the release directory, leaving preview data untouched.
const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module'),assert=require('node:assert/strict');
process.chdir(path.resolve(__dirname,'../..'));
const mode=process.argv[2],c=require('../../docs/project-state.json').candidate;
assert(c.version==='2.5.3'&&c.status==='frozen'&&c.tag==='b1');
const files={rules:'combat255/test',snapshots:'combat255/test-snapshots',trial:'perf253/trial',regular:'perf253/regular',network:'combat255/inputs',input:'combat255/inputs'};
assert(Object.hasOwn(files,mode));
const f=path.resolve('tools/'+files[mode]+'.cjs');
const dir='reports/rel253/'+c.tag;
fs.mkdirSync(dir,{recursive:true});
let s=fs.readFileSync(f,'utf8').replaceAll('.local/combat255/','.local/rel253/').replaceAll('reports/combat255/','reports/rel253/').replaceAll('.local/perf253/','.local/rel253/').replaceAll('reports/perf253/','reports/rel253/');
if(['input','network'].includes(mode)){
 s=s.replace("s=>s.replaceAll('BOSS-234','COMBAT255')", "s=>s.replaceAll(\"BOSS-234-'+tag+'-source.json\",\"2.5.3-source.json\").replaceAll('BOSS-234','REL253')");
 process.argv[3]=mode;
}
process.argv[2]=c.tag;
new Function('require','__filename','__dirname',s)(createRequire(f),__filename,path.dirname(f));
