// PM-02. Pure whole-match score. Only complete, trusted solo results enter here.
// The integer score is in tenths. The result of each axis is already in 0..100.
function rate257(input) {
  const schema=1;
  if(!input || !['A','E'].includes(input.winner) || !Number.isSafeInteger(input.seconds) ||
      input.seconds<0 || input.seconds>86400 || !Array.isArray(input.players))return null;
  const solo=['duel','hexDuel','dukeTrial','regentTrial'].includes(input.mode);
  if(!solo && !['standard','hex'].includes(input.mode))return null;
  const rows=input.players, size=solo?2:10;
  const columns=['level','kills','deaths','assists','cs','gold','worth','damage','taken',
    'building','epic','heals','shields','control'];
  const key=x=>typeof x==='string' && x.length>0 && x.length<=96;
  if(rows.length!==size || rows.some(p=>!p || !key(p.id) || !key(p.hero) ||
      !['A','E'].includes(p.team) || columns.some(k=>!Number.isSafeInteger(p[k]) ||
        p[k]<0 || p[k]>1e9) || p.level<1 || p.level>18 || p.gold>p.worth) ||
     new Set(rows.map(p=>p.id)).size!==size || rows.filter(p=>p.team==='A').length!==size/2)return null;
  // Damage, cooperation (duel: exchanges), survival, objectives, resources.
  const weights={
    top:[23,19,27,17,14],jungle:[22,22,17,25,14],mid:[30,22,14,16,18],
    bot:[32,16,14,18,20],support:[12,40,28,12,8],flex:[23,23,20,18,16],
    duel:[29,19,19,21,12]
  };
  const time=Math.max(1,input.seconds/60);
  const clamp=v=>Math.max(0,Math.min(100,Math.round(v)));
  const band=v=>v>=95?'S+':v>=90?'S':v>=85?'S−':v>=80?'A+':v>=75?'A':v>=70?'A−':
    v>=65?'B+':v>=60?'B':v>=55?'B−':v>=50?'C+':v>=40?'C':'D';
  const total=(xs,f)=>xs.reduce((v,p)=>v+f(p),0);
  const mean=f=>total(rows,f)/size;
  const objective=p=>p.building+0.35*p.epic;
  const help=p=>p.heals+Math.min(0.35*p.shields,time*150)+250*p.control;
  const kd=p=>p.kills+p.assists;
  const kills={};
  for(const team of ['A','E'])kills[team]=total(rows.filter(p=>p.team===team),p=>p.kills);
  // The field mean gives context; a lower bound avoids maxing an axis on a tap.
  const scaled=(value,avg,floor)=>clamp(68*Math.sqrt(value/Math.max(avg,floor*time)));
  const damage=mean(p=>p.damage),incoming=mean(p=>p.taken),push=mean(objective);
  const worth=mean(p=>p.worth),cs=mean(p=>p.cs),helped=mean(help);
  const players=rows.map(p=>{
    const role=solo?'duel':typeof p.role==='string' &&
      Object.prototype.hasOwnProperty.call(weights,p.role) && p.role!=='duel'?p.role:'flex';
    const supp=role==='support',jungle=role==='jungle';
    const participation=solo||!kills[p.team]?-1:clamp(100*kd(p)/kills[p.team]);
    const output=scaled(p.damage,damage*(supp?0.65:1),supp?140:260);
    const utility=scaled(help(p),helped,100);
    const engagement=clamp(Math.max(0,participation)*1.6);
    const duel=clamp(50*p.damage/Math.max(p.taken,100*time)+16*(p.kills-p.deaths)/time+
      Math.min(15,10*p.control/time));
    const cooperation=solo?duel:supp?clamp(0.4*engagement+0.6*utility):
      clamp(0.6*engagement+0.4*Math.max(utility,engagement*0.75));
    const survival=100/(1+2.4*p.deaths/time);
    const pressure=scaled(p.taken,incoming,220);
    const defense=clamp(survival*(0.62+0.0038*pressure));
    const structure=scaled(objective(p),push*(supp?0.5:1),supp?30:60);
    const farm=scaled(p.cs,cs*(supp?0.35:jungle?0.75:1),supp?0.4:1.5);
    const value=scaled(p.worth,worth*(supp?0.7:1),140);
    const economy=clamp((supp?0.8:0.55)*value+(supp?0.2:0.45)*farm);
    // Passive gold, taking damage and CS alone cannot produce a grade. A thin
    // contribution also scales down the survival and wealth axes together.
    const impact=Math.max(p.damage+help(p)+objective(p),kd(p)*500);
    const factor=Math.min(1,impact/(time*150));
    const why=input.seconds<180?'short':impact<time*20?'inactive':'';
    const points=[output,cooperation,clamp(defense*factor),structure,clamp(economy*factor)];
    const w=weights[role];
    const score10=why?-1:clamp(total(points.map((v,i)=>v*w[i]),n=>n)/100);
    const row={id:p.id,team:p.team,hero:p.hero,role};
    for(const k of columns)row[k]=p[k];
    return {...row,participation,points,weights:w.slice(),score10,grade:why?'—':band(score10),
      why,rank:0,award:'',badges:[]};
  });
  if(!solo)for(const team of ['A','E']){
    const group=players.filter(p=>p.team===team && p.score10>=0);
    for(const p of group){
      p.rank=1+group.filter(q=>q.score10>p.score10).length;
      if(p.rank===1)p.award=team===input.winner?'MVP':'SVP';
    }
    for(const [name,f] of [['damage',p=>p.damage],['assist',p=>p.assists],['tank',p=>p.taken],
       ['siege',p=>p.building],['epic',p=>p.epic],['heal',p=>p.heals],['control',p=>p.control]]){
      const top=Math.max(0,...group.map(f));
      if(top>0)for(const p of group)if(f(p)===top)p.badges.push(name);
    }
  }
  return {schema,seconds:input.seconds,mode:input.mode,winner:input.winner,players};
}
