if(OP250_SPEC[artwork.dataset.hero]){
  // BP is full-canvas and independent from deployment focus and native avatars.
  const stage=panel.querySelector('.draftSelection149s').getBoundingClientRect();
  const narrow=MOBILE_BOOT177||bounds.width<960||matchMedia('(pointer:coarse)').matches;
  const upper=Math.max(stage.top,center.top)-bounds.top;
  const lower=Math.min(stage.bottom,footer.top)-bounds.top;
  const span=Math.max(48,lower-upper);
  const size=Math.min(bounds.width*(narrow?.65:.8),span*(narrow?2.45:2.05));
  const x=center.left-bounds.left+center.width*(narrow?.73:.715);
  const y=upper+span*(narrow?.33:.29);
  Object.assign(artwork.style,{inset:'auto',left:(x-original.eye[0]*size)+'px',top:(y-original.eye[1]*size)+'px',width:size+'px',height:size+'px'});
  artwork.style.setProperty('object-fit','contain','important');
  artwork.style.setProperty('object-position','50% 50%','important');
}
