"""Check an unsigned or explicitly signed native APK against its local source/resource snapshots."""
import argparse,datetime,hashlib,json,os,pathlib,re,struct,subprocess,zipfile
p=argparse.ArgumentParser();p.add_argument('--output-root',required=True);p.add_argument('--sdk',default=os.environ.get('ANDROID_SDK_ROOT') or os.environ.get('ANDROID_HOME'));p.add_argument('--java',default=str(pathlib.Path(os.environ['JAVA_HOME'])/'bin'/('java.exe' if os.name=='nt' else 'java')) if os.environ.get('JAVA_HOME') else 'java');p.add_argument('--source-root',default=str(pathlib.Path(__file__).resolve().parent));p.add_argument('--previous-apk');p.add_argument('--expected-signer-sha256');a=p.parse_args()
def read(file):return json.loads(file.read_text(encoding='utf-8-sig'))
def workflow_fingerprint(build,snapshot):
 if build['mode']!='release':
  assert build.get('workflowFingerprint') is None,'Preview must not claim approved release identity'
  return None
 fp=build.get('workflowFingerprint');keys=('runtimeSHA256','coreSHA256','configSHA256','manifestSHA256','inventorySHA256','mapSHA256','solidsSHA256','capability')
 assert isinstance(fp,dict) and set(fp)==set(keys),'Signed package lacks the full approved workflow fingerprint'
 for key in keys[:-1]:assert re.fullmatch(r'[a-f0-9]{64}',fp[key]),'Invalid approved fingerprint: '+key
 assert isinstance(fp['capability'],str) and fp['capability'],'Missing approved capability'
 expected={'runtimeSHA256':'assets/'+snapshot['runtime'],'coreSHA256':'lan-core.cjs','configSHA256':'lan-config.json','manifestSHA256':'assets-manifest.json'}
 for key,name in expected.items():assert snapshot['sourceFiles'].get(name)==fp[key],'APK source snapshot differs from approval: '+key
 return fp
def digest(file):
 h=hashlib.sha256()
 with file.open('rb') as stream:
  for block in iter(lambda:stream.read(1024*1024),b''):h.update(block)
 return h.hexdigest()
def run(args):return subprocess.run([str(x) for x in args],capture_output=True,check=True).stdout.decode('utf8',errors='replace')
def dex_strings(data):
 count,offset=struct.unpack_from('<II',data,56);result=set()
 for i in range(count):
  j=struct.unpack_from('<I',data,offset+4*i)[0]
  while data[j]&128:j+=1
  j+=1;result.add(data[j:data.index(b'\0',j)].decode('utf8',errors='replace'))
 return result
out=pathlib.Path(a.output_root).resolve();source=pathlib.Path(a.source_root).resolve();report_dir=out/'verification';build=read(report_dir/'build.json');snapshot=read(report_dir/'asset-snapshot.json');frozen=read(report_dir/'source.json');tests=read(report_dir/'native-tests/native-cli.json')
assert tests['passed'] and tests['javaProxyTests']>0 and tests['jsBridgeTests']>0
assert build['mode'] in ('unsigned','release') and build['buildHost']=='Windows PowerShell 5.1' and build['buildCLR'].startswith('4.')
assert build.get('preview') is (build['mode']=='unsigned'),'Unsigned APKs must be explicitly marked preview'
assert build.get('packageKind')==('preview' if build['preview'] else 'release')
assert build.get('workflowGate')==('preview-not-release' if build['preview'] else 'package')
if build['preview']:assert '-preview-unsigned.apk' in build['apk'],'Preview filename must not resemble a release'
assert digest(report_dir/'source.json')==build['sourceSnapshotSHA256'] and digest(report_dir/'asset-snapshot.json')==build['assetSnapshotSHA256']
files=[x.relative_to(source).as_posix() for part in ('app/src/main','tests') for x in (source/part).rglob('*') if x.is_file()]
files += [x.name for x in source.iterdir() if x.is_file() and x.suffix in ('.cjs','.ps1','.py','.md')]+['.gitignore','.gitattributes']
assert set(files)==set(frozen['files']),'Android source inventory changed'
for name,info in frozen['files'].items():
 file=source/name;assert file.is_file() and not file.is_symlink() and file.stat().st_size==info['bytes'] and digest(file)==info['sha256'],name
