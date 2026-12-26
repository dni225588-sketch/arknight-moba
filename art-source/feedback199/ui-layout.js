'use strict';
function place199(anchor,width,height,reserved,viewport){
 const pad=2,stepY=height+4,stepX=width+5,offsets=[];
 // Nearest legal box wins. Search is bounded, with a fast exit for an empty
 // neighbourhood; model silhouettes and already drawn bars share this grid.
 const near=reserved.filter(r=>r.x+r.w>=anchor.x-stepX*3&&r.x<=anchor.x+stepX*3&&r.y+r.h>=anchor.y-stepY*15&&r.y<=anchor.y+height+pad);
 for(let row=0;row<15;row++)for(const column of[0,-1,1,-2,2])offsets.push({row,column,cost:Math.hypot(column*stepX,row*stepY)});
 offsets.sort((a,b)=>a.cost-b.cost||a.row-b.row||Math.abs(a.column)-Math.abs(b.column));
 let best=null;
 for(const off of offsets){
  const x=Math.max(3,Math.min(viewport.width-width-3,anchor.x-width/2+off.column*stepX)),y=Math.max(3,anchor.y-height-off.row*stepY);
  let area=0;for(const r of near)area+=Math.max(0,Math.min(x+width+pad,r.x+r.w)-Math.max(x-pad,r.x))*Math.max(0,Math.min(y+height+pad,r.y+r.h)-Math.max(y-pad,r.y));
  const candidate={x,y,w:width,h:height,area,distance:Math.hypot(x+width/2-anchor.x,y+height-anchor.y),row:off.row,column:off.column};
  if(!best||area<best.area||area===best.area&&candidate.distance<best.distance)best=candidate;
  if(area===0)return candidate;
 }return best;
}
module.exports={place199};
