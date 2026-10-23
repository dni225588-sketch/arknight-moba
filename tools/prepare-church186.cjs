'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const modelIDs=['WallB_18','pillartypeA_26'].map(x=>'S_Outworld_'+x);
function packedChurch186(root=path.resolve(__dirname,'..')){
  const bytes=fs.readFileSync(path.join(root,'art-source/church186/native/church-candidates.json'));
  const data=JSON.parse(bytes),ids=new Set(modelIDs),models=data.models.filter(m=>ids.has(m.id));
  assert.equal(models.length,modelIDs.length,'Native wall model subset incomplete');
  const packed={...data,models,renderSubset:{sourceSHA256:crypto.createHash('sha256').update(bytes).digest('hex'),modelIDs,originalMeshDataUnmodified:true}};
  return {bytes:Buffer.from(JSON.stringify(packed)),sourceBytes:bytes.length,models:models.length};
}
if(require.main===module){const result=packedChurch186();console.log(JSON.stringify({models:result.models,bytes:result.bytes.length,sourceBytes:result.sourceBytes,saving:1-result.bytes.length/result.sourceBytes}));}
module.exports={packedChurch186,modelIDs};
