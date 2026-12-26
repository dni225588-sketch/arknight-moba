'use strict';

const assert = require('node:assert/strict');

function sanctuaryArchitecture001(root) {
  if (MAP.id !== 'sanctuary-forest-185' || !root || root.userData.mapArt001Architecture) return;
  const cache = sanctuaryArchitecture001.cache || (sanctuaryArchitecture001.cache = new WeakMap());
  function tracery() {
    if (sanctuaryArchitecture001.atlas) return sanctuaryArchitecture001.atlas;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const pen = canvas.getContext('2d');
    pen.fillStyle = '#000'; pen.fillRect(0, 0, 512, 512);
    function polygon(points, color, width) {
      pen.beginPath(); points.forEach(([x, y], index) => index ? pen.lineTo(x, y) : pen.moveTo(x, y)); pen.closePath();
      if (width) { pen.strokeStyle = color; pen.lineWidth = width; pen.stroke(); }
      else { pen.fillStyle = color; pen.fill(); }
    }
    function octagon(radius, trim) {
      return [[-radius + trim,-radius],[radius-trim,-radius],[radius,-radius+trim],[radius,radius-trim],
        [radius-trim,radius],[-radius+trim,radius],[-radius,radius-trim],[-radius,-radius+trim]];
    }
    function rose() {
      polygon(octagon(42, 17), '#e30000');
      polygon(octagon(40, 16), '#00c300', 2.8);
      for (let lobe = 0; lobe < 8; lobe++) {
        pen.save(); pen.rotate(lobe * Math.PI / 4);
        pen.beginPath(); pen.moveTo(0, -32); pen.bezierCurveTo(12, -23, 9, -12, 0, -6);
        pen.bezierCurveTo(-9, -12, -12, -23, 0, -32); pen.closePath();
        pen.fillStyle = lobe % 2 ? '#00007f' : '#0000f6'; pen.fill();
        pen.lineWidth = 2.6; pen.strokeStyle = '#00d800'; pen.stroke();
        pen.restore();
      }
      polygon([[0,-8],[8,0],[0,8],[-8,0]], '#00ff00');
    }
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      pen.save(); pen.translate(col * 128 + 64, row * 128 + 64);
      polygon(octagon(57, 7), '#5e0000', 2.6);
      for (let corner = 0; corner < 4; corner++) {
        pen.save(); pen.rotate(corner * Math.PI / 2);
        polygon([[-49,-49],[-34,-49],[-41,-45],[-45,-41],[-49,-34]], '#008b00');
        pen.restore();
      }
      if ((row === 0 && col === 1) || (row === 2 && col === 3)) rose();
      else if ((row + col) % 2 === 0) {
        polygon([[0,-11],[9,0],[0,11],[-9,0]], '#a80000');
        polygon([[0,-7],[5,0],[0,7],[-5,0]], '#009800');
      }
      pen.restore();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.name = 'Sanctuary / cathedral intarsia mask';
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.flipY = false;
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    texture.userData.heroShared179 = texture.userData.artShared180 = true;
    sanctuaryArchitecture001.atlas = texture;
    return texture;
  }
  function finish(original, roof) {
    let pair = cache.get(original);
    if (!pair) { pair = new Map(); cache.set(original, pair); }
    if (pair.has(roof)) return pair.get(roof);
    const material = original.clone(), priorKey = original.customProgramCacheKey();
    material.name = original.name + (roof ? ' / sanctuary stonemasons' : ' / sanctuary arcade');
    const mask = roof ? tracery() : null;
    material.onBeforeCompile = function(shader, device) {
      original.onBeforeCompile.call(original, shader, device);
      const entry = '#include <begin_vertex>', end = '#include <alphatest_fragment>';
      if (!shader.vertexShader.includes(entry) || !shader.fragmentShader.includes(end)) throw Error('Sanctuary architectural shader changed');
      shader.vertexShader = 'varying vec4 vMasonry001;\n' + shader.vertexShader.replace(entry, entry +
        '\nvMasonry001=vec4(position,normal.y);');
      const common = `
vec3 artBlue001 = vec3(.095,.28,.31), artRed001 = vec3(.36,.13,.095);
float artDistrict001 = smoothstep(-32.,32.,vMasonry001.x+vMasonry001.z);
vec3 artEnamel001 = mix(artBlue001,artRed001,artDistrict001);
float artValue001 = dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
`;
      const finishRoof = `
vec3 artInlay001 = texture2D(uTracery001,vMasonry001.xz / vec2(17.6,12.8)).rgb;
float artUp001 = smoothstep(.65,.96,vMasonry001.w);
vec3 artStone001 = mix(diffuseColor.rgb,(artValue001+.016)*vec3(1.12,1.025,.88),.76);
vec3 artGlaze001 = artEnamel001 * (.48 + .95*artValue001);
artStone001 = mix(artStone001,(artValue001+.03)*vec3(.48,.58,.60),artInlay001.r*.88*artUp001);
artStone001 = mix(artStone001,artGlaze001,artInlay001.b*.89*artUp001);
artStone001 = mix(artStone001,vec3(.62,.42,.17)*(.60+.78*artValue001),artInlay001.g*.91*artUp001);
diffuseColor.rgb = artStone001;
`;
      const finishWall = `
float artH001 = max(0.,vMasonry001.y);
float artWall001 = 1.-smoothstep(.46,.91,vMasonry001.w);
float artPlinth001 = (1.-smoothstep(.48,.72,artH001))*artWall001;
float artFreeze001 = smoothstep(1.94,2.00,artH001)*(1.-smoothstep(2.35,2.41,artH001))*artWall001;
float artRails001 = (smoothstep(1.86,1.90,artH001)*(1.-smoothstep(1.97,2.01,artH001))+
 smoothstep(2.34,2.38,artH001)*(1.-smoothstep(2.44,2.49,artH001)))*artWall001;
vec3 artMason001 = mix(diffuseColor.rgb,(artValue001+.027)*vec3(1.16,1.055,.90),.66);
artMason001 = mix(artMason001,(artValue001+.04)*vec3(.43,.56,.59),artPlinth001*.89);
artMason001 = mix(artMason001,artEnamel001*(.40+artValue001),artFreeze001*.87);
diffuseColor.rgb = mix(artMason001,vec3(.55,.37,.17)*(.42+artValue001),artRails001*.93);
`;
      if (roof) shader.uniforms.uTracery001 = { value: mask };
      shader.fragmentShader = 'varying vec4 vMasonry001;\n' + (roof ? 'uniform sampler2D uTracery001;\n' : '') +
        shader.fragmentShader.replace(end, end + common + (roof ? finishRoof : finishWall));
    };
    material.customProgramCacheKey = () => priorKey + '/sanctuary-art001-' + (roof ? 'marquetry' : 'arcade');
    pair.set(roof, material);
    return material;
  }
  const changed = [];
  for (const object of root.children) {
    const roof = object.name === 'City188 / white jungle coping and carved height nodes';
    const facade = ['Church186 / original church modules','Church186 / sealed native stone terraces','City187 / boundary / stone',
      'City187 / boundary / church','City187 / boundary / latelan','City187 / boundary / unreal',
      'City187 / native church court and lane architecture','City187 / native latelan court and lane architecture',
      'City187 / native unreal court and lane architecture'].includes(object.name);
    if (!(roof || facade) || !object.isMesh || !object.userData.arkOwned) continue;
    object.material = finish(object.material, roof); changed.push(object.name);
  }
  root.userData.mapArt001Architecture = { meshes: changed, revision: 'sanctuary-arcades-1' };
}

