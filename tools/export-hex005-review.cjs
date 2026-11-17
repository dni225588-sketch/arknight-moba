'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dir='art-source/hex005',sha=b=>crypto.createHash('sha256').update(b).digest('hex'),read=p=>fs.readFileSync(path.join(root,p)),json=p=>JSON.parse(read(p));
const outArg=process.argv.find(x=>x.startsWith('--out=')),out=outArg?path.resolve(outArg.slice(6)):'C:/Users/20769/Documents/Codex/output/海克斯统一卡面_审核稿';fs.mkdirSync(out,{recursive:true});
const sourcePaths=[dir+'/catalog.json','art-source/hex003/card-manifest.json',dir+'/rejection-rules.json',dir+'/knight/catalog.json'];
const [catalog,layout,rejections,knight]=sourcePaths.map(json),bundle={catalog,layout,rejections,knight},assets={},assetProof=[];
function collect(value){if(!value||typeof value!=='object')return;if(typeof value.path==='string'&&/\.(png|gif|jpe?g|wav|webp)$/i.test(value.path)){const p=value.path,b=read(p),hash=sha(b);if(value.sha256)assert.equal(hash,value.sha256,p+' source hash');if(!assets[p]){const ext=path.extname(p).slice(1).toLowerCase(),mime=ext==='wav'?'audio/wav':ext==='jpg'?'image/jpeg':'image/'+ext;assets[p]='data:'+mime+';base64,'+b.toString('base64');assetProof.push({path:p,sha256:hash,bytes:b.length});}}for(const v of Object.values(value))if(v&&typeof v==='object')Array.isArray(v)?v.forEach(collect):collect(v);}
collect(bundle);
const safe=x=>JSON.stringify(x).replaceAll('<','\\u003c');
let html=read(dir+'/review.html').toString('utf8'),css=read(dir+'/review.css').toString('utf8'),js=read(dir+'/review.js').toString('utf8');
assert(!js.includes('</script'),'inline script close');
html=html.replace('<link rel="stylesheet" href="review.css">',()=>'<style>'+css+'</style>');
html=html.replace('<script src="review.js"></script>',()=>'<script>window.__HEX005_BUNDLE='+safe(bundle)+';window.__HEX005_ASSETS='+safe(assets)+';window.__HEX005_CATALOG_SHA="sha256:'+sha(read(dir+'/catalog.json'))+'";</script><script>'+js+'</script>');
assert(!html.includes('src="review.js"'));assert(!html.includes('href="review.css"'));
const file=path.join(out,'海克斯统一审核.html');fs.writeFileSync(file,html);
const report={schema:1,id:'HEX-005-EXPORT',kind:'review-preview-not-game-package',implemented:false,userReviewed:false,html:{path:file,bytes:Buffer.byteLength(html),sha256:sha(Buffer.from(html))},sources:Object.fromEntries([...sourcePaths,dir+'/review.html',dir+'/review.css',dir+'/review.js','tools/build-hex005-review.cjs','tools/export-hex005-review.cjs'].map(p=>[p,sha(read(p))])),assets:assetProof,counts:Object.fromEntries(['covenant','collectible','projectile','active'].map(k=>[k,catalog.cards.filter(c=>c.category===k).length])),limitations:['仅审核页导出，不是游戏安装包。','本地记录依浏览器保存，建议导出JSON备份。','声音可播放不代表听感与命中时序已验收。']};
fs.mkdirSync(path.join(root,'reports/hex005'),{recursive:true});fs.writeFileSync(path.join(root,'reports/hex005/export.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({html:report.html,cards:catalog.cards.length,embeddedAssets:assetProof.length,counts:report.counts}));
