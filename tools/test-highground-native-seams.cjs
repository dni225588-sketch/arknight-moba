'use strict';
const fs=require('fs'),path=require('path'),Module=require('module');
const file=path.join(__dirname,'test-edge-aligned-jungle-browser.cjs');let source=fs.readFileSync(file,'utf8');
const a='D:/CodexBuild/ark-moba-sync197/art-source/sample202/edge-aligned-jungle-experiment.cjs',b='D:/CodexBuild/ark-moba-sync197/tools/experiment-highground-native-seams.cjs';
if(source.split(a).length!==2)throw Error('fixture anchor changed');
source=source.replace(a,b).replaceAll('edge-facility-plus061-candidate','edge-footing-all-candidate');
process.env.EDGE_ALIGNED_VARIANT='facilityplus061';process.env.EDGE_061_CUSTOM_PANEL='1';process.env.EDGE_061_CLIPPED_CORE='1';
process.argv=[process.argv[0],file,'edge-native-seams203','--sites=seal-a-east','--shots=normal','--game=D:/CodexBuild/ark-moba-grass199-native-20261109/game'];
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(source,file);
