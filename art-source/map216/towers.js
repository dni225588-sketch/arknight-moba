// Armature-local vestments and the original silver armour per faction, tier and detail level.
// The existing facility controller owns aiming, the animation clock and disposal.
const crownTowerModels216 = new Map();
const crownTowerBodies216 = new Map();
const crownTowerMaterials216 = new Map();

function crownTowerSurface216(luminous) {
  if (crownTowerMaterials216.has(luminous)) return crownTowerMaterials216.get(luminous);
  const common = {vertexColors:true, side:THREE.DoubleSide};
  const material = luminous
    ? new THREE.MeshBasicMaterial(common)
    : new THREE.MeshStandardMaterial({...common, roughness:0.72, metalness:0.12, flatShading:true});
  if (!luminous) {
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <output_fragment>',
        'outgoingLight = outgoingLight / (vec3(1.0) + outgoingLight * 0.245);\n#include <output_fragment>');
    };
    material.customProgramCacheKey = () => 'crown216-surcoat';
  }
  sentinelShared183(material, luminous ? '银丝嵌饰' : '黑钢、银甲与织物');
  crownTowerMaterials216.set(luminous,material);
  return material;
}

function crownTowerParts216(team, reinforced, detail) {
  const key = [team,reinforced,detail].join('/');
  if (crownTowerModels216.has(key)) return crownTowerModels216.get(key);
  const blue = team === 'A';
  const [dye,velvet,shadowDye,trim,light,accent]=blue
    ? ['#1e4278','#315da1','#112440','#abc6d6','#e1fcff','#55cfff']
    : ['#76152a','#9d2034','#450c21','#c8ad99','#fff4dc','#ff664f'];
  const white='#f8f8f3',marble='#d2d9df',shade='#94a1af',steel='#687583';
  const iron='#353f4c',dark='#202533',ink='#10131e';
  const steps = detail ? 12 : 8;
  const groups = [];
  const tints = new Map();
  function colour(hex) {
    if (!tints.has(hex)) tints.set(hex,arenaColor161(hex));
    return tints.get(hex);
  }
  function group(node, lit=false, origin=[0,0,0]) {
    const positions = [], colors = [];
    groups.push({node,lit,positions,colors});
    function tri(a,b,c,hex) {
      const rgb = colour(hex);
      for (const p of [a,b,c]) {
        positions.push(p[0]-origin[0],p[1]-origin[1],p[2]-origin[2]);
        colors.push(rgb[0],rgb[1],rgb[2]);
      }
    }
    function quad(a,b,c,d,hex) {
      tri(a,b,c,hex);
      tri(a,c,d,hex);
    }
    // Profiles describe the shoulder of each course. The last colour is the upper face.
    function lathe(x,z,profile,sides=steps,phase=Math.PI/sides) {
      const rings = profile.map(([y,rx,rz]) => Array.from({length:sides},(_,i)=>{
        const a=phase+2*Math.PI*i/sides;
        return [x+rx*Math.sin(a), y, z+rz*Math.cos(a)];
      }));
      for (let i=0;i<sides;i++) {
        const next=(i+1)%sides;
        for (let j=1;j<rings.length;j++) {
          const a=rings[j-1],b=rings[j],paint=profile[j-1][3];
          quad(a[i],a[next],b[next],b[i],Array.isArray(paint) ? paint[i%paint.length] : paint);
        }
        const top=rings.at(-1);
        tri([x,profile.at(-1)[0],z],top[i],top[next],profile.at(-1)[3]);
      }
    }
    // Panels are closed, bevelled solids. Their raised spine catches the key light.
    function panel(points,depth,top,side,peak=0.12) {
      const back=points.map(([x,y,z])=>[x,y,z-depth]);
      const center=points.reduce((sum,p)=>sum.map((v,k)=>v+p[k]/points.length),[0,0,0]);
      center[2]+=peak;
      for (let i=0;i<points.length;i++) {
        const next=(i+1)%points.length;
        tri(center,points[i],points[next],Array.isArray(top)?top[i%top.length]:top);
        quad(back[i],back[next],points[next],points[i],side);
        if(i>0&&next) tri(back[0],back[next],back[i],side);
      }
    }
    function diamond(x,y,z,w,h,palette,depth=0.14) {
      panel([[x,y+h,z],[x+w,y,z],[x,y-h,z],[x-w,y,z]],0.055,palette,palette[0],depth);
    }
    return {tri,quad,lathe,panel,diamond};
  }
  // A low stone socle leaves the boots and the shaped lower edge of the cape visible.
  const base=group('Sanctum_Pedestal');
  const radius=reinforced?2.17:1.99;
  const courses=[
    [0,1,dark],[.14,1,steel],[.20,.98,white],[.27,.97,iron],[.31,.90,ink],
    [.39,.89,dye],[.48,.89,steel],[.54,.89,marble],[1.04,.88,iron],
    [1.09,.93,white],[1.18,.98,marble],[1.30,.98,white],[1.36,.94,shade],
    [1.37,.76,dark],[1.46,.74,steel],[1.50,.71,iron]
  ];
  base.lathe(0,0,courses.map(([y,r,color])=>[y,r*radius,r*radius,color]),8);
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    const pl=(u,y,z)=>[Math.sin(a)*z+Math.cos(a)*u,y,Math.cos(a)*z-Math.sin(a)*u];
    const plate=(w,y,h,z,c)=>base.quad(pl(-w,y,z),pl(w,y,z),pl(w,y+h,z),pl(-w,y+h,z),c);
    const face=radius*.825;
    plate(.52,.57,.44,face,shade);
    plate(.48,.60,.38,face+.01,ink);
    plate(.405,.757,.051,face+.02,steel);
    plate(.25,.766,.028,face+.024,marble);
    const seal=(w,h,z,color)=>base.quad(pl(0,.78+h,z),pl(w,.78,z),pl(0,.78-h,z),pl(-w,.78,z),color);
    seal(.155,.207,face+.03,steel);
    seal(.117,.162,face+.04,dye);
    seal(.037,.108,face+.05,marble);
    if(reinforced)for(const s of [-1,1]) {
      const b=s*.39;
      base.quad(pl(b-.034,.645,face+.04),pl(b+.034,.645,face+.04),
        pl(b+.034,.939,face+.04),pl(b-.034,.939,face+.04),marble);
    }
  }
  const guard=group('Sanctum_Knight');
  // Pleats are modelled in section, so both the hem and the side view break up in the light.
  const folds=detail?32:16;
  const rows=[0,.10,.30,.61,.88,.972,.987,1];
  function mantle(u,t) {
    const wave=Math.sin(u*8*Math.PI+.35*t);
    const width=.96+.53*t+.58*t*t;
    return [.23+.47*t+(.30+t*.24)*t*t+(2*u-1)*width,
      5.91-4.36*t+(.43*Math.pow(2*u-1,2)+.10*wave-.16*u)*t*t,
      -.39-.72*t-.91*t*t+(.49+.34*t)*Math.pow(2*u-1,2)+(.064+.085*t)*wave];
  }
  for(let f=0;f<folds;f++) {
    for(let j=0;j<rows.length-1;j++){
      const l=f/folds,r=(f+1)/folds,t=rows[j],b=rows[j+1];
      const tint=j===5?trim:j===6||!f||f===folds-1?ink:
        [shadowDye,dye,velvet,dye][Math.floor(16*(l+r)/2)%4];
      guard.quad(mantle(l,t),mantle(l,b),mantle(r,b),mantle(r,t),tint);
    }
  }
  // A turned-back edge gives the windward side of the mantle a velvet lining.
  const fall=[[1.09,5.67,.12],[1.27,4.6,.05],[1.42,3.72,-.01],[1.98,2.74,-.21],[2.54,1.95,-.50],[3.29,1.71,-1.34]];
  for(let j=1;j<fall.length;j++) {
    const edge=(k,d)=>{const [x,y,z]=fall[k];return [x+d*k*.025,y,z-d*.21];};
    const back=k=>mantle(1,[.05,.28,.47,.71,.91,1][k]);
    guard.quad(edge(j-1,0),edge(j,0),edge(j,1),edge(j-1,1),shadowDye);
    guard.quad(edge(j-1,1),edge(j,1),back(j),back(j-1),dye);
    guard.quad(edge(j-1,0),edge(j,0),edge(j,.18),edge(j-1,.18),ink);
  }
  // A long split stole, edged in charcoal, is carried in front of the original belt.
  for(const s of [-1,1]) {
    const seam=(u,t)=>[s*(.013+(.30+.13*t)*u+.018*t)+.07*t*t,
      3.93-2.30*t+(.16*u+.033*s)*t,.62+.25*t+.08*Math.sin(Math.PI*u)-.065*u];
    const edges=[0,.10,.80,.9,1],paints=[shadowDye,dye,velvet,ink];
    for(let i=0;i<4;i++)for(const [t,end] of [[0,.92],[.92,.936],[.936,1]]) {
      const a=edges[i],b=edges[i+1];
      guard.quad(seam(a,t),seam(b,t),seam(b,end),seam(a,end),t===.92?trim:paints[i]);
    }
    // High silver gorget and overlapping lames framing the original visor.
    const plate=(outline,z,depth,paints,peak=.07)=>guard.panel(outline.map(([x,y,d])=>[x*s,y,z+(d||0)]),depth,paints,iron,peak);
    plate([[0,5.86,.03],[.71,6.07,-.17],[.58,5.77,-.06],[.12,5.54,.05]],.66,.20,[white,shade,marble,white]);
    plate([[.60,5.91,-.06],[1.12,6.14,-.26],[1.55,5.93,-.15],[1.65,5.54,-.03],[1.18,5.63,.04],[.9,5.50,.02]],.61,.62,[white,marble,white,shade,steel,marble],.10);
    plate([[1.10,5.60],[1.64,5.51,-.07],[1.55,5.40],[1.17,5.49]],.64,.37,[ink,iron,steel,iron],.02);
    if(reinforced)plate([[1.15,5.48],[1.56,5.39,-.03],[1.54,5.26,-.05],[1.26,5.28]],.62,.43,[white,steel,shade,marble]);
  }
  guard.lathe(0,0,[[5.92,.54,.52,steel],[6.05,.56,.54,marble],[6.14,.49,.51,shade],
    [6.18,.46,.46,ink],[6.25,.415,.41,iron],[6.28,.405,.40,steel]],12);
  // Dark diagonal baldric with two stitched edges and a small silver clasp.
  function ribbon(points,w,paint) {
    for(let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i],p=(a,d)=>[a[0]+d,a[1],a[2]];
      guard.quad(p(a,-w),p(a,w),p(b,w),p(b,-w),paint);
    }
  }
  const strap=[[.92,5.92,.71],[.56,5.49,.82],[.06,5.00,.88],[-.24,4.65,.72],[-.434,4.32,.537],[-.455,4.22,.37]];
  ribbon(strap,.102,ink);
  for(const s of [-1,1])ribbon(strap.map(([x,y,z])=>[x+.075*s,y,z+.008]),.008,steel);
  guard.panel([[-.54,4.41,.50],[-.354,4.41,.58],[-.345,4.15,.58],[-.531,4.15,.497]],.12,iron,ink,.018);
  guard.diamond(.479,5.415,.856,.148,.155,[white,steel,shade,marble],.035);
  guard.diamond(.479,5.415,.900,.092,.097,[ink,iron,ink,iron],.02);
  guard.panel([[.96,5.82,.76],[1.28,5.75,.75],[1.12,4.61,.82],[.97,4.45,.82],[.86,4.66,.77]],.06,[dye,velvet,dye,shadowDye,velvet],ink,.035);
  guard.lathe(1.48,.48,[[3.91,.19,.24,ink],[4.17,.31,.31,iron],[4.37,.34,.35,marble],[4.81,.25,.33,steel]],7);
  // Tall, offset reliquary. The black frame encloses a recessed field of silver flutes.
  const point=(u,v,w)=>[1.78+.942*u+.238*v,4.52+v-.222*u,1.025+w-.19*u];
  function block(x0,x1,y0,y1,z0,z1,face,edge,top=steel) {
    const p=(x,y,z)=>point(x?x1:x0,y?y1:y0,z?z1:z0);
    guard.quad(p(0,0,1),p(1,0,1),p(1,1,1),p(0,1,1),face);
    guard.quad(p(0,0,0),p(0,1,0),p(1,1,0),p(1,0,0),edge);
    guard.quad(p(0,1,1),p(1,1,1),p(1,1,0),p(0,1,0),top);
    guard.quad(p(0,0,0),p(1,0,0),p(1,0,1),p(0,0,1),ink);
    guard.quad(p(0,0,0),p(0,0,1),p(0,1,1),p(0,1,0),edge);
    guard.quad(p(1,0,1),p(1,0,0),p(1,1,0),p(1,1,1),edge);
  }
  block(-.68,.68,-2.14,2.12,-.28,.17,iron,ink);
  block(-.52,.52,-1.86,1.86,.17,.225,shade,dark);
  const count=detail?7:5;
  for(let i=0;i<count;i++) {
    const x=(i+.5)/count-.5,h=.43/count;
    const head=1.82-.39*Math.abs(x);
    block(x-h,x+h,-head,head,.225,.31,marble,steel,white);
    if(detail)block(x-h,x-h+.027,-head,head,.31,.325,white,shade);
    for(const sign of [-1,1]) {
      const a=sign*head,b=a-sign*.19;
      guard.tri(point(x-h,b,.332),point(x+h,b,.332),point(x,a,.350),white);
    }
  }
  for(const s of [-1,1]) {
    const x=s*.601,v=s*1.986;
    block(x-.109,x+.109,-2.20,2.21,-.33,.386,ink,dark,iron);
    block(x-.042,x+.042,-1.74,1.74,.386,.405,iron,ink);
    block(-.737,.737,v-.143,v+.143,-.31,.423,dark,ink,iron);
    for(const a of [-.575,.575]) {
      block(a-.105,a+.105,v-.18,v+.18,.418,.472,iron,ink);
      block(a-.038,a+.038,v-.04,v+.04,.47,.48,white,iron);
    }
    block(-.47,.47,v-.024,v+.024,.423,.437,steel,dark);
    for(const m of [-1,1]) {
      const crest=(u,y,z)=>point(u*m,y*s,z);
      guard.panel([crest(.02,1.881,.441),crest(.51,1.98,.441),crest(.56,1.38,.445),crest(.36,1.69,.45)],
        .095,[iron,ink,dark,iron],ink,.025);
      guard.tri(crest(.091,1.871,.474),crest(.44,1.779,.474),crest(.506,1.541,.474),steel);
    }
  }
  for(const v of (reinforced?[-.97,.91]:[-1.27]))block(-.70,.70,v-.058,v+.058,.328,.412,iron,ink);
  const tie=(offset,width,z,color)=>guard.quad(point(-.73,offset-.28,z),point(.73,offset+.28,z),
    point(.73,offset+.28+width,z),point(-.73,offset-.28+width,z),color);
  tie(-.14,.30,.49,ink);tie(-.096,.204,.503,dye);tie(.061,.017,.51,trim);
  block(-.11,.11,-.14,.14,.507,.525,steel,dark);
  block(-.085,.085,-.115,.115,.525,.54,ink,steel);
  block(-.019,.019,-.09,.09,.54,.55,white,steel);
  block(-.06,.06,.007,.04,.54,.55,white,steel);
  // The articulated gauntlet retains its local pivot in the authored animation.
  const focusOrigin=[-1.65,5.02,.9];
  const hand=group('Ceremonial_Carbine',false,focusOrigin);
  // Use a continuous set of rings from the upper sleeve to the glove.
  const sleeve=[
    [-1.29,5.06,.39,.18,.23,iron],[-1.34,4.91,.51,.241,.30,ink],[-1.37,4.82,.55,.30,.332,steel],
    [-1.39,4.74,.592,.333,.35,marble],[-1.44,4.62,.63,.321,.358,shade],
    [-1.46,4.56,.665,.30,.333,ink],[-1.49,4.50,.70,.335,.36,steel],[-1.52,4.45,.727,.35,.361,marble],
    [-1.67,4.18,.84,.28,.29,shade],[-1.708,4.10,.86,.252,.25,iron],[-1.745,4.03,.87,.234,.23,dark]
  ];
  for(let j=1;j<sleeve.length;j++)for(let i=0;i<steps;i++) {
    const section=(k,q)=>{
      const [x,y,z,rx,rz]=sleeve[k],angle=q*2*Math.PI/steps;
      return [x+Math.sin(angle)*rx,y,z+Math.cos(angle)*rz];
    };
    hand.quad(section(j,i),section(j,i+1),section(j-1,i+1),section(j-1,i),sleeve[j-1][5]);
  }
  hand.panel([[-1.78,4.54,.979],[-1.29,4.56,.983],[-1.50,4.15,1.086],[-1.784,4.08,1.159],[-1.93,4.21,1.028]],
    .14,[white,marble,shade,steel,marble],iron,.089);
  hand.lathe(-1.755,.86,[[3.45,.18,.18,ink],[3.66,.26,.27,iron],[3.94,.244,.236,steel],
    [4.02,.291,.27,ink],[4.11,.302,.287,marble],[4.19,.277,.27,shade]],8);
  hand.panel([[-2.02,3.97,1.025],[-1.57,4.04,1.14],[-1.69,3.61,1.17],[-1.98,3.70,1.10]],.13,[white,steel,shade,marble],iron,.04);
  for(let i=0;i<4;i++)hand.lathe(-1.94+i*.112,1.02,[[3.42+Math.abs(i-1.5)*.052,.045,.055,ink],
    [3.63,.060,.079,iron],[3.69,.055,.068,steel]],5);
  const focus=group('Energy_Core',true,focusOrigin);
  focus.diamond(-1.78,3.86,1.215,.052,.116,[light,accent,light,accent],.023);
  const flash=group('Attack_Flash',true);
  flash.diamond(0,0,0,.25,.45,[light,accent,light,accent],.18);
  // A thin suspended aureole with a glint on its inside edge. No centre ornament.
  const origin=[0,8.17,-.04],halo=group('Sanctum_Halo',false,origin),glint=group('Sanctum_Halo',true,origin);
  const r=reinforced?.846:.78,segments=detail?48:24;
  const ring=(i,r,y)=>[Math.sin(2*Math.PI*i/segments)*r,y,Math.cos(2*Math.PI*i/segments)*r-.04];
  for(let i=0;i<segments;i++) {
    const arc=(g,r0,y0,r1,y1,c)=>g.quad(ring(i,r0,y0),ring(i+1,r0,y0),ring(i+1,r1,y1),ring(i,r1,y1),c);
    arc(halo,r,8.112,r,8.169,ink);
    arc(halo,r,8.169,r-.077,8.169,iron);
    arc(halo,r-.077,8.169,r-.077,8.112,dark);
    arc(halo,r-.077,8.112,r,8.112,ink);
    arc(glint,r-.068,8.171,r-.052,8.171,i%6===0?light:trim);
    if(reinforced&&i%(segments/4)===0)arc(halo,r+.052,8.178,r-.113,8.178,steel);
  }


  const parts=groups.map(({node,lit,positions,colors})=>{
    const geometry=sentinelShared183(new THREE.BufferGeometry(),'云冠 / '+key+'/'+node);
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return {geometry,material:crownTowerSurface216(lit),node,lit};
  });
  // Reuse both indexed meshes and the native PBR atlas. The material override
  // is isolated to this map and preserves the original faction mask and normals.
  const lod=detail?'high':'low';
  const index=SENTINEL_TOWER183.model.lods[lod].geometries.findIndex(p=>p.node==='Sanctum_Knight');
  const materialKey='surcoat/'+team;
  if(!crownTowerMaterials216.has(materialKey)) {
    const source=sentinelMaterial183(0,team);
    const plate=sentinelShared183(source.clone(),materialKey);
    plate.onBeforeCompile=source.onBeforeCompile;
    plate.customProgramCacheKey=source.customProgramCacheKey;
    plate.color.multiplyScalar(1.48);
    plate.metalness*=.74;
    crownTowerMaterials216.set(materialKey,plate);
  }
  // Shorten the upper back ornaments on a local copy. No other map shares this edit.
  if(!crownTowerBodies216.has(lod)) {
    const body=sentinelShared183(sentinelGeometry183(lod,index).clone(),'圣律守望 / '+lod);
    const pos=body.attributes.position,norm=body.attributes.normal,normal=new THREE.Vector3();
    for(let i=0;i<pos.count;i++) {
      const y=pos.getY(i);
      if(y<=6.43||Math.abs(pos.getX(i))<.58||pos.getZ(i)>-.48)continue;
      pos.setY(i,6.43+(y-6.43)*.57);
      normal.fromBufferAttribute(norm,i);
      normal.y/=.57;
      normal.normalize();
      norm.setXYZ(i,normal.x,normal.y,normal.z);
    }
    body.computeBoundingBox();
    body.computeBoundingSphere();
    crownTowerBodies216.set(lod,body);
  }
  parts.push({geometry:crownTowerBodies216.get(lod),material:crownTowerMaterials216.get(materialKey),
    node:'Sanctum_Knight',native:true,lit:false});
  crownTowerModels216.set(key,parts);
  return parts;
}

