'use strict';
// Inventory only. Read supplied folder metadata and checksums without copying or embedding any art.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),W=require('./workflow.cjs');
const ids={boss:'enemy_1547_blord',amber:'enemy_1367_dseed',spawn:'enemy_1360_dfello',touch:'enemy_1220_dzoms',gift:'enemy_1221_dzomg'};
const dir=process.argv[2],out=process.argv[3];
assert(dir&&out,'Usage: node tools/audit-duke234-art.cjs <library-dir> <inventory.json>');
const index=JSON.parse(fs.readFileSync(path.join(dir,'全量动画表.json'),'utf8')),rows=[];
for(const [role,id] of Object.entries(ids)){
 const candidates=Object.keys(index).filter(k=>k.endsWith('/'+id+'.skel'));
 assert.equal(candidates.length,1,id+' requires one exact matching rig');
 const key=candidates[0],folder=path.dirname(key);
 const files=['skel','atlas','png'].map(ext=>{
  const relative=folder+'/'+id+'.'+ext,absolute=path.join(dir,'全量_refs_arts',relative);
  const stat=fs.statSync(absolute);assert(stat.isFile()&&stat.size>0);
  return {path:relative,bytes:stat.size,sha256:W.fileHash(absolute)};
 });
 rows.push({role,id,files,actions:index[key].anims.map(a=>({name:a.n,seconds:a.d})),status:'identified_only'});
}
fs.writeFileSync(out,JSON.stringify({schema:1,task:'BOSS-234',scope:'仅核对本地项目素材库目录、文件指纹及全量动画表中的名称与时长。未导入或验收原版资源。',indexSHA256:W.fileHash(path.join(dir,'全量动画表.json')),rows},null,2)+'\n',{flag:'wx'});
console.log(rows.map(row=>[row.id,row.files.length,row.actions.length]));
