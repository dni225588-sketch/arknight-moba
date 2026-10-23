'use strict';
// Authored assembly for the Sanctum core. All profiles, seams and proportions
// below belong to this project; no asset archive scripts or modeler are run.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const THREE = require(path.join(root, 'game/assets/72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'));
const output = path.join(root, 'art-source/sanctum-core');
const round = n => Math.round(n * 1e6) / 1e6;
const V = (x,y,z) => new THREE.Vector3(x,y,z);
const origin = [0, 7.1, 0];
const whitePatch = [172/1024, 729/1024, 191/1024, 749/1024];
const matDefs = {
  ivoryStone: { uvAtlas:'sanctuary-slab', vertexColors:true, color:'#d8dfe4', roughness:.76, metalness:.04 },
  whiteArmor: { uvAtlas:'sentinel', uvRect:whitePatch, vertexColors:true, color:'#ffffff', roughness:.82, metalness:.15, normalScale:.18 },
  graphite: { uvAtlas:null, vertexColors:true, color:'#23303a', roughness:.48, metalness:.55 },
  gold: { uvAtlas:null, vertexColors:true, color:'#b5a06b', roughness:.43, metalness:.65 },
  energy: { uvAtlas:null, vertexColors:true, colorByTeam:{A:'#4cbddc',E:'#eb6351'}, roughness:.32, metalness:.16, emissiveIntensity:.32 },
  crystal: { uvAtlas:null, vertexColors:true, colorByTeam:{A:'#3ab5da',E:'#d75d70'}, roughness:.22, metalness:.20, emissiveIntensity:.09 }
};
const construction = [];
function makeBuilder(low) {
  const groups = new Map(), details = [];
  function group(material,node) {
    const key = node+':'+material;
    if(!groups.has(key)) groups.set(key,{name:'Sanctum core / '+key,node,material,positions:[],normals:[],uvs:[],colors:[],indices:[],_lookup:new Map()});
    return groups.get(key);
  }
  function add(geometry, material, {node='static', matrix=new THREE.Matrix4(), ao=1, label='detail'}={}) {
    geometry.applyMatrix4(matrix);
    if(!geometry.attributes.normal) geometry.computeVertexNormals();
    const g=geometry.index?geometry.toNonIndexed():geometry;
    const pos=g.attributes.position, norm=g.attributes.normal, uv=g.attributes.uv;
    const dst=group(material,node), box=new THREE.Box3().setFromBufferAttribute(pos), span=box.getSize(new THREE.Vector3());
    let added=0;
    for(let i=0;i<pos.count;i+=3) {
      const p=[0,1,2].map(j=>V(pos.getX(i+j),pos.getY(i+j),pos.getZ(i+j)));
      const cross=p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
      if(cross.length()<1e-8)continue;
      const absNormal=cross.clone().normalize().toArray().map(Math.abs);
      const dominant=absNormal.indexOf(Math.max(...absNormal));
      const uvAxes=dominant===0?[2,1]:dominant===1?[0,2]:[0,1];
      for(let j=0;j<3;j++){
        const k=i+j, n=[norm.getX(k),norm.getY(k),norm.getZ(k)];
        const point=p[j].toArray();
        // Contact and downward-face occlusion are baked into vertex colour.
        // Directional lighting remains the real game light, not fake broad stripes.
        const worldY=point[1]+(node==='crys'?origin[1]:0);
        const contact=material==='crystal'?1:.86+.14*Math.min(1,Math.max(0,worldY)/2.4);
        const underside=n[1]<-.2?.83:1;
        let shade=Math.min(1,Math.max(.48,ao*contact*underside));
        if(material==='crystal') {
          const face=(Math.atan2(n[2],n[0])+Math.PI)/(2*Math.PI);
          shade*=.69+.28*(.5+.5*Math.cos(face*2*Math.PI+.8));
          shade*=.83+.17*Math.max(0,Math.min(1,(worldY-3.3)/8.4));
        }
        let tex=[uv?uv.getX(k):.5,uv?uv.getY(k):.5];
        // A padded interior patch of the source white-armour island is shared.
        // UV normalization is per component, never across adjacent atlas islands.
        if(material==='whiteArmor') {
          const lo=box.min.toArray(),extent=span.toArray();
          const u=(point[uvAxes[0]]-lo[uvAxes[0]])/(extent[uvAxes[0]]||1);
          const v=(point[uvAxes[1]]-lo[uvAxes[1]])/(extent[uvAxes[1]]||1);
          tex=[whitePatch[0]+(whitePatch[2]-whitePatch[0])*(.08+.84*u),
               whitePatch[1]+(whitePatch[3]-whitePatch[1])*(.08+.84*v)];
        } else if(material==='ivoryStone') {
          tex=[point[0]*.15,point[2]*.15+point[1]*.12];
        }
        const color=[shade,shade,shade];
        const data=[...point,...n,...tex,...color].map(round), key=data.join(',');
        let ix=dst._lookup.get(key);
        if(ix===undefined){ix=dst.positions.length/3;dst._lookup.set(key,ix);dst.positions.push(...data.slice(0,3));dst.normals.push(...data.slice(3,6));dst.uvs.push(...data.slice(6,8));dst.colors.push(...data.slice(8));}
        dst.indices.push(ix);
      }
      added++;
    }
    details.push({label,material,node,triangles:added});
    if(g!==geometry)g.dispose();geometry.dispose();
  }
  function transform(x=0,y=0,z=0,angle=0) {
    return new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromAxisAngle(V(0,1,0),angle),V(1,1,1));
  }
  function octRing(y0,y1,ro0,ro1,ri0=0,ri1=0,material='ivoryStone',label='octagonal moulding',segments=8,angle=Math.PI/8) {
    const vertices=[], indices=[];
    function ring(r,y){const start=vertices.length/3;for(let i=0;i<segments;i++){const a=angle+i*Math.PI*2/segments;vertices.push(Math.cos(a)*r,y,Math.sin(a)*r);}return start;}
    const b=ring(ro0,y0),t=ring(ro1,y1),ib=ri0>0?ring(ri0,y0):-1,it=ri1>0?ring(ri1,y1):-1;
    for(let i=0;i<segments;i++){const j=(i+1)%segments;
      indices.push(b+i,t+i,t+j,b+i,t+j,b+j);
      if(it>=0){indices.push(t+i,it+i,it+j,t+i,it+j,t+j);}
      else{const c=vertices.length/3;vertices.push(0,y1,0);indices.push(t+i,c,t+j);}
      if(ib>=0&&it>=0){indices.push(ib+i,it+j,it+i,ib+i,ib+j,it+j);}
      if(ib>=0){indices.push(b+i,ib+j,ib+i,b+i,b+j,ib+j);}
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);
    const flat=geometry.toNonIndexed();flat.computeVertexNormals();geometry.dispose();add(flat,material,{label});
  }
  function box(size,center,material,label,angle=0,ao=1) {
    const geo=new THREE.BoxGeometry(...size);
    add(geo,material,{matrix:transform(...center,angle),ao,label});
  }
  function bevelPolygon(points,depth,material,{angle=0,center=[0,0,0],bevel=.06,node='static',ao=1,label='armour panel'}={}) {
    const s=new THREE.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
    const geometry=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelSegments:low?1:2,steps:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:low?2:4});
    geometry.translate(0,0,-depth/2);
    add(geometry,material,{matrix:transform(...center,angle),node,ao,label});
  }
  function rod(a,b,radius,material,label,angle=0,segments=low?5:8) {
    const start=V(...a),end=V(...b),delta=end.clone().sub(start);
    const geo=new THREE.CylinderGeometry(radius,radius,delta.length(),segments,1,false);
    const local=new THREE.Matrix4().compose(start.add(end).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),delta.normalize()),V(1,1,1));
    add(geo,material,{matrix:new THREE.Matrix4().makeRotationY(angle).multiply(local),label});
  }
  function stud(r,y,t,angle,material='gold',radius=.105) {
    const geo=new THREE.CylinderGeometry(radius,radius,.06,low?5:8);
    geo.rotateX(Math.PI/2);
    add(geo,material,{matrix:transform(0,0,0,angle).multiply(new THREE.Matrix4().makeTranslation(r,y,t)),label:'recessed fastener'});
  }
  // Low octagonal foundation: a narrow dark contact foot, ashlar skirt and
  // overlapping white armour cap. Maximum radius remains within both colliders.
  octRing(.035,.19,5.34,5.40,0,0,'graphite','ground-contact octagonal foot');
  octRing(.19,.43,5.40,5.24,0,0,'ivoryStone','bevelled lower stone chamfer');
  octRing(.43,.50,5.24,5.24,0,0,'gold','fine foundation brass stringcourse');
  octRing(.50,.91,5.24,5.24,0,0,'ivoryStone','eight ashlar fascia faces');
  octRing(.91,1.08,5.24,5.05,0,0,'whiteArmor','upper white-armour step');
  octRing(1.08,1.18,5.05,5.05,0,0,'graphite','shadow reveal below deck');
  octRing(1.18,1.32,5.05,4.96,0,0,'whiteArmor','octagonal white deck lip');
  octRing(1.32,1.43,4.96,4.88,0,0,'ivoryStone','inset deck');
  // Eight directional inset panels alternate gold-framed vents and insignia.
  const faceR=5.24*Math.cos(Math.PI/8);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const c=[Math.cos(a)*faceR,.703,Math.sin(a)*faceR];
    const yaw=Math.PI/2-a;
    box([1.45,.255,.055],c,'graphite','recessed pedestal service panel',yaw,.82);
    if(!low||i%2===0) {
      for(const j of [-1,1])box([1.57,.035,.075],[c[0],.703+j*.15,c[2]],'gold','thin frame of fascia panel',yaw);
      for(let v=0;v<(low?4:7);v++){
        const tangent=(v-((low?4:7)-1)/2)*.17;
        const px=c[0]-Math.sin(a)*tangent,pz=c[2]+Math.cos(a)*tangent;
        box([.045,.17,.08],[px,.703,pz],'whiteArmor','inset vent fin',yaw,.91);
      }
    }
  }
  // Central electromagnetic cradle, kept below the floating gem.
  octRing(1.43,1.65,2.8,2.62,0,0,'graphite','sunken dark reactor bed');
  octRing(1.65,1.73,2.62,2.62,1.98,1.98,'gold','reactor bed inner rim',16);
  octRing(1.73,2.10,2.42,2.24,0,0,'whiteArmor','reactor seat bevel',16);
  octRing(2.10,2.20,2.24,2.24,1.85,1.85,'graphite','levitation seat recess',16);
  octRing(2.20,2.32,2.24,2.10,1.85,1.85,'gold','inner levitation collar',16);
  octRing(2.16,2.23,1.91,1.91,1.76,1.76,'energy','quiet inner energy channel',16);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,r=3.22;
    // White broad deck plates, interrupted by fine radial conductive channels.
    box([.12,.024,.78],[Math.cos(a)*r,1.447,Math.sin(a)*r],'graphite','deck radial etched recess',Math.PI/2-a);
    box([.047,.028,.57],[Math.cos(a)*r,1.463,Math.sin(a)*r],'gold','gold inset in deck recess',Math.PI/2-a);
    if(i%2===0)box([.045,.034,.22],[Math.cos(a)*2.75,1.47,Math.sin(a)*2.75],'energy','short deck conduction indicator',Math.PI/2-a);
  }
  // Four armoured buttresses. Front pair are low; rear pair are taller.
  // Each is a dark curved structural keel clad by three separated armour plates.
  const guards=[];
  for(let i=0;i<4;i++){
    const angle=Math.PI/4+i*Math.PI/2;
    // The production camera looks from negative X. Its near pair remains low.
    const h=(i===1||i===2)?6.75:8.45;
    guards.push({angle,height:h});
    const p=(r,y)=>[r,1.45+(y-1.45)*(h-1.45)/(8.45-1.45)];
    // The mechanical spine follows the centre of the fitted armour, and stays
    // recessed on BOTH the radial face and the sides. A wider extruded spine
    // previously protruded through the plate silhouette from the game camera.
    const centreLine=[[1.42,4.40],[2.15,4.48],[3.03,4.38],[4.25,4.19],[4.50,4.12],[4.76,4.00],[6.37,3.45],[6.80,3.30],[7.90,3.02],[8.45,2.90]];
    const centreRadius=y=>{
      const j=Math.max(1,centreLine.findIndex(q=>q[0]>=y));
      const a=centreLine[j-1],b=centreLine[j],t=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0])));
      return a[1]+(b[1]-a[1])*t;
    };
    const body=[[4.43,1.42],[4.96,1.72],[4.82,3.03],[4.45,4.76],[3.88,6.37],[3.28,7.90],[2.91,8.45],[2.64,8.11],[3.05,6.75],[3.61,4.75],[3.96,2.91],[3.83,1.70]].map(([r,y])=>p(centreRadius(y)+(r-centreRadius(y))*.34,y));
    bevelPolygon(body,.76,'graphite',{angle,bevel:.035,label:'recessed curved mechanical keel '+i,ao:.92});
    // Low broad heel firmly anchored in the octagonal deck.
    bevelPolygon([[3.70,1.44],[4.92,1.44],[5.00,1.73],[4.69,2.12],[3.95,2.12]],1.38,'whiteArmor',{angle,bevel:.08,label:'armoured heel '+i});
    const panels=[
      [[4.10,2.15],[4.89,2.09],[4.72,3.62],[4.31,4.30],[3.86,4.12]],
      [[3.91,4.40],[4.37,4.50],[3.88,6.20],[3.49,6.80],[3.08,6.59]],
      [[3.17,6.90],[3.52,6.97],[3.17,8.13],[2.90,8.55],[2.66,8.18],[2.79,7.62]]
    ];
    for(let j=0;j<panels.length;j++){
      const pp=panels[j].map(q=>p(...q));
      const center=pp.reduce((s,q)=>[s[0]+q[0]/pp.length,s[1]+q[1]/pp.length],[0,0]);
      // All radial edges of the metal backing stay INSIDE the white plate.
      // A complete larger backing plate becomes a solid gold radial face from
      // the real camera; trim is instead supplied by separate narrow inlays.
      const backing=pp.map(q=>[center[0]+(q[0]-center[0])*.90,center[1]+(q[1]-center[1])*.965]);
      bevelPolygon(backing,1.17-j*.18,'gold',{angle,bevel:.025,label:'recessed metal backing under armour '+i+'/'+j});
      const inner=pp.map(q=>[center[0]+(q[0]-center[0])*.97,center[1]+(q[1]-center[1])*.99]);
      bevelPolygon(inner,1.24-j*.18,'whiteArmor',{angle,bevel:.045,label:'individual white armour plate '+i+'/'+j});
      for(const side of [-1,1]){
        const mid=inner.reduce((s,q)=>[s[0]+q[0]/inner.length,s[1]+q[1]/inner.length],[0,0]);
        const inlay=inner.map(q=>[center[0]+(q[0]-center[0])*.82,center[1]+(q[1]-center[1])*.94]);
        for(const e of [1,2])rod([...inlay[e],side*(.672-j*.09)],[...inlay[e+1],side*(.672-j*.09)],.016,'gold','fine inset gold edge',angle,low?4:6);
        // Narrow recessed leaf stripe, with one restrained faction accent.
        rod([mid[0]-.09,mid[1]-.22,side*(.65-j*.09)],[mid[0]+.035,mid[1]+.24,side*(.65-j*.09)],.025,'graphite','panel engraved axial seam',angle,low?4:6);
        if(!low)stud(mid[0]+.12,mid[1]-.27,side*(.665-j*.09),angle,'gold',.055);
        if(j===0)rod([mid[0]-.17,mid[1]-.31,side*.666],[mid[0]-.10,mid[1]+.1,side*.666],.035,'energy','armour faction inset',angle,low?4:6);
      }
    }
    // Visible joint collars deliberately bridge only the dark mechanical spine.
    for(const [rr,yy,ww]of [[4.20,4.25,.66],[3.29,6.77,.54]]){
      const q=p(rr,yy);
      bevelPolygon([[q[0]-.24,q[1]-.085],[q[0]+.30,q[1]-.085],[q[0]+.30,q[1]+.085],[q[0]-.24,q[1]+.085]],ww*2,'graphite',{angle,bevel:.025,label:'separated flexible joint'});
      for(const side of [-1,1])stud(q[0],q[1],side*(ww+.04),angle,'gold',.12);
    }
    if(!low) {
      // Recessed twin conduits are visible only from the open inner face.
      for(const t of [-.25,.25]){
        rod([3.94,2.1,t],[3.55,p(0,4.9)[1],t],.055,'graphite','protected inner cable',angle,6);
        rod([3.55,p(0,4.9)[1],t],[2.83,p(0,7.52)[1],t],.045,'gold','inner gold conductor',angle,6);
      }
    }
    construction.push({lod:low?'low':'high',kind:'guard',...guards[guards.length-1]});
  }
  function facetedCrystal(center=[0,0,0],size=1,twist=0,label='main faceted crystal',radialScale=1) {
    const rings=[
      {y:-2.37,r:1.16,phase:0},
      {y:-.65,r:2.09,phase:.09},
      {y:1.39,r:1.79,phase:-.04},
      {y:2.43,r:1.06,phase:.025}
    ];
    const n=low?6:8,vertices=[0,-3.55,0],indices=[];
    for(const ring of rings)for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n+ring.phase+twist;
      const irregular=1+Math.sin(i*2.2+.4)*.055;
      vertices.push(Math.cos(a)*ring.r*irregular,ring.y,Math.sin(a)*ring.r*irregular);
    }
    const tip=vertices.length/3;vertices.push(.16,4.42,-.09);
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      indices.push(0,1+j,1+i);
      for(let row=0;row<rings.length-1;row++){
        const a=1+row*n+i,b=1+row*n+j,c=b+n,d=a+n;
        indices.push(a,b,d,b,c,d);
      }
      indices.push(1+(rings.length-1)*n+i,1+(rings.length-1)*n+j,tip);
    }
    for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);
    const flat=g.toNonIndexed();flat.computeVertexNormals();g.dispose();flat.scale(size*radialScale,size,size*radialScale);flat.translate(...center);
    add(flat,'crystal',{node:'crys',label});
  }
  facetedCrystal();
  // Two integrated secondary blades create an authored stepped edge, rather
  // than many scattered shards or a noisy particle cloud.
  facetedCrystal([1.36,-.72,.15],.59,.18,'right bonded crystal blade',.46);
  facetedCrystal([-1.30,-1.02,-.20],.51,-.15,'left bonded crystal blade',.46);
  // Three slim gold clamps beneath the lowest crystal tip do not rotate with it.
  for(let i=0;i<3;i++){
    const angle=i*Math.PI*2/3+.2;
    bevelPolygon([[.84,2.30],[1.18,2.30],[.98,3.05],[.66,3.37],[.56,3.18]],.24,'gold',{angle,bevel:.025,label:'lower crystal anchoring talon'});
  }
  const out=[...groups.values()].map(({_lookup,...g})=>g);
  const triangles=out.reduce((n,g)=>n+g.indices.length/3,0);
  return {geometries:out,triangles,vertices:out.reduce((n,g)=>n+g.positions.length/3,0),parts:details,guards};
}
const high=makeBuilder(false),low=makeBuilder(true);
const bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
for(const g of high.geometries)for(let i=0;i<g.positions.length;i+=3)for(let k=0;k<3;k++){
  const p=g.positions[i+k]+(g.node==='crys'?origin[k]:0);
  bounds.min[k]=Math.min(bounds.min[k],p);bounds.max[k]=Math.max(bounds.max[k],p);
}
const model={
  format:'sanctum-core183',version:1,name:'Sanctum Oath / armoured energy core',axis:'Y up',
  nodes:[
    {name:'static',parent:null,translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1]},
    {name:'crys',parent:null,translation:origin,rotation:[0,0,0,1],scale:[1,1,1]}
  ],
  materials:matDefs,lods:{high:{geometries:high.geometries,triangles:high.triangles,vertices:high.vertices},
    low:{geometries:low.geometries,triangles:low.triangles,vertices:low.vertices}},
  bounds,footprint:{maximumRadius:5.4,pedestalRadius:5.4,segments:8,angle:Math.PI/8,requiresScale:1},
  design:{pedestalHeight:1.43,crystalOrigin:origin,guards:high.guards,crystalBlades:3,
    aesthetic:'white layered mechanical armour, fine gold edge trim, dark recessed joints, octagonal stone bed',
    textureReuse:'No new raster assets; white armour uses original Sentinel interior atlas region, stone uses existing sanctuary slab.'}
};
function verify(){
  for(const [key,lod]of Object.entries(model.lods)){
    assert(lod.triangles<(key==='high'?16000:6000),key+' triangle budget');
    assert.equal(lod.geometries.length,6,'five static material groups plus crystal');
    for(const g of lod.geometries){
      const n=g.positions.length/3;assert.equal(g.normals.length,n*3);assert.equal(g.uvs.length,n*2);assert.equal(g.colors.length,n*3);
      assert(g.indices.length%3===0&&g.indices.every(i=>Number.isInteger(i)&&i>=0&&i<n));
      assert([...g.positions,...g.normals,...g.uvs,...g.colors].every(Number.isFinite));
      for(let i=0;i<n;i++){assert(Math.abs(Math.hypot(...g.normals.slice(i*3,i*3+3))-1)<1e-4);if(g.node==='static')assert(Math.hypot(g.positions[i*3],g.positions[i*3+2])<=5.401,'static geometry escapes original collision-safe footprint');}
      for(let i=0;i<g.indices.length;i+=3){
        const p=g.indices.slice(i,i+3).map(k=>V(...g.positions.slice(k*3,k*3+3)));
        assert(p[1].sub(p[0]).cross(p[2].sub(p[0])).length()>1e-8,'degenerate triangle');
        if(g.material==='whiteArmor'){
          const uv=g.indices.slice(i,i+3).map(k=>g.uvs.slice(k*2,k*2+2));
          const determinant=(uv[1][0]-uv[0][0])*(uv[2][1]-uv[0][1])-(uv[2][0]-uv[0][0])*(uv[1][1]-uv[0][1]);
          assert(Math.abs(determinant)>1e-13,'degenerate normal-map UV triangle');
        }
      }
    }
  }
}
verify();
fs.mkdirSync(output,{recursive:true});
const bytes=Buffer.from(JSON.stringify(model));
fs.writeFileSync(path.join(output,'sanctum-core.json'),bytes);
const report={passed:true,modelSHA256:crypto.createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,
  high:{triangles:high.triangles,vertices:high.vertices,groups:high.geometries.length},
  low:{triangles:low.triangles,vertices:low.vertices,groups:low.geometries.length},
  bounds,footprint:model.footprint,newTextures:0,materialNames:Object.keys(matDefs),parts:high.parts,
  scope:'Indexed geometry and authored footprint validation. Actual game lighting, lifecycle and visibility verified by runtime tests.'};
fs.writeFileSync(path.join(output,'model-validation.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({passed:true,model:path.join(output,'sanctum-core.json'),high:report.high,low:report.low,bounds,sha256:report.modelSHA256},null,2));
