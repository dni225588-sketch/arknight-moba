'use strict';
// Read-only diagnostic wrapper: patch the delivered runtime in memory only.
// Keep the exact v10 native assets, camera, room fixture and gameplay config.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const file=path.join(__dirname,'test-jungle-sample-browser.cjs');let wrapper=fs.readFileSync(file,'utf8');
const needle="const runtimeFile=path.join(dir,'assets',runtime),runtimeBytes=fs.readFileSync(runtimeFile),runtimeSource=runtimeBytes.toString('utf8'),hook='\\ninitClient23();';";
const replace="const runtimeFile=path.join(dir,'assets',runtime),runtimeOriginal=fs.readFileSync(runtimeFile,'utf8'),runtimeBytes=Buffer.from(require('D:/CodexBuild/ark-moba-sync197/art-source/network199/river-sample.cjs').patchRuntime(require('D:/CodexBuild/ark-moba-sync197/art-source/sample202/stonecourt.cjs').patchRuntime(runtimeOriginal))),runtimeSource=runtimeBytes.toString('utf8'),hook='\\ninitClient23();';";
const injected='const combinedNeedle='+JSON.stringify(needle)+';const combinedReplace='+JSON.stringify(replace)+';assert.equal(source.split(combinedNeedle).length,2,"Combined runtime diagnostic anchor changed");source=source.replace(combinedNeedle,combinedReplace);\nconst originalHook=';
const insertion="const reportHook='const fixture=new Module(filename,module);';";assert.equal(wrapper.split(insertion).length,2);
wrapper=wrapper.replace(insertion,"source=source.replace('const originalHook=',"+JSON.stringify(injected)+");\n"+insertion);
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(wrapper,file);
