// MAP-216 · Natural sanctuary. The stone skin is constructed from the actual
// collision islands, independently of the white church module and tile batches.
function crags216(root) {
  if (!root || root.userData.crags216) return root?.userData?.crags216;
  const city=root.userData.jungle188, church=root.userData.church186;
  if (!city?.walls?.length || !church?.walls?.length) return;
  const ids=new Set(church.walls.map(w=>w.id));
  const targets=MAP.walls23.filter(w=>ids.has(w.id) && ['jungle','objective'].includes(w.layout185?.kind)
    && w.collision!==false && w.blocking28!==false && w.points?.length>2);
  if(!targets.length)return;
  const report={walls:0,triangles:0,rocks:0,piers:0,monuments:0,drawCalls:0,coveredArea:0,
    sourceArea:0,collisionChanged:false,hidden:[],decorativeOnly:true};
  const {sin,cos,hypot,floor,ceil}=Math,tau=Math.PI*2, mobile=mobileDevice149o();
  const summit='City188 / white jungle coping and carved height nodes',
    carvings='Sanctuary / sculpted parapets and pit crests';
  const marks=root.userData.mapArt001Walls?.monuments||[];
  let seed=721679;
  const rnd=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const range=(a,b)=>a+(b-a)*rnd(),sat=q=>Math.max(0,Math.min(1,q));
  const interpolate=(a,b,t)=>a+(b-a)*t;
  const colors=new Map();
  function pigment(hex) {
    if(!colors.has(hex))colors.set(hex,arenaColor161('#'+hex));
    return colors.get(hex);
  }
  const shade=(c,v)=>[c[0]*v,c[1]*v,c[2]*v];
  const mix=(a,b,v)=>[interpolate(a[0],b[0],v),interpolate(a[1],b[1],v),interpolate(a[2],b[2],v)];
  const stone=['21353c','2f484f','425963','566b6e','728078','909d83'].map(pigment);
  const moss=['304f42','446444','58794a','70904d','8da75b'].map(pigment);
  const pos=[],tints=[],uvs=[],bins=new Map(),cell=3.2;
  function emit(a,b,c,ca,cb,cc,top=false) {
    const off=pos.length;
    pos.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
    tints.push(...ca,...cb,...cc);
    for(const p of [a,b,c])uvs.push((p.x+.46*p.y)/7.2,(p.z-.79*p.y)/7.2);
    if(!top)return;
    const u0=floor(Math.min(a.x,b.x,c.x)/cell),u1=floor(Math.max(a.x,b.x,c.x)/cell);
    const v0=floor(Math.min(a.z,b.z,c.z)/cell),v1=floor(Math.max(a.z,b.z,c.z)/cell);
    for(let u=u0;u<=u1;u++)for(let v=v0;v<=v1;v++){
      const key=u+v*2048;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(off);
    }
  }
  function panel(a,b,c,d,l,h,k=1) {
    const low=shade(l,k),high=shade(h,k);
    emit(a,b,c,low,high,high);emit(a,c,d,low,high,low);
  }
  // Trim identical/collinear steps only. Adjacent triangles bisect the same
  // shared edge by length, preserving the closure even around very tight bays.
  const limit=mobile?2.38:1.93;
  const len=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
  const mid=(a,b)=>({x:(a.x+b.x)*.5,z:(a.z+b.z)*.5});
  const key=p=>Math.round(p.x*1e5)+Math.round(p.z*1e5)*4e7;
  const inlay=(x,z)=>3.14+.083*sin(.41*x+.23*z)+.055*cos(.69*z-.14*x)+.042*sin(1.74*x-.9*z);
  const lee=(x,z)=>.49+.21*sin(.44*x+.37*z)+.19*cos(.57*x-.83*z)+.095*sin(1.67*z+.91*x);
  const band=(x,z)=>.94+.36*sin(x*1.15+z*.51)+.16*cos(x*.45-z*1.48);
  const sampleSpot=(ps,p,cache)=>{
    const id=key(p);let v=cache.get(id);if(v)return v;
    const x=p.x,z=p.z,d=cityEdgeDistance187(p,ps),rugged=lee(x,z);
    const t=sat(d/(.79+.74*rugged));
    const y=interpolate(band(x,z),inlay(x,z),1-(1-t)**1.77);
    const tint=mix(stone[2],stone[4],sat(t*1.16+rugged*.32));
    let color=mix(tint,mix(moss[1],moss[3],sat(rugged)),sat((t-.45)*2.06));
    color=shade(color,.84+.18*sat(d/3)+.09*sin(x*.84-z*.62));
    v={x,y,z,color};cache.set(id,v);return v;
  };
  function split(a,b,c,ps,cache) {
    const A=len(a,b),B=len(b,c),C=len(c,a),major=Math.max(A,B,C);
    if(major>limit*limit) {
      if(major===B)[a,b,c]=[b,c,a];else if(major===C)[a,b,c]=[c,a,b];
      const m=mid(a,b);split(a,m,c,ps,cache);split(m,b,c,ps,cache);return;
    }
    const ar=Math.abs((b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x))*.5;
    if(ar<1e-10)return;
    report.coveredArea+=ar;
    const p=sampleSpot(ps,a,cache),q=sampleSpot(ps,b,cache),r=sampleSpot(ps,c,cache);
    const light=range(.91,1.07);
    emit(p,r,q,shade(p.color,light),shade(r.color,light),shade(q.color,light),true);
  }
  function foot(a,b,ps,cache){
    if(len(a,b)>limit*limit){const m=mid(a,b);foot(a,m,ps,cache);foot(m,b,ps,cache);return;}
    const p=sampleSpot(ps,a,cache),q=sampleSpot(ps,b,cache);
    const l={x:a.x,z:a.z,y:-.16},r={x:b.x,z:b.z,y:-.16};
    const u={x:a.x,z:a.z,y:p.y*.54},v={x:b.x,z:b.z,y:q.y*.54};
    const k=range(.8,1.07);
    panel(l,u,v,r,stone[0],stone[1],k);panel(u,p,q,v,stone[1],stone[2],k);
  }
  // Angular masses follow a smoothed tangent but all their vertices are tested
  // against the unmodified wall polygon. The five rings form a battered face,
  // a dark bedding plane and an irregular, moss-covered upper shelf.
  function boulder(ps,x,z,ux,uz,w,d,h,scale,small) {
    const sides=small?5:(mobile?6:7),roll=range(-.34,.34),rake=range(-.14,.14);
    const params=Array.from({length:sides},(_,i)=>{
      const a=(i+range(-.14,.14))*tau/sides+roll;
      return [cos(a)*w*range(.83,1.03),sin(a)*d*range(.86,1.04),range(-.12,.12)];
    });
    const qs=small?[[.82,-.12],[1,.38],[.7,.88],[.47,1]]:
      [[.87,-.09],[1,.28],[.9,.66],[.81,.81],[.6,.966],[.43,1]];
    const layers=qs.map(([r,f],j)=>params.map(([s,t,chip])=>{
      const u=s*r+rake*f*w,v=t*r+d*f*.11;
      let px=x+u*ux-v*uz,pz=z+u*uz+v*ux;
      if(!Arena160.inside({x:px,z:pz},ps)){
        // Retain a small visual bevel only where the true edge is within 12 cm.
        let lo=0,hi=1;
        for(let k=0;k<6;k++){
          const frac=(lo+hi)*.5;
          if(Arena160.inside({x:interpolate(x,px,frac),z:interpolate(z,pz,frac)},ps))lo=frac;else hi=frac;
        }
        const trim=Math.min(1,lo+.09/Math.max(.12,hypot(u,v)));
        px=interpolate(x,px,trim);pz=interpolate(z,pz,trim);
      }
      return {x:px,z:pz,y:h*(f+chip*(j===0?.12:j===qs.length-1?.22:.55)+range(-.022,.022))};
    }));
    const green=rnd()<.74,top=green?mix(moss[2],moss[4],rnd()):stone[4];
    const ramp=small?[stone[0],stone[2],stone[4],top]:
      [stone[0],stone[1],stone[2],stone[3],green?moss[1]:stone[4],top];
    for(let i=0;i<sides;i++) {
      const j=(i+1)%sides,k=scale*range(.82,1.12);
      for(let q=0;q<layers.length-1;q++) {
        const p=layers[q],t=layers[q+1];
        panel(p[i],t[i],t[j],p[j],ramp[q],ramp[q+1],k*(q===2?.9:1));
      }
      const tip={x:x+rake*ux*w*.55,z:z+rake*uz*w*.55,y:h*1.037};
      const rim=layers[layers.length-1];
      emit(rim[i],tip,rim[j],shade(top,k),shade(top,1.13*k),shade(top,k),true);
    }
    report.rocks++;
  }
  for(const w of targets) {
    const ps=forestClean185(w.points.map(({x,z})=>({x,z})));
    if(ps.length<3)continue;
    const cache=new Map(),tris=THREE.ShapeUtils.triangulateShape(ps.map(p=>new THREE.Vector2(p.x,p.z)),[]);
    const ar=forestArea185(ps),before=report.coveredArea;
    for(const [i,j,k] of tris)split(ps[i],ps[j],ps[k],ps,cache);
    if(Math.abs(report.coveredArea-before-ar)>.005)throw Error('Crag footprint mismatch: '+w.id);
    report.sourceArea+=ar;report.walls++;
    const distances=[0];
    for(let i=0;i<ps.length;i++){
      const a=ps[i],b=ps[(i+1)%ps.length];foot(a,b,ps,cache);
      distances.push(distances[i]+Math.sqrt(len(a,b)));
    }
    const length=distances[ps.length];
    function on(d){
      d=(d+length)%length;
      let lo=0,hi=ps.length;while(hi-lo>1){const k=(lo+hi)>>1;if(distances[k]<=d)lo=k;else hi=k;}
      const a=ps[lo],b=ps[hi%ps.length],t=(d-distances[lo])/(distances[hi]-distances[lo]||1);
      return {x:interpolate(a.x,b.x,t),z:interpolate(a.z,b.z,t)};
    }
    // Rock groups vary in length and elevation. Alternating taller buttresses and
    // low fractured wedges preserve the curving, inset silhouette from above.
    for(let d=.45;d<length-.3;){
      const half=range(1.03,2.01),a=on(d-half),b=on(d+half),p=on(d);
      const len=hypot(b.x-a.x,b.z-a.z)||1,ux=(b.x-a.x)/len,uz=(b.z-a.z)/len;
      d+=half*range(1.27,mobile?2.21:1.92);
      const width=range(.73,1.27);
      const center=[.71,.49,.27,1.12].map(k=>({x:p.x-uz*width*k,z:p.z+ux*width*k})).find(q=>Arena160.inside(q,ps));
      if(!center || marks.some(q=>hypot(q.x-center.x,q.z-center.z)<3))continue;
      const x=center.x,z=center.z;
      const h=range(2.48,3.52)+sin(x*.31+z*.19)*.2;
      boulder(ps,x,z,ux,uz,half*1.13,width,h,range(.85,1.1),false);
      if(!mobile&&rnd()<.34){
        const q=on(d-.7);
        const r={x:q.x-uz*.24,z:q.z+ux*.24};
        if(Arena160.inside(r,ps))boulder(ps,r.x,r.z,ux,uz,range(.54,.98),range(.42,.74),range(1.45,2.28),.86,true);
      }
    }
  }
  if(!pos.length)return;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  g.computeVertexNormals();g.computeBoundingSphere();
  const vertices=g.attributes.position.array;
  // Query the finished facets, including the tops of embedded boulders, so the
  // companion tree layer is grounded even where a roof slopes down to a ledge.
  function heightAt(x,z){
    let high=-Infinity;
    for(const i of bins.get(floor(x/cell)+floor(z/cell)*2048)||[]){
      const ax=vertices[i],az=vertices[i+2],bx=vertices[i+3],bz=vertices[i+5],cx=vertices[i+6],cz=vertices[i+8];
      const det=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(det)<1e-9)continue;
      const a=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/det,b=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/det;
      if(a<-.00001||b<-.00001||a+b>1.00001)continue;
      high=Math.max(high,a*vertices[i+1]+b*vertices[i+4]+(1-a-b)*vertices[i+7]);
    }
    return Number.isFinite(high)?high:null;
  }
  // A small seamless lichen texture breaks up the largest facets. Vertex tone
  // remains responsible for geology and ambient colour, including on mobile.
  const tile=document.createElement('canvas');tile.width=tile.height=256;
  const ctx=tile.getContext('2d'),img=ctx.createImageData(256,256);
  const table=Float32Array.from({length:256*256},()=>rnd());
  function layer(x,z,n){
    x*=n/256;z*=n/256;
    const i=floor(x),j=floor(z),s=x-i,t=z-j;
    const a=(u,v)=>table[((v+n)%n)*256+((u+n)%n)];
    return interpolate(interpolate(a(i,j),a(i+1,j),s),interpolate(a(i,j+1),a(i+1,j+1),s),t);
  }
  for(let z=0,i=0;z<256;z++)for(let x=0;x<256;x++,i+=4){
    const v=layer(x,z,6)*.42+layer(x,z,18)*.26+layer(x,z,48)*.19+rnd()*.13;
    const vein=Math.abs(layer(x,z,9)-.48)<.025;
    const c=176+v*105-(vein?17:0);
    img.data[i]=c;img.data[i+1]=c+3;img.data[i+2]=c-2;img.data[i+3]=255;
  }
  ctx.putImageData(img,0,0);
  const texture=arenaTexture161(tile);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  const mat=arenaLit162({map:texture,vertexColors:true,side:THREE.DoubleSide});
  const mass=new THREE.Mesh(g,mat);
  mass.name='Arena / crags216 mossy slate and broken ledges';
  mass.castShadow=true;mass.receiveShadow=true;mass.userData.arkOwned=true;
  mass.userData.providesConcealment=false;root.add(mass);
  if(typeof performanceBatchMesh167==='function')performanceBatchMesh167(mass);
  report.triangles=pos.length/9;report.drawCalls++;
  // Preserve selected architectural fragments by copying just their ranges.
  // The untouched white tile buffers remain available for canopy sampling.
  function preserve(name,spans,label){
    const source=root.getObjectByName(name);if(!source?.geometry?.index||!spans.length)return;
    const original=source.geometry,old=original.index.array,ids=[],remap=new Map(),order=[];
    for(const q of spans){
      const end=q.vertexStart+q.vertexCount;
      const stop=q.indexCount!=null?q.indexStart+q.indexCount:old.length;
      for(let i=q.indexStart||0;i<stop;i+=3){
        if(old[i]<q.vertexStart||old[i]>=end||old[i+1]<q.vertexStart||old[i+1]>=end||old[i+2]<q.vertexStart||old[i+2]>=end)continue;
        for(let j=i;j<i+3;j++){
          const id=old[j];if(!remap.has(id)){remap.set(id,order.length);order.push(id);}
          ids.push(remap.get(id));
        }
      }
    }
    if(!ids.length)return;
    const keep=new THREE.BufferGeometry();
    for(const [attr,s] of Object.entries(original.attributes)){
      const a=new Float32Array(order.length*s.itemSize);
      for(let i=0;i<order.length;i++)for(let j=0;j<s.itemSize;j++)a[i*s.itemSize+j]=s.array[order[i]*s.itemSize+j];
      keep.setAttribute(attr,new THREE.BufferAttribute(a,s.itemSize));
    }
    keep.setIndex(ids);keep.computeBoundingSphere();
    const mesh=new THREE.Mesh(keep,source.material);
    mesh.name='Cloudcourt216 / '+label;mesh.userData.arkOwned=true;mesh.userData.providesConcealment=false;
    mesh.castShadow=false;mesh.receiveShadow=source.receiveShadow;root.add(mesh);
    report.drawCalls++;report.triangles+=ids.length/3;
  }
  const piers=(city.ornaments||[]).filter(o=>o.role==='focal-carved-pier' ||
    o.role==='medium-carved-pier'&&parseInt(o.wallId.slice(-3),10)%3===0);
  preserve(summit,piers,'surviving carved pillars');
  preserve(carvings,marks,'solar and lunar gate reliefs');
  report.piers=piers.length;report.monuments=marks.length;
  for(const name of [summit,carvings,'Church186 / original church modules',
      'Church186 / sealed native stone terraces','Sanctuary / tapered wall foot']){
    const obj=root.getObjectByName(name);
    if(obj){obj.visible=false;obj.castShadow=false;report.hidden.push(name);}
  }
  Object.defineProperty(report,'heightAt',{value:heightAt,enumerable:false});
  root.userData.crags216=report;
  return report;
}
