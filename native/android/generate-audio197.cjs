'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=__dirname,script=fs.readFileSync(path.join(root,'app/src/main/assets/shell/audio-lifecycle197.js'),'utf8');
const text='package cn.prts.arknightmoba;\n\n// Generated from the auditable shell/audio-lifecycle197.js; verified before packaging.\nfinal class AudioLifecycle197 {\n    static final String INSTALL = '+JSON.stringify(script)+';\n    static final String PAUSE = "window.__ANDROID_AUDIO149X?.pause?.()";\n    static final String RESUME = "window.__ANDROID_AUDIO149X?.restore?.()";\n    private AudioLifecycle197() {}\n}\n';
const file=path.join(root,'app/src/main/java/cn/prts/arknightmoba/AudioLifecycle197.java');
if(process.argv.includes('--verify')) assert.equal(fs.readFileSync(file,'utf8'),text);
else fs.writeFileSync(file,text);
console.log(JSON.stringify({audioScriptBytes:Buffer.byteLength(script),verified:process.argv.includes('--verify')}));
