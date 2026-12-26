'use strict';
// Isolated, preview-only native adapter. The historical PC source is immutable.
const assert=require('node:assert/strict');
function swap(s,a,b){assert(s.includes(a),'PC206 anchor missing: '+a.slice(0,110));return s.split(a).join(b);}
function edits(name,text,bindingSHA){
 const out=[];const add=(a,b)=>{assert(text.includes(a),'PC206 anchor missing: '+a.slice(0,110));out.push([a,b]);text=text.split(a).join(b);};
 if(name==='Launcher.cs'){
  add('2.0.3','2.0.6');add('ark-moba-release-203','ark-moba-hex206-preview');
  add('内置云联机203-client','海克斯206-preview-client');
  add('AssemblyTitle("灰烬交汇")','AssemblyTitle("灰烬交汇 · 海克斯预览")');
  add('Arknight MOBA v2.0.6 内置云联机客户端','Arknight MOBA v2.0.6 海克斯预览客户端 · 未正式发布');
 }else if(name==='game-inventory.cjs'){
  add('2.0.3','2.0.6');add('ark-moba-release-203','ark-moba-hex206-preview');add('protocol build 203','protocol build hex206-preview');
  const line="const sha=buffer=>crypto.createHash('sha256').update(buffer).digest('hex');";
  add(line,line+"\nconst PREVIEW206_BINDING_SHA256="+JSON.stringify(bindingSHA)+";\nfunction previewBinding206(){const file=path.join(__dirname,'preview-game-binding.json');ordinary(file);const bytes=fs.readFileSync(file);assert.equal(sha(bytes),PREVIEW206_BINDING_SHA256,'Frozen preview binding changed');return JSON.parse(bytes);}\n");
  add(' const config=readJson(path.join(game,\'lan-config.json\'));'," const binding=previewBinding206();\n const config=readJson(path.join(game,'lan-config.json'));" );
  add(" const runtime=html.match(/data-runtime-05\\s*=\\s*[\"']assets\\/(runtime-05-[a-f0-9]+\\.js)[\"']/)?.[1];"," const runtime=html.match(/data-runtime-05\\s*=\\s*[\"']assets\\/([^\"']+\\.js)[\"']/)?.[1];");
  add(" const loader=html.match(/src=[\"']assets\\/(bootstrap199-[a-f0-9]+\\.js)[\"']/)?.[1];"," const loader=html.match(/src=[\"']assets\\/(hex207-bootstrap-dev\\.js)[\"']/)?.[1];");
  add(" assert(runtime&&loader,'The current game entry must reference content-hashed runtime and loader');"," assert.equal(runtime,binding.runtime,'Wrong frozen preview runtime');assert.equal(loader,binding.bootstrap,'Wrong frozen preview loader');\n const actual=Object.fromEntries([...roots.map(r=>[r.name,{bytes:r.bytes,sha256:r.sha256}]),...assets.map(r=>['assets/'+r.name,{bytes:r.bytes,sha256:r.sha256}])]);assert.deepEqual(actual,binding.files,'Preview game differs from full frozen inventory');");
  add("assert(item.sha256.startsWith(name.match(/-([a-f0-9]+)\\.js$/)[1]),'Content-hashed entry script changed without renaming: '+name);","assert.equal(item.sha256,binding.files['assets/'+name].sha256,'Frozen preview script SHA mismatch: '+name);");
  add("return{version:config.version,nativeVersion:'2.0.6.0',build:config.build,runtime,loader,roots,assets,assetBytes:assets.reduce((sum,item)=>sum+item.bytes,0)};","return{version:config.version,nativeVersion:'2.0.6.0',build:config.build,runtime,loader,roots,assets,assetBytes:assets.reduce((sum,item)=>sum+item.bytes,0),preview:true,formalRelease:false,bindingSHA256:PREVIEW206_BINDING_SHA256};");
 }else if(name==='guide.txt'){
  add(text,'灰烬交汇 2.0.6 · 海克斯预览客户端（未正式发布）\r\n\r\n运行“灰烬交汇_v2.0.6_海克斯预览.exe”，从编成页进入海克斯模式，或使用原离线作战入口。\r\n本包包含最新浅灰配套界面、海克斯卡面与规则、表情及既有修复。\r\n骑士戒律·新编：每持有50龙门币，仅自己获得5点攻速，消费后按余额重算。\r\n半洗孤钻：所有敌方干员血攻防-25%，每队首次获得时敌方当前等级-30%，最低1级。\r\n\r\n首次启动准备本地资源，后续复用本预览独立缓存；不覆盖正式版缓存。\r\n此包没有更新云端；联机需客户端与服务器版本匹配。\r\n本地完整性和模拟触屏验证不代表安卓真机、广域网或全部声音效果验收。\r\n');
 }else if(name==='build.ps1'){
  add('2.0.3','2.0.6');
  add("$ErrorActionPreference='Stop'","$ErrorActionPreference='Stop'\r\nif(-not $Preview -and -not $ValidateOnly) { throw 'This generated 2.0.6 native identity is preview-only. Formal publication requires its separate approval and adapter.' }");
  add("$exeName=if($Preview){'ARK moba-preview.exe'}else{'ARK moba.exe'}","$exeName=if($Preview){'灰烬交汇_v2.0.6_海克斯预览.exe'}else{'ARK moba.exe'}");
  add("$zipName=if($Preview){'灰烬交汇_v2.0.6_PC_preview.zip'}else{'灰烬交汇_v2.0.6_PC.zip'}","$zipName=if($Preview){'灰烬交汇_v2.0.6_PC_海克斯预览.zip'}else{'灰烬交汇_v2.0.6_PC.zip'}");
  add("$sourceHashes=[ordered]@{}","$previewBinding=Get-Content -LiteralPath (Join-Path $sourceRoot 'preview-game-binding.json') -Raw -Encoding UTF8 | ConvertFrom-Json\r\n$sourceHashes=[ordered]@{}");
  add("workflowFingerprint=$(if($Preview){$null}else{$packageApproval.fingerprint}); fingerprint=$(if($Preview){$null}else{$packageApproval.fingerprint})","workflowFingerprint=$(if($Preview){$null}else{$packageApproval.fingerprint}); fingerprint=$(if($Preview){$previewBinding.fingerprint}else{$packageApproval.fingerprint}); sourceReceipt=$previewBinding.source; sourceReceiptSHA256=$previewBinding.sourceSHA256; previewBindingSHA256=(File-Hash (Join-Path $sourceRoot 'preview-game-binding.json'))");
 }
 return out;
}
const TARGETS=new Set(['Launcher.cs','game-inventory.cjs','guide.txt','build.ps1']);
function patchFile(name,bytes,bindingSHA){if(!TARGETS.has(name))return Buffer.from(bytes);const text=bytes.toString('utf8');let s=text;for(const[a,b]of edits(name,text,bindingSHA))s=swap(s,a,b);return Buffer.from(s);}
function stripFile(name,bytes,original,bindingSHA){if(!TARGETS.has(name))return Buffer.from(bytes);let s=bytes.toString('utf8');for(const[a,b]of edits(name,original.toString('utf8'),bindingSHA).reverse())s=swap(s,b,a);return Buffer.from(s);}
module.exports={patchFile,stripFile};
