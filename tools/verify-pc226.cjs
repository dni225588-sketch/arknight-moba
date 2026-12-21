'use strict';
// PC-226-02. Verify the new PC host independently of the frozen REL-225 delivery.
// This checks the exact ZIP, extracted executable, managed resources and local game.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const crypto=require('node:crypto'),cp=require('node:child_process');
const P=require('./build-pc226.cjs'),W=require('./workflow.cjs');
const browserEntry=require('./verify-pc226-entry.cjs');
const productVersion='2.1.0+pc.1';
const retiredPosterSHA256='a9518174be96db478ab84e3395d78af58716ac3f420b27d9205e77eb763df794';
const ps=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
function shell(script,env,timeout=120000) {
  const prelude="$ErrorActionPreference='Stop';[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false);";
  return cp.execFileSync(ps,['-NoProfile','-EncodedCommand',Buffer.from(prelude+script,'utf16le').toString('base64')],
    {encoding:'utf8',windowsHide:true,timeout,env:{...process.env,...env}}).trim();
}
function launch(exe,extract,settings) {
  const child=cp.spawn(exe,['--host-test',extract],{windowsHide:true,stdio:'ignore',env:settings});
  return new Promise((ok,no)=>{
    const timer=setTimeout(()=>{child.kill();no(Error('EXE host test timed out'));},150000);
    child.once('error',e=>{clearTimeout(timer);no(e);});
    child.once('exit',code=>{clearTimeout(timer);if(code===0)ok(child.pid);else no(Error('Native host test failed, exit '+code));});
  });
}
function verifyManagedResources(bindings,build) {
  // Only load metadata after verifying the exact executable hash. Never run
  // the original launcher or write into its cache or reports.
  const record=JSON.parse(shell(`
    $v=(Get-Item -LiteralPath $env:EXE210).VersionInfo
    $assembly=[Reflection.Assembly]::LoadFile($env:EXE210)
    $resources=[ordered]@{}
    $algorithm=[Security.Cryptography.SHA256]::Create()
    try {
      foreach($name in $assembly.GetManifestResourceNames()){
        $stream=$assembly.GetManifestResourceStream($name)
        if(!$stream){throw "Missing managed resource $name"}
        try {
          $resources[$name]=([BitConverter]::ToString($algorithm.ComputeHash($stream))).Replace('-','').ToLowerInvariant()
        } finally {$stream.Dispose()}
      }
    } finally {$algorithm.Dispose()}
    [ordered]@{
      fileVersion=$v.FileVersion
      productVersion=$v.ProductVersion
      assemblyVersion=$assembly.GetName().Version.ToString()
      resources=$resources
    } | ConvertTo-Json -Compress -Depth 4
  `,bindings));
  assert.equal(record.fileVersion,P.nativeVersion);
  assert.equal(record.assemblyVersion,P.nativeVersion);
  assert.equal(record.productVersion,productVersion);
  assert.deepEqual(record.resources,build.embeddedResources);
  assert(!Object.keys(record.resources).some(name=>/splash\.png$/i.test(name)),'Found the obsolete poster resource');
  assert(!Object.values(record.resources).includes(retiredPosterSHA256),'Found the retired poster under a different name');
  assert.equal(record.resources['guide.txt'],W.fileHash(path.join(bindings.UNZIP210,bindings.GUIDE210)));
  assert.equal(build.sourceHashes['Launcher.cs'],W.fileHash(path.join(P.stage,'Launcher.cs')));
  return record;
}
async function verify() {
  // Discover the matching Windows PowerShell 5.1 modules even under pwsh 7.
  if(process.platform==='win32')delete process.env.PSModulePath;
  const {m,c,ctx}=P.active();const gate=W.gate({root:P.root,phase:'package',platform:'pc'});assert.deepEqual(gate.fingerprint,ctx.fp);
  const build=P.read(path.join(P.reportDir,'build.json'));
  assert.deepEqual(build.fingerprint,ctx.fp);assert.equal(build.preview,false);assert.equal(build.sourceSHA256,c.sourceSHA256);
  const zip=path.join(P.dist,P.zipName);
  assert.equal(W.fileHash(zip),build.zip.sha256);assert.equal(fs.statSync(zip).size,build.zip.bytes);
  assert.equal(P.version,'2.1.0');assert.equal(P.nativeVersion,'2.1.0.0');
  assert.equal(build.passed,true);assert.equal(build.extractionChecked,true);
  assert.equal(P.source,'docs/releases/2.1.0-source.json');
  assert.equal(c.sourceSHA256,'20bbf0217120b8d4eb990be358ddfbfd3f0799dd681631f20254e975c0d87e23');
  assert.equal(c.inventorySHA256,'5c61ca10951f55ab444483951fbfb4c6af41dda4fd9ebf705f82ad3ee9f50520');
  const temp=path.resolve(P.local,'temp');
  assert.equal(temp,path.resolve(P.root,'.local/pc226/temp'));
  assert(path.isAbsolute(temp)&&path.parse(temp).root.toLowerCase()==='d:\\');
  assert.equal(fs.realpathSync.native(P.local).toLowerCase(),path.resolve(P.local).toLowerCase());
  fs.mkdirSync(temp,{recursive:true});
  assert.equal(fs.realpathSync.native(temp).toLowerCase(),temp.toLowerCase());
  // Both Windows GetTempPath() and Playwright use these for child test data.
  process.env.TEMP=temp;process.env.TMP=temp;
  const tempRoot=path.join(temp,'Arknight-MOBA-native-tests');
  fs.mkdirSync(tempRoot,{recursive:true});assert.equal(fs.realpathSync.native(tempRoot).toLowerCase(),path.resolve(tempRoot).toLowerCase());
  const extraction=path.resolve(build.extractedDirectory);
  assert(path.isAbsolute(build.extractedDirectory));
  assert.equal(path.dirname(extraction).toLowerCase(),tempRoot.toLowerCase());
  assert(/^extract-[0-9a-f]{32}$/i.test(path.basename(extraction)));
  const key=crypto.randomUUID(),hostPath=path.join(tempRoot,'host-native-'+key),zipPath=path.join(tempRoot,'zip-native-'+key);
  const executable=path.join(zipPath,P.exeName);
  const bindings={ZIP210:zip,UNZIP210:zipPath,EXE210:executable,NAME210:P.exeName,GUIDE210:'使用说明.txt'};
  const fileVersion=shell("Add-Type -AssemblyName System.IO.Compression.FileSystem;$z=[IO.Compression.ZipFile]::OpenRead($env:ZIP210);try{if($z.Entries.Count -ne 2 -or @($z.Entries|Where-Object {$_.FullName -cnotin @($env:NAME210,$env:GUIDE210)}).Count -ne 0){throw 'Unexpected release ZIP structure'}}finally{$z.Dispose()};[IO.Compression.ZipFile]::ExtractToDirectory($env:ZIP210,$env:UNZIP210);(Get-Item -LiteralPath $env:EXE210).VersionInfo.FileVersion",bindings);
  assert.equal(W.fileHash(executable),build.exe.sha256);assert.equal(fileVersion,P.nativeVersion);
  assert.equal(fs.statSync(executable).size,build.exe.bytes);
  const native=verifyManagedResources(bindings,build);
  const inventory=P.read(path.join(build.physicalBuildDirectory,'game-inventory.json'));
  assert.deepEqual(inventory,require(path.join(P.stage,'game-inventory.cjs')).inspect(path.resolve(P.root,m.game)));
  const env={...process.env,TEMP:temp,TMP:temp,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_LAN_LOG:path.join(P.reportDir,'host.log')};
  for(const k of ['BALANCE_SETTINGS','REPLAY','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.join(P.reportDir,'settings',k);
  let owner;const requests=[];let result;
  try {
    const launcherPid=await launch(executable,hostPath,env);const host=P.read(path.join(hostPath,'内置联机服务.json'));
    assert(Number.isSafeInteger(host.pid)&&host.port>=18787&&host.port<18797);
    const ownership={NODE210:String(host.pid),PARENT210:String(launcherPid),CHILD210:path.join(hostPath,'运行环境/node.exe'),HOST210:path.join(hostPath,'lan-server.cjs'),PORT210:String(host.port)};
    const identify="$p=Get-CimInstance Win32_Process -Filter ('ProcessId='+$env:NODE210);if(!$p -or $p.ParentProcessId -ne [int]$env:PARENT210 -or $p.ExecutablePath -ne $env:CHILD210 -or !$p.CommandLine.Contains($env:HOST210) -or !$p.CommandLine.Contains('--managed-host')){throw 'Wrong test host owner'};";
    shell(identify,ownership);
    owner=()=>shell(identify+"Stop-Process -Id $p.ProcessId -ErrorAction Stop",ownership);
    shell(identify+"$n=@(Get-NetTCPConnection -State Listen -LocalPort ([int]$env:PORT210));if($n.Count -ne 1 -or $n[0].OwningProcess -ne $p.ProcessId -or $n[0].LocalAddress -ne '127.0.0.1'){throw 'Wrong loopback listener'}",ownership);
    require(path.join(P.stage,'game-inventory.cjs')).verifyExtracted(hostPath,inventory);
    assert.equal(W.fileHash(path.join(hostPath,'运行环境/node.exe')),build.embeddedResources['node.bin']);
    const base='http://127.0.0.1:'+host.port;
    for(const route of ['/api/status','/api/capabilities','/moba_single.html','/assets/'+m.runtime,'/assets/'+m.bootstrap]){
      const response=await fetch(base+route,{signal:AbortSignal.timeout(15000)});assert(response.ok,route);
      const data=Buffer.from(await response.arrayBuffer()),sha256=W.sha(data);
      if(route==='/api/status'){const status=JSON.parse(data);assert.equal(status.build,m.build);assert.equal(status.publicMode,false);}
      else if(route==='/api/capabilities'){const cap=JSON.parse(data);assert.equal(cap.capability||cap.requiredCapability,m.capability);}
      else assert.equal(sha256,ctx.inventory.files[route.slice(1)].sha256);
      requests.push({route,sha256,bytes:data.length});
    }
    const tests=cp.execFileSync(process.execPath,[path.join(P.root,'art-source/trio209/test-battle.cjs'),hostPath,m.runtime],{windowsHide:true});
    const battle=JSON.parse(tests);assert.equal(battle.runtimeSHA256,m.runtimeSHA256);
    assert.equal(battle.cores.server.coreSHA256,m.coreSHA256);assert.equal(battle.cores.offline.coreSHA256,m.embeddedCoreSHA256);
    for(const core of Object.values(battle.cores))assert(core.checks.some(test=>test.includes('recall/roll and rank cooldown')));
    fs.writeFileSync(path.join(P.reportDir,'extracted-rules.json'),tests);
    const browser=await browserEntry(base,m,env);assert(browser.passed);assert.equal(browser.runtimeSHA256,m.runtimeSHA256);fs.writeFileSync(path.join(P.reportDir,'normal-entry.json'),P.asJson(browser));
    result={passed:true,task:'PC-226-02',productVersion:native.productVersion,assemblyVersion:native.assemblyVersion,embeddedResources:native.resources,mode:'release',formalRelease:true,preview:false,version:P.version,nativeVersion:fileVersion,build:m.build,
      runtimeSHA256:m.runtimeSHA256,fingerprint:ctx.fp,source:P.source,sourceSHA256:c.sourceSHA256,manifestSHA256:ctx.fp.manifestSHA256,
      zip:{file:zip,bytes:fs.statSync(zip).size,sha256:W.fileHash(zip)},exeSHA256:W.fileHash(executable),assets:inventory.assets.length,
      checks:{retiredPosterRemoved:true,productVersionVerified:true,embeddedResourceHashes:true,actualExeExtraction:true,allExtractedAssetHashes:true,nativeFromZip:true,actualHost:true,normalOfflineEntry:true,rayRecallRankTooltip:true},
      requests,gameEntry:'normal-entry.json',rules:'extracted-rules.json',hostPort:host.port,launcherPid,hostPid:host.pid,
      extractedDirectory:hostPath,extractedDistribution:zipPath};
  } finally { if(owner)owner(); }
  assert.deepEqual(W.gate({root:P.root,phase:'package',platform:'pc'}).fingerprint,ctx.fp);
  // Each directory below was freshly created by this verification or its
  // bound native build. Only remove it after the complete product passed.
  const verifiedTemps=[hostPath,zipPath];
  if(fs.existsSync(build.extractedDirectory))verifiedTemps.push(build.extractedDirectory);
  for(const target of verifiedTemps){
    assert(path.isAbsolute(target)&&!fs.lstatSync(target).isSymbolicLink());
    const real=fs.realpathSync.native(target),leaf=path.basename(real);
    assert.equal(real.toLowerCase(),path.resolve(target).toLowerCase());
    assert.equal(path.dirname(real).toLowerCase(),fs.realpathSync.native(tempRoot).toLowerCase());
    assert([path.basename(hostPath),path.basename(zipPath)].includes(leaf)||/^extract-[0-9a-f]{32}$/i.test(leaf));
    if(target!==zipPath)assert.equal(W.fileHash(path.join(real,'assets-manifest.json')),ctx.fp.manifestSHA256);
    else assert.equal(W.fileHash(path.join(real,P.exeName)),build.exe.sha256);
    shell("$base=(Resolve-Path -LiteralPath $env:ROOT210).Path;$item=Get-Item -Force -LiteralPath $env:TARGET210;if($item.Parent.FullName -ne $base -or $item.Name -cne $env:LEAF210 -or $item.Attributes.HasFlag([IO.FileAttributes]::ReparsePoint)){throw 'Unsafe test directory'};if(Get-ChildItem -LiteralPath $item.FullName -Recurse -Force -Attributes ReparsePoint){throw 'Unsafe link in test directory'};Remove-Item -LiteralPath $item.FullName -Force -Recurse",{ROOT210:tempRoot,TARGET210:real,LEAF210:leaf});
  }
  const product=fs.realpathSync.native(build.physicalBuildDirectory);
  assert.equal(product.toLowerCase(),path.resolve(build.physicalBuildDirectory).toLowerCase());
  assert.equal(path.dirname(path.dirname(product)).toLowerCase(),fs.realpathSync.native(P.local).toLowerCase());
  assert.equal(path.basename(product),'product');assert(/^pc-build-[a-zA-Z0-9]+$/.test(path.basename(path.dirname(product))));
  const packedAssets=path.join(product,'intermediate','assets.zip');
  if(fs.existsSync(packedAssets)){
    assert.equal(fs.realpathSync.native(packedAssets).toLowerCase(),packedAssets.toLowerCase());
    assert(fs.lstatSync(packedAssets).isFile());
    assert.equal(W.fileHash(packedAssets),build.embeddedResources['assets.zip']);
    fs.unlinkSync(packedAssets);
  }
  result.verifiedTemporaryExtractionsRemoved=true;
  fs.writeFileSync(path.join(P.reportDir,'proof.json'),P.asJson(result));console.log(JSON.stringify({passed:true,zip:result.zip,proof:path.join(P.reportDir,'proof.json')}));
}
verify().catch(e=>{console.error(e.stack);process.exitCode=1;});
