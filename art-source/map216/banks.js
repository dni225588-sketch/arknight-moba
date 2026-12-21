// Build the meadow's worn areas from the actual width of its open passages.
// Distance transform runs on a transient mask at load time, never during a match.
function gardenPaths216(map,n) {
  const a=document.createElement('canvas');a.width=a.height=n;
  const c=a.getContext('2d',{willReadFrequently:true}),k=n/(2*map.halfX);
  c.translate(n/2,n/2);c.scale(k,k);
  for(const w of map.walls23){
    if(w.collision===false||!w.points?.length)continue;
    c.beginPath();w.points.forEach(({x,z},i)=>i?c.lineTo(x,z):c.moveTo(x,z));c.closePath();c.fill()
  }
  const src=c.getImageData(0,0,n,n).data,d=new Float32Array(n*n);
  for(let i=0;i<d.length;i++)d[i]=src[4*i+3]>120?0:1e3;
  for(let i=n+1;i<d.length-n-1;i++)d[i]=Math.min(d[i],d[i-n]+1,d[i-1]+1,d[i-n-1]+1.414,d[i-n+1]+1.414);
  for(let i=d.length-n-2;i>n;i--)d[i]=Math.min(d[i],d[i+n]+1,d[i+1]+1,d[i+n-1]+1.414,d[i+n+1]+1.414);
  for(let i=0;i<d.length;i++)d[i]/=k;
  return d;
}
function gardenReeds216(root){
  // Give upright grass a bed of individual leaves at its exact gameplay footprint.
  const a=document.createElement('canvas');a.width=a.height=256;
  const c=a.getContext('2d');let seed=12541;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  c.fillStyle='#3c6445';c.fillRect(0,0,256,256);
  for(let i=0;i<165;i++){
    const x=r()*256,y=r()*256;
    for(let j=0;j<7;j++){
      c.save();c.translate(x,y);c.rotate(r()*Math.PI*2);const len=11+17*r();
      c.beginPath();c.moveTo(-3,0);c.quadraticCurveTo(-6,-len*.65,2,-len);c.lineTo(4,-len*.4);c.lineTo(0,0);
      c.fillStyle=['#1b493e','#285b44','#3f773e','#49904f','#79a041','#95bc53','#b7c85f'][j];c.fill();c.restore()
    }
  }
  const batch=arenaBatch161(),target=new THREE.Group();
  for(const q of MAP.brushes) if(q.points28?.length)batch.poly(q.points28,.081,[1,1,1]);
  const map=arenaTexture161(a);map.wrapS=map.wrapT=THREE.RepeatWrapping;
  const mat=new THREE.MeshBasicMaterial({map,polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-1,side:THREE.DoubleSide});
  const mesh=batch.mesh(target,mat,'Cloudcourt216 / flowering reed bed');
  if(!mesh){mat.dispose();map.dispose();return}
  const p=mesh.geometry.attributes.position,uv=[];
  for(let i=0;i<p.count;i++)uv.push(p.getX(i)/6.8,p.getZ(i)/6.8);
  mesh.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  mesh.renderOrder=-21;mesh.userData.arkOwned=true;mesh.userData.providesConcealment=false;
  mesh.castShadow=mesh.receiveShadow=false;root.add(mesh);
}

