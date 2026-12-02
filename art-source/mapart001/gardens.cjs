'use strict';
const assert = require('node:assert/strict');

function mapArt001LeafSprite(nativeLeaf) {
  const sprite = document.createElement('canvas');
  sprite.width = 640; sprite.height = Math.round(sprite.width * nativeLeaf.height / nativeLeaf.width);
  const face = sprite.getContext('2d');
  face.scale(sprite.width / 256, sprite.height / 256);
  face.drawImage(nativeLeaf, -3, 17, 262, 238);
  face.globalCompositeOperation = 'source-atop';
  const shade = face.createLinearGradient(0, 27, 0, 252);
  shade.addColorStop(0, 'rgba(190,163,91,.21)'); shade.addColorStop(.42, 'rgba(73,118,93,.28)'); shade.addColorStop(1, 'rgba(35,70,66,.65)');
  face.fillStyle = shade; face.fillRect(0, 0, 256, 256); face.globalCompositeOperation = 'source-over';
  const leaf = (x,y,dx,dy,width,turn,tone) => {
    const spineX=x+dx*.36+turn,spineY=y+dy*.72,endX=x+dx,endY=y+dy;
    const gradient=face.createLinearGradient(x,y,endX,endY);
    gradient.addColorStop(0,'#335a51');gradient.addColorStop(.40,tone);gradient.addColorStop(1,'#b2bb8c');
    face.beginPath(); face.moveTo(x,y); face.quadraticCurveTo(spineX-width,spineY,endX,endY);
    face.quadraticCurveTo(spineX+width,spineY+width*.38,x,y);face.closePath();face.fillStyle=gradient;face.fill();
    face.beginPath();face.moveTo(x,y);face.quadraticCurveTo(spineX,spineY,endX,endY);
    face.strokeStyle='rgba(208,204,144,.45)';face.lineWidth=.85;face.stroke();
  };
  leaf(72,249,-65,-115,18,-12,'#59836d');leaf(85,250,-45,-178,13,11,'#5c8872');
  leaf(105,251,-25,-139,22,-30,'#668e71');leaf(130,251,34,-188,15,-8,'#729478');
  leaf(152,251,59,-124,21,17,'#527c69');leaf(171,252,74,-103,17,18,'#668c73');
  leaf(119,253,-58,-100,17,-17,'#547d67');
  for (const [x,y,lean,scale] of [[93,28,-11,1],[166,49,14,.80]]) {
    face.save();face.translate(x,y);face.rotate(lean*Math.PI/180);face.scale(scale,scale);
    face.strokeStyle='#aca979';face.lineWidth=1.55;face.beginPath();face.moveTo(0,0);face.quadraticCurveTo(6,73,-9,154);face.stroke();
    for (let node=0;node<6;node++) {
      const sign=node%2?-1:1;
      face.beginPath();face.moveTo(1,6+node*3.1);face.quadraticCurveTo(sign*6,-1+node*3.1,sign*6.5,-6+node*3.1);
      face.quadraticCurveTo(sign*2, -2+node*3.1,1,6+node*3.1);face.fillStyle=node<2?'#d9cda1':'#b9b789';face.fill();
    }
    face.restore();
  }
  return sprite;
}

