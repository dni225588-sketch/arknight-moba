// FX-237. Fluid silhouettes retain their phase even when the camera moves.
 // Each strand is a pair of cubic strokes with unequal handles and pointed ends.
 const ink237='#200611',blood237='#8e0019',edge237='#ef1229';
 function filament(x,y,X,Y,bend,curl,w,color){
  const dx=X-x,dy=Y-y,s=1/(Math.hypot(dx,dy)||1),nx=-dy*s,ny=dx*s;
  const u=x+dx*.29+nx*bend,v=y+dy*.29+ny*bend;
  const a=X-dx*.22+nx*curl,b=Y-dy*.22+ny*curl;
  c.beginPath();c.moveTo(x,y);
  c.bezierCurveTo(u+nx*w,v+ny*w,a+nx*w*.43,b+ny*w*.43,X,Y);
  c.bezierCurveTo(a-nx*w*.83,b-ny*w*.83,u-nx*w*.31,v-ny*w*.31,x,y);
  c.fillStyle=color;c.fill();
 }
 // In the reference the point of contact ignites briefly. Dark suspended
 // droplets remain after this light has gone. No white orb in flight.
 function flecks(x,y,r,f,n,angle){
  const travel=1-(1-f)**3;
  for(let i=0;i<n;i++){
   const k=i*2.39996+angle,d=travel*(.34+.71*((i*.371+.24)%1)),w=(.028+.016*(i%3))*(1-f*.74)*r;
   const X=x+Math.cos(k)*r*d,Y=y+r*(Math.sin(k)*d*.88+.62*f*f-.27*travel);
   const l=r*(.24+.22*(i%3))*(1-f)**2;
   filament(X-Math.cos(k)*l,Y-Math.sin(k)*l,X,Y,w*1.6,-w,w*1.8,i%3?ink237:blood237);
   dot(X,Y,w,i%2?'#b0001a':'#510219');
   if(i%3===0)dot(X-.25*w,Y-.39*w,w*.45,'#ff423e');
  }
 }
 function fracture(x,y,r,f,count){
  const k=1-(1-f)**4;
  stamp('AVG_blood_07',x,y-r*.13,r*(.9+k),r*(.67+k),-.66,.79-.49*f);
  flecks(x,y,r,f,count,.42);
 }
 function bloodImpact(x,y,h,f){
  const grow=1-(1-f)**5,flare=clamp(1-f*3.35);
  c.save();c.translate(x,y);c.scale(h,h);
  const size=1.68+3.9*grow;
  stamp('AVG_flow_01',0,-.08,size*1.25,size*1.12,-.67,.8);
  stamp('AVG_blood_07',-.18,.09,size*1.25,size*1.05,.4,.95);
  glow(0,0,2.65+flare,'rgba(241,0,23,.86)');
  for(let i=0;i<5;i++){
   const k=i*2.4+.23,d=(.77+grow*1.7)*(1-.12*(i%3));
   const dx=Math.cos(k)*d,dy=Math.sin(k)*d;
   const shift=f*.64;
   filament(dx*shift,dy*shift,dx,dy,.52,-.29,.46*(1-f),i%2?'#440312':'#940015');
   filament(dx*shift,dy*shift,dx*.91,dy*.91,.32,-.24,.22*(1-f),edge237);
  }
  flecks(0,0,3.1,f,10,.2);
  if(flare>0){
   c.globalAlpha*=flare;
   glow(0,0,2.4,'#ff5b50');
   stamp('star_05',0,0,3.1,2.2,-.21,.6);
   filament(-1.8,.17,2.2,-.23,0,0,.105,'#ffe2c0');
  }
  c.restore();
 }
 // Hand offset is measured on the camera projection. The two strands follow
 // the same ballistic arc, including at point blank and when the target turns.
 function stream237(p,q,h,f,kind){
  const dx=q.x-p.x,dy=q.y-p.y,len=Math.max(.01,Math.hypot(dx,dy)),attack=kind==='attack',take=kind==='take';
  const u=clamp(f*(take?2:1)),start=attack?Math.min(1.6*h,len*.39):0;
  const flight=len-start,reach=flight*u,span=Math.min(reach,h*(take?15:attack?8.5:6));
  const head=reach+start,tail=head-span,lo=(reach-span)/flight;
  const height=Math.min(flight*.14,h*(attack?.44:take?1.44:1.07));
  const y=-height*4*u*(1-u),back=-height*4*lo*(1-lo);
  const w=Math.max(.85,h*(attack?.215:take?.55:.15)),k=Math.min(1,span/(h*2));
  const bend=-height*5.33*(u-lo)**2;
  c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(dy,dx));
  if(attack&&f<.43){
   c.save();c.globalAlpha*=clamp(1-f/.43);
   glow(start,0,h*1.36,'#c6021a');
   stamp('AVG_blood_07',start,0,h*2.8,h*2.2,-.9,.82);
   c.restore();
  }
  stamp('trail_05',head-span*.45,(back+y)*.5+bend*.22,span,w*6,Math.atan2(y-back,span),.58);
  for(const side of [-1,1]){
   const s=w*side*k;
   const a=bend*.65+s*(2.9+Math.sin(f*8)),b=bend*.65-s*.48;
   filament(tail,back-s,head,y,a,b,w*(side===1?.71:1.22),ink237);
   filament(tail,back-s,head,y,a-s*.36,b,w*.57,side===1?'#d5091d':'#700017');
   for(let j=1;j<=2;j++){
    const v=lo+(u-lo)*(.21*j+side*.05);
    dot(start+v*flight,-height*4*v*(1-v)+s*(1.8+.5*Math.sin(f*11+j)),w*.26,side>0?ink237:blood237);
   }
  }
  glow(head,y,w*5.9,'#fc081fb0');
  filament(head-span*.74,y+(back-y)*.74,head,y,bend*.34,0,w*.94,'#f31a26');
  filament(head-span*.36,y+(back-y)*.36,head,y,bend*.07,0,w*.32,'#ffb09a');
  c.restore();
 }

 // A narrow irregular band with long tapers. The outside edge stays inside
 // the projected radius. Detail moves independently of the skill's footprint.
 function wash237(r,start,span,w,phase,paint){
  c.beginPath();
  for(let j=0;j<=16;j++){
   const k=start+j*span/16,X=Math.cos(k),Y=Math.sin(k);
   if(!j)c.moveTo(X*r,Y*r);else c.lineTo(X*r,Y*r);
  }
  for(let j=15;j>0;j--){
   const k=start+j*span/16;
   const d=r-w*Math.sin(Math.PI*j/16)*(.72+.16*Math.sin(k*11+phase)+.12*Math.cos(k*23-phase));
   c.lineTo(Math.cos(k)*d,Math.sin(k)*d);
  }
  c.closePath();c.fillStyle=paint;c.fill();
 }
 function boil237(t,phase){
  for(let i=0;i<4;i++){
   const k=phase+i*1.571+.3*Math.sin(i+t),d=.79+.05*Math.cos(t+i*3);
   stamp('AVG_flow_01',Math.cos(k)*d,Math.sin(k)*d,1.49,.86,k+1.5,.43);
   stamp('AVG_blood_07',Math.cos(k)*d,Math.sin(k)*d,.92,.51,k-1.65,.28);
  }
 }
 function spire237(x,y,len,dir,bow,width){
  const dx=len*Math.cos(dir),dy=len*Math.sin(dir);
  filament(x,y,x+dx,y+dy,-bow*.52,bow,width,ink237);
  filament(x,y,x+dx*.88,y+dy*.88,-bow*.59,bow*.85,width*.57,blood237);
  filament(x,y,x+dx*.81,y+dy*.81,-bow*.82,bow*.94,width*.17,'#fb1a30');
 }
 function fog(a,t,f){
  const fade=clamp(t*9)*clamp((1-f)*8),r=a.radius||4.5,h=pxPerWorld(a.tx,a.tz);
  const beat=t*2%1,pulse=(1-beat)**3;
  c.save();floor(a.tx,a.tz,r);c.globalAlpha=fade;
  const g=c.createRadialGradient(0,0,.01,0,0,1);
  g.addColorStop(0,'#b8001718');g.addColorStop(.48,'#a3091e47');
  g.addColorStop(.81,'#6500177b');g.addColorStop(.96,'#74011562');g.addColorStop(1,'#7200190c');
  dot(0,0,1,g);
  c.save();c.clip();
  boil237(t,t*.46);
  c.globalAlpha*=.17+.37*pulse;
  glow(0,0,1.14,'#ff031d');
  wash237(.25+.74*(1-(1-beat)**2),-t,TAU,.09*(1-beat),t,'#ff233c');
  c.restore();
  arc(0,0,.992,0,TAU,.017,'#560019b5');
  for(let i=0;i<3;i++){
   const k=t*.58+TAU*i/3;
   wash237(.997,k,1.55,.089,t*3,'#310312c2');
   wash237(.998,k+.23,1.37,.043,-t*2,'#ff3644');
   wash237(.968,k+.41,.65,.016,t,'#ff8774');
   wash237(.87+.06*Math.cos(t*2+i),-k,.94,.036,t,'#bc0a26');
  }
  c.restore();
  // Project roots onto the ground before lifting tips in screen space.
  for(let i=0;i<12;i++){
   const u=(i*.618+t*(.73+.08*(i%4)))%1,k=2.4*i+t*.34;
   const d=r*(.76+.18*Math.cos(i+t*1.3)),x=a.tx+Math.cos(k)*d,z=a.tz+Math.sin(k)*d;
   const root=worldToScreen(x,.09,z),v=Math.sin(Math.PI*u);
   const s=i%2?1:-1,w=h*(.26+.12*Math.cos(i*1.7)),l=h*(.81+v*(1.35+.67*pulse));
   c.globalAlpha=fade*v;
   if(i%2===0)stamp('AVG_flow_01',root.x,root.y-l*.43,l*.84,l*1.62,k,.51);
   spire237(root.x,root.y,l,-1.54+s*.39,w*s*2,w);
   dot(root.x+s*l*.45,root.y-l*(.72+u*.47),Math.max(.63,h*.079),'#f72732');
  }
 }
 function convertWave(a,t,f){
  const extent=a.radius||12,ratio=1-(1-clamp(f*1.43))**3;
  const fade=clamp((1-f)*1.66)*clamp(t*16);
  c.save();floor(a.x,a.z,extent);c.globalAlpha=.65*fade;
  arc(0,0,.998,0,TAU,.007,'#87011bbb');
  c.scale(Math.max(.01,ratio),Math.max(.01,ratio));
  const g=c.createRadialGradient(0,0,.35,0,0,1);
  g.addColorStop(0,'#54001b00');g.addColorStop(.8,'#76000f91');g.addColorStop(1,'#b8001b00');dot(0,0,1,g);
  c.globalAlpha=fade;
  for(let i=0;i<5;i++){
   const k=i*TAU/5+f*1.17;
   stamp('AVG_flow_01',Math.cos(k+.49)*.83,Math.sin(k+.49)*.83,1.09,.46,k+2.09,.7);
   wash237(.995,k,1.18,.113,k,ink237);
   wash237(.978,k+.05,.94,.069,t*6,'#ac001d');
   wash237(.994,k+.19,.62,.023,t,'#ff433e');
   wash237(.846,k-.21,.65,.032,k,'#501321');
  }
  c.restore();
  const h=pxPerWorld(a.x,a.z),p=worldToScreen(a.x,1.5,a.z);
  c.globalAlpha=fade;
  for(const s of [-1,1])spire237(p.x+s*h*.58,p.y,h*(3.9+1.42*f),-1.57+s*.52,-s*h*2.41,h*.66*(1-f));
 }
 function emerge237(q,h,f,spawn){
  const r=h*(spawn?2.82:1.87),rise=1-(1-f)**4;
  c.save();c.translate(q.x,q.y+.66*h);c.scale(r,r*.39);
  glow(0,0,1.38,'#490012');
  stamp('AVG_blood_07',0,0,2.65,2.18,.41,.9);
  wash237(.5+.45*rise,-f,4.33,.16,f,ink237);
  wash237(.5+.45*rise,.7-f,2.51,.048,f,edge237);
  c.restore();
  for(let i=0;i<5;i++){
   const s=i%2?1:-1,dx=s*(.28+.135*i);
   spire237(q.x+dx*r*.62,q.y+h*.59,r*rise*(1.7-.15*i),-1.57+dx*.66,s*r*.34,r*.13*(1-f));
  }
  flecks(q.x,q.y-h*.22,r*.97,f,7,.34);
 }

 // R remains original. Match the width measured perpendicular to the aim in
 // world space, then project. Axial ink and highlights end at the hit plane.
 function column(a,t,f,h){
  const p=worldToScreen(a.x,3.4,a.z),q=worldToScreen(a.tx,3.4,a.tz);
  const dx=q.x-p.x,dy=q.y-p.y,len=Math.max(.01,Math.hypot(dx,dy)),b=t-.35;
  const X=a.tx-a.x,Z=a.tz-a.z,s=(a.radius||1.2)/(Math.hypot(X,Z)||1);
  const edge=worldToScreen(a.x-Z*s,3.4,a.z+X*s);
  const w=Math.max(1,Math.abs((edge.x-p.x)*dy-(edge.y-p.y)*dx)/len);
  c.translate(p.x,p.y);c.rotate(Math.atan2(dy,dx));
  if(b<0){
   const u=clamp(t/.35);
   c.globalAlpha=.58+.42*u;c.lineCap='butt';
   const field=c.createLinearGradient(0,0,len,0);
   field.addColorStop(0,'#78001702');field.addColorStop(.16,'#58021663');
   field.addColorStop(.79,'#81001c3d');field.addColorStop(1,'#86001504');
   c.fillStyle=field;c.fillRect(0,-w,len,2*w);
   for(const side of [-1,1]){
    line(0,w*side,len,w*side,2.2,'#330217');
    line(0,w*side,len,w*side,1,'#ff615a');
    filament(0,0,len,0,side*w*1.9,-side*w*.43,w*.29,'#d80a25a3');
   }
   const reach=Math.min(len*.85,h*(7-5*u));
   for(let i=0;i<7;i++){
    const k=i*2.4+u*2.1,r=h*(4.7-3.65*u);
    const x=Math.cos(k)*r,y=Math.sin(k)*r;
    filament(x,y,reach*.22,0,r*.59,-r*.3,h*(.13+.23*u),i%2?ink237:blood237);
    dot(x,y,h*.09,'#f61729');
   }
   glow(0,0,(1.7+2.4*u)*h,'#eb001d');
   stamp('AVG_blood_07',0,0,5*h,4.3*h,-u,.96);
   filament(-h*1.6,0,reach,0,0,0,h*.66,ink237);
   filament(-h*1.6,0,reach,0,0,0,h*.19,'#ff573c');return;
  }
  const fade=clamp((1-f)*3.6),decay=clamp(b/.51),width=w*(1-.72*decay);
  c.globalAlpha=fade;
  c.save();
  const lip=Math.min(len*.31,h*3.1);
  // Ease the silhouette out of the open palm. A few veins curl back over
  // the palm, keeping the body of the stream inside its axial endpoints.
  c.beginPath();c.moveTo(0,0);
  c.bezierCurveTo(lip*.37,-width*.7,lip*.8,-width*1.3,lip,-h*7);
  c.lineTo(len,-h*7);c.lineTo(len,h*7);c.lineTo(lip,h*7);
  c.bezierCurveTo(lip*.8,width*1.3,lip*.37,width*.7,0,0);c.closePath();c.clip();
  stamp('trail_47_AVG',len/2,0,len,width*6,0,.78);
  stamp('ray_78_2',len/2,0,len,width*4.5,0,.96);
  const gap=clamp((b-.19)/.32)**1.8;
  const phase=b*18;
  for(let i=0;i<13;i++){
   const side=i%2?1:-1;
   const slip=(i*.382+b*(.76+(i%4)*.32))%1;
   const left=(slip*1.65-.83+gap*.86)*len;
   const right=left+len*(.74+.34*Math.cos(i*2.4));
   const k=side*(.45+.28*(i%5))*width;
   const u=Math.sin(i*2.4+phase),v=Math.cos(i+phase*.59);
   const y=k*(1.28+u),Y=k*(.66+v);
   const a=k*(1.63+v),d=-k*(.9+.84*u);
   filament(left,y,right,Y,a,d,width*(.49+.19*(i%3)),i%4?ink237:'#720418');
   filament(left,y,right,Y,a*.91,d*.9,width*.24,i%2?'#ce001e':'#ff2531');
  }
  // One wet edge rides a dark current. The highlight breaks up from the
  // caster towards the target and never outlives the residual dark strands.
  const start=(gap-.07)*len;
  filament(start,0,len*1.26,0,width*.51,-width*.48,width*1.93,'#570015');
  filament(start,0,len*1.18,0,width*.26,-width*.21,width*1.34,'#c70018');
  filament(start,0,len*1.13,0,-width*.36,width*.23,width*.79,'#ff1428');
  const flash=clamp(1-b*3.9);
  filament(start,0,len*1.09,0,-width*.16,width*.13,width*(.18+flash*.34),'#ff8273');
  if(flash>0)filament(0,0,len,0,0,0,width*.16*flash,'#ffe3c7');
  for(let j=0;j<6;j++){
   const x=len*((j*.381+b*2.2)%1),k=j%2?-1:1;
   filament(x,width*k*.41,x+len*.26,width*k*1.12,width*k*.7,-width*k*.29,width*.13,'#ff8269');
  }
  for(const side of [-1,1]){
   const k=side*width,off=k*Math.sin(phase);
   filament(0,k*.43,len*.67,k*.64,-k*4.1-off,k*2.2,width*.34,ink237);
   filament(0,k*.43,len*.67,k*.64,-k*4.2-off,k*2.18,width*.12,'#fa1929');
   filament(len*.3,k*.88,len,0,k*2.91+off,-k*4.9,width*.49,ink237);
   filament(len*.3,k*.88,len,0,k*2.76+off,-k*4.79,width*.23,'#c9051d');
  }
  c.restore();
  for(const side of [-1,1]){
   const d=Math.min(len*.51,6.7*h);
   filament(-h*.41,-h*side*1.6,d,0,side*h*3.5,-side*h*.83,width*.59,ink237);
   filament(-h*.41,-h*side*1.6,d,0,side*h*3.5,-side*h*.79,width*.35,edge237);
  }
  glow(0,0,h*(1.7+2*flash),'#ed0b21');
  stamp('AVG_flow_01',0,0,h*4,h*6,1.3,.76);
  if(a.struck237){
   glow(len,0,h*(2.6+flash*1.9),'#ff1f31');
   fracture(len,0,3.73*h,decay,13);
   if(flash>0)stamp('star_05',len,0,2.3*h,4.7*h,.13,flash*.75);
  }
 }
 function draw(a,t,f){
  const h=Math.max(1,pxPerWorld(a.tx,a.tz)),action=a.action;
  if(action==='q')return fog(a,t,f);
  if(action==='r')return column(a,t,f,h);
  if(action==='e')return convertWave(a,t,f);
  const end=['attack','guard','stun','drain','hit'].includes(action)?pointOf(a.to):null;
  const dest=end||{x:a.tx,z:a.tz};
  const p=worldToScreen(a.x,action==='drain'?1.7:action==='attack'?5.3:4.15,a.z);
  const y=action==='stun'?7.25:action==='amber'||action==='spawn'?1.2:action==='amberBreak'?2.25:3;
  const q=worldToScreen(dest.x,y,dest.z);
  c.globalAlpha=clamp((1-f)*2.6);
  if(action==='attack'){
   if(!a.painted){a.painted=true;tally.basicPaint=(tally.basicPaint||0)+1}
   c.globalAlpha=clamp((1-f)*9);
   stream237(p,q,h,f,action);
  }else if(action==='drain'||action==='take'){
   if(action==='drain'||f<.5)stream237(p,q,h,f,action);
   if(action==='take'&&f>.4){
    stamp('AVG_flow_01',q.x,q.y,h*5,h*7,t,.81);
    crown(q.x,q.y-2*h,h*(2.22-1.17*f));
   }
  }else if(action==='guard'){
   c.translate(q.x,q.y);
   glow(0,0,4*h,'rgba(255,7,29,.35)');
   for(let i=0;i<4;i++){
    const k=t*2+i*TAU/4;
    wash237(3.56*h,k,1.49,h*.71,t*2,ink237);
    wash237(3.49*h,k+.05,1.17,h*.36,t*2,edge237);
    wash237(3.48*h,k+.08,.52,h*.11,t,'#ffb8a1');
   }
  }else if(action==='stun'){
   c.translate(q.x,q.y);c.scale(h,h);
   for(const s of [-1,1]){
    spire237(0,.28,1.47,s>0?-.25:Math.PI+.25,s*1.07,.35);
    spire237(0,.3,.9,s>0?-.81:Math.PI+.81,-s*.38,.19);
   }
   glow(0,0,.78,'#ff152a');
   stamp('star_05',0,.05,1.15+Math.sin(t*17)*.27,1.06,0,.91);
  }else if(action==='amber'||action==='spawn'){
   emerge237(q,h,f,action==='spawn');
  }else if(action==='amberBreak'){
   fracture(q.x,q.y,h*3.2,f,13);
  }else if(action==='hit'){
   bloodImpact(q.x,q.y,h,f);
  }else if(action==='return'){
   emerge237(q,h,f,true);fracture(q.x,q.y,h*3.2,f,12);
  }
 }
