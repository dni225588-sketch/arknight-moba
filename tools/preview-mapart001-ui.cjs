'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('./browser-dependencies.cjs'),root=path.resolve(__dirname,'..');
const tag=process.argv[2]||'b2', meta=require('../docs/releases/MAP-ART-001-'+tag+'-source.json');
const game=path.join(root,meta.game),source=fs.readFileSync(path.join(game,'assets',meta.runtime),'utf8');
const addresses=JSON.parse(/const OFFICIAL_AVATARS1511=(\{[^\n]*?\});/.exec(source)[1]);
const data=file=>'data:image/png;base64,'+fs.readFileSync(file).toString('base64'), asset=filename=>data(path.join(game,'assets',filename));
const roster=[['塔露拉',null],['伊内丝','ines'],['逻各斯','logos'],['提丰','typhon'],['塞雷娅','saria'],['史尔特尔','surtr'],['左乐','zuole'],['乌尔比安','ulpian'],['玛恩纳','mlynar'],['阿斯卡纶','ascln']];
const banned=Object.fromEntries(Object.entries({blue:[['维什戴尔','wisdel'],['缄默德克萨斯','texas2'],['黑','schwarz']],red:[['陈','chen'],['艾雅法拉','eyja'],['刻俄柏','ceobe']]}).map(([side,picks])=>[side,picks.map(([name,key])=>[name,data(path.join(game,addresses[key]))])]));
const entries=roster.map(([name,key])=>[name,key?data(path.join(game,addresses[key])):asset('talulah202-avatar.png')]);
const skills=[['Q','q'],['空格','w'],['E','extra'],['R','r']].map(([key,file])=>[key,asset('talulah202-icon-'+file+'.png')]);
const out=path.join(root,'reports/mapart001/ui-review-'+tag+'-red-blue');fs.mkdirSync(out,{recursive:true});
let html=fs.readFileSync(path.join(root,'art-source/mapart001/review/interface.html'),'utf8');
for(const [mark,value] of Object.entries({e2:asset('release201-talulah-e2-pc-0b80f41867603a59.png'),map:data(path.join(root,'reports/mapart001',tag,'blue-base.png')),roster:JSON.stringify(entries),skills:JSON.stringify(skills),bans:JSON.stringify(banned)})){
 assert.equal(html.split('@'+mark+'@').length,2);html=html.replace('@'+mark+'@',()=>value);
}
const file=path.join(out,'界面审核样品.html');fs.writeFileSync(file,html);
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-sync']});
try{const page=await browser.newPage({viewport:{width:1250,height:760},deviceScaleFactor:1}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
await page.goto(require('node:url').pathToFileURL(file).href);await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
await page.screenshot({path:path.join(out,'战术禁选.png'),fullPage:true});
await page.locator('nav [data-page=map]').click();await page.getByRole('button',{name:'海克斯模式'}).click();assert.match(await page.locator('#modeCopy').textContent(),/六次/);
await page.screenshot({path:path.join(out,'作战准备.png'),fullPage:true});await page.getByRole('button',{name:/进入禁选/}).click();
for(const width of [844,390]){await page.setViewportSize({width,height:width===844?390:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:path.join(out,'禁选-'+width+'.png'),fullPage:true});}assert.deepEqual(errors,[]);console.log(file);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
