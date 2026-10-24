/* MOBILE_STATUS193_BEGIN */
(function installMobileStatus193(){
 'use strict';
 const originals=new WeakMap(),signatures=new WeakMap();
 const isMobile=()=>!!((typeof MOBILE_BOOT177!=='undefined'&&MOBILE_BOOT177)||(typeof mobileDevice149o==='function'&&mobileDevice149o()));
 const visibleRect=el=>{if(!el||el.hidden)return null;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight?r:null;};
 function safeInsets(){const s=getComputedStyle(document.documentElement),read=k=>Math.max(0,parseFloat(s.getPropertyValue('--m-safe-'+k))||0);return{left:read('left'),right:read('right'),bottom:read('bottom')};}
 function measure(){
  const safe=safeInsets(),bar=visibleRect(document.getElementById('mobileBar149o')),tools=['mobileRecall149o','mobileSummon0','mobileSummon1','mobileSummon2'].map(id=>visibleRect(document.getElementById(id))).filter(Boolean),validBar=bar&&bar.height<=96?bar:null;
  const top=validBar?.top??(tools.length?Math.min(...tools.map(r=>r.top)):innerHeight-safe.bottom-60),center=validBar?validBar.left+validBar.width/2:tools.length?(Math.min(...tools.map(r=>r.left))+Math.max(...tools.map(r=>r.right)))/2:innerWidth*.54;
  const bottom=Math.max(safe.bottom+60,innerHeight-top+10),height=32,y0=innerHeight-bottom-height,y1=innerHeight-bottom,left=safe.left+8,right=innerWidth-safe.right-8;
  const obstacles=['mobileStick149o','mobileAttack149o','mobileSkill0','mobileSkill1','mobileSkill2','mobileLearn0','mobileLearn1','mobileLearn2'].map(id=>visibleRect(document.getElementById(id))).filter(r=>r&&r.bottom>y0-4&&r.top<y1+4).map(r=>[Math.max(left,r.left-6),Math.min(right,r.right+6)]).filter(r=>r[1]>r[0]).sort((a,b)=>a[0]-b[0]);
  const gaps=[];let cursor=left;for(const[a,b]of obstacles){if(a>cursor)gaps.push([cursor,a]);cursor=Math.max(cursor,b);}if(cursor<right)gaps.push([cursor,right]);
  let chosen=null;for(const[a,b]of gaps){const width=Math.min(240,b-a),x=Math.max(a,Math.min(b-width,center-width/2)),score=width*4-Math.abs(x+width/2-center);if(!chosen||score>chosen.score)chosen={left:x,width,score};}
  // Existing controls leave a generous lower-center slot at supported sizes.
  // If a future layout has no slot, hide this optional display over controls.
  return chosen&&chosen.width>=96?{left:chosen.left,bottom,width:chosen.width,maxHeight:height}:null;
 }
 function place(el){
  if(!isMobile()){if(originals.has(el)){el.style.cssText=originals.get(el);originals.delete(el);}delete el.dataset.mobileStatus193;return false;}
  if(!originals.has(el))originals.set(el,el.style.cssText);
  const box=measure();el.dataset.mobileStatus193='true';if(!box){el.hidden=true;return true;}
  Object.assign(el.style,{position:'fixed',left:box.left+'px',right:'auto',top:'auto',bottom:box.bottom+'px',transform:'none',width:box.width+'px',maxWidth:'240px',height:'auto',maxHeight:'32px',boxSizing:'border-box',display:'flex',flexWrap:'wrap',justifyContent:'center',alignContent:'center',columnGap:'6px',rowGap:'2px',padding:'2px 5px',font:'10px/12px Microsoft YaHei,sans-serif',whiteSpace:'normal',overflow:'hidden',pointerEvents:'none',borderRadius:'4px'});
  return true;
 }
 function update(el,items,desktopText){
  if(!isMobile()){place(el);if(el.textContent!==desktopText)el.textContent=desktopText;signatures.delete(el);return desktopText;}
  const chips=items.filter(Boolean),text=chips.join(' · '),signature=chips.join('\u0000');
  if(signatures.get(el)!==signature){el.replaceChildren(...chips.map(value=>{const chip=document.createElement('span');chip.textContent=value;chip.style.cssText='display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:12px;';return chip;}));signatures.set(el,signature);}
  if(!chips.length)el.hidden=true;place(el);return text;
 }
 window.__MOBILE_STATUS193=Object.freeze({isMobile,measure,place,update});
})();
/* MOBILE_STATUS193_END */
