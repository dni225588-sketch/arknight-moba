'use strict';
// REL253-04. Build the existing PC-R1 terminal on the formal native source.
// The old 2.1.0 poster and the preview identity never enter the distribution.
const assert=require('node:assert/strict');
const path=require('node:path');
const W=require('./workflow.cjs');
const revision=require('../art-source/pc226/adapt.cjs');
const previous=require('../docs/releases/PC-226-source.json');
const root=path.resolve(__dirname,'..');
const readHash=f=>W.fileHash(path.join(root,f));
const node22SHA256='33b1bc1a8aca11fd5a4f2699e51019c63c0af30cf437701d07af69be7706771b';
function checkAdapter(){
  assert.equal(readHash('docs/releases/PC-226-source.json'),'a1bfef6791337ec3fabb7adef35a4c7bddc20c18d31643cb6bb78c017201dec1');
  for(const [f,sha] of Object.entries(previous.sourceBuildInputs))assert.equal(readHash(f),sha,f);
}
function launcher(bytes){
  checkAdapter();
  const source=revision.launcher(bytes).toString()
    .replaceAll('2.1.0+pc.1','2.5.3').replaceAll('P R T S    /    2.1.0','P R T S    /    2.5.3')
    .replaceAll('AshCrossroads210PcStartup','AshCrossroads253PcStartup');
  for(const required of ['AssemblyInformationalVersion("2.5.3")','AssemblyVersion("2.5.3.0")','AssemblyFileVersion("2.5.3.0")','const string Build="ark-moba-release-2530"','P R T S    /    2.5.3','Terminal226','AshCrossroads253PcStartup','CacheAudit226','asset-sha256.txt'])
    assert(source.includes(required),required);
  assert(!/2\.1\.[012]|2\.4\.9|2\.5\.[012]|(?:21[12]|249|25[0123])Preview|AshCrossroads(?:249|250|251|252)PcStartup|ark-moba-release-(?:249|250|251|252)0|_preview|preview-client/.test(source));
  return Buffer.from(source);
}
function buildFile(bytes){
  const file='launcher-art\\splash-cover.png';
  function edit(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b)}
  let s=edit(bytes.toString(),"'Launcher.cs','"+file+"'","'Launcher.cs','asset-sha256.txt'");
  s=edit(s,"'splash.png'=(Join-Path $sourceRoot '"+file+"')","'asset-sha256.txt'=(Join-Path $sourceRoot 'asset-sha256.txt')");
  assert(s.includes("'灰烬交汇_v2.5.3_PC.zip'")&&!s.includes(file));
  return Buffer.from(s);
}
function index(ctx){
  const assets=Object.entries(ctx.inventory.files).filter(([k])=>k.startsWith('assets/'));
  assert.equal(assets.length,ctx.meta.assets);
  return assets.map(([k,v])=>v.sha256+' '+k.slice(7)+'\n').join('');
}
function verifyProduct(shell,bindings,build){
  // The caller checks the extracted executable against its build hash first.
  const record=JSON.parse(shell(
    "$v=(Get-Item -LiteralPath $env:EXE210).VersionInfo;"+
    "$assembly=[Reflection.Assembly]::LoadFile($env:EXE210);$resources=[ordered]@{};"+
    "$algorithm=[Security.Cryptography.SHA256]::Create();try {"+
    "foreach($name in $assembly.GetManifestResourceNames()){"+
    "$stream=$assembly.GetManifestResourceStream($name);try {"+
    "$resources[$name]=([BitConverter]::ToString($algorithm.ComputeHash($stream))).Replace('-','').ToLowerInvariant()"+
    "} finally {$stream.Dispose()}}} finally {$algorithm.Dispose()};"+
    "[ordered]@{fileVersion=$v.FileVersion;productVersion=$v.ProductVersion;assemblyVersion=$assembly.GetName().Version.ToString();resources=$resources}|ConvertTo-Json -Compress -Depth 4",
    bindings));
  assert.equal(record.assemblyVersion,'2.5.3.0');
  assert.equal(record.fileVersion,'2.5.3.0');
  assert.equal(record.productVersion,'2.5.3');
  assert.deepEqual(record.resources,build.embeddedResources);
  assert.equal(record.resources['node.bin'],node22SHA256);
  assert.equal(record.resources['asset-sha256.txt'],build.sourceHashes['asset-sha256.txt']);
  assert(!record.resources['splash.png']);
  assert(!Object.values(record.resources).includes('a9518174be96db478ab84e3395d78af58716ac3f420b27d9205e77eb763df794'));
  assert.equal(record.resources['guide.txt'],W.fileHash(path.join(bindings.UNZIP210,bindings.GUIDE210)));
  return record;
}
module.exports={launcher,buildFile,index,verifyProduct,node22SHA256};
