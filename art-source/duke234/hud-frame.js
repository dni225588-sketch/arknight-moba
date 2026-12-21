if(artwork.dataset.hero==='duke234'){
  // The supplied story sprite has a square transparent canvas. Keep the face
  // between the actual team banner and the pool, clear of the central model.
  const stage=panel.querySelector('.draftSelection149s').getBoundingClientRect();
  const top=Math.max(stage.top,center.top),bottom=Math.min(stage.bottom,footer.top);
  const span=Math.max(40,bottom-top),phone=MOBILE_BOOT177||bounds.width<960;
  const size=Math.min(span*(phone?2.95:2.04),center.width*(phone?.88:.94));
  const focus=center.left-bounds.left+center.width*(phone?.717:.741);
  Object.assign(artwork.style,{inset:'auto',left:(focus-size*original.eye[0])+'px',
    top:(top-bounds.top+span*(phone?.085:.062))+'px',width:size+'px',height:size+'px'});
  artwork.style.setProperty('object-fit','contain','important');
  artwork.style.setProperty('object-position','50% 50%','important');
  // Override the broadcast theme's opaque rectangle only on this portrait.
  artwork.style.setProperty('background','radial-gradient(circle closest-side at 49% 20%,#9c1238 0%,#5e142b 72%,#c39975aa 72.3%,#68182d80 73%,#8d223d33 84%,transparent 100%)','important');
}
