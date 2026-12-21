// Original terminal cues. Resonators are [delay ms, Hz, decay ms, gain].
// Each sound is rendered once at the hardware sample rate and then reused.
function buttonVoice224(ac, kind) {
  const voices = {
    // [duration ms, contact amplitude, bass frequency, resonators]
    tap:     [ 94, .20, 270, [[0, 915, 13,.22],[1,1837, 8,.11],[4,1367, 16,.067]]],
    tab:     [118, .15, 320, [[0, 766, 11,.22],[7,1150,19,.20],[8,2308, 9,.047]]],
    select:  [153, .15, 297, [[0, 587, 24,.20],[2, 880,18,.096],[19,1318,23,.124],[27,1764,13,.046]]],
    confirm: [236, .14, 246, [[0, 440, 26,.20],[3, 661,27,.116],[44,880,37,.18],[46,1319,29,.102],[51,2207,13,.039]]],
    back:    [150, .13, 211, [[0, 830, 16,.18],[0,1245,11,.060],[26,554,24,.18],[27,277,24,.102]]],
    alert:   [164, .19, 196, [[0, 370, 15,.23],[1, 761,11,.125],[47,370,17,.18],[48,754,10,.077]]],
    combat:  [ 55, .10, 236, [[0, 666,  9,.13],[0,1664, 5,.052]]]
  };
  const [ms, click, bass, partials] = voices[kind];
  const rate=ac.sampleRate, buffer=ac.createBuffer(1,Math.ceil(ms*.001*rate),rate);
  const wave=buffer.getChannelData(0), tau=Math.PI*2;
  let seed=74723, low=0, mid=0;
  for(let i=0;i<wave.length;i++){
    const t=i/rate;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1;
    mid+=.55*(noise-mid);low+=.15*(mid-low);
    const contact=(mid-low)*click*Math.exp(-t*415)*1.9;
    const thump=Math.sin(tau*(bass*t+.94*(1-Math.exp(-t*320))))*Math.exp(-t*115);
    wave[i]=(contact+thump*(kind==='combat'?.12:.23))*Math.min(1,t*7500);
  }
  for(const [delay,hz,decay,amp] of partials){
    const start=Math.round(delay*.001*rate);
    for(let i=start;i<wave.length;i++){
      const t=(i-start)/rate;
      wave[i]+=amp*Math.sin(tau*hz*t)*Math.min(1,1250*t)*Math.exp(-t*1000/decay);
    }
  }
  // No abrupt cut at the end of a short tail.
  const fade=Math.ceil(rate*.004);
  for(let i=0;i<fade;i++)wave[wave.length-1-i]*=i/fade;
  return buffer;
}
