'use strict';
// Windows-only, lightweight source checks. No game bundle, server, browser, or cloud request.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process'),assert=require('node:assert/strict');
const inventory=require('./game-inventory.cjs'),arg=name=>process.argv.find(value=>value.startsWith('--'+name+'='))?.slice(name.length+3);
assert.equal(process.platform,'win32','Native source tests require Windows');
assert.equal(process.versions.node.split('.')[0],'22','Use Node.js 22');
const sourceRoot=__dirname,sourceFile=path.join(sourceRoot,'Launcher.cs'),source=fs.readFileSync(sourceFile,'utf8');
const testRoot=path.join(os.tmpdir(),'Arknight-MOBA-native-tests'),work=path.join(testRoot,'source-'+crypto.randomUUID());
assert(!fs.existsSync(work));fs.mkdirSync(work,{recursive:true});
const checks=[],check=(name,fn)=>{fn();checks.push({name,passed:true});};
let referenceNormalLogicIdentical=null;
check('no author-specific build directories',()=>assert(!/CodexBuild|C:\\Users\\20769|pc-client199-work/.test(source)));
check('release 2.0.3 identity and dedicated cache are exact',()=>{assert(source.includes('const string Build="ark-moba-release-203"'));for(const field of ['AssemblyVersion','AssemblyFileVersion'])assert(source.includes(field+'("2.0.3.0")'));assert(source.includes('灰烬交汇-v2.0.3-内置云联机203-client-runtime'));assert(source.includes('灰烬交汇-v2.0.3-内置云联机203-client'));assert(!source.includes('灰烬交汇-v1.9.9-'));assert(!source.includes('灰烬交汇-v2.0.0-'));assert(!source.includes('灰烬交汇-v2.0.1-'));assert(!source.includes('灰烬交汇-v2.0.2-'));assert(source.includes('Hash(bytes)==Hash(expected)'),'exact embedded HTML host reuse guard missing');});
if(arg('reference'))check('only the native test output guard changed',()=>{
 const original=fs.readFileSync(arg('reference'),'utf8'),begin=' static void FreshTestOutput177(string input){',end=' [STAThread] static void Main(string[] args){';
 function split(value){const first=value.indexOf(begin),last=value.indexOf(end,first);assert(first>=0&&last>first);return[value.slice(0,first),value.slice(last)];}
 assert.deepEqual(split(source),split(original));referenceNormalLogicIdentical=true;
});
const rootFiles=inventory.ROOT_FILES;
function fixture(name){
 const game=path.join(work,'fixtures',name);fs.mkdirSync(path.join(game,'assets'),{recursive:true});
 for(const file of rootFiles)fs.writeFileSync(path.join(game,file),'source fixture');
 fs.writeFileSync(path.join(game,'lan-config.json'),JSON.stringify({version:'2.0.3',build:'ark-moba-release-203'}));
 const runtimeText='window.__TEST_RUNTIME199=true;',loaderText='window.__TEST_LOADER199=true;';
 const runtime='runtime-05-'+inventory.sha(runtimeText).slice(0,20)+'.js',loader='bootstrap199-'+inventory.sha(loaderText).slice(0,20)+'.js';
 const files={[runtime]:runtimeText,[loader]:loaderText,'unicode.json':'{"label":"测试"}'};
 for(const[name,body]of Object.entries(files))fs.writeFileSync(path.join(game,'assets',name),body);
 fs.writeFileSync(path.join(game,'moba_single.html'),'<script data-runtime-05="assets/'+runtime+'" src="assets/'+loader+'"></script>');
 const manifest=Object.fromEntries(Object.entries(files).map(([name,body])=>[name,{bytes:Buffer.byteLength(body)}]));
 const save=()=>fs.writeFileSync(path.join(game,'assets-manifest.json'),JSON.stringify(manifest));save();return{game,runtime,loader,manifest,save};
}
check('inventory accepts a complete content-hashed build 203 fixture',()=>assert.equal(inventory.inspect(fixture('valid').game).assets.length,3));
for(const [version,build]of [['2.0.0','ark-moba-release-200'],['2.0.1','ark-moba-release-201'],['2.0.2','ark-moba-release-202']])check('inventory rejects old protocol '+version,()=>{const f=fixture('old-'+version);fs.writeFileSync(path.join(f.game,'lan-config.json'),JSON.stringify({version,build}));assert.throws(()=>inventory.inspect(f.game));});
check('inventory rejects unlisted assets',()=>{const f=fixture('extra');fs.writeFileSync(path.join(f.game,'assets','unlisted.js'),'extra');assert.throws(()=>inventory.inspect(f.game));});
check('inventory rejects UTF-8 character lengths used as bytes',()=>{const f=fixture('bytes');f.manifest['unicode.json'].bytes='{"label":"测试"}'.length;f.save();assert.throws(()=>inventory.inspect(f.game));});
check('inventory rejects unsafe manifest basenames',()=>{const f=fixture('unsafe');fs.writeFileSync(path.join(f.game,'assets','bad..js'),'bad');f.manifest['bad..js']={bytes:3};f.save();assert.throws(()=>inventory.inspect(f.game));});
check('inventory rejects asset directories',()=>{const f=fixture('directory');fs.mkdirSync(path.join(f.game,'assets','nested'));assert.throws(()=>inventory.inspect(f.game));});
check('inventory rejects stale content-hashed runtime names',()=>{const f=fixture('hash');const body='window.__CHANGED=true;';fs.writeFileSync(path.join(f.game,'assets',f.runtime),body);f.manifest[f.runtime].bytes=Buffer.byteLength(body);f.save();assert.throws(()=>inventory.inspect(f.game));});
check('extraction verification detects exact-byte mutations',()=>{const f=fixture('extraction'),snapshot=inventory.inspect(f.game);assert(inventory.verifyExtracted(f.game,snapshot));fs.writeFileSync(path.join(f.game,'assets','unicode.json'),'x'.repeat(f.manifest['unicode.json'].bytes));assert.throws(()=>inventory.verifyExtracted(f.game,snapshot));});
const windows=process.env.SystemRoot||process.env.WINDIR;assert(windows,'SystemRoot is required');
const compiler=['Framework64','Framework'].map(name=>path.join(windows,'Microsoft.NET',name,'v4.0.30319','csc.exe')).find(file=>fs.existsSync(file));assert(compiler,'.NET Framework C# compiler is required');
function compile(file,out,extra=[]){cp.execFileSync(compiler,['/nologo','/codepage:65001','/target:exe','/optimize+','/out:'+out,...extra,file],{windowsHide:true,encoding:'utf8',timeout:90000});}
const placeholder=path.join(work,'placeholder.txt');fs.writeFileSync(placeholder,'source syntax placeholder');
const syntaxExe=path.join(work,'Launcher.syntax.exe');
const resourceNames=['manifest.json','editor.html','editor-map.js','editor-guide.txt','game.html','server.cjs','core.cjs','config.json','node.bin','host.cmd','guide.txt','assets.zip'];
const references=['System.Web.Extensions','System.Windows.Forms','System.Drawing','System.IO.Compression','System.IO.Compression.FileSystem'].map(name=>'/reference:'+name+'.dll');
check('the full launcher compiles with lightweight resource placeholders',()=>compile(sourceFile,syntaxExe,[...references,...resourceNames.map(name=>'/resource:'+placeholder+','+name),'/resource:'+path.join(sourceRoot,'launcher-art','splash-cover.png')+',splash.png']));
check('native resource preflight passes without starting a window',()=>cp.execFileSync(syntaxExe,['--check'],{windowsHide:true,timeout:30000,stdio:'pipe'}));
const begin='/* CLIENT_THEME_BRIDGE199_BEGIN */',end='/* CLIENT_THEME_BRIDGE199_END */',first=source.indexOf(begin),last=source.indexOf(end,first);
assert(first>=0&&last>first);const helper=source.slice(first,last+end.length);
const testCs=path.join(work,'SharedSourceTests.cs'),testExe=path.join(work,'SharedSourceTests.exe');
fs.writeFileSync(testCs,String.raw`using System;using System.IO;using System.Reflection;
${helper}
class Program {
 static int themes=0,paths=0;static MethodInfo guard;
 static void Theme(bool value,string name){if(!value)throw new Exception(name);themes++;}
 static bool Allowed(string value){try{guard.Invoke(null,new object[]{value});return true;}catch(TargetInvocationException){return false;}}
 static void PathCheck(bool value,string name){if(!value)throw new Exception(name);paths++;}
 static void Main(string[] args){
  foreach(string value in new string[]{null,""," ","invalid","PRTS","champion&next=bad"})Theme(ClientTheme199.ParseSavedTheme(value)=="champion","invalid/default");
  foreach(string theme in new string[]{"prts","industrial","champion"})Theme(ClientTheme199.ParseSavedTheme(" \n"+theme+"\r\n")==theme,"legal trim "+theme);
  var first=new Uri(ClientTheme199.AppendToUrl("http://127.0.0.1:8787/","prts"));Theme(first.Host=="127.0.0.1"&&first.Port==8787&&first.AbsolutePath=="/"&&first.Query=="?clientTheme199=prts","normal URL");
  var existing=new Uri(ClientTheme199.AppendToUrl("http://127.0.0.1:8788/moba_single.html?map=sanctuary&lan=1#view","industrial"));Theme(existing.Port==8788&&existing.AbsolutePath=="/moba_single.html"&&existing.Fragment=="#view"&&existing.Query=="?map=sanctuary&lan=1&clientTheme199=industrial","port/path/query/fragment");
  Theme(new Uri(ClientTheme199.AppendToUrl("http://localhost:8790/?clientTheme199=prts&x=1&clientTheme199=invalid","champion")).Query=="?x=1&clientTheme199=champion","replace duplicate seed");
  Theme(new Uri(ClientTheme199.AppendToUrl("http://127.0.0.1:8787/","prts&unsafe=1")).Query=="?clientTheme199=champion","invalid query value");
  Theme(new Uri(ClientTheme199.AppendToUrl("http://127.0.0.1:8789/?name=a%20b&otherTheme=prts",null)).Query=="?name=a%20b&otherTheme=prts&clientTheme199=champion","preserve ordinary query");
  guard=Assembly.LoadFile(args[0]).GetType("Launcher").GetMethod("FreshTestOutput177",BindingFlags.NonPublic|BindingFlags.Static);
  string root=Path.Combine(Path.GetTempPath(),"Arknight-MOBA-native-tests"),work=args[1];
  PathCheck(!Allowed("relative-output"),"relative");PathCheck(!Allowed(Path.Combine(Path.GetTempPath(),"outside-native-output")),"outside reserved root");
  PathCheck(!Allowed(root),"reserved root itself");PathCheck(!Allowed(root.ToUpperInvariant()+Path.DirectorySeparatorChar),"case-varied reserved root");
  PathCheck(!Allowed(root+"-other"+Path.DirectorySeparatorChar+"file"),"sibling prefix");
  PathCheck(!Allowed(Path.Combine(work,"placeholder.txt")),"existing file");PathCheck(!Allowed(work),"existing directory");
  PathCheck(Allowed(Path.Combine(work,"fresh-extraction")),"fresh directory");PathCheck(Allowed(Path.Combine(work,"fresh-report.json")),"fresh file");
  PathCheck(!Allowed(Path.Combine(root,"..","escape")),"traversal");
  PathCheck(!Allowed(Path.Combine(work,"placeholder.txt","nested")),"file ancestor");
  if(args.Length>2)PathCheck(!Allowed(Path.Combine(args[2],"nested")),"junction ancestor");
  Console.WriteLine("PASS "+themes+" theme cases; "+paths+" fresh-output cases");
 }
}`);
let junction=null,junctionSkipped=null;
try{const destination=path.join(work,'junction-target');fs.mkdirSync(destination);const link=path.join(work,'redirect');fs.symlinkSync(destination,link,'junction');junction=link;check('planned build paths resolve directory aliases before overlap checks',()=>assert.equal(inventory.resolvePlannedPath(path.join(junction,'fresh')),path.join(fs.realpathSync.native(destination),'fresh')));}catch(error){if(junction)throw error;junction=null;junctionSkipped=error.code||error.message;}
compile(testCs,testExe);
let sharedOutput;
check('shared actual C# theme helper and private output guard',()=>{sharedOutput=cp.execFileSync(testExe,[syntaxExe,work,...(junction?[junction]:[])],{windowsHide:true,encoding:'utf8',timeout:30000}).trim();assert(sharedOutput.startsWith('PASS 14 theme cases;'));});
let cacheCases=0;
check('actual native cache-selection cases',()=>{const file=path.join(work,'cache-report.json');cp.execFileSync(syntaxExe,['--cache-test',file],{windowsHide:true,timeout:30000,stdio:'pipe'});const report=JSON.parse(fs.readFileSync(file,'utf8'));assert(report.passed&&report.tests===8);assert.equal(report.version,'2.0.3');for(const item of report.cases)assert(item.path.includes('灰烬交汇-v2.0.3-内置云联机203-client'));cacheCases=report.tests;});
const powershell=path.join(windows,'System32','WindowsPowerShell','v1.0','powershell.exe'),buildScript=path.join(sourceRoot,'build.ps1');
function preflight(game,out){return cp.spawnSync(powershell,['-NoProfile','-ExecutionPolicy','Bypass','-File',buildScript,'-GameRoot',game,'-OutputRoot',out,'-NodeExe',process.execPath,'-ValidateOnly'],{windowsHide:true,encoding:'utf8',timeout:30000});}
check('parameterized PowerShell validation is read-only and creates no package or output directory',()=>{const f=fixture('ps-preflight'),out=path.join(work,'preflight-output'),result=preflight(f.game,out);assert.equal(result.status,0,result.stderr||result.stdout);const report=JSON.parse(result.stdout);assert.equal(report.assets,3);assert.equal(report.mode,'validation-only');assert.equal(report.outputCreated,false);assert(!fs.existsSync(out));});
check('formal builds gate before output/compilation and preview names cannot resemble a release',()=>{const ps=fs.readFileSync(buildScript,'utf8'),gate=ps.indexOf("'--phase=package'");assert(gate>0&&gate<ps.indexOf('New-Item -ItemType Directory')&&gate<ps.indexOf('& $compiler @compilerArgs'));assert(ps.includes('$SkipExtractionCheck -and -not $Preview -and -not $ValidateOnly'));for(const marker of ['[switch]$Preview','ARK moba-preview.exe','PC_preview.zip','build-proof-preview.json',"mode=$(if($Preview){'preview'}else{'release'})"])assert(ps.includes(marker),marker);});
check('PowerShell build refuses existing output instead of overwriting',()=>{const f=fixture('ps-existing'),result=preflight(f.game,work);assert.notEqual(result.status,0);assert(result.stderr.includes('OutputRoot already exists'));});
check('PowerShell build refuses output inside game',()=>{const f=fixture('ps-overlap'),out=path.join(f.game,'build-output'),result=preflight(f.game,out);assert.notEqual(result.status,0);assert(result.stderr.includes('OutputRoot must be separate'));assert(!fs.existsSync(out));});
if(junction)check('PowerShell build refuses junction aliases into game',()=>{const f=fixture('ps-alias'),alias=path.join(work,'game-alias');fs.symlinkSync(f.game,alias,'junction');const out=path.join(alias,'build-output'),result=preflight(f.game,out);assert.notEqual(result.status,0);assert(result.stderr.includes('OutputRoot must be separate'));assert(!fs.existsSync(path.join(f.game,'build-output')));});
const report={passed:true,launcherSHA256:inventory.sha(fs.readFileSync(sourceFile)),referenceNormalLogicIdentical,checks,sharedOutput,themeCases:14,cacheCases,junctionGuardChecked:!!junction,junctionSkipped,fullGamePackaged:false,serverStarted:false,browserOpened:false,cloudRequests:false,temporaryDirectory:work};
if(arg('report')){const file=path.resolve(arg('report'));assert(!fs.existsSync(file),'Fresh report required');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify(report,null,2));
