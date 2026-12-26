// MAP-216-21 · Inlaid marble and enamel, drawn once in the two objective atlas cells.
// Local -Y faces world +X. The normal to the disc is up and its 11px gutter stays clear.
function lateranoRose216(c,blue){
  const tau=Math.PI*2, gold='#bb8a45',glint='#f5dba0',ivory='#f1e8d0',metal='#796042';
  const [ink,deep,accent,glass,light,stone]=blue
    ?['#233e54','#315579','#2a7e83','#67abac','#abe1d4','#d7d9ca']
    :['#693931','#9a4938','#c27243','#dfa052','#fcd18c','#e7d6b8'];
  const swatches=blue?['#e1deca','#d7d9c7','#e4e1ce','#d2d7ca']:['#e2d4bb','#e7dac1','#eadfc6','#dfd1b8'];
  let state=blue?27101:27343;
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  function grad(x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
  }
  function paint(fill,stroke,width=1){
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  }
  function disc(r,fill,stroke,width,x=0,y=0){
    c.beginPath();c.arc(x,y,r,0,tau);paint(fill,stroke,width);
  }
  function polygon(points,fill,stroke,width){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    if(fill)c.closePath();paint(fill,stroke,width);
  }
  function path(d,fill,stroke,width=1){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
  }
  function facets(n,fn,phase=0){
    for(let i=0;i<n;i++){c.save();c.rotate(phase+i*tau/n);fn(i);c.restore()}
  }
  function paired(fn){for(const side of [-1,1]){c.save();c.scale(side,1);fn(side);c.restore()}}
  function halo(y,w,h){
    for(const [pad,width,color] of [[1.7,13,ink],[0,10,gold],[-1.7,4.1,glint]]){
      c.beginPath();c.ellipse(0,y+pad,w,h,0,0,tau);paint(null,color,width);
    }
    polygon([[-8,y-h],[0,y-h-9],[8,y-h],[0,y-h+9]],ivory,metal,1.4);
  }
  c.save();c.beginPath();c.arc(0,0,245,0,tau);c.clip();c.lineJoin='round';c.lineCap='round';
  const trim=grad(-120,-180,95,214,'#8b693d','#f4d995','#ac7943','#e4be79','#927045');
  disc(245,ink);disc(240,trim);disc(233,stone,glint,2.5);
  facets(24,i=>{
    const a=tau/24;
    c.beginPath();c.arc(0,0,232,.003,a-.003);c.arc(0,0,212,a-.003,.003,true);c.closePath();
    paint(swatches[i%4],metal,1.3);
    c.beginPath();c.arc(0,0,228,.018,a-.018);paint(null,'#fff8de',1.6);
  });
  disc(215,ink,metal,2);disc(210,deep,glint,2.8);
  // Twelve pointed windows, alternating coloured stone and low-saturation glass.
  facets(12,i=>{
    path('M0 -151 C-19 -157 -38 -170 -39 -189 Q-32 -205 0 -215 Q32 -205 39 -189 C38 -170 19 -157 0 -151Z',i%2?accent:deep,trim,4);
    path('M0 -156 Q-21 -176 -25 -190 Q-15 -204 0 -207 Q15 -204 25 -190 Q21 -176 0 -156Z',i%2?glass:accent,glint,2.4);
    polygon([[0,-158],[-20,-190],[0,-204]],i%2?light:glass);
    polygon([[0,-160],[9,-185],[0,-194],[-9,-185]],ivory,metal,1.5);
  });
  facets(12,i=>{
    polygon([[0,-149],[-10,-183],[0,-223],[10,-183]],trim,metal,1.8);
    polygon([[0,-163],[-5,-184],[0,-210],[5,-184]],ivory);
    if(i%3===0)disc(5,accent,gold,1.8,0,-224);
  },tau/24);
  disc(157,trim,ink,3.8);disc(150,ivory,glint,2);
  const center=c.createRadialGradient(-26,-52,0,0,0,148);
  center.addColorStop(0,ivory);center.addColorStop(.82,stone);center.addColorStop(1,blue?'#b5c2ba':'#d3ba94');
  disc(145,center,metal,2.7);
  facets(12,()=>polygon([[0,-145],[0,-87]],null,'#96886b60',1.6),tau/24);
  disc(128,null,'#907b566b',2);
  if(blue){
    // The Law. An aureole crowns a winged, open codex with a gilded spine.
    halo(-91,56,15);
    paired(()=>{
      polygon([[30,-25],[124,-64],[110,-27],[71,2],[105,-10],[90,17],[51,34],[77,32],[60,55],[35,51]],deep,ink,5);
      polygon([[45,-24],[115,-56],[105,-32],[51,2]],glass);
      polygon([[45,-24],[115,-56],[53,-15]],light);
      polygon([[52,11],[96,-4],[84,13],[51,28]],accent);
      polygon([[52,11],[96,-4],[56,18]],light);
      polygon([[43,38],[69,37],[58,48],[42,46]],gold);
    });
    polygon([[-13,69],[14,69],[14,114],[0,103],[-13,114]],deep,ink,3.5);
    polygon([[0,-55],[-24,-65],[-61,-60],[-61,67],[-23,67],[0,82],[23,67],[61,67],[61,-60],[24,-65]],ink,metal,4);
    paired(side=>{
      path('M0 -46 Q21 -62 53 -55 L53 59 Q23 54 0 70Z',side>0?ivory:'#d8dac6',gold,4);
      path('M8 -38 Q27 -49 44 -46 L44 49 Q25 46 8 56Z',side>0?deep:accent,ink,2);
      path('M16 35 Q24 31 36 32 M16 24 Q24 20 36 21',null,glint,3);
    });
    polygon([[0,-70],[6,-44],[4,60],[0,79],[-4,60],[-6,-44]],glint,metal,2);
    polygon([[0,-47],[9,-16],[32,-8],[10,1],[0,30],[-10,1],[-32,-8],[-9,-16]],glint,ink,3);
    polygon([[0,-28],[8,-8],[0,9],[-8,-8]],glass,metal,1.8);
  }else{
    // The morning bell is framed by a carmine sun and alternating gilt rays.
    facets(16,i=>{
      const r=i%2?112:132,w=i%2?9:13;
      polygon([[0,-r],[-w,-80],[0,-67],[w,-80]],i%2?gold:accent,metal,2);
      polygon([[0,-r+6],[0,-74],[w-2,-80]],glint);
    });
    disc(86,deep,ink,4);disc(79,null,glint,2.7);
    halo(-89,49,13);
    disc(17,trim,ink,4,0,-56);disc(8,deep,ink,2.5,0,-56);
    disc(16,gold,ink,5,0,68);disc(8,glint,null,1,-3,65);
    const bell=grad(-60,-40,61,-30,'#ad6739','#f1c578','#fbe5a5','#d99c47','#b76a38');
    const contour='M-68 48 Q-43 29 -43 -3 Q-42 -39 -16 -48 Q0 -53 16 -48 Q42 -39 43 -3 Q43 29 68 48 L68 58 Q0 69 -68 58Z';
    path(contour,bell,ink,6);
    path('M-60 43 Q0 51 60 43 L67 56 Q0 65 -67 56Z',trim,metal,3);
    path('M-51 32 Q0 39 51 32 M-38 -15 Q0 -7 38 -15',null,metal,3.2);
    path('M-45 27 Q0 34 45 27 M-35 -21 Q0 -13 35 -21',null,glint,3);
    path('M-27 -25 Q-18 -41 -5 -42 M-31 -5 Q-32 12 -38 21',null,'#fff0c3',6);
    polygon([[0,-17],[6,0],[20,6],[6,11],[0,29],[-6,11],[-20,6],[-6,0]],deep,metal,2);
    polygon([[0,-6],[5,6],[0,17],[-5,6]],glint);
  }
  // Shallow stone pores break up the painted areas without a noisy outer alpha edge.
  c.save();c.globalAlpha=.11;
  for(let i=0;i<1800;i++){
    const a=rand()*tau,r=242*Math.sqrt(rand());
    c.fillStyle=rand()<.5?'#604b38':'#fff8df';
    c.fillRect(Math.cos(a)*r,Math.sin(a)*r,.6+2.3*rand(),.45+1.3*rand());
  }
  c.restore();c.restore();
}
