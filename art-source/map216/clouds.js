// Cloud sea in the same coordinate space as the view's background. The cliff material
// samples this very texture after projection, so it also works in split-size render targets.
function cloudSea216(root) {
  if(!cloudSea216.sky){
    const cv=document.createElement('canvas'),mobile=mobileDevice149o();
    const w=cv.width=mobile?896:1536,h=cv.height=mobile?608:1024;
    const ctx=cv.getContext('2d'),img=ctx.createImageData(w,h),rgba=img.data;
    let seed=812;
    const noise=Float32Array.from({length:65536},()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
    function at(x,y) {
      let i=x|0,j=y|0,k=(j*256+i)&65535,a=x-i,b=y-j;
      a*=a*(3-2*a);b*=b*(3-2*b);
      return (noise[k]*(1-a)+noise[(k+1)&65535]*a)*(1-b)
        +(noise[(k+256)&65535]*(1-a)+noise[(k+257)&65535]*a)*b;
    }
    // Pale sunlit mist over green-blue valleys, with cloud banks at several scales.
    const amps=[1,.58,.339,.197,.115,.067,.039,.023];
    for(let j=0,i=0;j<h;j++) for(let k=0;k<w;k++,i+=4) {
      const t=j/h,u=k/w;
      let a=0,x=u*5.36,y=t*7.15;
      for(let octave=0;octave<8;octave++,x*=2,y*=2)a+=(at(x,y)-.44)*amps[octave];
      const mist=Math.exp(-(((t-.73)*5.55)**2))*(.18+.27*at(12+u*6,t*4));
      const f=Math.min(.95,Math.max(0,(a+.12+mist*.51)*1.47)),g=1-f;
      const shadow=Math.max(0,t-.50)*2;
      rgba[i]=(148-28*t-45*shadow)*g+237*f;
      rgba[i+1]=(196-20*t-48*shadow)*g+240*f;
      rgba[i+2]=(197-16*t-46*shadow)*g+225*f;rgba[i+3]=255;
    }
    ctx.putImageData(img,0,0);
    const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;
    tex.userData.artShared180=true;tex.name='云冠 / 薄荷云海';cloudSea216.sky=tex;
  }
  scene.background=cloudSea216.sky;
  const mats=new Set();
  root.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])
    if(m?.userData?.cliff216)mats.add(m)});
  for(const m of mats){
    if(m.userData.cloud216)continue;
    const old=m.onBeforeCompile,prev=m.customProgramCacheKey();m.userData.cloud216=true;
    m.onBeforeCompile=function(shader,render){
      old.call(this,shader,render);
      shader.uniforms.sky216={value:cloudSea216.sky};
      const vary='varying vec4 projected216; varying vec3 rock216;\n';
      shader.vertexShader=vary+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nprojected216=gl_Position;rock216=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader=vary+'uniform sampler2D sky216;\n'+shader.fragmentShader.replace('#include <output_fragment>',`
        vec2 skyUV216=projected216.xy/projected216.w*.5+.5;
        vec3 cloud216=texture2D(sky216,skyUV216).rgb;
        float drift216=sin(rock216.x*.21+rock216.z*.23)*1.12+cos(rock216.z*.52-rock216.x*.35)*.43;
        float depth216=max(.0,-rock216.y+drift216);
        float veil216=smoothstep(2.1,26.5,depth216+(cloud216.g-.54)*3.6);
        vec3 diffuse216=mix(outgoingLight,vec3(.36,.56,.56),.12*smoothstep(1.,10.,depth216));
        outgoingLight=mix(diffuse216,cloud216,pow(veil216,1.04));
        #include <output_fragment>
      `);
    };
    m.customProgramCacheKey=()=>prev+'/mist-rim-216-v2';m.needsUpdate=true;
  }
  return {materials:mats.size,cloudSize:cloudSea216.sky.image.width};
}
