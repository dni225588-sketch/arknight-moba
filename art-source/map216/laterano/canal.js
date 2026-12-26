// A flush landing over the middle causeway. All decoration is walkable.
// The two real river polygons, their passability and their shore paths are unchanged.
function lateranoCanal216(c,map){
  const mid=map.lanes.find(l=>l.id==='mid').points;
  const p=mid.reduce((a,b)=>Math.hypot(a.x,a.z)<Math.hypot(b.x,b.z)?a:b),i=mid.indexOf(p);
  const before=mid[i-1],after=mid[i+1],a=Math.atan2(after.z-before.z,after.x-before.x);
  c.save();c.translate(p.x,p.z);c.rotate(a);
  const ink='#395561',gilt='#deba73',stone='#dbd0b4',jade='#347c81',tau=Math.PI*2;
  for(let j=0;j<2;j++){
    c.save();c.rotate(Math.PI*j);
    for(const s of [-1,1]){
      c.save();c.scale(1,s);
      mapArt001Stone(c,[[0,5.15],[15.3,5.15],[15.3,6.86],[11,6.86],[7.45,10.45],[0,10.45]],ink,gilt,.27);
      mapArt001Stone(c,[[0,5.5],[14.95,5.5],[14.95,6.41],[10.6,6.41],[7.1,9.91],[0,9.91]],stone,'#f7eac8',.15);
      mapArt001Stone(c,[[5,5.6],[10.95,5.6],[6.92,9.5],[5,9.5]],jade,gilt,.19);
      c.restore();
    }
    for(const [x,w,color] of [[11.96,.27,ink],[12.3,.13,gilt],[14.35,.69,ink],[14.53,.25,gilt]]){
      c.fillStyle=color;c.fillRect(x,-6.55,w,13.1);
    }
    for(let t=-2;t<=2;t++)mapArt001Stone(c,[[12.45,t*2.45],[13.38,t*2.45-.81],[14.31,t*2.45],[13.38,t*2.45+.81]],t%2?jade:ink,gilt,.15);
    c.restore();
  }
  for(const [r,w,color] of [[10.4,1.13,ink],[10.4,.67,stone],[9.88,.32,gilt],[9.2,.93,jade],[9.39,.17,gilt]]){
    c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  for(let j=0;j<24;j++){
    c.rotate(tau/24);
    mapArt001Stone(c,[[8.88,0],[9.85,-.4],[j%3?10.69:11.78,0],[9.85,.4]],j%3?stone:ink,gilt,.14);
  }
  c.restore();
}
