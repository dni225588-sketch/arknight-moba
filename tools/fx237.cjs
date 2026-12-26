'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

// Three legacy pose handlers execute BEFORE the local actor swap. On the
// first possession frame, hero still points to HEROES.duke234. Writing the
// victim's attack there breaks the return animation (e.g. Skill_1_Loop).
// Preserve the new actor's default until it owns the view on the next tick.
function guardPossession(rt) {
  for (const assignment of ['hero.atkAnim=a;', 'hero.atkAnim=atk;', "{hero.atkAnim=attack||'Attack_Loop';"]) {
    const needle = 'if(u.id===LAN.id)' + assignment;
    assert(rt.includes(needle) && rt.indexOf(needle) === rt.lastIndexOf(needle), needle);
    rt = rt.replace(needle,"if(u.id===LAN.id&&hero.key!=='duke234')" + assignment);
  }
  return rt;
}

// All art edits stay in the visual module. Leave the ammo override, poses,
// material decoding, native mixer and original simulation intact.
exports.patch = function patch(runtime) {
  const left = '/* DUKE234_VISUAL_BEGIN */', right = '/* DUKE234_VISUAL_END */';
  const begin = runtime.indexOf(left), end = runtime.indexOf(right);
  assert(begin >= 0 && end > begin && begin === runtime.lastIndexOf(left) && end === runtime.lastIndexOf(right));
  const source = runtime.slice(begin, end).replace(/\r\n/g,'\n');
  const ink = fs.readFileSync(path.join(__dirname,'../art-source/duke237/court.js'),'utf8').trim().replace(/\r\n/g,'\n');
  const from = source.indexOf(' function fracture(x,y,r,f,count){');
  const to = source.indexOf(' function pointOf(id){');
  assert(from > 0 && to > from && source.includes('function bloodLance(') && !source.includes('struck237'));
  let code = source.slice(0,from) + ' ' + ink + '\n' + source.slice(to);
  function replace(needle, value) {
    assert(code.indexOf(needle) !== -1 && code.indexOf(needle) === code.lastIndexOf(needle), needle);
    code = code.replace(needle, () => value);
  }
  replace("a.tx=e.tx;a.tz=e.tz;break;", "a.tx=e.tx;a.tz=e.tz;a.struck237=true;a.at=Math.min(a.at,clock-.35);break;");
  replace("AVG_blood_07:'#fc2240',AVG_flow_01:'#63041e',trail_05:'#ff3959',star_05:'#ffe4da',ray_78_2:'#f70332',trail_47_AVG:'#ff8f92'",
          "AVG_blood_07:'#a90218',AVG_flow_01:'#270719',trail_05:'#e30921',star_05:'#ffd5ad',ray_78_2:'#db001c',trail_47_AVG:'#ee2032'");
  // Ground haze first, traveling skills second, then local hits / births.
  // Do not sort the event queue: insertion order is used to match R casts.
  replace("  for(let i=effects.length-1;i>=0;i--){\n   const a=effects[i],t=", "  for(let layer=0;layer<3;layer++)for(let i=effects.length-1;i>=0;i--){\n   const a=effects[i];if(layer!==(a.action==='q'||a.action==='e'?0:a.action==='r'||a.action==='attack'?1:2))continue;\n   const t=");
  replace("for(let i=0;i<3;i++)crescent(.90,.10,i*TAU/3+.18,1.81,'#3a071d','#f1314b');",
          "wash237(.92,clock*.62,5.1,.19,clock,ink237);wash237(.90,clock*.62+.38,3.25,.074,clock,edge237);");
  replace("for(let i=0;i<8;i++)arc(0,0,.87,clock+i*TAU/8,clock+i*TAU/8+.51,.058,'#fdd37f');",
          "for(let i=0;i<3;i++){const k=clock+i*TAU/3;wash237(.97,k,1.91,.31,clock,ink237);wash237(.96,k+.12,1.58,.102,clock,'#ff3a35');}");
  return guardPossession(runtime.slice(0,begin) + code + runtime.slice(end));
};