game=pathlib.Path(build['game'])
for name,sha in snapshot['sourceFiles'].items():assert digest(game/name)==sha,'Game changed: '+name
fingerprint=workflow_fingerprint(build,snapshot)
apk=pathlib.Path(build['apk']).resolve();assert apk.is_relative_to(out/'outputs') and apk.stat().st_size==build['bytes'] and digest(apk)==build['sha256']
assert a.sdk,'Pass --sdk or set ANDROID_SDK_ROOT/ANDROID_HOME'
tools=pathlib.Path(a.sdk)/'build-tools'/build['buildToolsVersion'];suffix='.exe' if os.name=='nt' else '';aapt=tools/('aapt2'+suffix)
run([tools/('zipalign'+suffix),'-c','4',apk]);badging=run([aapt,'dump','badging',apk]);assert "package: name='cn.prts.arknightmoba'" in badging
assert "versionCode='"+str(build['versionCode'])+"' versionName='"+build['version']+"'" in badging
xml=run([aapt,'dump','xmltree',apk,'--file','AndroidManifest.xml']);assert re.search(r'android:debuggable[^\n]*=false',xml)
certs=[];previous_code=None
if build['mode']=='release':
 signer=[a.java,'-jar',tools/'lib/apksigner.jar','verify','--verbose','--print-certs']
 def certificates(file):return re.findall(r'Signer #\d+ certificate SHA-256 digest: ([a-fA-F0-9]{64})',run(signer+[file]))
 certs=certificates(apk);assert len(certs)==1,'Exactly one release signer required'
 if a.expected_signer_sha256:assert certs[0].lower()==a.expected_signer_sha256.lower(),'Unexpected release signer'
 if a.previous_apk:
  previous=pathlib.Path(a.previous_apk);assert certs==certificates(previous),'Previous signer differs'
  previous_code=int(re.search(r"versionCode='(\d+)'",run([aapt,'dump','badging',previous]))[1]);assert build['versionCode']>previous_code,'Release versionCode did not increase'
else:assert not a.expected_signer_sha256 and not a.previous_apk,'Signature continuity requires a release build'
java='\n'.join(x.read_text(encoding='utf8') for x in (source/'app/src/main/java').rglob('*.java'))
assert 's.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW)' in java and 'MIXED_CONTENT_ALWAYS_ALLOW' not in java and '.addJavascriptInterface(' not in java
assert 'setInstanceFollowRedirects(false)' in java
with zipfile.ZipFile(apk) as z:
 assert z.testzip() is None and len(z.namelist())==len(set(z.namelist()))
 assert all('\\' not in n and '..' not in n.split('/') for n in z.namelist())
 assert z.getinfo('resources.arsc').compress_type==zipfile.ZIP_STORED
 assert not any(re.search(r'\.(?:jks|keystore|pem|key|p12|pfx)$',n,re.I) or pathlib.PurePosixPath(n).name=='signing.json' for n in z.namelist()),'Signing material in APK'
 assets={n[len('assets/game/'):] for n in z.namelist() if n.startswith('assets/game/') and not n.endswith('/')};assert assets==set(snapshot['files'])
 for name,info in snapshot['files'].items():
  data=z.read('assets/game/'+name);assert len(data)==info['bytes'] and hashlib.sha256(data).hexdigest()==info['sha256'],name
 for file in (source/'app/src/main/assets/shell').iterdir():assert z.read('assets/shell/'+file.name)==file.read_bytes(),file.name
 strings=set()
 for name in z.namelist():
  if re.fullmatch(r'classes\d*\.dex',name):strings.update(dex_strings(z.read(name)))
 for name in ('CloudProxy199.java','CloudBridge199.java','openCloud','releaseGameWebView1954','AudioLifecycle197.java','/__cloud199'):assert name in strings,name
report={'passed':True,'createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'version':build['version'],'versionCode':build['versionCode'],'mode':build['mode'],'preview':build['preview'],'packageKind':build['packageKind'],'workflowGate':build['workflowGate'],'workflowFingerprint':fingerprint,'fingerprint':fingerprint,'runtimeSHA256':fingerprint['runtimeSHA256'] if fingerprint else None,'apk':str(apk),'sha256':build['sha256'],'zipCRCVerified':True,'alignmentVerified':True,'nonDebuggable':True,'sourceUnchanged':True,'gameUnchanged':True,'gameFiles':len(assets),'signatureVerified':build['mode']=='release','signerSHA256':certs[0] if certs else None,'previousVersionCode':previous_code,'javaProxyTests':tests['javaProxyTests'],'jsBridgeTests':tests['jsBridgeTests'],'actualAndroidDeviceTested':False,'limitation':'An unsigned APK is not installable until signed. Source/API compilation, loopback HTTP/SSE tests and package integrity do not prove physical Android WebView rendering, native MessagePort timing or real-device performance.'}
(report_dir/'apk-integrity.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print(json.dumps(report,ensure_ascii=False))
