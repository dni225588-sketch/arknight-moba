'use strict';
// Reuse the original test drivers with the current source metadata and a separate
// loopback fixture directory. Both run against unmodified, hash-checked game bytes.
const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module'),assert=require('node:assert/strict');
const tag=process.argv[2];assert(/^b[1-9]\d*$/.test(tag));
const root=path.resolve(__dirname,'../..'),tools=path.join(root,'tools');
process.chdir(root);
const mode=process.argv[3];assert(['network','input'].includes(mode));
const file=path.join(tools,mode==='network'?'test-duke234-network.cjs':'accept211-input.cjs');
const update=s=>s.replaceAll('BOSS-234','COMBAT255').replaceAll('reports/duke234','reports/combat255/'+tag).replaceAll('.local/duke234/network-runtime','.local/combat255/network-runtime');
let script=update(fs.readFileSync(file,'utf8'));
if(mode==='input'){
 script=script.replace('const setup=s.slice(0,begin).replace(', 'const setup=update(s.slice(0,begin)).replace(')
  .replace("W.fileHash(path.join(root,'tools/test-duke234-network.cjs'))","W.fileHash(wrapper)")
  .replace('mouseWorld:{},','mouseWorld:{},cssW:900,cssH:600,')
  .replace('testSHA256:W.fileHash(__filename)','testSHA256:W.fileHash(wrapper),fixtureHash:W.fileHash(__filename)');
}else script=script.replace('testSHA256:hashFile(__filename)','testSHA256:hashFile(wrapper),fixtureHash:hashFile(__filename)');
new Function('require','__filename','__dirname','wrapper','update',script)(createRequire(file),file,tools,__filename,update);
