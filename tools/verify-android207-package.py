"""Independent preview-APK identity and original frozen-front-end byte checks."""
import hashlib,json,pathlib,re,struct,subprocess,zipfile
root=pathlib.Path(__file__).resolve().parent.parent
out=root/'.local/package207/android-build-b1'
report_path=root/'reports/package207/android-package-details.json'
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return h.hexdigest()
build=read(out/'verification/build.json');integrity=read(out/'verification/apk-integrity.json')
before=read(out/'verification/preview-source-before.json');after=read(out/'verification/preview-source-after.json')
meta=read(root/'docs/releases/HEX-009-b1-source.json');inventory=read(root/'docs/releases/HEX-009-b1-files.json')['files']
assert build['mode']=='preview-signed' and build['preview'] and not build['releaseApproval']
assert build['workflowFingerprint'] is None and build['upgradeOfFormal'] is False
assert before['passed'] and after['passed'] and before['files']==after['files']==len(inventory)
assert before['testedSourceFingerprint']==after['testedSourceFingerprint']==build['testedSourceFingerprint']==integrity['testedSourceFingerprint']
assert before['sourceSHA256']==after['sourceSHA256']==digest(root/'docs/releases/HEX-009-b1-source.json')
apk=pathlib.Path(build['apk']);assert digest(apk)==build['sha256']==integrity['sha256']
assert integrity['signerSHA256']==read(root/'docs/releases/2.0.6-preview.json')['platforms']['android']['signerSHA256']
assert integrity['passed'] and integrity['signatureVerified'] and integrity['alignmentVerified']
assert integrity['signerSHA256']!='23df8679b86458906de5dbe8548ac5f5273550a9ba2dfa456d38bf4033ed184c'
aapt=pathlib.Path.home()/'dev/android-sdk/build-tools/35.0.0/aapt2.exe'
badging=subprocess.run([str(aapt),'dump','badging',str(apk)],check=True,capture_output=True).stdout.decode('utf8')
assert "package: name='cn.prts.arknightmoba.hexpreview'" in badging
assert "versionCode='2000700' versionName='2.0.7-preview'" in badging
assert "launchable-activity: name='cn.prts.arknightmoba.MainActivity'" in badging
assert '灰烬交汇·海克斯预览' in badging
assert 'ic_launcher_preview' in badging
source=root/meta['game'];actual=[];adaptations=[]
omitted_expected={'lan-server.cjs','lan-core.cjs','lan-config.json','PRTS地图编辑器.html','地图工作室说明.txt'}
with zipfile.ZipFile(apk) as z:
 assert z.testzip() is None
 names=z.namelist();assert len(names)==len(set(names))
 assert not any(re.search(r'\.(?:jks|keystore|pem|key|p12|pfx)$',n,re.I) or pathlib.PurePosixPath(n).name=='signing.json' for n in names)
 game={n[len('assets/game/'):] for n in names if n.startswith('assets/game/') and not n.endswith('/')}
 assert set(inventory)-game==omitted_expected
 assert not game-set(inventory)
 for name in sorted(game):
  b=z.read('assets/game/'+name);row=inventory[name]
  if name=='editor-map.js':
   assert b==b'window.ARK_EDITOR_MAP25=null;window.ARK_EDITOR_MAPS157={};\n'
   adaptations.append({'path':name,'reason':'Existing Android offline map-editor stub; frozen map/config/source remain intact','sourceSHA256':row['sha256'],'packagedSHA256':sha(b)})
  elif name=='assets-manifest.json':
   assert json.loads(b)==read(source/name)
   adaptations.append({'path':name,'reason':'Existing Android JSON manifest serialization; parsed resource keys and metadata exactly unchanged','sourceSHA256':row['sha256'],'packagedSHA256':sha(b)})
  else:
   assert len(b)==row['bytes'] and sha(b)==row['sha256'],name
   actual.append({'path':name,'bytes':len(b),'sha256':sha(b)})
 assert 'res/mipmap/ic_launcher_preview.xml' in names
 descriptors=set()
 for name in names:
  if re.fullmatch(r'classes\d*\.dex',name):
   data=z.read(name);count,offset=struct.unpack_from('<II',data,56)
   for i in range(count):
    j=struct.unpack_from('<I',data,offset+4*i)[0]
    while data[j]&128:j+=1
    j+=1;descriptors.add(data[j:data.index(b'\0',j)].decode('utf8',errors='replace'))
 assert 'Lcn/prts/arknightmoba/MainActivity;' in descriptors
 assert 'Lcn/prts/arknightmoba/hexpreview/R;' in descriptors
report={'schema':1,'passed':True,'platform':'android','version':'2.0.7','nativeVersion':build['version'],'preview':True,'formalRelease':False,'applicationId':build['applicationId'],'versionCode':build['versionCode'],'runtimeSHA256':meta['runtimeSHA256'],'testedSourceFingerprint':build['testedSourceFingerprint'],'artifact':{'path':str(apk),'bytes':apk.stat().st_size,'sha256':digest(apk)},'signerSHA256':integrity['signerSHA256'],'upgradeOfFormal':False,'actualAndroidDeviceTested':False,'sourceGameFiles':len(inventory),'packagedGameFiles':len(game),'originalByteFilesVerified':len(actual),'platformAdaptations':adaptations,'omittedRootFiles':[{'path':p,'reason':'Existing Android front-end-only packaging contract; Node server, server rules/config and standalone editor documentation are not Android-executable assets'} for p in sorted(omitted_expected)],'excludedWindowsExecutables':[],'originalByteFiles':actual,'dexNamespaceVerified':True,'launcherActivityVerified':True,'previewNameAndIconVerified':True,'verification':{'signatureVerified':True,'zipAligned':True,'packagedAssetsVerified':True},'limitations':['Signed independent preview can coexist with formal application; it is not a same-ID upgrade.','APK signature, byte checks and compilation do not prove physical Android installation, WebView rendering or real-device performance.']}
report_path.parent.mkdir(parents=True,exist_ok=True);report_path.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps({k:report[k] for k in ('passed','applicationId','versionCode','sourceGameFiles','packagedGameFiles','originalByteFilesVerified','signerSHA256')},ensure_ascii=False))
