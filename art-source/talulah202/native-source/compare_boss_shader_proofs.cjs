'use strict';
const fs=require('node:fs');
const code=fs.readFileSync(require('node:path').join(__dirname,'compare_shader_proofs.cjs'),'utf8')
 .replace('../../vfx194/shared/custom-material-proof','../../vfx194/mudrock/material-diagnostic')
 .replace("path.join(__dirname,'shaders')","path.join(__dirname,'boss-shaders')")
 .replace("'shader-equivalence.json'","'boss-shader-equivalence.json'");
new Function('require','__dirname',code)(require,__dirname);