function crownTower216(root,nodes,parts,team,inner,mobile) {
  const variant=inner?'reinforced':'outer';
  const summary={team,variant,triangles:{}};
  root.name='云冠圣庭 / 圣律守望 / '+(team==='A'?'靛蓝':'绛红')+(inner?'重装':'前哨');
  for(const low of [false,true]) {
    const detail=!low&&!mobile;
    const lod=detail?'high':'low';
    let triangles=0;
    for (const part of crownTowerParts216(team,!!inner,detail)) {
      const mesh=new THREE.Mesh(part.geometry,part.material);
      if(part.native) {
        // Lengthen the silhouette while keeping the original sole plane on the plinth.
        mesh.scale.y=1.13;
        mesh.position.y=1.50-2.46*mesh.scale.y;
      }
      mesh.name=root.name+' / '+part.node;
      mesh.userData.heroFacilityMesh179='tower';
      mesh.userData.heroLOD179=low;
      mesh.userData.sentinelLOD183=lod;
      mesh.castShadow=!part.lit;
      mesh.visible=low===(camZoom<.8);
      nodes[part.node].add(mesh);
      parts.push(mesh);
      triangles+=(part.geometry.index?.count ?? part.geometry.attributes.position.count)/3;
    }
    summary.triangles[lod]=triangles;
  }
  root.userData.crownTower216=summary;
}
