// MAP-216 · Native tile ranges supply a conservative planting mask. Every root
// is then projected onto its actual rock, with separate sites for the floating rim.
function canopy216(root) {
  if (!root || root.userData.canopy216) return;
  const city = root.userData.jungle188;
  const roof = root.getObjectByName('City188 / white jungle coping and carved height nodes');
  if (!city?.nativeTiles?.length || !roof?.geometry?.index) return;
  const position = roof.geometry.attributes.position, index = roof.geometry.index;
  const walls = new Map((MAP.walls23 || []).map(w => [w.id,w]));
  const rows = new Map(), step = .56, tau = 2*Math.PI, {sin, cos, hypot} = Math;
  const mobile = typeof mobileDevice149o === 'function' && mobileDevice149o();
  let seed = 125996;
  const rnd = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296;
  const range=(a,b)=>a+rnd()*(b-a);
  const report = { trees:0, pine:0, grove:0, shrubs:0, flowering:0, amber:0,
    sampledRoof:0, crownPlan:0, walls:0, drawCalls:0, triangles:0, collisionChanged:false, grantsConcealment:false };
  const exclusions = [...(city.ornaments||[]),...(root.userData.city187Surfaces?.placements||[])]
    .map(p=>p.projection).filter(ps=>ps?.length>=3).map(ps=>({
      x0:Math.min(...ps.map(p=>p.x)),z0:Math.min(...ps.map(p=>p.z)),
      x1:Math.max(...ps.map(p=>p.x)),z1:Math.max(...ps.map(p=>p.z))
    }));
  for (const row of city.walls || []) {
    const w=walls.get(row.id), b=row.bounds;
    if (!w || !b || !['objective','jungle'].includes(w.layout185?.kind) ||
        w.collision===false || w.blocking28===false || w.sanctuarySeal183) continue;
    const nx=Math.ceil((b.x1-b.x0)/step)+3,nz=Math.ceil((b.z1-b.z0)/step)+3;
    const omit=exclusions.filter(p=>p.x1>b.x0-3&&p.x0<b.x1+3&&p.z1>b.z0-3&&p.z0<b.z1+3);
    for (const p of row.originalPads||[]) omit.push({x0:p.x-p.rx,x1:p.x+p.rx,z0:p.z-p.rz,z1:p.z+p.rz});
    rows.set(row.id,{w,nx,nz,x0:b.x0-step+range(.1,.4),z0:b.z0-step+range(.1,.4),
      heights:new Float32Array(nx*nz),omit,base:row.height});
  }
  // Rasterize only native tile ranges, before streaming culling starts. The mesh
  // also contains piers and seats; sampling its bounding box would float trees.
  for (const tile of city.nativeTiles) {
    const row=rows.get(tile.wallId); if(!row)continue;
    const {x0,z0,nx,nz,heights}=row;
    const end=tile.indexStart+tile.indexCount;
    for(let k=tile.indexStart;k<end;k+=3) {
      const i=index.getX(k),j=index.getX(k+1),l=index.getX(k+2);
      const ax=(position.getX(i)-x0)/step,az=(position.getZ(i)-z0)/step;
      const bx=(position.getX(j)-x0)/step,bz=(position.getZ(j)-z0)/step;
      const cx=(position.getX(l)-x0)/step,cz=(position.getZ(l)-z0)/step;
      const det=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz); if(Math.abs(det)<1e-8)continue;
      const left=Math.max(1,Math.ceil(Math.min(ax,bx,cx))),right=Math.min(nx-2,Math.floor(Math.max(ax,bx,cx)));
      const top=Math.max(1,Math.ceil(Math.min(az,bz,cz))),bottom=Math.min(nz-2,Math.floor(Math.max(az,bz,cz)));
      for(let v=top;v<=bottom;v++)for(let u=left;u<=right;u++){
        const a=((bz-cz)*(u-cx)+(cx-bx)*(v-cz))/det;
        const b=((cz-az)*(u-cx)+(ax-cx)*(v-cz))/det;
        if(a<-.00001 || b<-.00001 || a+b>1.00001)continue;
        const y=a*position.getY(i)+b*position.getY(j)+(1-a-b)*position.getY(l);
        if(y>row.base && y<row.base+.2)heights[u+v*nx]=Math.max(heights[u+v*nx],y);
      }
    }
  }
  const positions=[],colors=[],faces=[];
  function palette(str){return str.split(' ').map(hex=>arenaColor161('#'+hex));}
  const greens=[
    palette('1c4743 205749 2d7054 418357 60a55d 91b568'),
    palette('153b40 1a4a4c 23605a 2a7464 4c926e 80ae74'),
    palette('20473d 215b47 34744e 50864d 7ba356 a5bc66'),
    palette('143c3e 20564d 286f5f 36856a 61a06f 87ba89')
  ];
  const amber=palette('664e2c a75d21 d78327 f4a634 ffd369 ffe18c');
  const cherry=palette('7c4852 ce5564 eb7b8f ff9fa5 ffc6c6 ffd2cb');
  const bark=palette('382f2b 523d2c 79553a 936e49'), foot=palette('344b38 45643f 63824a 82a157 91ad66 9cb477');
  function pt(x,y,z,col,v=1){
    const i=positions.length/3;positions.push(x,y,z);colors.push(col[0]*v,col[1]*v,col[2]*v);return i;
  }
  function connect(a,b) {
    for(let i=0;i<a.length;i++){const j=(i+1)%a.length;faces.push(a[i],b[i],a[j],a[j],b[i],b[j]);}
  }
  function close(r,p,top=true) {
    for(let i=0;i<r.length;i++){const j=(i+1)%r.length;faces.push(r[top?i:j],p,r[top?j:i]);}
  }
  function branch(x,y,z,x1,y1,z1,r0,r1,n=5){
    const a=[],b=[],spin=rnd()*tau;
    for(let i=0;i<n;i++){
      const u=spin+tau*i/n,v=.87+.13*sin(u);
      a.push(pt(x+cos(u)*r0,y,z+sin(u)*r0,bark[1],v));
      b.push(pt(x1+cos(u)*r1,y1,z1+sin(u)*r1,bark[2],v));
    }
    connect(a,b);
  }
  // Rounded, faceted leaf fans have a cool underside and individual sunlit tips.
  function fan(x,y,z,r,h,pa,light,n=6,bright=false){
    const low=[],high=[],spin=rnd()*tau,tilt=range(-.09,.09),d=range(.82,1);
    for(let i=0;i<n;i++){
      const u=spin+(i+range(-.12,.12))*tau/n;
      const dx=cos(u)*r*range(.88,1),dz=sin(u)*r*d*range(.86,1),t=light*range(.87,1.1);
      low.push(pt(x+dx,y+h*(range(-.18,.13)+tilt*cos(u)),z+dz,pa[bright?2:1],t));
      high.push(pt(x+dx*.71,y+h*range(.4,.71),z+dz*.72,pa[bright?4:3],t));
    }
    connect(low,high);
    close(low,pt(x,y-.64*h,z,pa[0],light),false);
    close(high,pt(x+cos(spin)*r*.18,y+h*.91,z+sin(spin)*r*.15,pa[bright?5:4],light));
  }
  function bush(x,y,z,r,pa,light){
    const a=rnd()*tau;
    fan(x,y+.19*r,z,r*.94,r*.7,pa,light,7);
    for(let i=0;i<(mobile?2:3);i++){
      const b=a+tau*i/3;
      fan(x+cos(b)*r*.47,y+r*range(.31,.52),z+sin(b)*r*.47,r*.5,r*.43,pa,light,5,i===1);
    }
    report.shrubs++;
  }
  function broadleaf(x,y,z,r,h,pa,light){
    const spin=rnd()*tau,dx=cos(spin)*r*.105,dz=sin(spin)*r*.105;
    branch(x,y-.1,z,x+dx,y+h*.39,z+dz,r*.145,r*.094);
    branch(x+dx,y+h*.39,z+dz,x-dx,y+h*.79,z-dz,r*.10,r*.045);
    const n=mobile?5:6;
    for(let i=0;i<n;i++){
      const u=spin+i*2.39996,d=r*range(.43,.49),tx=x+cos(u)*d,tz=z+sin(u)*d,ty=y+h*(.48+.045*i);
      if(i<3)branch(x+dx,y+h*(.26+i*.06),z+dz,tx,ty,tz,r*.069,r*.025,4);
      fan(tx,ty,tz,r*range(.48,.55),h*range(.147,.205),pa,light*(.79+i*.047),mobile?5:6,i===4);
    }
    fan(x-dx,y+h*.82,z-dz,r*.65,h*.215,pa,light,7,true);
    if(!mobile)for(let i=0;i<3;i++){
      const b=spin+i*tau/3+.2;
      fan(x+cos(b)*r*.56,y+h*range(.69,.79),z+sin(b)*r*.56,r*.31,h*.123,pa,light,5,i===1);
    }
    report.grove++;
  }
  function cypress(x,y,z,r,h,pa,light){
    const a=rnd()*tau;
    branch(x,y-.12,z,x+.08*r,y+.64*h,z,r*.14,r*.046);
    const count=mobile?3:5;
    for(let j=0;j<count;j++){
      const t=j/(count-1),d=r*(1-.57*t),base=y+h*(.185+.533*t);
      const n=mobile?10:16-2*Math.floor(j/2),low=[],mid=[],height=h*(.39-.10*t);
      for(let k=0;k<n;k++){
        const u=a+.974*j+(k+range(-.09,.09))*tau/n,tip=k%2===0;
        const rad=d*(tip?range(.91,1):range(.66,.76));
        const dx=cos(u)*rad,dz=sin(u)*rad,v=light*(.69+.37*t)*range(.9,1.09);
        low.push(pt(x+dx,base+height*(tip?range(-.08,.1):.15),z+dz,pa[tip?2:1],v));
        mid.push(pt(x+dx*.58,base+height*range(.4,.58),z+dz*.58,pa[tip?3:2],v));
      }
      close(low,pt(x,base-.035*h,z,pa[0],light),false);connect(low,mid);
      close(mid,pt(x+.055*r,base+height,z-.045*r,pa[j===count-1?4:3],light));
    }
    report.pine++;
  }
  for(const row of rows.values()){
    const {w,nx,nz,x0,z0,heights,omit}=row;
    const samples=[],covered=new Uint8Array(heights.length),placed=[];
    let area=0,count=0;
    const biome=rnd(), preferred=biome<.085?cherry:biome<.225?amber:greens[Math.floor(rnd()*greens.length)];
    for(let v=1;v<nz-1;v++)for(let u=1;u<nx-1;u++){
      const id=u+v*nx,y=heights[id];if(!y) continue;
      area++;
      const x=x0+u*step,z=z0+v*step;
      if(!heights[id-1]&&!heights[id+1] || !heights[id-nx]&&!heights[id+nx])continue;
      let r=3.16;
      for(const p of omit) {
        r=Math.min(r,hypot(Math.max(0,p.x0-x,x-p.x1),Math.max(0,p.z0-z,z-p.z1))-.13);
        if(r<.78)break;
      }
      if(r<.78)continue;
      // Canopies may drape over the bevel, never over the navigable path.
      r=Math.min(r,cityEdgeDistance187({x,z},w.points)+.10);
      if(r<.78)continue;
      const score=Math.min(2.82,r)+rnd()*.72+.27*cos(x*.55+z*.68);
      const rockY=root.userData.crags216?.heightAt?.(x,z);
      samples.push({x,y:(Number.isFinite(rockY)?rockY:y)-.14,z,u,v,r,score});
    }
    samples.sort((a,b)=>b.score-a.score);
    const target=(w.layout185.kind==='objective'?.54:range(.72,.84))*area;
    for(const p of samples) {
      if(count>=target)break;
      let r=Math.min(p.r,range(2.4,3.14));
      for(const q of placed){
        r=Math.min(r,hypot(p.x-q.x,p.z-q.z)/.782-q.r);
        if(r<.81)break;
      }
      if(r<.81)continue;
      const bushOnly=r<1.45 || rnd()<.105;
      const light=range(.73,1.02);
      let pa=rnd()<.53?preferred:greens[Math.floor(rnd()*greens.length)];
      if(pa!==cherry && pa!==amber && rnd()<.087)pa=rnd()<.29?cherry:amber;
      if(pa===cherry)report.flowering++;
      if(pa===amber)report.amber++;
      if(bushOnly)bush(p.x,p.y-.045,p.z,r*1.04,pa,light);
      else {
        report.trees++;
        const isPine=pa!==amber&&pa!==cherry&&rnd()<.77;
        const h=Math.min(isPine?5.9:5.15,r*range(isPine?1.83:1.45,isPine?2.34:1.94));
        fan(p.x,p.y+.015,p.z,r*.68,.28,foot,.48,8);
        if(isPine)cypress(p.x,p.y,p.z,r,h,pa,light);
        else broadleaf(p.x,p.y,p.z,r,h,pa,light*(pa===amber||pa===cherry?1.36:1.02));
      }
      placed.push({x:p.x,z:p.z,r});
      const radius=r*(bushOnly?.846:.862)/step, limit=Math.ceil(radius);
      for(let a=-limit;a<=limit;a++)for(let b=-limit;b<=limit;b++){
        if(a*a+b*b>radius*radius||p.u+a<0||p.u+a>=nx||p.v+b<0||p.v+b>=nz)continue;
        const i=(p.v+b)*nx+p.u+a;
        if(!covered[i]&&heights[i]){covered[i]=1;count++;}
      }
    }
    report.sampledRoof+=area;report.crownPlan+=count;
    if(placed.length)report.walls++;
  }
  // Evergreen runs, occasional flowering groups and sheltered dwarf junipers.
  const rimSites=root.userData.rimSites216||[];
  report.rimSites=rimSites.length;report.rimTrees=0;
  const cinnabar=palette('742b31 9e3b26 c43d1e ec5319 ff8530 ffad48');
  const pickGreen=()=>greens[Math.floor(rnd()*greens.length)];
  let lastAccent=null;
  for(const site of rimSites){
    const {x,y,z}=site;
    if(!Number.isFinite(x+y+z+site.r))continue;
    const phase=sin(x*.14+z*.173)+.36*cos(x*.36-z*.26);
    const r=Math.max(1.08,Math.min(3.02,site.r*range(.93,1.19)));
    const light=range(.77,1.16),shade=pickGreen(),v=rnd();
    const inBase=x*z>0&&Math.abs(x+z)>217;
    const accent=(!lastAccent||hypot(x-lastAccent.x,z-lastAccent.z)>4.6) && v<(phase>.15?.244:.126);
    if(accent){
      let pa=rnd()<.37?cherry:rnd()<.52?amber:cinnabar;
      const k=Math.min(3.10,r*1.10);
      broadleaf(x,y-.18,z,k,Math.min(7.15,k*range(1.67,2.46)),pa,light*1.28);
      if(pa===cherry)report.flowering++;else report.amber++;
      report.trees++;report.rimTrees++;lastAccent=site;
    }else if(v>.80 && phase<.45){
      bush(x,y-.08,z,r*.91,shade,light*.79);
    }else {
      const h=Math.min(8.1,r*range(1.84,3.12))*(inBase?.73:1);
      cypress(x,y-.25,z,r,h,shade,light);
      report.trees++;report.rimTrees++;
    }
    if(!mobile && phase>-.5 && rnd()<.42){
      const a=rnd()*tau,d=r*.57;
      fan(x+cos(a)*d,y+r*.09,z+sin(a)*d,r*.66,r*.49,pickGreen(),.76,7);
      report.shrubs++;
    }
  }
  // Small alpine plants are rooted in the finished crag, away from walkable ground.
  // Their geometry shares the canopy batch, including its cell-based culling.
  let blossoms=0;
  const herb=palette('274b36 4e7c3b 75ab45 b4c85b c5d65e fae476 fff4be eca066');
  for(const row of rows.values()){
    const {w,x0,z0,nx,nz}=row;
    for(let i=0;i<Math.min(140,nx*nz*.083);i++){
      const x=x0+rnd()*nx*step,z=z0+rnd()*nz*step;
      if(!Arena160.inside({x,z},w.points))continue;
      const d=cityEdgeDistance187({x,z},w.points);
      if(d<.49||d>2.65||sin(x*.49+z*.66)<-.28)continue;
      const y=root.userData.crags216?.heightAt?.(x,z);if(!Number.isFinite(y)||y<1.85)continue;
      const L=range(.29,.65),bud=rnd()<.33;
      for(let k=0;k<(mobile?5:8);k++){
        const a=k*2.4+sin(x+z),r=L*range(.47,1.03),h=L*range(.34,1.04);
        const vx=cos(a),vz=sin(a),w=L*.16;
        const left=pt(x-w*vz,y-.07,z+w*vx,herb[0]),right=pt(x+w*vz,y-.1,z-w*vx,herb[1]);
        const centre=pt(x+r*vx*.57,y+h*.83,z+r*vz*.57,herb[k%2?2:1]);
        const tip=pt(x+r*vx,y+h,z+r*vz,herb[3+k%2]);
        faces.push(left,centre,tip,tip,centre,right);
      }
      if(bud){
        const top=pt(x,y+L*.98,z,herb[5]);
        for(let k=0;k<5;k++){
          const a=k*tau/5,rad=L*.32;
          const b=pt(x+rad*cos(a-.46),y+L,z+rad*sin(a-.46),herb[6],1.8);
          const d=pt(x+rad*cos(a+.46),y+L*1.06,z+rad*sin(a+.46),herb[k%3===0?5:6],1.7);
          faces.push(top,b,d);
        }
        blossoms++;
      }
    }
  }
  report.blossoms=blossoms;
  if(!faces.length)return;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(faces);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  // Mottled foliage uses one small repeating atlas. Warped UVs wrap the leaf fans
  // in all viewing directions without a new material per species.
  const leaves=document.createElement('canvas');leaves.width=leaves.height=256;
  const paint=leaves.getContext('2d');
  paint.fillStyle='#cacaca';paint.fillRect(0,0,256,256);
  for(let i=0;i<2300;i++){
    const x=rnd()*256,z=rnd()*256,h=rnd()*tau,l=1.6+4.9*rnd();
    paint.save();paint.translate(x,z);paint.rotate(h);const v=Math.floor(117+rnd()*139);
    paint.fillStyle='rgba('+v+','+v+','+v+',.78)';
    paint.beginPath();paint.moveTo(-l,0);paint.quadraticCurveTo(-l*.22,l*.98,l,0);
    paint.quadraticCurveTo(l*.36,-l*.71,-l,0);paint.fill();paint.restore();
  }
  const uv=[];for(let i=0;i<positions.length;i+=3)uv.push((positions[i]+positions[i+1]*.38)/6.8,(positions[i+2]-positions[i+1]*.47)/6.8);
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const tile=arenaTexture161(leaves);tile.wrapS=tile.wrapT=THREE.RepeatWrapping;
  const material=arenaLit162({vertexColors:true,map:tile});material.color.setRGB(.86,.90,.89);
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='Arena / canopy216 terrace gardens';mesh.userData.arkOwned=true;
  mesh.userData.providesConcealment=false;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
  // City187 completes after the conventional static batches have already been scanned.
  if(typeof performanceBatchMesh167==='function')performanceBatchMesh167(mesh);
  report.drawCalls=1;report.triangles=faces.length/3;
  report.estimatedOpenRoof=1-report.crownPlan/report.sampledRoof;
  root.userData.canopy216=report;
  return report;
}