function mapArt001BotanicPavement(ctx, map) {
  if (!mapArt001Sanctuary(map)) return;
  for (const camp of map.camps || []) {
    ctx.save();ctx.translate(camp.x,camp.z);ctx.rotate((camp.team==='E'?Math.PI:0)+Math.PI*.25);
    for(const side of [-1,1]) {
      ctx.save();ctx.scale(side,1);ctx.translate(6.45,.55);ctx.rotate(-.33);
      const edge='#8c917b',glass=camp.kind==='red'?'#ae927e':camp.kind==='blue'?'#7d9f9c':'#8c9f88';
      mapArt001Stone(ctx,[[0,-3.45],[1.30,-1.88],[1.19,2.55],[0,3.2],[-1.19,2.55],[-1.3,-1.88]],'#adb2a0',edge,.17);
      ctx.lineWidth=.14;ctx.strokeStyle='#958b6f';ctx.beginPath();ctx.moveTo(0,2.7);ctx.quadraticCurveTo(-.30,.8,0,-2.6);ctx.stroke();
      for(let index=0;index<3;index++) {
        const z=1.80-index*1.08;
        ctx.beginPath();ctx.moveTo(-.06,z);ctx.quadraticCurveTo(-1.02,z-.10,-.91,z-.9);ctx.quadraticCurveTo(-.32,z-.88,-.06,z);
        ctx.moveTo(.01,z-.29);ctx.quadraticCurveTo(.93,z-.39,.84,z-1.03);ctx.quadraticCurveTo(.26,z-.96,.01,z-.29);ctx.fillStyle=glass;ctx.fill();
      }
      mapArt001Stone(ctx,[[0,-2.89],[.26,-2.5],[0,-2.0],[-.26,-2.5]],'#c6b48b',null);
      ctx.restore();
    }
    ctx.restore();
  }
}

function operations() {
  const start='function grassShared188() {',cache='if (GRASS188.shared?.source === functionalBrushImage162) return GRASS188.shared;';
  const instance='mesh.setColorAt(slot, new THREE.Color().setScalar(.94 + .06 * (.5 + .5 * Math.sin(p.x * 1.7 + p.z * .73))));';
  const field='const spots = [], perBrush = [], stepX = mobile ? 1.16 : 1.06, stepZ = mobile ? 1.08 : .99;';
  const width='const half = width * (j ? .88 : 1) * .5;',ground='function mapArt001Gardens(ctx, map) {';
  return [[start,mapArt001LeafSprite.toString()+'\n'+start],
    [cache,'const garden001 = mapArt001Sanctuary(MAP);\n  if (GRASS188.shared?.source === functionalBrushImage162 && GRASS188.shared.garden001 === garden001) return GRASS188.shared;'],
    ['const texture = new THREE.Texture(functionalBrushImage162);','const texture = new THREE.Texture(garden001 ? mapArt001LeafSprite(functionalBrushImage162) : functionalBrushImage162);'],
    ['GRASS188.shared = { source: functionalBrushImage162,','GRASS188.shared = { garden001, source: functionalBrushImage162,'],
    [field,'const garden001 = mapArt001Sanctuary(MAP);\n  const spots = [], perBrush = [], stepX = garden001 ? (mobile ? 1.10 : .97) : (mobile ? 1.16 : 1.06), stepZ = garden001 ? (mobile ? 1.00 : .91) : (mobile ? 1.08 : .99);'],
    [width,'const half = width * (j ? .88 : 1) * .5 * (garden001 ? (j ? 1.11 : 1.18) : 1);'],
    [instance,`if (shared.garden001) {
        const group=.5+.5*Math.sin(p.x*.72+p.z*.49), tier=j ? .85 : 1;
        mesh.setColorAt(slot,new THREE.Color((.88+.13*group)*tier,(.93+.06*group)*tier,(.91-.12*group)*tier));
      } else `+instance],
    [ground,mapArt001BotanicPavement.toString()+'\n'+ground],
    ['  mapArt001Cloister(ctx, map);','  mapArt001Cloister(ctx, map);\n  mapArt001BotanicPavement(ctx,map);']];
}
function rewrite(text, undo) {
  const pairs=operations();
  if(undo)pairs.reverse();
  for(const pair of pairs){const [before,after]=undo?pair.reverse():pair;assert.equal(text.split(before).length,2,'Unique garden anchor required: '+before.slice(0,65));text=text.replace(before,()=>after);}
  return text;
}
module.exports={transform:text=>rewrite(text,false),strip:text=>rewrite(text,true)};
