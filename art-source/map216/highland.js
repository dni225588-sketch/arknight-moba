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
  const report = {skin: 'silver-arcade', walls: 0, seals: 0, midPosts: 0, sidePosts: 0, posts: [], triangles: 0, drawCalls: 0};
  const tint = color => arenaColor161(color);
  const slate = ['#465c6b','#536370','#4c6171','#455565','#4c5968','#586573'];
  const mix = (a, b, t) => a + (b - a) * t;
  const vertex = (p, height) => [p.x, height, p.z];

  // Opposite faces have the same authored contours. Orient all quads against an explicit
  // outward normal so clockwise and counterclockwise source polygons shade identically.
  function triangle(a,b,c,color,outward) {
    const u = b.map((value,i) => value-a[i]), v = c.map((value,i) => value-a[i]);
    const dot = (u[1]*v[2]-u[2]*v[1])*outward[0] + (u[2]*v[0]-u[0]*v[2])*outward[1] + (u[0]*v[1]-u[1]*v[0])*outward[2];
    if (dot > 1e-10) batch.tri(a,b,c,color);
    else if (dot < -1e-10) batch.tri(a,c,b,color);
  }
  function face(a,b,c,d,color,outward) {
    triangle(a,b,c,color,outward);
    triangle(a,c,d,color,outward);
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
    function breaks(start,end) {
      return [start,...stations.filter((u,i)=>u>start+.001 && u<end-.001 && (!i || u-stations[i-1]>.001)),end];
    }
    function stone(start,end,bottom,top,bottomWidth,topWidth,color,capColor=color) {
      const cross = breaks(start,end).map(slice);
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
    function at(u,v,y) {
      return sectionAt(slice(u),v<0?0:1,Math.abs(v),y);
    }
    // Split the top trim at each change of direction, exactly like the courses.
    function slab(start,end,left,right,y,color) {
      const cuts=breaks(start,end);
      for(let i=1;i<cuts.length;i++) {
        const a=cuts[i-1],b=cuts[i];
        face(at(a,left,y),at(a,right,y),at(b,right,y),at(b,left,y),color,[0,1,0]);
      }
    }
    const normal=side=>[-uz*side,0,ux*side];
    return {length,stone,angle,at,slab,normal,breaks};
  }

  // All scaled coordinates are relative to the local width of the collision
  // polygon at a station. A right-hand bay and its left-hand mate use the
  // same envelope, even where the authored walls have unequal curvatures.
  const chalk='#b5b9b5', silver='#c9c9ba', stoneGrey='#77838b',shadow='#384755';
  const ink='#202c3a', brass='#ad8854', bronze='#795f47', pale='#dec389';
  const blue={border:'#2c6174',field:'#204868',glass:'#35b7c7',light:'#91f3eb'};
  const red={border:'#924047',field:'#682535',glass:'#de634a',light:'#ffc182'};
  function panel(wall,index) {
    const isSeal=!!wall.sanctuarySeal183;
    const team=CROWN_GATE_ENDS216[isSeal?wall.joins183[0]:wall.id][0];
    const palette=team==='A'?blue:red,plan=sectionPlan(wall.points);
    const {length,at,slab,normal}=plan;
    const start=.012,end=length-.012;
    const rise=isSeal?.91:1;
    const masonry=(a,b,y,h,w0,w1,paint,top=paint)=>
      plan.stone(a,b,y*rise,h*rise,w0,w1,tint(paint),tint(top));
    const course=(...args)=>masonry(start,end,...args);

    // The foot is broad and dark. The painted upper wall steps back from it,
    // leaving the true contact edge visible at steep gameplay camera angles.
    course(-.08,.30,1,.985,'#253443','#4e616b');
    course(.30,.61,.98,.89,'#55646c','#748184');
    course(.61,.76,.90,.88,'#8d9794',stoneGrey);
    course(.75,2.34,.74,.74,ink);
    course(2.33,2.45,.84,.91,stoneGrey,shadow);
    course(2.45,2.61,.90,.88,shadow);
    course(2.61,2.71,.885,.86,brass,bronze);
    course(2.71,2.92,.89,.91,chalk);
    course(2.92,3.035,.91,.86,silver,stoneGrey);
    course(3.035,3.09,.85,.79,shadow,ink);
    const tip=at(0,0,0),entry=CROWN_GATE_ENDS216[wall.id];
    const front=!isSeal && Math.hypot(tip[0]-entry[2],tip[2]-entry[3])<length/2;
    const intervals=isSeal?2:Math.max(3,Math.round(length/4.8));
    const bay=(end-start)/intervals;
    for(let n=0;n<intervals;n++) {
      const a=start+bay*n,b=a+bay;
      // Reserve the terminal buttress footprint before centering each recess.
      const corner=!isSeal && n===(front?intervals-1:0);
      const left=a+(corner&&!front?2.39:.56),right=b-(corner&&front?2.39:.56);
      const u=(left+right)/2,w=Math.min(.97,(right-left)*.408);
      const material=slate[(index+n)%slate.length];
      masonry(a+.025,b-.025,.755,2.34,.808,.799,material,stoneGrey);
      // Recessed enamel panels have a crisp, light lancet surround. The
      // narrow flutes are geometry, so they stay legible along a curved wall.
      for(const side of [-1,1]){
        // Split the pointed arch at the apex and every change of wall slope.
        // Each colour follows the same contour, avoiding buried trim on bends.
        const surround=(half,bottom,shoulder,apex,depth,paint,diamond=false)=>{
          const xs=plan.breaks(u-half,u).concat(plan.breaks(u,u+half).slice(1));
          const c=tint(paint),out=normal(side);
          const edge=(x,upper)=>{
            const t=Math.min(1,Math.abs(x-u)/half);
            const y=upper?mix(apex,shoulder,t):diamond?mix(bottom,shoulder,t):bottom;
            return at(x,side*depth,y*rise);
          };
          for(let i=1;i<xs.length;i++) {
            const l=xs[i-1],r=xs[i];
            face(edge(l,false),edge(r,false),edge(r,true),edge(l,true),c,out);
          }
        };
        surround(w,.83,1.88,2.30,.826,stoneGrey);
        surround(w*.88,.89,1.81,2.205,.841,ink);
        surround(w*.65,.96,1.73,2.075,.856,palette.field);
        surround(w*.259,1.05,1.59,1.999,.874,brass,true);
        surround(w*.132,1.29,1.60,1.85,.894,palette.light,true);
      }

      // Each coping slab has pale shoulders and a recessed dark spine. The
      // narrow metal fillet sits between the slate and the coloured inlay.
      const top=(p,q,l,r,y,color)=>slab(p,q,l,r,y*rise,tint(color));
      const l=a+.045,h=b-.045;
      top(l,h,-.755,.755,3.105,stoneGrey);
      top(l,h,-.685,.685,3.119,chalk);
      top(l+.018,h-.018,-.493,.493,3.133,bronze);
      top(l+.026,h-.026,-.433,.433,3.149,palette.field);
      top(l+.08,h-.08,-.056,.056,3.16,palette.border);
      const lozenge=(wide,deep,y,color)=>{
        const p=(dx,k)=>at(u+dx*w,k,y*rise);
        face(p(-wide,0),p(0,deep),p(wide,0),p(0,-deep),tint(color),[0,1,0]);
      };
      lozenge(.815,.32,3.177,brass);
      lozenge(.600,.235,3.189,palette.border);
      lozenge(.275,.117,3.201,pale);
    }

    // Capped buttresses give the wall a stepped silhouette. A shorter saddle
    // marks the narrow links where the old city connects its curved sections.
    function pier(u,half,high) {
      const a=Math.max(start,u-half),b=Math.min(u+half,end);
      if(b-a<.18)return;
      masonry(a,b,.15,.56,.998,.995,shadow);
      masonry(a,b,.56,.97,.994,.956,stoneGrey,chalk);
      masonry(a+.045,b-.045,.97,2.02,.943,.895,chalk,stoneGrey);
      masonry(a+.045,b-.045,2.02,2.32,.895,.974,stoneGrey);
      masonry(a,b,2.32,2.68,.982,.965,shadow);
      masonry(a,b,2.68,2.82,.97,.965,brass);
      masonry(a,b,2.82,high-.12,.964,.951,chalk);
      masonry(a,b,high-.12,high,.951,.815,silver,silver);
      slab(a+.082,b-.082,-.609,.609,high*rise+.012,tint(stoneGrey));
      slab(a+.14,b-.14,-.51,.51,high*rise+.024,tint(shadow));
      slab(a+.16,b-.16,-.32,.32,high*rise+.034,tint(palette.border));
    }
    for(let i=1;i<intervals;i++)pier(start+i*bay,isSeal?.32:.508,isSeal?3.35:3.64);
    if(!isSeal) {
      // Raise the terminal at the junction, away from the lane opening.
      pier(front?end-1.64:start+1.64,.67,3.94);
      report.walls++;
      return plan;
    }
    report.seals++;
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
    const rise=mid?1:.905;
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
    // The lantern is a single architectural element with an inset glass band.
    // No effect sprites or extra scene lights, and nothing spans the gate.
    const palette=team==='A'?blue:red;
    collar(1,.995,.015,.36,ink);
    collar(.995,.937,.36,.67,stoneGrey);
    collar(.925,.884,.67,.82,chalk);
    collar(.884,.829,.82,2.56,shadow);
    collar(.86,.97,2.46,2.79,stoneGrey);
    collar(.97,.97,2.79,3.08,chalk);
    collar(.97,.897,3.08,3.22,silver);
    collar(.90,.91,3.22,3.48,ink);
    collar(.91,.95,3.48,3.63,brass);
    collar(.95,1,3.63,3.86,chalk);
    collar(1,.91,3.86,4.02,silver);
    collar(.91,.84,4.02,4.10,shadow);
    collar(.84,.72,4.10,4.26,palette.field);
    collar(.71,.62,4.26,4.31,pale);
    collar(.59,.55,4.31,4.39,ink);
    collar(.55,.52,4.39,4.89,palette.glass);
    collar(.525,.62,4.89,4.97,bronze);
    collar(.62,.60,4.97,5.06,brass);
    collar(.60,.43,5.06,5.25,shadow);
    collar(.43,.35,5.25,5.28,palette.border);
    function wallPoint(i,t,r,h) {
      const a=angle+i*Math.PI/4,b=a+Math.PI/4;
      return [x+radius*r*mix(Math.cos(a),Math.cos(b),t),h*rise,z+radius*r*mix(Math.sin(a),Math.sin(b),t)];
    }
    for(let i=0;i<count;i++){
      const axis=angle+(i+.5)*Math.PI/4;
      const outward=[Math.cos(axis),0,Math.sin(axis)];
      const f=(t,r,h)=>wallPoint(i,t,r,h);
      const tile=(l,r,y0,y1,a,b,hex)=>face(f(l,a,y0),f(r,a,y0),f(r,b,y1),f(l,b,y1),tint(hex),outward);
      tile(.06,.94,.86,2.54,.895,.844,stoneGrey);
      tile(.12,.88,.96,2.48,.906,.855,palette.field);
      tile(.45,.55,1.11,2.35,.913,.864,brass);
      tile(.09,.91,3.25,3.46,.917,.927,palette.border);
      tile(.12,.88,4.41,4.84,.556,.53,palette.light);
      for(const a of [0,.875])tile(a,a+.125,4.335,4.933,.594,.568,ink);
    }
    const compass=Array.from({length:8},(_,i)=>{
      const a=angle+Math.PI/8+i*Math.PI/4,r=radius*(i%2?.098:.36);
      return [x+r*Math.cos(a),5.30*rise,z+r*Math.sin(a)];
    });
    for(let i=0;i<8;i++)batch.tri([x,5.405*rise,z],compass[(i+1)%8],compass[i],tint(i%2?brass:pale));
    report.posts.push({wallId:wall.id,team,lane,x,z,radius,height:5.405*rise});
    if(mid)report.midPosts++;
    else report.sidePosts++;
  }
  const targets=MAP.walls23.filter(crownHighlandWall216);
  targets.forEach((wall,index)=>{const plan=panel(wall,index);if(plan)post(wall,plan);});
  if (batch.p.length) {
    const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:.025});
    material.name='云冠 / 银灰石、珐琅与铜饰';
    const mesh=batch.mesh(root,material,'云冠 / 高地拱廊墙与八角门灯');
    mesh.castShadow=true;mesh.receiveShadow=true;
    report.triangles=batch.p.length/9;report.drawCalls=1;
  }
  root.userData.highland216=report;
  return report;
}
