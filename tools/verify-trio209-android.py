"""Verify TRIO-209 preview APK contents and upgrade identity directly from the two APKs."""
import hashlib,json,pathlib,re,subprocess,zipfile,shutil
root=pathlib.Path(__file__).resolve().parents[1]
stage=root/'.local/trio209-b2-package/android-build/verification'
reports=root/'reports/trio209/b2/package'
read=lambda p:json.loads(p.read_text(encoding='utf-8-sig'))
def digest(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def run(args):return subprocess.run([str(x) for x in args],capture_output=True,check=True).stdout.decode('utf8',errors='replace')
def write(path,data):path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
sdk=pathlib.Path.home()/'dev/android-sdk';tool=sdk/'build-tools/35.0.0';java=pathlib.Path.home()/'dev/jdk17/jdk-17.0.20+8/bin/java.exe'
old=read(root/'docs/releases/2.0.8-preview.json');oldrow=next(x for x in old['files'] if x['file'].endswith('.apk'));prior=pathlib.Path(oldrow['file'])
assert digest(prior)==oldrow['sha256']
build=read(stage/'build.json');integrity=read(stage/'apk-integrity.json');source=root/'docs/releases/TRIO-209-b2-source.json';meta=read(source)
inventory=root/'docs/releases/TRIO-209-b2-files.json';files=read(inventory)['files'];original=root/meta['game'];apk=pathlib.Path(build['apk']);fp=build['testedSourceFingerprint']
assert meta['game']=='.local/trio209/game-b2' and digest(inventory)==fp['inventorySHA256']==meta['fileInventorySHA256']
for side in ['before','after']:
 g=read(stage/('preview-source-'+side+'.json'));assert g['passed'] and g['previewOnly'] and not g['releaseApproval'] and g['sourceSHA256']==digest(source) and g['files']==len(files) and g['testedSourceFingerprint']==fp
assert build['versionCode']==2000901 and not build['releaseApproval'] and not build['upgradeOfFormal'] and build['mode']=='preview-signed'
assert integrity['passed'] and integrity['signatureVerified'] and integrity['alignmentVerified'] and integrity['sourceUnchanged'] and integrity['gameUnchanged']
assert integrity['runtimeSHA256']==meta['runtimeSHA256']==fp['runtimeSHA256'] and digest(apk)==integrity['sha256']==build['sha256']
# Bind the native wrapper to the previously delivered product too. Reversing
# version labels, the release-note label and gate name must recover its source.
prev_ref=old['evidence']['apk'];assert digest(root/prev_ref['path'])==prev_ref['sha256']
prev_proof=read(root/prev_ref['path'])
prior_build=next(x for x in prev_proof['evidence'] if x['path'].endswith('/build.json'))
prior_build_path=root/prior_build['path'];assert digest(prior_build_path)==prior_build['sha256']
prior_snapshot=prior_build_path.parent/'source.json'
assert digest(prior_snapshot)==read(prior_build_path)['sourceSnapshotSHA256'] and digest(stage/'source.json')==build['sourceSnapshotSHA256']
old_native=read(prior_snapshot)['files'];now_native=read(stage/'source.json')['files'];assert set(old_native)==set(now_native)
for name,it in now_native.items():
 native_file=pathlib.Path(build['sourceRoot'])/name
 assert digest(native_file)==it['sha256']
 raw=native_file.read_bytes()
 if native_file.suffix in ('.ps1','.xml','.py','.java','.cjs','.md','.txt','.html'):
  raw=raw.replace(b'2.0.9',b'2.0.8').replace(b'2000901',b'2000800').replace(b'trio209-preview-gate.cjs',b'name208-preview-gate.cjs').replace('干员预览</b>'.encode(),'海克斯预览</b>'.encode()).replace('灰烬交汇·预览版'.encode(),'灰烬交汇·海克斯预览'.encode())
 assert hashlib.sha256(raw).hexdigest()==old_native[name]['sha256'],name
certs=[];codes=[]
for a in [prior,apk]:
 sig=run([java,'-jar',tool/'lib/apksigner.jar','verify','--print-certs',a]);cs=re.findall('Signer #1 certificate SHA-256 digest: ([0-9a-fA-F]{64})',sig);assert len(cs)==1;certs.append(cs[0].lower())
 badging=run([tool/'aapt2.exe','dump','badging',a]);p=re.search("package: name='([^']+)' versionCode='(\\d+)' versionName='([^']+)'",badging);assert p and p[1]==build['applicationId']=='cn.prts.arknightmoba.hexpreview';codes.append(int(p[2]))
 assert "launchable-activity: name='cn.prts.arknightmoba.MainActivity'" in badging
assert certs[0]==certs[1]==integrity['signerSHA256']==old['android']['signerSHA256'] and codes==[2000800,2000901] and p[3]==build['version']=='2.0.9-preview'
omitted={'lan-server.cjs','lan-core.cjs','lan-config.json','PRTS地图编辑器.html','地图工作室说明.txt'}
exact=0;manifest=None
with zipfile.ZipFile(apk) as z:
 assert z.testzip() is None
 assert len(z.namelist())==len(set(z.namelist())),'Duplicate APK entry'
 names={n[12:] for n in z.namelist() if n.startswith('assets/game/') and not n.endswith('/')};assert names==set(files)-omitted
 for name in names:
  raw=z.read('assets/game/'+name);h=hashlib.sha256(raw).hexdigest()
  if name=='assets-manifest.json':
   assert json.loads(raw)==read(original/name);manifest=h
  else:
   assert h==files[name]['sha256'] and len(raw)==files[name]['bytes'],name
   exact+=1
 assert z.read('assets/shell/index.html').decode().find('2.0.9-preview')>=0
 assert 'res/mipmap/ic_launcher_preview.xml' in z.namelist()
deviceRows=[x for x in run([sdk/'platform-tools/adb.exe','devices','-l']).splitlines()[1:] if x.strip()]
dest=prior.parent.parent/'灰烬交汇_v2.0.9_预览版'/'灰烬交汇_v2.0.9_安卓预览版.apk'
dest.parent.mkdir(exist_ok=True); 
if not dest.exists():
 with apk.open('rb') as a,dest.open('xb') as b:shutil.copyfileobj(a,b,1024*1024)
assert digest(dest)==build['sha256']
report={'schema':1,'passed':True,'platform':'android','preview':True,'formalRelease':False,'version':meta['version'],'nativeVersion':p[3],'versionCode':codes[1],'applicationId':p[1],'artifact':{'path':str(dest),'bytes':dest.stat().st_size,'sha256':digest(dest)},'testedSourceFingerprint':fp,'runtimeSHA256':fp['runtimeSHA256'],'sourceSHA256':digest(source),'packagedGameFiles':len(names),'exactByteFiles':exact,'manifestSemanticallyIdentical':True,'packagedManifestSHA256':manifest,'omittedRootFiles':sorted(omitted),'signerSHA256':certs[1],'previousPreview':{'sha256':digest(prior),'versionCode':codes[0],'sameSignature':True,'sameApplicationId':True},'upgradeOfFormal':False,'actualAndroidDeviceTested':False,'adbDeviceCount':len(deviceRows),'verification':{'signatureVerified':True,'zipAligned':True,'packagedAssetsVerified':True,'apkCRCVerified':True},'evidence':[{'path':v.relative_to(root).as_posix(),'sha256':digest(v)} for v in (stage/'build.json',stage/'apk-integrity.json',stage/'preview-source-before.json',stage/'preview-source-after.json')]}
report['nativeEquivalence']={'previousSourceSnapshotSHA256':digest(prior_snapshot),'sourceSnapshotSHA256':digest(stage/'source.json'),'files':len(now_native),'allPreviousBytesRecovered':True}
reports.mkdir(parents=True,exist_ok=True);write(reports/'android-proof.json',report);print(json.dumps(report['artifact'],ensure_ascii=False))
