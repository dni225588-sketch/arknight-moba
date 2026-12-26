// OP250-10. Preserve E, normal attack, pet attacks, their gains and timers.
// The two Q samples share a source with E. Filter a copy only for Q.
const courtSoft250=new Map(),courtPlayed250={};
function veil250(input){
 if(courtSoft250.has(input))return courtSoft250.get(input);
 const rate=input.sampleRate,b=audioCtx.createBuffer(input.numberOfChannels,input.length,rate);
 const k=1-Math.exp(-TAU*2350/rate);
 for(let ch=0;ch<input.numberOfChannels;ch++){
  const src=input.getChannelData(ch),out=b.getChannelData(ch);
  let y=0,z=0;
  for(let i=0;i<src.length;i++){
   y+=k*(src[i]-y);z+=k*(y-z);
   out[i]=z*Math.min(1,i/(.028*rate),(src.length-1-i)/(.065*rate));
  }
 }
 courtSoft250.set(input,b);return b;
}
const courtShape250={
 // length, resonance, volume, attack, turbulence
 stun:[.35,142,.068,.020,.52], r:[.97,79,.164,.080,.55],
 column250:[.32,91,.084,.018,.41],columnPet250:[.235,105,.036,.025,.69],take:[.85,109,.105,.065,.38],
 return:[.66,86,.105,.05,.48],guard:[.83,122,.11,.035,.41],
 amberBreak:[.34,131,.068,.014,.78],q:[1.2,93,.076,.1,.80]
};
function wash250(ctx,action,row){
 const [length,freq,,fade,grit]=row,rate=22050,b=ctx.createBuffer(1,Math.floor(rate*length),rate);
 const out=b.getChannelData(0);
 let air=0,low=0,phase=0,seed=73331,drift=0;
 for(let i=0;i<out.length;i++){
  const t=i/rate,x=t/length;
  seed=(1664525*seed+1013904223)>>>0;
  air+=.33*(seed/2147483648-1-air);low+=.065*(air-low);drift+=.003*(low-drift);
  const a=Math.min(1,t/fade),w=a*a*(3-2*a)*(1-x)**2*(1+.33*Math.sin(11*x));
  const strike=action==='r'?t-.35:-1;
  const ripple=strike>0?Math.min(1,strike/.026)*Math.exp(-strike*7)*Math.min(1,(length-t)/.1):0;
  const tone=freq*(1+.28*Math.exp(-8*x)-.13*x+drift*1.55);
  phase+=TAU*tone/rate;
  const water=grit*(.53*(air-low)+2.05*low);
  out[i]=w*(water+.23*Math.sin(phase)+.105*Math.sin(phase*1.51+1.1))
      +ripple*(.31*Math.sin(phase*.91)+.42*air+.38*low);
 }
 return b;
}
function playWash250(action,e){
 const row=courtShape250[action];if(!row)return false;
 const ctx=audioCtx;
 if(!ctx||ctx.state!=='running'||document.hidden||sources.size>=9)return true;
 const now=ctx.currentTime,range=Math.min(Math.hypot(e.x-charX,e.z-charZ),Math.hypot(e.tx-charX,e.tz-charZ));
 // One cue for a whole fan of simultaneous stun or beam events.
 const gap=action==='columnPet250'?.34:action==='column250'?.24:action==='stun'?.17:.095;
 if(!(range<=55)||now-(audioAt[action]??-1)<gap)return true;
 audioAt[action]=now;
 const key='wash:'+action;
 if(!buffers.has(key))buffers.set(key,wash250(ctx,action,row));
 const src=ctx.createBufferSource(),g=ctx.createGain();
 src.buffer=buffers.get(key);g.gain.value=row[2]*(1-range/65);
 src.connect(g);g.connect(ctx.destination);
 trackCourtVoice234(src,g,action);src.start();sounds++;
 courtPlayed250[action]=(courtPlayed250[action]||0)+1;
 return true;
}
