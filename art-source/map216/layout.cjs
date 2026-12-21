'use strict';
// Coordinates are in engine space: +X north, +Z east. All authored from scratch.
const fs=require('node:fs'), path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const H=144, tau=2*Math.PI, r=n=>+n.toFixed(3)||0,pt=([x,z])=>({x:r(x),z:r(z)});
const mirror=([x,z])=>[-x,-z],swap=([x,z])=>[z,x],scaled=(p,k)=>p.map(x=>k*x);
const add=([x,z],[u,v])=>[x+u,z+v],sub=([x,z],[u,v])=>[x-u,z-v],dist=(a,b)=>Math.hypot(...sub(a,b));
const circle=([x,z],a,r)=>[x+r*Math.cos(a),z+r*Math.sin(a)];
function norm(v){return scaled(v,1/(Math.hypot(...v)||1))}
function ribbon(line,w){
 let rim=k=>line.map((p,i)=>{let a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],d=norm(sub(b,a));return add(p,scaled([-d[1],d[0]],k*(Array.isArray(w)?w[i]:w)))});
 return rim(1).concat(rim(-1).reverse())
}
function arc(p,a,b,r,n=12){return Array.from({length:n+1},(_,i)=>circle(p,a+(b-a)*i/n,r))}
function rounded(ps,amount=.18){
 return ps.flatMap((p,i)=>[ps[(i+ps.length-1)%ps.length],ps[(i+1)%ps.length]].map(q=>add(p,scaled(sub(q,p),amount))))
}
function roundRidge(q,width){
 const a=q[0],b=q.at(-1),u=Math.atan2(q[1][1]-a[1],q[1][0]-a[0]),v=Math.atan2(b[1]-q.at(-2)[1],b[0]-q.at(-2)[0]);
 const strip=ribbon(q,width);
 return [...strip.slice(0,q.length),...arc(b,v+Math.PI/2,v-Math.PI/2,width,5).slice(1,-1),...strip.slice(q.length),...arc(a,u-Math.PI/2,u-1.5*Math.PI,width,5).slice(1,-1)]
}
function build(){
 const m={id:'custom-sanctuary-forest-185',sourceMapId157:'sanctuary-forest-185',name:'镜潮水庭 · 5V5',version:'mirror-tide-216',v:28,
 tide216:true,arena160:true,art17:'prts23',originalArt17:'current',surfaceStyle28:'current',half:H,halfX:H,halfZ:H,laneHalf:6.5,laneW:13,riverW:16,
 mode:'standard',teamSize:5,layout:'ark-three-lane',editor157:{version:1,symmetry:true,geometryChanged:true,source:'sanctuary-forest-185'},
 brief17:'潮汐双湾 · 星盘中庭 · 5V5',rules17:'三路推进 · 双湾争夺 · 摧毁敌方核心',
 theme:{ground:'t_gobi',repeat:22,groundColor:'#436c5e',roadColor:'#b5bda7',riverColor:'#377887',jungleColor:'#486955',wallColor:'#345159',wallCapColor:'#9ab0a6'},
 amb:{sky:'#172820',light:1,fogNear:0,fogFar:0},view9:{az:1.5*Math.PI,el:.78,north:'x',east:'z'},
 allyBase:pt([-111,-111]),enemyBase:pt([111,111]),fountainLayout165:{version:1,scale:1.4},fountainLayout166:{version:1,shape:'terraced-fan'},
 lanes:[],towersA:[],towersE:[],walls23:[],surfaces28:[],brushes:[],fountains28:[],landmarks28:[],objectives:[],crabs:[],camps:[],
 props:[],jungle:[],walls:[],jungleWalls:[],junglePaths:[],jungleGates:[],arenaDecor160:[],arenaDressing162:[],
 arenaArt162:{revision:'1.6.3',wallHeightMin:1.35,wallHeightMax:3.75},arenaArt163:{turf:'#436c5e',road:'#b5bda7',bank:'#d1af82',towerRange:20}};
 function surface(kind,line){m.surfaces28.push({id:'tide-'+kind+'-'+m.surfaces28.length,kind,points:line.map(pt)})}
 const top=[[-87,-114],[-66,-114],[-42,-115],[-19,-118],[5,-118],[27,-113],[45,-111],[65,-111],[78,-106],[90,-98],[98,-90],[106,-78],[111,-65],[111,-45],[113,-27],[118,-5],[118,19],[115,42],[114,66],[114,87]];
 const midHalf=[[-91,-91],[-74,-74],[-57,-59],[-41,-47],[-27,-33],[-15,-17]];
 const mid=midHalf.concat([[0,0]],midHalf.slice().reverse().map(mirror));
 for(let [id,line] of [['top',top],['mid',mid],['bot',top.map(swap)]]){
 m.lanes.push({id,points:line.map(pt)});
 surface('road',ribbon([[-111,-111],...line,[111,111]],6.5));
 }
 surface('road',arc([0,0],0,tau,14.36,56).slice(0,-1));
 const channel=[[117,-117],[104,-103],[91,-88],[79,-79],[66,-73],[53,-67],[44,-59],[38,-48],[34,-37],[27,-26],[18,-17],[10.5,-10.5]];
 m.river23=channel.concat([[0,0]],channel.slice().reverse().map(mirror)).map(pt);
 let ridgeNo=0; const wall=(line,h,kind='ridge',more={})=>{
 let points=line.map(pt);m.walls23.push({id:'tide-'+kind+'-'+String(++ridgeNo).padStart(3,'0'),points,height:h,collision:true,blocking28:true,...more})
 };
 const twinPoly=(poly,h,kind,more)=>{for(let s of [1,-1])wall(poly.map(p=>scaled(p,s)),h,kind,more)};
 const twin=(line,w,h,kind='ridge')=>twinPoly(roundRidge(line,w),h,kind);
 for(let [index,team] of ['A','E'].entries()){
 const s=index?-1:1,flip=p=>scaled(p,s),loc=p=>pt(flip(p));
 m.fountains28.push({id:'tide-spring-'+team,team,...loc([-131,-131]),radius:7.7,shape166:'terrace',angle166:index?-Math.PI*.75:Math.PI*.25});
 surface('base',rounded([[-141,-139],[-94,-139],[-76,-122],[-73,-94],[-94,-73],[-122,-76],[-139,-94],[-139,-131]].map(flip),.15));
 const water=ribbon(channel,[8,8,8,8,10,12,11,9,8,8,7.3,6.8]);
 const channelEnd=channel.length-1;
 // Concave shoreline clears the central dial. Round off the outer tidal pool.
 water.splice(channelEnd,2,...arc([0,0],-Math.PI/4-.43,-Math.PI/4+.43,15.2,8));
 const far=water[0],here=water.at(-1),c0=channel[0],a0=Math.atan2(here[1]-c0[1],here[0]-c0[0]);
 water.push(...arc(c0,a0,a0-Math.PI,8,14).slice(1,-1));
 surface('river',water.map(flip));
 const laneT=[[-73,-115],[-24,-120],[30,-115]],laneM=[[-80,-76],[-53,-60],[-21,-30]];
 function tower(pos,lane,tier,no){m['towers'+team].push({...loc(pos),id:'tide-'+team+'-'+lane+'-'+no,team,lane,tier28:tier,inner:tier!=='outer',hp:3000,range:20,ad:204,armor:50,mr:50,baseADBefore170:170})}
 for(let [lane,row] of [['top',laneT],['bot',laneT.map(swap)],['mid',laneM]]){
 let final=lane==='mid'?lane:lane==='top'&&index?'bot':lane==='bot'&&index?'top':lane;
 row.forEach((p,i)=>tower(p,final,['inhibitor','inner','outer'][i],i));
 }
 tower([-97,-107],'core','nexus',0);tower([-107,-97],'core','nexus',1);
 for(let [k,p] of [[0,[-85,-114]],[1,[-114,-85]],[2,[-86,-86]]])m.landmarks28.push({id:'tide-beacon-'+team+'-'+k,team,kind:'inhibitor',...loc(p)});
 const campRows=[['blue',[-38,-83],'苍蓝营地'],['wolf',[-42,-61],'巡林营地'],['gromp',[8,-91],'浅滩营地'],['red',[-83,-38],'赤焰营地'],['raptor',[-59,-41],'风羽营地'],['golem',[-94,8],'磐石营地']];
 for(let [kind,p,name] of campRows)m.camps.push({id:'tide-'+team+'-'+kind,team,...loc(p),kind,name,label:name,open:Math.atan2(-s*p[1],-s*p[0]),pitRadius:5.5});
 let name=index?'夕照潮眼':'月隐潮眼',epic=index?'dragon':'baron';
 m.objectives.push({id:'tide-'+epic,...loc([59,-52]),kind:index?'red':'blue',epic163:epic,name,label:name,hp:index?6000:12600});
 m.crabs.push({id:'tide-ferry-'+index,...loc([83,-82]),hp:1500,gold:100,label:'潮汐渡口',name:'潮汐渡口'});
 }
 // Recessed crescent basins, open to the main watercourse. A second gap leads back into the high jungle.
 const pit=[59,-52];
 twinPoly(ribbon(arc(pit,-.76,1.45,15.5,15),3.05),3.25,'bay',{boss:true});
 twinPoly(ribbon(arc(pit,1.98,2.76,15.5,6),2.55),2.55,'bay',{boss:true});
 // Offset banks create two entrances to the central plaza.
 twin([[8,-25],[15,-32],[18,-43]],3.2,2.5,'quay');
 twin([[-1,-17],[-6,-26],[-11,-29]],2.45,1.9,'quay');
 twin([[26,-7],[34,-14],[42,-15]],3.1,2.3,'quay');
 twin([[22,2],[28,10],[31,18]],2.55,2.05,'quay');
 // Mirrored high ground. Keep three open gates at each base.
 for(let transpose of [false,true]){
 const tr=p=>transpose?swap(p):p;
 const bar=(line,w,h,kind='garden')=>twin(line.map(tr),w,h,kind);
 bar([[-73,-136],[-71,-128]],3.1,2.75,'gate');
 bar([[-72,-100],[-74,-93],[-76,-91]],3.35,3.1,'gate');
 bar([[-132,-91],[-136,-104],[-137,-112]],2.8,2.35,'terrace');
 bar([[-129,-61],[-134,-41],[-133,-22]],4.25,2.4,'rim');
 bar([[-133,-3],[-133,13],[-129,25]],3.5,2.3,'rim');
 bar([[-128,39],[-129,51],[-126,66]],4.4,3.1,'rim');
 bar([[-127,82],[-123,93],[-115,101]],4,2.6,'rim');
 // Perimeter jungle has a sheltered buff pocket, a flank path and a river approach.
 bar([[-60,-99],[-48,-98],[-40,-101]],3.6,2.6);
 bar([[-63,-83],[-57,-78],[-53,-73]],3.95,3.1);
 bar([[-49,-88],[-43,-92],[-31,-91]],2.85,2.45);
 bar([[-26,-82],[-25,-72],[-31,-65]],3.45,2.8);
 bar([[-43,-72],[-36,-74]],2.6,1.85);
 bar([[-17,-101],[-7,-103],[5,-102]],3.35,2.25);
 bar([[-10,-87],[-7,-76],[3,-71],[11,-73]],3.95,2.45);
 bar([[21,-100],[24,-88],[31,-82]],3.55,2.8);
 bar([[41,-99],[53,-97],[62,-99]],3.6,2.85);
 bar([[39,-88],[46,-82],[56,-81]],2.55,1.85);
 bar([[-28,-49],[-20,-55],[-10,-55]],3.1,2.25);
 bar([[4,-60],[10,-58],[17,-61]],3.1,3.1);
 bar([[-14,-40],[-8,-43],[-1,-40]],3.4,2.5);
 bar([[23,-53],[26,-62],[31,-68]],2.7,2.4);
 }
 // Breathing room around neutral camps and an intentional shortcut behind each river objective.
 twin([[80,-64],[88,-66],[94,-71]],3.3,2.4);
 twin([[109,-117],[114,-114],[117,-109]],3.15,2.8,'outer');
 twin([[119,-133],[132,-130],[134,-117]],5.1,3,'outer');
 function gap(p,ps){
   let d=Infinity,inside=false;const [x,z]=p;
   for(let i=0;i<ps.length;i++){
    const a=ps[i],b=ps[(i+1)%ps.length],u=b.x-a.x,v=b.z-a.z;
    if((a.z>z)!==(b.z>z)&&x<a.x+u*(z-a.z)/v)inside=!inside;
    const t=Math.max(0,Math.min(1,((x-a.x)*u+(z-a.z)*v)/(u*u+v*v||1)));
    d=Math.min(d,(x-a.x-u*t)**2+(z-a.z-v*t)**2);
   }
   return inside?0:Math.sqrt(d)
 }
 function brush(p,len,w,a){
 let d=[Math.cos(a),Math.sin(a)],v=scaled(d,len-w);
 const valid=q=>{
  const samples=[-1,-.5,0,.5,1].map(u=>add(q,scaled(v,u)));
  return samples.every(t=>Math.max(...t.map(Math.abs))<H-w-1&&
    !m.walls23.some(b=>gap(t,b.points)<w+1.1)&&!m.surfaces28.some(b=>b.kind==='river'&&gap(t,b.points)<w+.58)&&
    ![...m.towersA,...m.towersE,...m.camps,...m.objectives].some(f=>dist(t,[f.x,f.z])<w+3)&&
    !m.brushes.some(b=>gap(t,b.points28)<w+1.1));
 };
 let chosen=null;
 for(let step=0;step<14&&!chosen;step++)for(let j=0;j<20;j++){
    let q=circle(p,j*tau/20,step*.75);
    if(valid(q)){chosen=q;break}
 }
 if(!chosen)return;
 p=chosen;
 for(let s of [1,-1]){
 let c=scaled(p,s),ps=roundRidge([sub(c,v),add(c,v)],w);
 m.brushes.push({id:'tide-reed-'+m.brushes.length,kind:'custom',...pt(c),rx:len,rz:w,a:r(a),points28:ps.map(pt)})
 }}
 for(let [x,z,rad,w,a] of [[-49,-126,6.9,2.1,0],[2,-128,8,2,0],[52,-122,7,2.2,.13],[77,-114,5.9,2.2,.6],
 [-93,-122,4.9,2,1.5],[-54,-90,4,1.65,.3],[-36,-101,4.5,1.75,.1],[-16,-77,6,2,1.35],[15,-84,5.6,2,.3],
 [-21,-63,4.6,2,.4],[-1,-62,4.15,1.7,.15],[35,-77,5,1.9,-.15],[21,-17,4.7,1.9,-.72],[14,-46,3.4,1.6,1.5],
 [44,-73,4.5,1.65,-.3],[70,-85,4.6,1.9,-.1],[85,-96,5,2,.51],[42,-31,4.6,1.75,.06],[-3,-31,3.65,1.75,.45],
 [-56,-41,5,2,-.4],[-88,-23,6,2,1.3],[-76,15,5.5,1.85,1.25],[-103,37,6.2,2.1,1.42],[-121,68,6.5,2,1.8],
 [-103,-58,4.7,1.8,1.12],[-125,-24,5.2,1.8,1.6],[-36,-23,4,1.8,-.55],[-35,11,5.1,2,1.13]])brush([x,z],rad,w,a);
 // Protocol names reserved by the exterior renderer. These matching half-rings
 // follow this board's own outline, split at X=0 with a chamfer at each corner.
 const rim=[[0,-H],[H,-H],[H,H],[0,H],[0,141.2],[112,141.2],[134,141.2],[141.2,134],[141.2,-134],[134,-141.2],[0,-141.2]];
 for(let [s,id] of [[1,'sr-wall-044'],[-1,'sr-wall-045']])wall(rim.map(p=>scaled(p,s)),.94,'boundary',{id});
 return m
}
module.exports=build;
if(require.main===module){
 const m=build(),out=path.join(root,'.local/map216/maps/自定义_sanctuary-forest-185.json');
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(m,null,2)+'\n');
 console.log({name:m.name,walls:m.walls23.length,brushes:m.brushes.length,bytes:fs.statSync(out).size});
}




