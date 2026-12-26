'use strict';
// Bounded screen-space layout only; no unit coordinate or combat changes.
function place(anchor,width,height,reserved,viewport,stableRow){
 const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
 const candidates=[];for(let row=0;row<3;row++)for(const column of[0]){
  if(Number.isInteger(stableRow)&&row!==stableRow)continue;
  const x=Math.max(3,Math.min(viewport.width-width-3,anchor.x-width/2+column*(width+3))),y=Math.max(3,anchor.y-height-row*(height+3));
  const box={x,y,w:width,h:height},area=reserved.reduce((n,r)=>n+overlap({x:x-1,y:y-1,w:width+2,h:height+2},r),0),distance=Math.hypot(x+width/2-anchor.x,y+height-anchor.y);
  candidates.push({...box,area,distance,row,column});
 }
 candidates.sort((a,b)=>a.area-b.area||a.distance-b.distance||a.row-b.row||a.column-b.column);return candidates[0];
}
module.exports={place};
