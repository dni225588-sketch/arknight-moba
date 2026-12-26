'use strict';
// User-initiated foreground session, close the console to stop.
const path=require('node:path'),http=require('node:http'),fs=require('node:fs');
const {execFile}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const tag=process.argv[2]||'current',port=19836,addr='http://127.0.0.1:'+port;
const url=addr+'/?map=sanctuary-forest-185&mapArt184=laterano216';
const info=JSON.parse(fs.readFileSync(path.join(root,'.local/laterano216',tag+'.json')));
const open=()=>{console.log('\n拉特兰·圣城之巅 · 本地预览，未正式发布\n'+url+'\n只供当前电脑使用。关闭本窗口即可结束本次服务。');execFile('rundll32.exe',['url.dll,FileProtocolHandler',url],err=>{if(err)console.log('请将上方地址粘贴到浏览器地址栏。')})};
const readEntry=callback=>{
 const q=http.get(addr+'/moba_single.html',{timeout:3000},res=>{let b='';res.setEncoding('utf8');res.on('data',v=>b+=v);res.on('end',()=>callback(res.statusCode===200&&b.includes('laterano216-'+info.tag+'-'+info.fingerprint.runtimeSHA256.slice(0,16)+'.js')))});
 q.on('timeout',()=>q.destroy());q.on('error',()=>callback(null));
};
readEntry(exists=>{
 if(exists===true){open();return}
 if(exists===false){console.error('本机 19836 端口正被其他程序使用。可用 node tools/start-laterano216.cjs 19837 '+info.tag+' 选择另一端口。');process.exitCode=1;return}
 process.argv=[process.execPath,path.join(__dirname,'start-laterano216.cjs'),String(port),info.tag];
 require('./start-laterano216.cjs');
 let n=0;const check=()=>readEntry(ok=>{if(ok)open();else if(++n<14)setTimeout(check,450);else console.error('无法确认本地预览就绪。请检查上面的启动日志。')});
 setTimeout(check,450)
});