function sanctuaryFountain001(base, team) {
  const stored = sanctuaryFountain001.materials || (sanctuaryFountain001.materials = new WeakMap());
  let pair = stored.get(base);
  if (!pair) { pair = new Map(); stored.set(base, pair); }
  if (pair.has(team)) return pair.get(team);
  const material = base.clone(), blue = team === 'A';
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
  const pen = canvas.getContext('2d'); pen.fillStyle = '#000'; pen.fillRect(0,0,256,256); pen.translate(128,128);
  function ring(radius, weight, color) {
    pen.beginPath(); pen.arc(0,0,radius,0,2*Math.PI); pen.strokeStyle = color; pen.lineWidth = weight; pen.stroke();
  }
  ring(108, 11, '#cb0000'); ring(111, 2.5, '#00ef00'); ring(100, 2, '#00c900');
  const spokes = blue ? 4 : 6;
  for (let index = 0; index < spokes; index++) {
    pen.save(); pen.rotate(index * 2 * Math.PI / spokes);
    pen.beginPath(); pen.moveTo(0,-91); pen.bezierCurveTo(16,-63,29,-43,13,-26); pen.lineTo(0,-16);
    pen.lineTo(-13,-26); pen.bezierCurveTo(-29,-43,-16,-63,0,-91);
    pen.fillStyle = '#0000ec'; pen.fill(); pen.strokeStyle = '#00cf00'; pen.lineWidth = 3; pen.stroke();
    pen.beginPath(); pen.moveTo(0,-78); pen.lineTo(4,-42); pen.lineTo(0,-24); pen.lineTo(-4,-42);
    pen.closePath(); pen.fillStyle = '#009200'; pen.fill(); pen.restore();
  }
  ring(12,3,'#00d500');
  for (let index = 0; index < 24; index++) {
    pen.save(); pen.rotate(index * Math.PI / 12); pen.fillStyle = '#00e500'; pen.fillRect(-1.5,-110,3,6); pen.restore();
  }
  const seal = new THREE.CanvasTexture(canvas); seal.name = 'Sanctuary / ' + team + ' hospice seal';
  seal.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
  seal.userData.heroShared179 = seal.userData.artShared180 = true;
  material.name = 'Sanctuary / ' + team + ' hospice dais';
  material.color = sRGB('#eae7db'); material.userData.heroShared179 = true;
  material.onBeforeCompile = function(shader, device) {
    base.onBeforeCompile.call(base, shader, device);
    const vertex = '#include <begin_vertex>', frag = '#include <alphatest_fragment>';
    if (!shader.vertexShader.includes(vertex) || !shader.fragmentShader.includes(frag)) throw Error('Sanctuary fountain shader changed');
    shader.uniforms.uHospiceSeal001 = {value:seal};
    shader.uniforms.uHospiceEnamel001 = {value: new THREE.Color(...(blue ? [.045,.235,.28] : [.35,.085,.074]))};
    shader.vertexShader = 'varying vec3 vHospiceDeck001;\n' + shader.vertexShader.replace(vertex,vertex+'\nvHospiceDeck001=vec3(position.xz,normal.y);');
    shader.fragmentShader = 'varying vec3 vHospiceDeck001; uniform sampler2D uHospiceSeal001; uniform vec3 uHospiceEnamel001;\n' +
      shader.fragmentShader.replace(frag,frag+`
vec3 hospiceInk001=texture2D(uHospiceSeal001,(vHospiceDeck001.xy-vec2(0.,2.4))/13.0+vec2(.5)).rgb;
float hospiceUp001=smoothstep(.7,.93,vHospiceDeck001.z);
float hospiceRock001=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
vec3 hospiceStone001=mix(diffuseColor.rgb,(hospiceRock001+.012)*vec3(1.09,1.03,.91),.74);
hospiceStone001=mix(hospiceStone001,(hospiceRock001+.04)*vec3(.30,.39,.41),hospiceInk001.r*hospiceUp001);
hospiceStone001=mix(hospiceStone001,uHospiceEnamel001*(.58+hospiceRock001),hospiceInk001.b*hospiceUp001);
diffuseColor.rgb=mix(hospiceStone001,vec3(.61,.43,.19)*(.54+hospiceRock001),hospiceInk001.g*hospiceUp001);
`);
  };
  material.customProgramCacheKey = () => base.customProgramCacheKey() + '/sanctuary-art001-hospice';
  pair.set(team,material); return material;
}

