'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const part=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
function once(s,a,b){assert.equal(s.split(a).length,2,'Missing unique launcher anchor: '+a);return s.replace(a,()=>b)}
function splice(s,start,end,replacement){
 const i=s.indexOf(start),j=s.indexOf(end,i);assert(i>0&&j>i);return s.slice(0,i)+replacement+'\n'+s.slice(j);
}
function launcher(raw){
 let s=raw.toString().replaceAll('\r\n','\n');
 s=once(s,'[assembly: AssemblyTitle','[assembly: AssemblyInformationalVersion("2.1.0+pc.1")]\n[assembly: AssemblyTitle');
 s=once(s,'if(progress!=null)progress(i+1,Files.GetLength(0));','');
 s=once(s,'ExtractAssets(dir);','ExtractAssets(dir,progress);');
 s=splice(s,' static void ExtractAssets(string dir){',' static bool Ready','');
 s=splice(s,' static void Post(SplashWindow',' static void FreshTestOutput177',part('Start.cs'));
 s=once(s,'||args[0]=="--splash-test"','||args[0]=="--splash-test"||args[0]=="--cache-audit226"');
 s=splice(s,'   using(var s=Assembly.GetExecutingAssembly().GetManifestResourceStream("splash.png"))','  if(args.Length==2&&args[0]=="--extract-test")',`   if(Assembly.GetExecutingAssembly().GetManifestResourceStream("splash.png")!=null)Environment.Exit(2);
   using(var s=Assembly.GetExecutingAssembly().GetManifestResourceStream("assets.zip"))
   using(var z=new ZipArchive(s,ZipArchiveMode.Read)){
    var index=Index226();if(z.Entries.Count!=index.Count||index.Count==0)Environment.Exit(2);
    foreach(var item in z.Entries)if(!index.Remove(item.FullName))Environment.Exit(2);
   }
   return;
  }
  if(args.Length==2&&args[0]=="--cache-audit226"){
   try{CacheAudit226(Path.GetFullPath(args[1]));}catch(Exception ex){Console.Error.WriteLine(ex);Environment.Exit(8);}return;
  }`);
 s=splice(s,'  Rectangle area=Screen.PrimaryScreen.WorkingArea;', '/* CLIENT_THEME_BRIDGE199_BEGIN */',`  Rectangle area=Screen.PrimaryScreen.WorkingArea;
  scale=Math.Min(scale,Math.Min((area.Width-32)/528f,(area.Height-32)/320f));
  string cache=CacheDirectory();
  bool acquired;
  using(var session=new Mutex(true,@"Local\\AshCrossroads210PcStartup",out acquired)){
   if(!acquired)return;
   using(var form=new Terminal226(scale)){
    form.RetryRequested+=delegate{Start(form,cache);};
    form.Shown+=delegate{Start(form,cache);};
    Application.Run(form);
   }
  }
 }
}
`);
 const at=s.indexOf('sealed class SplashWindow:Form');assert(at>0);
 s=s.slice(0,at)+part('Terminal.cs');
 for(const old of ['SplashWindow','已准备 3 / 7','FIELD OPERATIONS','ResourceStream("splash.png"))using'])assert(!s.includes(old));
 return Buffer.from(s);
}
function build(raw){
 let s=raw.toString();
 const file='launcher-art\\splash-cover.png';
 s=once(s,"'Launcher.cs','"+file+"'","'Launcher.cs','asset-sha256.txt'");
 s=once(s,"'splash.png'=(Join-Path $sourceRoot '"+file+"')","'asset-sha256.txt'=(Join-Path $sourceRoot 'asset-sha256.txt')");
 s=once(s,"'灰烬交汇_v2.1.0_PC.zip'","'灰烬交汇_v2.1.0_PC_R1.zip'");
 return Buffer.from(s);
}
module.exports={launcher,build};

