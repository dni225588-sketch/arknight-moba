'use strict';
module.exports=function hud253(once){
 // Rows are a pure lookup. Do not query computed styles (which can flush
 // the whole document) until an active item is actually present.
 once(`if (!p || openPanel()) {if(!root.hidden || pending) clear(); return;}
    if (currentPlayer!==p.id) {clear(); currentPlayer=p.id;}
    const list=rows(p);
    if (!list.length) {if(!root.hidden || pending) clear(); return;}`,`const list=p&&rows(p);
    if (!list?.length || openPanel()) {if(!root.hidden || pending) clear(); return;}
    if (currentPlayer!==p.id) {clear(); currentPlayer=p.id;}`);
 // The chip values change every frame. Re-measure visibility on a layout
 // change, not on every number change. Never cache an invisible fallback.
 once('function update(rows,checkCoverage222=true){if(!ensure())',`let pcCoverage253=null;
function covered253(target){
 if(target!==pc||mobile()||!target.isConnected||target.hidden||
    typeof ResizeObserver==='undefined'||typeof IntersectionObserver==='undefined'||typeof MutationObserver==='undefined')return visible(target);
 let memo=pcCoverage253;
 if(!memo||memo.target!==target||memo.parent!==target.parentNode){
  if(memo){memo.layout.disconnect();memo.overlap.disconnect();memo.attrs.disconnect()}
  memo=pcCoverage253={target,parent:target.parentNode,due:0};
  const dirty=()=>{memo.due=0};
  memo.layout=new ResizeObserver(dirty);memo.layout.observe(target);
  memo.overlap=new IntersectionObserver(dirty);memo.overlap.observe(target);
  memo.attrs=new MutationObserver(dirty);
  for(let el=target;el;el=el.parentElement)
   memo.attrs.observe(el,{attributes:true,attributeFilter:['style','class','hidden']});
 }
 const now=performance.now();
 if(now<memo.due&&memo.w===innerWidth&&memo.h===innerHeight&&!memo.attrs.takeRecords().length)return true;
 const ok=visible(target);
 memo.due=ok?now+200:0;memo.w=innerWidth;memo.h=innerHeight;
 return ok;
}
function update(rows,checkCoverage222=true){if(!ensure())`);
 once('||visible(target)&&target.dataset.signature194===sig;', '||covered253(target)&&target.dataset.signature194===sig;');
 // Minor and major ticks never overlap at the original >=3px separation.
 once('for(let i=Math.max(100,Math.ceil(max/Math.max(1,Math.floor(barW/3))/100)*100),tickStep=i;Number.isFinite(max)&&i<max;i+=tickStep){const tx=left+barW*(i/max);uctx.strokeStyle=i%1e3===0?"rgba(0,0,0,.85)":"rgba(0,0,0,.4)";uctx.lineWidth=1;uctx.beginPath();uctx.moveTo(tx,top);uctx.lineTo(tx,top+barH);uctx.stroke()}',
 `if(Number.isFinite(max)&&max>100){
  const step=Math.max(100,Math.ceil(max/Math.max(1,Math.floor(barW/3))/100)*100);
  for(let major=0;major<2;major++){
   let drew=false;
   for(let i=step;i<max;i+=step){
    if((i%1000===0)!==!!major)continue;
    if(!drew){uctx.beginPath();drew=true}
    const tx=left+barW*(i/max);uctx.moveTo(tx,top);uctx.lineTo(tx,top+barH);
   }
   if(drew){uctx.lineWidth=1;uctx.strokeStyle=major?"rgba(0,0,0,.85)":"rgba(0,0,0,.4)";uctx.stroke()}
  }
 }`);
};
