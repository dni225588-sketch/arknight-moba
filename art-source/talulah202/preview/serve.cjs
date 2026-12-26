'use strict';
// Local-only standalone visual review, never the production server.
const http=require('http'),fs=require('fs'),path=require('path'),root=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.json':'application/json'};
const server=http.createServer((req,res)=>{const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path.resolve(root,'.'+name);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end('Not found');}res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);});
server.listen(0,'127.0.0.1',()=>console.log('塔露拉技能视觉预览：http://127.0.0.1:'+server.address().port+'/preview/index.html\n关闭此窗口即可结束本地服务。'));
