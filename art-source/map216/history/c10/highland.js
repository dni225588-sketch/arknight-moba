// Only the two stretches between the three gates on each high ground carry this masonry.
// Keep the city's separate columns, fountain, facility seats and the perimeter in their own renderers.
const CROWN_GATE_ENDS216 = {
  'sr-wall-004': ['A', 'bot', -118.422, -61.982],
  'sr-wall-008': ['A', 'mid', -82.544, -72.592],
  'sr-wall-013': ['A', 'mid', -71.312, -83.784],
  'sr-wall-015': ['A', 'top', -62.990, -117.983],
  'sr-wall-075': ['E', 'bot', 64.922, 118.104],
  'sr-wall-076': ['E', 'mid', 71.956, 81.949],
  'sr-wall-081': ['E', 'mid', 83.453, 70.979],
  'sr-wall-085': ['E', 'top', 118.687, 61.942]
};

function crownHighlandWall216(wall) {
  if (!wall?.points?.length || wall.layout185?.kind !== 'highground') return false;
  return !!CROWN_GATE_ENDS216[wall.id] ||
    (wall.sanctuarySeal183 && wall.joins183?.length === 2 && wall.joins183.every(id => CROWN_GATE_ENDS216[id]));
}

function highland216(root) {
  if (root.userData.highland216) return root.userData.highland216;
  const batch = arenaBatch161();
  const report = {skin: 'slate-ivory', walls: 0, seals: 0, midPosts: 0, sidePosts: 0, posts: [], triangles: 0, drawCalls: 0};
  const tint = color => arenaColor161(color);
  const slate = ['#526a70', '#61777b', '#586e74', '#677d7c', '#596f72', '#61747a'];
  const ivory = ['#d9d2b7', '#e3d9bb', '#d4cbb2', '#e5dbc0'];
  const tone = (color, value) => color.map(component => component * value);
  const mix = (a, b, t) => a + (b - a) * t;
  const vertex = (p, height) => [p.x, height, p.z];

  // Opposite faces have the same authored contours. Orient all quads against an explicit
  // outward normal so clockwise and counterclockwise source polygons shade identically.
  function face(a,b,c,d,color,outward) {
    const u = b.map((value,i) => value-a[i]), v = c.map((value,i) => value-a[i]);
    const dot = (u[1]*v[2]-u[2]*v[1])*outward[0] + (u[2]*v[0]-u[0]*v[2])*outward[1] + (u[0]*v[1]-u[1]*v[0])*outward[2];
    if (dot >= 0) { batch.tri(a,b,c,color); batch.tri(a,c,d,color); }
    else { batch.tri(a,c,b,color); batch.tri(a,d,c,color); }
  }

  // Express the wall footprint as transverse stone courses. Each interval boundary comes
  // from an actual polygon vertex, including the gentle bends in the two diagonal panels.
  function sectionPlan(points) {
    const mean = points.reduce((sum,p) => ({x:sum.x+p.x/points.length,z:sum.z+p.z/points.length}),{x:0,z:0});
    let xx=0, xz=0, zz=0;
    for (const p of points) {
      const x=p.x-mean.x, z=p.z-mean.z; xx+=x*x; xz+=x*z; zz+=z*z;
    }
    const angle = Math.atan2(2*xz,xx-zz)/2, ux=Math.cos(angle), uz=Math.sin(angle);
    const coordinates = points.map(p => ({u:(p.x-mean.x)*ux+(p.z-mean.z)*uz,v:-(p.x-mean.x)*uz+(p.z-mean.z)*ux}));
    const minimum = Math.min(...coordinates.map(p => p.u));
    coordinates.forEach(p => {p.u-=minimum;});
    const stations = coordinates.map(p=>p.u).sort((a,b)=>a-b);
    const length = stations[stations.length-1];
    const world = (u,v) => ({x: mean.x+(u+minimum)*ux-v*uz,z:mean.z+(u+minimum)*uz+v*ux});
    function slice(u) {
      const hits=[];
      for (let i=0;i<coordinates.length;i++) {
        const a=coordinates[i], b=coordinates[(i+1)%coordinates.length];
        if (u<Math.min(a.u,b.u)-1e-8 || u>Math.max(a.u,b.u)+1e-8 || Math.abs(a.u-b.u)<1e-8) continue;
        hits.push(mix(a.v,b.v,(u-a.u)/(b.u-a.u)));
      }
      const low=Math.min(...hits), high=Math.max(...hits);
      return {low,high,u};
    }
    function sectionAt(s,side,scale,y) {
      return vertex(world(s.u,mix((s.low+s.high)/2,side===0?s.low:s.high,scale)),y);
    }
    function stone(start,end,bottom,top,bottomWidth,topWidth,color,capColor=color) {
      const interior = stations.filter((u,i)=>u>start+.001 && u<end-.001 && (!i || u-stations[i-1]>.001));
      const cross = [start,...interior,end].map(slice);
      for(let i=1;i<cross.length;i++) {
        const a=cross[i-1], b=cross[i];
        for (const side of [0,1]) {
          const normal=side===0?[uz,0,-ux]:[-uz,0,ux];
          face(sectionAt(a,side,bottomWidth,bottom),sectionAt(b,side,bottomWidth,bottom),
            sectionAt(b,side,topWidth,top),sectionAt(a,side,topWidth,top),color,normal);
        }
        face(sectionAt(a,0,topWidth,top),sectionAt(b,0,topWidth,top),sectionAt(b,1,topWidth,top),sectionAt(a,1,topWidth,top),capColor,[0,1,0]);
      }
      for (const [s,sign] of [[cross[0],-1],[cross[cross.length-1],1]]) {
        face(sectionAt(s,0,bottomWidth,bottom),sectionAt(s,1,bottomWidth,bottom),sectionAt(s,1,topWidth,top),
          sectionAt(s,0,topWidth,top),color,[ux*sign,0,uz*sign]);
      }
    }
    return {length, stone, angle};
  }

  function panel(wall,index) {
    const isSeal = !!wall.sanctuarySeal183;
    const plan = sectionPlan(wall.points);
    const rise = isSeal ? .90 : 1;
    const start = .008, end = plan.length-.008;
    function strip(low,high,lowerWidth,upperWidth,stoneColor,topColor=stoneColor) {
      plan.stone(start,end,low*rise,high*rise,lowerWidth,upperWidth,tint(stoneColor),tint(topColor));
    }
    // A darker plinth and two staggered courses run continuously up to the true gate ends.
    strip(-.06,.34,1,.99,'#384e53','#5a6d6b');
    strip(.335,.51,.99,.93,'#687b78','#758580');
    strip(.50,1.75,.79,.79,'#394f55');
    for (let row=0;row<2;row++) {
      const count=Math.max(2,Math.round(plan.length/3.35)), length=(end-start)/count;
      const offset=row===1 ? length*.5 : 0;
      for (let block=0;block<=count;block++) {
        const a=Math.max(start,start+block*length-offset)+.044;
        const b=Math.min(end,start+(block+1)*length-offset)-.044;
        if(b-a<.1) continue;
        const color=tint(slate[(index+row*3+block)%slate.length]), low=row===0?.50:1.14, high=row===0?1.12:1.76;
        plan.stone(a,b,low*rise,high*rise,.91,.91,color,tone(color,1.08));
      }
    }
    strip(1.755,1.88,.92,.94,'#647b7b','#83908b');
    strip(1.879,2.02,.86,.75,'#40595e','#536769');
    strip(2.015,2.19,.62,.59,'#a39c7e','#96927f');
    const count=Math.max(2,Math.round(plan.length/2.88));
    for (let i=0;i<count;i++) {
      const a=mix(start,end,i/count)+.044, b=mix(start,end,(i+1)/count)-.044;
      const color=tint(ivory[(index+i)%ivory.length]);
      plan.stone(a,b,2.09*rise,2.28*rise,.63,.72,tone(color,.81));
      plan.stone(a,b,2.28*rise,2.47*rise,.72,.72,color);
      plan.stone(a+.035,b-.035,2.47*rise,2.54*rise,.72,.66,color,tone(color,1.025));
    }
    if(isSeal) {report.seals++;return;}
    report.walls++;
    return plan;
  }

  function post(wall,plan) {
    const [team,lane,tipX,tipZ]=CROWN_GATE_ENDS216[wall.id], mid=lane==='mid';
    const radius=mid?1.67:1.37;
    const xs=wall.points.map(p=>p.x), zs=wall.points.map(p=>p.z);
    let point, best=Infinity;
    for(let x=Math.min(...xs);x<Math.max(...xs);x+=.13) for(let z=Math.min(...zs);z<Math.max(...zs);z+=.13) {
      const dist=(x-tipX)**2+(z-tipZ)**2;
      if(dist>=best || !Arena160.inside({x,z},wall.points) || cityEdgeDistance187({x,z},wall.points)<radius+.055) continue;
      point={x,z}; best=dist;
    }
    if(!point) throw Error('Highland gate pier could not fit its wall: '+wall.id);
    const {x,z}=point, count=8, angle=plan.angle+Math.PI/8;
    const rise=mid?1:.84;
    function ringAt(size,height) {
      return Array.from({length:count},(_,i)=>{
        const a=angle+i*Math.PI*2/count;return[x+Math.cos(a)*radius*size,height*rise,z+Math.sin(a)*radius*size];
      });
    }
    function collar(from,to,low,high,hex) {
      const a=ringAt(from,low), b=ringAt(to,high), color=tint(hex);
      for(let i=0;i<count;i++) {
        const j=(i+1)%count;
        face(a[i],a[j],b[j],b[i],color,[(a[i][0]+a[j][0])/2-x,0,(a[i][2]+a[j][2])/2-z]);
      }
      for(let i=0;i<count;i++) batch.tri([x,high*rise,z],b[(i+1)%count],b[i],color);
    }
    // Short octagonal pylons with a broad shoulder and an inset ceramic compass.
    collar(1,1,.02,.35,'#435a60');
    collar(1,.87,.35,.56,'#738681');
    collar(.87,.82,.56,2.58,'#4d686e');
    collar(.83,.89,2.34,2.49,'#8f977f');
    collar(.89,.86,2.49,2.65,team==='A'?'#356e79':'#986143');
    collar(.84,.95,2.65,2.83,'#b69b63');
    collar(.96,1,2.83,3.08,'#ded4b6');
    collar(1,.98,3.08,3.27,'#e2d7b9');
    collar(.97,.78,3.27,3.44,'#c4b897');
    collar(.78,.78,3.44,3.49,'#9c8457');
    collar(.74,.68,3.49,3.53,team==='A'?'#266b72':'#934e40');
    const compass=Array.from({length:8},(_,i)=>{
      const a=angle+Math.PI/8+i*Math.PI/4, r=radius*(i%2?.133:.59);
      return [x+r*Math.cos(a),3.54*rise,z+r*Math.sin(a)];
    });
    for(let i=0;i<8;i++) {
      batch.tri([x,3.66*rise,z],compass[(i+1)%8],compass[i],tint(i%2?'#b79a5f':'#f5df9c'));
    }
    report.posts.push({wallId:wall.id,team,lane,x,z,radius,height:3.66*rise});
    if(mid)report.midPosts++;
    else report.sidePosts++;
  }
  const targets=MAP.walls23.filter(crownHighlandWall216);
  targets.forEach((wall,index)=>{const plan=panel(wall,index);if(plan)post(wall,plan);});
  if (batch.p.length) {
    const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:.025});
    material.name='云冠 / 青灰石、象牙石与旧金';
    const mesh=batch.mesh(root,material,'云冠 / 高地青石城墙与金纹矮门墩');
    mesh.castShadow=true;mesh.receiveShadow=true;
    report.triangles=batch.p.length/9;report.drawCalls=1;
  }
  root.userData.highland216=report;
  return report;
}
