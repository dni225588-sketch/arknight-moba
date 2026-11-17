'use strict';
// Inject a generated preview image into a temporary browser response only.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
// The shared probe has fixed dimensions for existing atlas keys; explicitly
// specify the isolated candidate's actual platform sizes while retaining all
// other texture, limit and disposal checks.
const sharedProbe=require('./probe-city187.cjs'),baseProbe=sharedProbe.expression;
sharedProbe.expression=options=>{
  const source=baseProbe(options),needle="const size=key==='pavingAtlas'";
  assert.equal(source.split(needle).length,2,'Texture-size assertion anchor changed');
  return source.replace(needle,"const size=key==='generated-sample-stone202'?(options.expectedMobile?1024:1254):key==='pavingAtlas'");
};
const file=path.join(__dirname,'test-jungle-sample-browser.cjs');let wrapper=fs.readFileSync(file,'utf8');
const needle="const runtimeFile=path.join(dir,'assets',runtime),runtimeBytes=fs.readFileSync(runtimeFile),runtimeSource=runtimeBytes.toString('utf8'),hook='\\ninitClient23();';";
const replace="const runtimeFile=path.join(dir,'assets',runtime),runtimeOriginal=fs.readFileSync(runtimeFile,'utf8'),image202='data:image/png;base64,'+fs.readFileSync('D:/CodexBuild/ark-moba-sync197/art-source/sample202/limestone-ivory-ai-v1.png').toString('base64'),runtimeBytes=Buffer.from(require('D:/CodexBuild/ark-moba-sync197/art-source/sample202/stone-texture-probe.cjs').patchRuntime(runtimeOriginal,image202)),runtimeSource=runtimeBytes.toString('utf8'),hook='\\ninitClient23();';";
const injected='const imageNeedle='+JSON.stringify(needle)+';const imageReplace='+JSON.stringify(replace)+';assert.equal(source.split(imageNeedle).length,2,"Generated texture diagnostic anchor changed");source=source.replace(imageNeedle,imageReplace);\nconst originalHook=';
const insertion="const reportHook='const fixture=new Module(filename,module);';";assert.equal(wrapper.split(insertion).length,2);
wrapper=wrapper.replace(insertion,"source=source.replace('const originalHook=',"+JSON.stringify(injected)+");\n"+insertion);
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(wrapper,file);
