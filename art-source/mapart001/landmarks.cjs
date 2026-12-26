'use strict';

const assert = require('node:assert/strict');

function shapeSanctuaryWalls001(map, church, jungle, placements, model) {
  const position = [], color = [], index = [], report = { walls:[], monuments:[], rejected:0, bays:0, buttresses:0 };
  const granite=[.25,.30,.30], shadow=[.15,.20,.21], stone=[.76,.72,.60], bevel=[.93,.86,.69],
    brass=[.66,.43,.18], bronze=[.33,.23,.12], ink=[.075,.18,.21], enamel=[.12,.38,.40];
  const areas = new Map((map.walls23 || []).map(w=>[w.id,w]));
  const roofs = new Map((church.walls || []).map(w=>[w.id,w])), counts = new Map();
  function face(points,tint) {
    const base=position.length/3;
    for(const point of points){position.push(...point);color.push(...tint);}
    for(let k=1;k+1<points.length;k++) index.push(base,base+k,base+k+1);
  }
  function frame(x,z,yaw) {
    const cos=Math.cos(yaw),sin=Math.sin(yaw);
    return {point:(u,y,v)=>[x+u*cos-v*sin,y,z+u*sin+v*cos],local:p=>[(p.x-x)*cos+(p.z-z)*sin,-(p.x-x)*sin+(p.z-z)*cos]};
  }
  function inside(poly,u,v) {
    let result=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[i],b=poly[j]; if((a[1]>v)!==(b[1]>v)&&u<(b[0]-a[0])*(v-a[1])/(b[1]-a[1])+a[0])result=!result;
    }
    return result;
  }
  function intersects(rect,a,b) {
    let low=0,high=1;
    for(let axis=0;axis<2;axis++) {
      const min=rect[axis*2],max=rect[axis*2+1],delta=b[axis]-a[axis];
      if(Math.abs(delta)<1e-9){if(a[axis]<min||a[axis]>max)return false;continue;}
      const entry=(min-a[axis])/delta,exit=(max-a[axis])/delta;
      low=Math.max(low,Math.min(entry,exit));high=Math.min(high,Math.max(entry,exit));if(low>high)return false;
    }
    return true;
  }
  function clear(poly,rect,within) {
    if(!poly?.length)return !within;
    const [u0,u1,v0,v1]=rect;
    if(inside(poly,(u0+u1)/2,(v0+v1)/2)!==within)return false;
    for(let i=0;i<poly.length;i++) if(intersects(rect,poly[i],poly[(i+1)%poly.length]))return false;
    return true;
  }
  const exclusions=(map.brushes||[]).map(b=>b.points28||[{x:b.x-b.rx,z:b.z-b.rz},{x:b.x+b.rx,z:b.z-b.rz},
    {x:b.x+b.rx,z:b.z+b.rz},{x:b.x-b.rx,z:b.z+b.rz}]).concat((placements||[]).map(p=>p.projection),
    (jungle.ornaments||[]).map(p=>p.projection),church.walls.flatMap(w=>(w.preservedPads||[]).map(p=>[
      {x:p.x-p.rx,z:p.z-p.rz},{x:p.x+p.rx,z:p.z-p.rz},{x:p.x+p.rx,z:p.z+p.rz},{x:p.x-p.rx,z:p.z+p.rz}])));
  const blocks=exclusions.filter(p=>p?.length).map(poly=>({poly,x0:Math.min(...poly.map(p=>p.x)),x1:Math.max(...poly.map(p=>p.x)),z0:Math.min(...poly.map(p=>p.z)),z1:Math.max(...poly.map(p=>p.z))}));
  function blocked(f,rect){
    const corners=[f.point(rect[0],0,rect[2]),f.point(rect[0],0,rect[3]),f.point(rect[1],0,rect[2]),f.point(rect[1],0,rect[3])];
    const xs=corners.map(p=>p[0]),zs=corners.map(p=>p[2]),xmin=Math.min(...xs),xmax=Math.max(...xs),zmin=Math.min(...zs),zmax=Math.max(...zs);
    return blocks.some(o=>o.x0<=xmax&&o.x1>=xmin&&o.z0<=zmax&&o.z1>=zmin&&!clear(o.poly.map(f.local),rect,false));
  }
  function mould(f,left,right,profile,inks){
    for(let k=0;k<profile.length;k++){
      const a=profile[k],b=profile[(k+1)%profile.length];
      face([f.point(left,a[0],a[1]),f.point(right,a[0],a[1]),f.point(right,b[0],b[1]),f.point(left,b[0],b[1])],inks[k]);
    }
    face(profile.map(([h,d])=>f.point(left,h,d)),stone);
    face(profile.map(([h,d])=>f.point(right,h,d)).reverse(),stone);
  }
  for(const bay of church.instances||[]){
    if(bay.modelId!==model.id||!['wall-bay','low-return'].includes(bay.role))continue;
    const wall=areas.get(bay.wallId),roof=roofs.get(bay.wallId),t=bay.transform;
    if(!wall||!roof)continue;
    const f=frame(t.x,t.z,t.yaw),local=wall.points.map(f.local),left=model.bounds.min[0]*t.sx+.022,right=model.bounds.max[0]*t.sx-.022;
    const nativeFront=model.bounds.min[2]*t.sz;
    const back=nativeFront+.60,top=Math.max(roof.solidBodyHeight+jungle.roofHeight.bevelTopOffset,t.y+model.bounds.max[1]*t.sy)+.14;
    let front=nativeFront-.13,rect;
    for(const pull of [0,.12,.24]){
      front=nativeFront-.13+pull;
      const candidate=[left-.045,right+.045,front-.045,back+.045];
      if(clear(local,candidate,true)&&!blocked(f,candidate)){rect=candidate;break;}
    }
    if(!rect||right-left<.85){report.rejected++;continue;}
    mould(f,left,right,[[top-.36,front+.17],[top-.30,front+.05],[top-.22,front+.08],[top-.10,front],
      [top,front+.11],[top,back],[top-.36,back]], [shadow,brass,granite,bevel,stone,granite,granite]);
    const serial=counts.get(wall.id)||0;counts.set(wall.id,serial+1);report.bays++;
    if(serial%3!==1||right-left<2.35) continue;
    const center=left+.58,side=.33,low=t.y+.38,high=top-.19,outer=front-.17;
    const foot=[center-side-.045,center+side+.045,outer-.045,back+.045];
    if(!clear(local,foot,true)||blocked(f,foot))continue;
    mould(f,center-side,center+side,[[low,outer+.07],[low+.23,outer],[low+.47,outer+.04],
      [low+.84,front+.12],[high-.32,front+.15],[high-.17,front+.02],[high,front+.02],[high,back],[low,back]],
      [granite,stone,bevel,stone,granite,brass,bevel,granite,granite]);
    report.buttresses++;
  }
  report.walls=[...counts].map(([id,bays])=>({id,bays}));
  for(const o of map.objectives||[]){
    const sun=o.epic163==='dragon',moon=o.epic163==='baron';if(!sun&&!moon)continue;
    const portal=(map.pitWidenAgain163||[]).find(p=>p.anchorsAfter?.length&&Math.hypot(o.x-p.anchorsAfter[0].x,o.z-p.anchorsAfter[0].z)<25);
    const wall=areas.get(portal?.wall),roof=roofs.get(portal?.wall);if(!wall||!roof)continue;
    const x=o.x+(sun?-7.30:7.10),z=o.z+(sun?13.60:-14.10),floor=roof.solidBodyHeight+jungle.roofHeight.bevelTopOffset;
    const f=frame(x,z,Math.PI/2),rect=[-2.20,2.20,-1.0,1.0],roofShape=roof.solidBodyPoints.map(f.local);
    if(!clear(wall.points.map(f.local),rect,true)||!clear(roofShape,rect,true)||blocked(f,rect))continue;
    const vertexStart=position.length/3;
    mould(f,-1.78,1.78,[[floor-.12,-.72],[floor+.20,-.72],[floor+.41,-.53],[floor+.41,.53],[floor+.20,.72],[floor-.12,.72]],
      [granite,bevel,stone,granite,granite,granite]);
    function point(u,v,front){return f.point(u,floor+.36+v,(v-1.40)*-.17+front);}
    function relief(outline,depth,tint,side){
      const fore=outline.map(([u,v])=>point(u,v,depth)),aft=outline.map(([u,v])=>point(u,v,-depth));
      face(fore,tint);face(aft.slice().reverse(),tint);
      for(let j=0;j<fore.length;j++)face([fore[j],aft[j],aft[(j+1)%aft.length],fore[(j+1)%fore.length]],side);
    }
    if(sun){
      relief([[-.49,0],[.49,0],[.28,.52],[-.28,.52]],.21,bronze,granite);
      const at=(a,r)=>[Math.cos(a)*r,1.74+Math.sin(a)*r];
      for(let k=0;k<20;k++){
        const a=k*Math.PI/10,b=(k+1)*Math.PI/10;
        relief([at(a,1.28),at(b,1.28),at(b,.94),at(a,.94)],.15,(k%5===0?bevel:brass),bronze);
        if(k%2===0)relief([at(a-.09,1.23),at(a,1.64),at(a+.09,1.23)],.10,brass,bronze);
      }
      relief([[0,.77],[.23,1.74],[0,2.69],[-.23,1.74]],.10,brass,bronze);
      relief([[-.70,1.74],[0,1.57],[.70,1.74],[0,1.91]],.13,brass,bronze);
    }else{
      for(let k=0;k<16;k++){
        const a=Math.PI*(.80+k*.094),b=Math.PI*(.80+(k+1)*.094);
        const at=(angle,inner)=>[Math.cos(angle)*(inner?1.12:1.48)+(inner?-.22:0),1.74+Math.sin(angle)*(inner?1.03:1.48)+(inner?.28:0)];
        relief([at(a,false),at(b,false),at(b,true),at(a,true)],.18,k%4===0?bevel:enamel,ink);
      }
      relief([[.68,3.13],[.87,3.13],[.87,.25],[.68,.25]],.10,brass,bronze);
      relief([[-.37,.00],[.43,0],[.62,.27],[-.20,.43]],.20,granite,stone);
      relief([[-.23,1.15],[.05,1.63],[-.23,2.17],[-.51,1.63]],.14,brass,bronze);
    }
    report.monuments.push({kind:o.epic163,wall:wall.id,x,z,floor,camera:{x:(o.x+x)/2,z:(o.z+z)/2},checkedEnvelope:rect,
      vertexStart,vertexCount:position.length/3-vertexStart});
  }
  report.triangles=index.length/3;
  return {position,color,index,report};
}

