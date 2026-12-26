function theresisEligible233(u,me,i,contact){
  if(!u?.alive||u.visible===false||u.id===me.id||u.chess23||u.kind==='chess167'||
     u.kind==='chess'||u.kind==='tower'||u.kind==='base'||u.kind==='building'||
     (i===1&&u.kind==='theresisClone'))return false;
  if(u.team===me.team)return contact&&i===1&&u.kind==='hero';
  return !u.schwarz149m?.untargetable&&!(u.equipment160?.stasis>0)&&
    !(u.jian193?.rInvulnerableUntil>LAN.snapshot.time);
}
// The actual cursor is still the convergence point for the shades. The main
// projectile travels its full range, independently of how far the thumb moved.
function theresisEnd233(t,range){
  const dx=t.x-charX,dz=t.z-charZ,d=Math.hypot(dx,dz);
  return d<.001?t:{x:charX+range*dx/d,z:charZ+range*dz/d};
}
function theresisMarks233(i,t,sk){
  const me=LAN.me,rows=[];
  if(!me||sk.shape!=='line'||i>1)return rows;
  const dx=t.x-charX,dz=t.z-charZ,len2=dx*dx+dz*dz;
  if(len2<1e-6)return rows;
  let first=null,nearest=Infinity;
  for(const u of LAN.snapshot?.units||[]){
    if(!theresisEligible233(u,me,i,true))continue;
    const x=u.x-charX,z=u.z-charZ;
    const k=Math.max(0,Math.min(1,(x*dx+z*dz)/len2));
    if(Math.hypot(x-k*dx,z-k*dz)>sk.width/2+(u.bodySize||u.r172||.75))continue;
    if(i===0)rows.push(u);
    else if(k<nearest){nearest=k;first=u;}
  }
  // An ally can intercept the orb. Do not mark an enemy behind that ally.
  if(first&&first.team!==me.team)rows.push(first);
  return rows;
}