const anchor = '  CITY187.lastReport = root.userData.city187;';
const definition = 'const cityBuildBase187 = buildArena160;';
const fountain = "  if (facility !== 'fountain179' || !['stone', 'trim'].includes(key)) return base;";
const fountainInstall = "  if (facility === 'fountain179' && key === 'stone' && MAP.id === 'sanctuary-forest-185') return sanctuaryFountain001(base, team);\n";
const code = sanctuaryArchitecture001.toString() + '\n' + sanctuaryFountain001.toString() + '\n' + definition;

function transform(text) {
  assert.equal(text.split(anchor).length, 2); assert.equal(text.split(definition).length, 2);
  assert(!text.includes('function sanctuaryArchitecture001(')); assert.equal(text.split(fountain).length, 2);
  return text.replace(definition, () => code).replace(fountain, () => fountainInstall + fountain)
    .replace(anchor, () => '  sanctuaryArchitecture001(root);\n' + anchor);
}
function strip(text) {
  const install = '  sanctuaryArchitecture001(root);\n' + anchor;
  assert.equal(text.split(code).length, 2); assert.equal(text.split(install).length, 2);
  assert.equal(text.split(fountainInstall+fountain).length, 2);
  return text.replace(code, () => definition).replace(install, () => anchor).replace(fountainInstall+fountain, () => fountain);
}
module.exports = { transform, strip };