function installSanctuaryWalls001(root){
  if(MAP.id!=='sanctuary-forest-185'||!root?.userData?.church186||!root.userData.jungle188||root.userData.mapArt001Walls)return;
  const model=CHURCH186.modelData.models.find(m=>m.id==='S_Outworld_WallB_18');if(!model)return;
  const {position,color,index,report}=shapeSanctuaryWalls001(MAP,root.userData.church186,root.userData.jungle188,root.userData.city187Surfaces?.placements,model);
  if(!position.length)return;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  geometry.setIndex(index);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(geometry,material);mesh.name='Sanctuary / sculpted parapets and pit crests';
  mesh.userData.arkOwned=true;mesh.castShadow=false;mesh.receiveShadow=false;root.add(mesh);root.userData.mapArt001Walls=report;
}

const anchor='  CITY187.lastReport = root.userData.city187;', named="    name === 'City188 / white jungle coping and carved height nodes';";
const block=shapeSanctuaryWalls001.toString()+'\n'+installSanctuaryWalls001.toString()+'\n';
const definition='const cityBuildBase187 = buildArena160;', call='  installSanctuaryWalls001(root);\n';
const namedNew="    (name === 'City188 / white jungle coping and carved height nodes' || name === 'Sanctuary / sculpted parapets and pit crests');";
const edits=[[definition,block+definition],[anchor,call+anchor],[named,namedNew]];
function change(text,changes){for(const [from,to] of changes){assert.equal(text.split(from).length,2,'Expected unique wall-art anchor');text=text.replace(from,()=>to);}return text;}
function transform(text){assert(!text.includes('function installSanctuaryWalls001('));return change(text,edits);}
function strip(text){return change(text,edits.slice().reverse().map(([from,to])=>[to,from]));}
module.exports={transform,strip,shapeSanctuaryWalls001};
