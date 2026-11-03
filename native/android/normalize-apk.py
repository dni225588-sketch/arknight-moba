"""Normalize ZIP names and keep resources.arsc uncompressed before zipalign/signing."""
import argparse,pathlib,zipfile
p=argparse.ArgumentParser();p.add_argument('--build-root',required=True);p.add_argument('--input',required=True);p.add_argument('--output',required=True);a=p.parse_args()
build=pathlib.Path(a.build_root).resolve();source=pathlib.Path(a.input).resolve();target=pathlib.Path(a.output).resolve()
assert build.is_dir() and source.is_file(),'Existing build/input required'
assert source.is_relative_to(build) and target.is_relative_to(build),'APK path escaped build output'
assert source!=target and not target.exists(),'Fresh normalized APK required'
seen=set()
with zipfile.ZipFile(source) as original,zipfile.ZipFile(target,'w',allowZip64=False) as out:
 for item in original.infolist():
  name=item.orig_filename.replace('\\','/')
  assert name and not name.startswith('/') and all(part not in ('','.','..') for part in name.split('/')),'Unsafe ZIP entry'
  assert name not in seen,'Duplicate canonical ZIP entry';seen.add(name)
  entry=zipfile.ZipInfo(name,item.date_time);entry.compress_type=zipfile.ZIP_STORED if name=='resources.arsc' else item.compress_type;entry.external_attr=item.external_attr
  out.writestr(entry,original.read(item),compresslevel=6)
with zipfile.ZipFile(target) as check:
 assert check.testzip() is None and len(check.namelist())==len(seen)
 assert check.getinfo('resources.arsc').compress_type==zipfile.ZIP_STORED
print('APK ZIP paths, CRC and stored resource table verified.')
