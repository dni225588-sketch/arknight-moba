'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const files=['base.css','selection.css','hud.css','panels.css','draft.css','encounter.css','filigree.cjs','halo-selection.css','halo-draft.css','halo-hud.css','halo-panels.css','selection.js','panels.js','draft.js','duel.webp','church2.webp','arena.webp','duelend.webp','churchfull.webp'];
const read=f=>fs.readFileSync(path.join(__dirname,f)),text=f=>read(f).toString('utf8');
function html(source){
  const css=require('./filigree.cjs')+'\n'+files.filter(f=>f.endsWith('.css')).map(text).join('\n').replace(/url\((arena|church2|duel|duelend|churchfull)\.webp\)/g,(_,name)=>'url(data:image/webp;base64,'+read(name+'.webp').toString('base64')+')');
  const anchor=source.indexOf('</section>',source.indexOf('id="deploymentLoad"'));
  assert(anchor>0);const start=anchor+'</section>'.length;
  const head=source.slice(0,start).replace('<html lang="zh-CN" class="prts12">','<html lang="zh-CN" class="prts12 ui221">');
  assert(head.includes('prts12 ui221'));
  const tail=source.slice(start).replace('</body>',()=>'<script id="ui221-behavior">'+text('selection.js')+'\n'+text('panels.js')+'</script>\n</body>');
  return head+'\n<style id="ui221-theme">'+css+'</style>\n<script id="ui221-loading">'+text('draft.js')+'</script>'+tail;
}
function runtime(source){
  // Align client-facing names and mark shortcuts for desktop only. The authoritative LAN room name, the
  // gameplay catalog, all game data and the embedded core remain unchanged.
  const patches=[
   ['关闭 / Tab</button>','关闭<span class="shortcut221"> / Tab</span></button>'],
   ['关闭 B</button>','关闭<span class="shortcut221"> B</span></button>',2],
   ['if(map)map.textContent=mapBy17(chosenMap17).name;', 'if(map)map.textContent=duelTitle220(mapBy17(chosenMap17));'],
   ['mobileScoreSubtitle156(MAP.name+', 'mobileScoreSubtitle156(duelTitle220(MAP)+'],
   ["document.getElementById('draftMap149s').textContent=C.mode==='local'?MAP.name:","document.getElementById('draftMap149s').textContent=C.mode==='local'?duelTitle220(MAP):"],
   ['部署确认<small>"+lanEsc((typeof MAP!=="undefined"&&MAP.name)||"")','部署确认<small>"+lanEsc((typeof MAP!=="undefined"&&duelTitle220(MAP))||"")'],
   ['战术提示 / 友方干员、小兵与防御塔共享视野。Y 引导回城。','战术提示 / 友方干员、小兵与防御塔共享视野。回城键可在设置中查看。',2]
  ];
  let s=source;
  for(const [a,b,n=1] of patches){assert.equal(s.split(a).length,n+1,a);s=s.replaceAll(a,b)}
  let check=s;
  for(const [a,b] of patches.reverse())check=check.replaceAll(b,a);
  assert(source===check);return s;
}
module.exports={html,runtime,files};
