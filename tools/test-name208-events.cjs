'use strict';
// Execute the original two-core comparison fixture, changing only its version
// receipt and the output directory. Both live engines use the frozen files.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'test-fxpos002-events.cjs');
let source=fs.readFileSync(file,'utf8');
for(const [anchor,replace] of [
  ["require('../docs/releases/FX-POS-002-' + tag + '-source.json')","require('../docs/releases/2.0.8-preview-source.json')"],
  ["'reports/fx-pos-002/' + tag","'reports/name208'"],
]){assert.equal(source.split(anchor).length,2);source=source.replace(anchor,replace);}
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(source,file);
