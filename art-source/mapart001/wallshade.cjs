'use strict';
const assert=require('node:assert/strict');
const before='  const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});\n  const mesh=new THREE.Mesh(geometry,material);mesh.name=\'Sanctuary / sculpted parapets and pit crests\';';
const after=`  const normals=geometry.getAttribute('normal'),uv=new Float32Array(position.length/3*2);
  for(let vertex=0;vertex<normals.count;vertex++){
    const offset=vertex*3,up=Math.abs(normals.getY(vertex))>.62;
    uv[vertex*2]=(up||Math.abs(normals.getZ(vertex))>.62?position[offset]:position[offset+2])*.55;
    uv[vertex*2+1]=(up?position[offset+2]:position[offset+1])*.55;
  }
  geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  const material=CITY187.material('stone');
  const mesh=new THREE.Mesh(geometry,material);mesh.name='Sanctuary / sculpted parapets and pit crests';`;
function transform(text){assert.equal(text.split(before).length,2);return text.replace(before,()=>after);}
function strip(text){assert.equal(text.split(after).length,2);return text.replace(after,()=>before);}
module.exports={transform,strip};
