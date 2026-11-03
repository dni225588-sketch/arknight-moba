'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const {root,repositoryRoot,option,outputPath}=require('./paths.cjs');
const output=outputPath(option('output-root',path.join(repositoryRoot,'dist/android-tests')));assert(!fs.existsSync(output),'Fresh test output required; choose another --output-root');fs.mkdirSync(output,{recursive:true});
const suffix=process.platform==='win32'?'.exe':'',javaHome=option('java-home',process.env.JAVA_HOME),tool=name=>javaHome?path.join(javaHome,'bin',name+suffix):name;
function run(exe,args,env){const r=cp.spawnSync(exe,args,{cwd:root,encoding:'utf8',windowsHide:true,maxBuffer:4*1024*1024,env:env||process.env});if(r.error)throw r.error;if(r.status!==0)throw Error((r.stderr||r.stdout||'Tool failed').slice(-6000));return r.stdout;}
run(process.execPath,[...process.execArgv,path.join(root,'generate-audio197.cjs'),'--verify']);
const jsOutput=run(process.execPath,[...process.execArgv,path.join(root,'tests/cloud-native199.test.cjs')],{...process.env,ARK_ANDROID_TEST_REPORT_DIR:output});
const classes=path.join(output,'classes');fs.mkdirSync(classes);run(tool('javac'),['-encoding','UTF-8','-source','8','-target','8','-d',classes,path.join(root,'app/src/main/java/cn/prts/arknightmoba/CloudProxy199.java'),path.join(root,'tests/CloudProxy199Test.java')]);const javaOutput=run(tool('java'),['-cp',classes,'cn.prts.arknightmoba.CloudProxy199Test']);
const java=JSON.parse(javaOutput.trim().split(/\r?\n/).at(-1)),js=JSON.parse(jsOutput.trim().split(/\r?\n/).at(-1));assert(java.passed&&js.passed);const report={passed:true,javaProxyTests:java.tests,jsBridgeTests:js.tests,actualAndroidDeviceTested:false,androidSdkRequired:false};fs.writeFileSync(path.join(output,'native-cli.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,output}));
