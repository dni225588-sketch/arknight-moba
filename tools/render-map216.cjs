'use strict';
// MAP-216 • Rebuild the full-resolution field guide with node tools/render-map216.cjs.
// Geometry is read directly from the playable workshop map. Decorative strokes are seeded.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root=path.join(__dirname,'..');
const source=path.join(root,'.local/map216/maps/自定义_sanctuary-forest-185.json');
const target=path.join(root,'reports/map216/战术全图.png');
const input=fs.readFileSync(source), map=JSON.parse(input.toString('utf8'));
const search=[process.env.PLAYWRIGHT_CORE,'playwright-core','playwright','D:/CodexArchive/Codex/2026-12-09/fan/work/node_modules/playwright-core'];
let pw;for(const item of search)if(item)try{pw=require(item);break}catch{}
if(!pw)throw Error('Set PLAYWRIGHT_CORE to an installed Playwright module');
const bin=[process.env.CHROME_PATH,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>p&&fs.existsSync(p));
async function run(){
  const browser=await pw.chromium.launch({executablePath:bin,headless:true,args:['--disable-gpu','--disable-extensions','--disable-background-networking']});
  try {
    const page=await browser.newPage({viewport:{width:1520,height:1670},deviceScaleFactor:2});
    await page.setContent('<!doctype html><meta charset="utf-8"><body style="margin:0;overflow:hidden;background:#0c242a"><canvas width="3040" height="3340" style="width:1520px;height:1670px;display:block"></canvas></body>');
    await page.evaluate(drawMap,map);
    const bytes=Buffer.from(await page.evaluate(()=>document.querySelector('canvas').toDataURL('image/png').split(',')[1]),'base64');
    if(bytes.length<40000||bytes.readUInt32BE(16)!==3040||bytes.readUInt32BE(20)!==3340)throw Error('Unexpected map output');
    fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);
    const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
    console.log(JSON.stringify({target,bytes:bytes.length,mapSHA256:sha(input),pngSHA256:sha(bytes),walls:map.walls23.length,brushes:map.brushes.length,towers:map.towersA.length+map.towersE.length},null,2));
  }finally{await browser.close()}
}
function drawMap(m){
 const c=document.querySelector('canvas'),g=c.getContext('2d',{alpha:false,willReadFrequently:true});
 const TAU=Math.PI*2,pi=Math.PI,{sin,cos,hypot,floor,abs,min,max}=Math;
 let seed=216275;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
 const rr=(a,b)=>a+rand()*(b-a),pick=a=>a[floor(rand()*a.length)];
 const pt=p=>[p.z*144/m.halfZ,-p.x*144/m.halfX],polar=(a,r)=>[cos(a)*r,sin(a)*r];
 const transform=(x,y,angle,sc,f)=>{g.save();g.translate(x,y);g.rotate(angle);g.scale(sc,sc);f();g.restore()};
 const around=(p,f,sc=1,a=0)=>transform(...pt(p),a,sc,f);
 const repeat=(n,f)=>{for(let i=0;i<n;i++)f(i)};
 const radial=(n,f,tilt=0)=>repeat(n,i=>transform(0,0,TAU*i/n+tilt,1,()=>f(i)));
 function draw(p,fill,stroke,w=.18){
   if(fill){g.fillStyle=fill;g.fill(p)}
   if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke(p)}
 }
 const path=(q,close=true)=>{const p=new Path2D();q.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));if(close)p.closePath();return p};
 const poly=(q,...s)=>draw(path(q),...s),line=(q,col,w=.18)=>draw(path(q,false),null,col,w);
 const ellipse=(x,y,rx,ry,...s)=>{const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,TAU);draw(p,...s)};
 const disc=(x,y,r,...s)=>ellipse(x,y,r,r,...s);
 const ring=(r,col,w=.2)=>disc(0,0,r,null,col,w);
 const curve=(x,y,r,t,u,col,w=.1)=>{const p=new Path2D();p.arc(x,y,r,t,u);draw(p,null,col,w)};
 const regular=(x,y,r,n=8,a=pi/8)=>Array.from({length:n},(_,i)=>[x+r*cos(i*TAU/n+a),y+r*sin(i*TAU/n+a)]);
 const clip=(p,f)=>{g.save();g.clip(p);f();g.restore()};
 const fade=(x,y,r,col)=>{let grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,col);grad.addColorStop(1,col.slice(0,7)+'00');disc(x,y,r,grad)};
 const grad=(x,y,X,Y,colors)=>{let b=g.createLinearGradient(x,y,X,Y);colors.forEach((k,i)=>b.addColorStop(i/(colors.length-1),k));return b};
 function label(x,y,s,size,color,font='Microsoft YaHei',weight='normal',outline='',width=.6){
   g.font=weight+' '+size+'px "'+font+'",sans-serif';g.textAlign='center';g.textBaseline='middle';
   if(outline){g.strokeStyle=outline;g.lineWidth=width;g.strokeText(s,x,y)}
   g.fillStyle=color;g.fillText(s,x,y);
 }
 function bbox(q){let xx=q.map(v=>v[0]),yy=q.map(v=>v[1]);return [min(...xx),min(...yy),max(...xx),max(...yy)]}
 function inside([x,y],q){
   let on=false;
   for(let i=0,j=q.length-1;i<q.length;j=i++){
     const [a,b]=q[i],[c,d]=q[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)on=!on
   }return on
 }
 function scatter(q,density,fn){
   const [a,b,c,d]=bbox(q);
   repeat((c-a)*(d-b)*density,()=>{const x=rr(a,c),y=rr(b,d);if(inside([x,y],q))fn(x,y)});
 }
 const ivory='#fff2c7',gold='#d8b176',ink='#102e35',teal='#173c3e',edge='#efd6a4';
 const team=t=>t==='A'?['#0c3748','#166979','#24b9c9','#86fff7','#d6ffff']:['#502b32','#a54538','#eb6645','#ffba72','#fff2c0'];
 const deck=grad(0,0,0,3340,['#0c272e','#133538','#091f27']);g.fillStyle=deck;g.fillRect(0,0,c.width,c.height);
 g.lineJoin='round';g.lineCap='round';g.setTransform(10,0,0,10,1520,1680);
 // The floor and lanes share one world coordinate system. Additional texture is decorative.
 g.save();const mask=new Path2D();mask.rect(-144,-144,288,288);g.clip(mask);
 g.fillStyle=grad(-132,-128,141,143,['#415f55','#517a64','#658675','#467865','#365758']);g.fillRect(-144,-144,288,288);
 repeat(1150,()=>fade(rr(-145,145),rr(-145,145),rr(2.4,18),pick(['#b4d57d48','#172e3744','#517f834d','#dbc68734','#154d394c'])));
 repeat(11000,()=>{
   const x=rr(-144,144),y=rr(-144,144),r=rr(.12,.68);
   ellipse(x,y,r,r*rr(.25,.73),pick(['#bed99b33','#0b404137','#89b59342','#efd4901c','#112d2e31']));
   if(rand()<.42)repeat(3,i=>line([[x,y],[x+rr(-.64,.64),y-rr(.29,.95)]],i===1?'#cde8a241':'#184f4155',.09));
 });
 for(const b of m.camps)around(b,()=>{
   fade(0,0,10,'#3b615d99');disc(0,0,5.75,'#819372','#c9bc8544',.45);
   ring(5.3,'#788361',.13);radial(10,()=>curve(0,0,4.92,.06,.38,'#b1c29890',.19));
 });
 function paving(q,base=false){
   const p=path(q),[l,t,r,b]=bbox(q);
   draw(p,base?'#70817b':'#b7bca1','#183b3e72',2.2);
   draw(p,base?'#788e84':grad(l,t,r,b,['#9cae98','#c6c7ab','#bdbe9c','#b9bea4']),'#e1d3a7',.5);
   clip(p,()=>{
     transform(0,0,base?pi/4:pi/4,1,()=>{
       let sz=base?5.6:3.6;
       for(let j=-58;j<=58;j++)for(let i=-54;i<55;i++){
         const x=(i+(j%2)*.5)*sz*1.55,y=j*sz,d=sz*.045,w=sz*1.55;
         const Y=(x+y)*.7071,X=(x-y)*.7071;
         if(X<l-11||X>r+11||Y<t-11||Y>b+11)continue;
         const jitter=rr(-.16,.16);
         poly([[x+d,y+d],[x+w-d,y+d+jitter],[x+w-d,y+sz-d],[x+d,y+sz-d+jitter]],pick(base?['#f1e9c521','#1738381d','#b9dcbb20']:['#fbefc930','#f7f2cc1c','#4f665f18','#e5e2c122']),'#475f592b',.10);
         line([[x+d,y+sz-d],[x+d,y+d],[x+w-d,y+d+jitter]],'#ffefc440',.12);
       }
     });
     draw(p,null,'#44595062',1.14);draw(p,null,'#eee0b7ad',.53);
   });
 }
 const surfaces=k=>m.surfaces28.filter(q=>q.kind===k).map(o=>o.points.map(pt));
 surfaces('road').forEach(q=>paving(q));surfaces('base').forEach(q=>paving(q,true));
 for(let L of m.lanes) {
   const pts=L.points.map(pt);
   draw(path(pts,false),null,'#e3dfc440',2.8);
   let carry=7;
   for(let i=0;i<pts.length-1;i++){
     let [x,y]=pts[i],dx=pts[i+1][0]-x,dy=pts[i+1][1]-y,len=hypot(dx,dy);
     for(;carry<len;carry+=10.5)transform(x+carry*dx/len,y+carry*dy/len,Math.atan2(dy,dx),1,()=>{
       poly([[0,-.52],[1.06,0],[0,.52],[-1.06,0]],'#7d88637a','#f7ebbf99',.1);
       for(let v of [-1,1])line([[-2.2,v*5.2],[2.2,v*5.2]],'#cbb77db6',.19);
     });carry-=len;
   }
 }
 for(const q of surfaces('river')){
   let p=path(q);draw(p,'#407f80','#164449a0',2.3);draw(p,grad(-110,-110,110,110,['#49a69e','#2b8688','#197483','#459d98','#187486']),'#d7c892',.85);
   clip(p,()=>{
     draw(p,null,'#8bdac871',4);draw(p,null,'#e0f1ce97',1.1);
     scatter(q,.68,(x,y)=>{
       let r=rr(.2,2.3);line([[x-r,y-r*.75],[x,y],[x+r*.62,y+r*.64]],pick(['#8ecdd155','#cafcd95c','#0757696a','#a6ead566']),rr(.07,.21));
       if(rand()<.1)curve(x,y,r,.6,3.15,'#b0edde63',.14);
     });
     scatter(q,.075,(x,y)=>{disc(x,y,rr(.06,.26),'#e1f8da93');line([[x-.43,y],[x+.43,y]],'#cefbe693',.074)});
   });
 }
 // Terraces and the engraved wayfinding dial underneath the central crossing.
 function star(r,R,n=4,a=0,col=gold,stroke=ivory){
   const q=Array.from({length:n*2},(_,i)=>polar(a+i*pi/n,i%2?R:r));poly(q,col,stroke,.13);
 }
 function base(p,t){
   const v=team(t);
   around(p,()=>{
     disc(0,0,23,'#2b4b4747','#d3c597bc',.46);
     ring(21.96,'#445d57',.22);ring(19.76,'#b7c2a4',.3);
     radial(16,i=>{
       const d=i%2?19.75:20.9;
       curve(0,0,17.85,.06,.33,'#e9d7a181',.4);
       line([[17.1,0],[d,0]],'#e9d7a181',.36);
       if(!(i%2))poly([[19.9,0],[20.95,-1],[22,0],[20.95,1]],v[1],gold,.22);
     });
     disc(0,0,15.4,v[0]+'8e',edge,.32);
     ring(14.7,v[2],.38);ring(12.8,edge,.26);
     radial(8,()=>{poly([[10,0],[13.7,-2.8],[14.6,0],[13.7,2.8]],'#d3cb9b64','#f7d397a8',.11)});
   });
 }
 base(m.allyBase,'A');base(m.enemyBase,'E');
 function observatory(){
   disc(0,1,15.4,'#173c3c92');disc(0,0,15,'#637b72','#263f3f',.3);
   ring(14.55,edge,.55);ring(13.5,'#eadcaa',.28);disc(0,0,12.75,'#abb9a0',ink,.26);
   radial(24,i=>{line([[12.85,0],[14.35,0]],'#48584e',.21);if(i%3===0)poly([[12.5,0],[14,-.92],[15.9,0],[14,.92]],'#304d49',gold,.28)});
   disc(0,0,11.55,'#3b6d69','#e4cc87',.42);ring(10.9,ivory,.12);ring(8.26,edge,.15);
   radial(64,i=>line([[i%4===0?9.54:10.14,0],[10.69,0]],ivory,.13));
   radial(8,i=>{
     const end=i%2?7.9:10.95;
     poly([[0,0],[3.01,-1.54],[end,0]],'#faf0c2',gold,.10);
     poly([[0,0],[3.01,1.54],[end,0]],'#bd8e50',gold,.10);
     disc(8.32*cos(pi/8),8.32*sin(pi/8),.38,ivory);
   });
   disc(0,0,2.4,'#1c5c67',gold,.48);star(1.85,.76,4,0,'#c6fff5');
 }
 observatory();
 // The actual blocking polygon determines the stone footprint. Seeded Voronoi
 // capstones, shaded cliff faces and clusters of pine crowns sit above it.
 function cells(q,fn) {
   const [l,t,r,b]=bbox(q),S=[];
   for(let y=t-1;y<b+4;y+=4.6)for(let x=l-1;x<r+4;x+=5.7)S.push([x+rr(-1.6,1.6),y+rr(-1.2,1.2)]);
   for(const site of S){
     let [x,y]=site,cell=[[l-1,t-1],[r+1,t-1],[r+1,b+1],[l-1,b+1]];
     for(const [u,v] of S){
       const dx=u-x,dy=v-y,d=dx*dx+dy*dy;if(!d||d>242)continue;
       let next=[],a=cell[cell.length-1];if(!a)break;
       const side=p=>(p[0]-x)*dx+(p[1]-y)*dy-d/2;
       let A=side(a);
       for(let z of cell){
         const B=side(z);if((A>0)!==(B>0)){let k=A/(A-B);next.push([a[0]+k*(z[0]-a[0]),a[1]+k*(z[1]-a[1])])}
         if(B<=0)next.push(z);a=z;A=B;
       }cell=next
     }if(cell.length>2)fn(cell,x,y)
   }
 }
 function crown(x,y,r,variant=0){
   let sets=[['#103b37','#215544','#307359','#63945c','#aac676'],['#102f35','#19474a','#20605b','#378374','#87b983'],['#263d38','#415a43','#668148','#93a553','#d1ce75'],['#4b3933','#8a5634','#bf7443','#d89352','#e7bc70']];
   const v=sets[variant];transform(x,y,0,r,()=>{
     ellipse(.28,.33,1.07,.94,'#0a222d91');
     const p=Array.from({length:16},(_,i)=>polar(i*pi/8,i%2===0?rr(.9,1.1):rr(.65,.86)));
     poly(p,v[0],v[0],.09);
     for(let i=0;i<9;i++){
       let [x,y]=polar(i*2.39,.43*(1-i/11)+.21);let r=rr(.41,.64);
       let A=regular(x,y,r,8,rr(0,1)).map(([a,b])=>[a+rr(-.09,.09),b+rr(-.09,.09)]);
       const n=y+x<.09?1:0;
       poly(A,v[1+n]);poly(A.slice(3,8).concat([[x+.1,y+.02],[x-.08,y-.11]]),v[2+n]);
       line(A.slice(4,7),v[n+3],.055);
       if(i%2===0)disc(x-.07,y-.13,.085,v[4]);
     }
   });
 }
 const trees=[];
 for(let w of m.walls23){
   const q=w.points.map(pt),p=path(q),h=w.height*.79;
   for(let i=4;i>0;i--)transform(.42*i,.82*i,0,1,()=>draw(p,'#102e3049','#112f3430',i*.42));
   draw(p,'#203a3a','#162e31',.55);
   const lifted=q.map(([x,y])=>[x-.35,y-h]);
   q.forEach((v,i)=>{const j=(i+1)%q.length;poly([v,q[j],lifted[j],lifted[i]],pick(['#34494a','#3a5455','#253e42','#233e46','#50625f']),'#1a363aaa',.12)});
   const top=path(lifted);
   draw(top,'#607e78','#243d41',.45);
   clip(top,()=>{
     cells(lifted,(cell,x,y)=>{
       const points=cell.map(([a,b])=>[a*.93+x*.07,b*.93+y*.07]);
       poly(points,pick(['#6d8981','#7e988e','#748982','#688379','#67827d','#8a9d89']),'#3e605c',.25);
       for(let i=0;i<points.length;i++){
         const a=points[i],b=points[(i+1)%points.length];
         let col=(b[0]-a[0])-(b[1]-a[1])>0?'#d7d8b597':'#324f4fa7';
         line([a,b],col,.27);
       }
       if(rand()<.35)line([points[0],[x-.1,y+.4],[x+.4,y+.8]],'#435d5671',.14);
     });
     scatter(lifted,.25,(x,y)=>disc(x,y,rr(.16,.86),pick(['#45664e99','#627e4680','#8a9d5684'])));
   });
   draw(top,null,'#bfc8a197',.26);
   const clusters=[];
   scatter(lifted,.105,(x,y)=>{
     if(clusters.some(([a,b])=>hypot(a-x,b-y)<3.08)||rand()<.37)return;
     clusters.push([x,y]);const r=rr(1.5,3.2);
     const variant=pick([0,0,0,1,1,1,2,rand()<.64?2:3]);trees.push([x,y,r,variant]);
     if(rand()<.57)trees.push([x+rr(-1.6,1.6),y+rr(-1.4,1.4),r*.68,variant]);
   });
 }
 repeat(800,i=>{
   const x=rr(-144,144),y=rr(139.5,147.5);const [a,b]=[[x,y],[-y,x],[-x,-y],[y,-x]][i%4];
   if(m.fountains28.some(f=>hypot(pt(f)[0]-a,pt(f)[1]-b)<12))return;
   trees.push([a,b,rr(1.6,3.95),pick([0,0,1,1,2,rand()<.75?0:3])]);
 });
 trees.sort((a,b)=>a[1]-b[1]).forEach(t=>crown(...t));
 function reeds(q){
   const p=path(q);draw(p,'#214a35','#183e38',.74);
   draw(p,null,'#b2bd65',.29);
   const stuff=[];scatter(q,1.25,(x,y)=>stuff.push([x,y]));stuff.sort((a,b)=>a[1]-b[1]);
   for(let [x,y] of stuff)repeat(4,i=>{
     const h=rr(.58,1.88),b=rr(-.8,.8);
     poly([[x-.22,y],[x+b*.4-.12,y-h*.54],[x+b,y-h],[x+.19,y]],pick(i<2?['#255738','#447938','#427542']:['#7ea942','#aac556','#85b052','#b4c06e']));
   });
 }
 for(let a of m.brushes)reeds(a.points28.map(pt));
 // Apply one restrained, spatially coherent paper grain under the symbols.
 const image=g.getImageData(80,240,2880,2880),pixels=image.data;
 const field=Float32Array.from({length:65536},()=>rand()-.5);
 function noise(x,y){
   const X=x|0,Y=y|0,i=X&255,j=Y&255,u=x-X,v=y-Y,I=(i+1)&255,J=(j+1)&255;
   return (field[i+j*256]*(1-u)+field[I+j*256]*u)*(1-v)+(field[i+J*256]*(1-u)+field[I+J*256]*u)*v;
 }
 for(let y=0,j=0;y<2880;y++)for(let x=0;x<2880;x++,j+=4){
   let n=(rand()-.5)*9+noise(x*.147,y*.17)*8+noise(x*.019,y*.024)*18+noise(x*.007,y*.007)*11;
   let shade=1-.115*((x/1440-1)**4+(y/1440-1)**4);
   pixels[j]=pixels[j]*shade+n;pixels[j+1]=pixels[j+1]*shade+n;pixels[j+2]=pixels[j+2]*shade+n*.83;
 }g.putImageData(image,80,240);
 function crystal(r,v){
   const a=[0,-r*1.24],b=[r*.72,-r*.13],d=[0,r*1.04],e=[-r*.72,-r*.13],o=[-r*.12,r*.01];
   poly([a,b,d,e],v[1],ink,r*.22);
   poly([a,b,o],v[3]);poly([a,e,o],v[4]);poly([b,d,o],v[1]);poly([d,e,o],v[2]);
   poly([a,b,d,e],null,ivory,r*.08)
 }
 function plinth(r,v){
   ellipse(.62,1.12,r*1.16,r*.94,'#0b253684');
   poly(regular(0,.33,r*1.16),ink,'#143139',.38);poly(regular(0,0,r*1.1),v[1],edge,.34);poly(regular(0,0,r*.86),v[0],gold,.19);
 }
 function tower(t){
   const v=team(t);plinth(3.86,v);
   for(const sx of [-1,1])poly([[sx*2.83,1.7],[sx*3.46,-1.48],[sx*2.13,-.57],[sx*1.63,2.51]],v[2],ivory,.19);
   poly([[-2.3,2.51],[0,3.39],[2.3,2.51],[1.45,.8],[-1.45,.8]],v[0],gold,.24);
   poly([[-3.55,-1.72],[0,-3.97],[3.55,-1.72],[2.29,-.63],[-2.29,-.63]],v[2],ivory,.22);
   transform(0,-.43,0,1,()=>crystal(2.31,v));
 }
 function core(t){
   const v=team(t);fade(0,0,14,v[2]+'be');plinth(9.44,v);
   radial(8,i=>{
     poly([[3.8,0],[7.18,-1.61],[10.61,0],[7.18,1.61]],v[1],edge,.23);
     poly([[4.32,0],[7.09,-.9],[9.8,0],[7.17,.55]],i%2?v[2]:v[3]);
   });
   disc(0,0,6.35,v[0],gold,.48);ring(5.68,v[2],.42);
   transform(0,-.35,0,1,()=>crystal(5.08,v));
 }
 function fountain(t){
   const v=team(t);disc(0,0,7.5,ink,gold,.42);disc(0,0,6.67,v[1],v[3],.28);
   radial(8,()=>curve(0,0,5.77,.08,.71,ivory,.28));
   for(let k=0;k<3;k++){
     let y=1.15+k*1.18;line([[-3.54+k*.57,y],[-1.69,y-.48],[.05,y],[1.69,y-.48],[3.54-k*.57,y]],ivory,.47);
   }
   for(let s of [-1,1]){const p=new Path2D();p.moveTo(0,.07);p.quadraticCurveTo(1.72*s,-3.92,3.05*s,-1.92);draw(p,null,v[3],.65)}
   starAt(0,-3.14,1.39,.53,ivory);
 }
 function starAt(x,y,r,s,k){transform(x,y,0,1,()=>star(r,s,4,0,k,k))}
 for(let p of m.fountains28)around(p,()=>fountain(p.team),p.radius/7.7);
 for(let p of m.landmarks28)around(p,()=>{let v=team(p.team);plinth(2.84,v);crystal(1.81,v)});
 for(let t of [...m.towersA,...m.towersE])around(t,()=>tower(t.team));
 around(m.allyBase,()=>core('A'));around(m.enemyBase,()=>core('E'));
 function camp(kind){
   const v=kind==='blue'?'#65d7ff':kind==='red'?'#ff8261':'#f5dfac';
   disc(.35,.65,3.83,'#0e2a3299');disc(0,0,3.63,'#19363a',v,.39);
   if(kind==='red'||kind==='blue'){
     let tri=kind==='red'?[[0,-2.5],[1.36,-.49],[1.79,-1.42],[2.1,.65],[.82,2.0],[-.68,2.2],[-2.05,.54],[-1.26,-1.73],[-.75,-.44]]:[[0,-2.53],[1.27,-.84],[1.87,.37],[1.4,1.62],[0,2.14],[-1.36,1.66],[-1.87,.37],[-1.19,-.95]];
     poly(tri,v);starAt(0,.65,.96,.33,'#19444c');
   }else{
     for(let i=-1;i<2;i++)ellipse(i*1.45,-1.01+abs(i)*.54,.50,.72,v);
     poly([[-1.65,1.54],[-1.05,.58],[0,-.06],[1.05,.58],[1.65,1.54],[1,1.97],[0,1.72],[-1,1.97]],v)
   }
 }
 for(let p of m.camps)around(p,()=>camp(p.kind));
 function ferry(){
   disc(0,0,3.51,'#124451','#9edbc7',.28);ellipse(0,.22,1.54,1.07,ivory);
   for(let k of [-1,1]){
     line([[k*.85,.15],[k*1.97,-.49],[k*1.94,-1.46]],ivory,.41);
     line([[k*.82,.68],[k*1.82,1.18],[k*1.8,1.73]],ivory,.34);
     disc(k*1.93,-1.4,.62,ivory);
   }
 }
 for(let p of m.crabs)around(p,ferry);
 function boss(moon){
   let k=moon?'#8de3ed':'#ffc173',v=moon?'#183e54':'#613335';
   fade(0,0,12,k+'da');disc(.49,.97,9,'#112f3aad');
   disc(0,0,8.9,v,'#203536',.56);ring(8.47,edge,.39);
   radial(16,i=>{if(i%4===0)poly([[7.04,0],[8.32,-.96],[9.6,0],[8.32,.96]],gold,ivory,.14);else line([[7.48,0],[8,0]],gold,.18)});
   ring(6.85,k,.27);disc(0,0,6.18,moon?'#1c5369':'#8c4533');
   if(moon){
     disc(-.54,-.19,4.16,'#d0fcf3');disc(.91,-1.37,3.67,'#1c5369');
     starAt(1.93,-1.76,1.72,.53,ivory);starAt(-.03,.25,.73,.26,ivory);
   }else{
     radial(8,()=>poly([[3.1,0],[3.24,-.52],[5.1,0],[3.24,.52]],ivory));
     disc(0,0,2.5,'#ffe69a',gold,.27);
   }
   for(let i=0;i<2;i++){let y=3.92+i*.94;line([[-3.36+i*.66,y],[-1.46,y-.56],[.15,y-.13],[1.45,y-.63],[3.25-i*.7,y-.16]],k,.37)}
 }
 for(let p of m.objectives)around(p,()=>{
   boss(p.kind==='blue');const w=p.name.length*2.95+4.4,y=11.15;
   poly([[-w/2-1.2,y],[-w/2,y-2.08],[w/2,y-2.08],[w/2+1.2,y],[w/2,y+2.08],[-w/2,y+2.08]],'#102e35ed',gold,.18);
   label(0,y+.08,p.name,2.73,ivory,'Microsoft YaHei','bold')
 });
 g.restore();
 // Frame and compact symbol key. Deliberately distinguished from the game HUD.
 for(let s of [144.12,144.96,146.22])poly([[-s,-s],[s,-s],[s,s],[-s,s]],null,s===144.12?edge:'#a98f5b',s===144.12?.39:.15);
 radial(4,()=>{
   for(let i=-135;i<=135;i+=4.5)line([[i,-144.98],[i,-(i%18===0?146.08:145.53)]],gold,.12);
   transform(-145,-145,0,1,()=>{
     line([[0,11.5],[0,3.8],[3.7,0],[11.5,0]],edge,.36);
     line([[-1.26,6.9],[-2.12,6.1],[-2.12,-2.12],[6.1,-2.12],[6.9,-1.26]],gold,.31);
     poly([[-1.95,0],[0,-1.95],[1.95,0],[0,1.95]],ink,edge,.32);star(1.14,.43,4,0,gold,gold)
   });
 });
 for(let sign of [-1,1])transform(0,-156,sign===1?0:pi,1,()=>{
   line([[43,0],[114,0]],'#bd9d66',.17);line([[54,.67],[101,.67]],'#957c52',.09);
   for(let x of [41,115])transform(x,0,0,1,()=>star(1.7,.56,4,0,gold,gold));
   for(let i=0;i<4;i++)curve(122.6+i*4.2,.8,2.38,pi*1.06,pi*1.94,'#b6a47882',.21);
 });
 label(-9.1,-155.75,'镜 潮 水 庭',9.45,'#f4e8c5','KaiTi','bold');
 label(18.2,-155.67,'·',5.75,gold,'Georgia');label(28.8,-155.75,'5V5',6.65,edge,'Georgia','bold');
 label(-128.1,-156.18,'战 术 示 意 图',3.1,'#d7c59e','Microsoft YaHei');
 transform(128.3,-156.22,0,1,()=>{
   g.fillStyle='#0d2930';g.fillRect(-10.3,-6.5,21,13);ring(4.25,'#ac986a',.15);
   star(5.01,1.03,4,0,gold,'#b99557');poly([[0,-5.61],[-.91,0],[0,-1.5],[.91,0]],ivory);label(7.17,.02,'北',2.96,edge,'KaiTi','bold')
 });
 const key=[['阵营核心',()=>core('A'),.40],['防御塔',()=>tower('E'),.94],['泉水',()=>fountain('A'),.52],['营地',()=>camp('wolf'),1.02],['河道首领',()=>boss(false),.45],['潮汐渡口',ferry,1],['草丛',()=>reeds([[-4.2,0],[-3,-1.8],[3,-1.8],[4.2,0],[3,1.8],[-3,1.8]]),.95]];
 key.forEach(([name,icon,sc],i)=>{
   let x=-119.4+i*39.8;
   transform(x-9,155.6,0,sc,icon);label(x+4.2,155.8,name,3.4,'#e8e0c6','Microsoft YaHei');
   if(i<key.length-1)line([[x+19.9,153.56],[x+19.9,157.76]],'#d7b36973',.15)
 });
}
run().catch(e=>{console.error(e);process.exitCode=1;});
