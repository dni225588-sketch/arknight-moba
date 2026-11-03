using System;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Reflection;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Security.Cryptography;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;

[assembly: AssemblyTitle("灰烬交汇")]
[assembly: AssemblyDescription("Arknight MOBA v1.9.9 内置云联机客户端")]
[assembly: AssemblyVersion("1.9.9.1")]
[assembly: AssemblyFileVersion("1.9.9.1")]

// Only the native launcher changes; keep compatibility with the existing game host.
class Launcher {
 const string Build="ark-moba-release-199";
 static string[,] Files={{"manifest.json","assets-manifest.json"},{"editor.html","PRTS地图编辑器.html"},{"editor-map.js","editor-map.js"},{"editor-guide.txt","地图工作室说明.txt"},{"game.html","moba_single.html"},{"server.cjs","lan-server.cjs"},{"core.cjs","lan-core.cjs"},{"config.json","lan-config.json"},{"node.bin",@"运行环境\node.exe"},{"host.cmd","启动局域网.cmd"},{"guide.txt","使用说明_5v5与战绩.txt"}};
 [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
 [DllImport("user32.dll",EntryPoint="GetWindowLongW")] static extern int GetTestStyle177(IntPtr h,int n);
 [DllImport("user32.dll",EntryPoint="SetWindowLongW")] static extern int SetTestStyle177(IntPtr h,int n,int style);
 [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
 static string Hash(Stream s){using(var sha=SHA256.Create())return BitConverter.ToString(sha.ComputeHash(s));}
 const long CacheSpaceMinimum1517=768L*1024*1024;
 sealed class CacheDrive1517 {
  public string Root;public long Free;public bool Ready,Fixed;
  public CacheDrive1517(string root,long free,bool ready,bool fixedDisk){Root=root;Free=free;Ready=ready;Fixed=fixedDisk;}
 }
 static string NormalCacheDirectory1517(){return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Arknight MOBA","灰烬交汇-v1.9.9-内置云联机199-client-runtime");}
 static string ChooseCacheDirectory1517(string normal,long normalFree,CacheDrive1517[] drives){
  if(normalFree>=CacheSpaceMinimum1517)return normal;
  string current=Path.GetPathRoot(normal),best=null;
  foreach(var disk in drives){
   if(!disk.Ready||!disk.Fixed||disk.Free<=CacheSpaceMinimum1517||String.Equals(disk.Root,current,StringComparison.OrdinalIgnoreCase))continue;
   if(String.Equals(disk.Root,@"D:\",StringComparison.OrdinalIgnoreCase)){best=disk.Root;break;}
   if(best==null||String.Compare(disk.Root,best,StringComparison.OrdinalIgnoreCase)<0)best=disk.Root;
  }
  return best==null?normal:Path.Combine(best,"Arknight-MOBA运行缓存","灰烬交汇-v1.9.9-内置云联机199-client");
 }
 static long CacheFreeSpace1517(string path){try{var drive=new DriveInfo(Path.GetPathRoot(path));return drive.IsReady?drive.AvailableFreeSpace:0;}catch{return 0;}}
 static string CacheDirectory(){
  string normal=NormalCacheDirectory1517();long normalFree=CacheFreeSpace1517(normal);
  var disks=new System.Collections.Generic.List<CacheDrive1517>();
  try{foreach(var drive in DriveInfo.GetDrives())try{bool ready=drive.IsReady;disks.Add(new CacheDrive1517(drive.Name,ready?drive.AvailableFreeSpace:0,ready,drive.DriveType==DriveType.Fixed));}catch{}}catch{}
  return ChooseCacheDirectory1517(normal,normalFree,disks.ToArray());
 }
 static void CacheTest1517(string report){
  string normal=@"C:\Users\test\AppData\Local\Arknight MOBA\灰烬交汇-v1.9.9-内置云联机199-client-runtime",d=Path.Combine(@"D:\","Arknight-MOBA运行缓存","灰烬交汇-v1.9.9-内置云联机199-client"),e=Path.Combine(@"E:\","Arknight-MOBA运行缓存","灰烬交汇-v1.9.9-内置云联机199-client");
  var tests=new System.Collections.Generic.List<object>();
  Action<string,string,string> check=delegate(string name,string actual,string expected){if(actual!=expected)throw new Exception("Cache selection test failed: "+name);tests.Add(new{name=name,passed=true,path=actual});};
  check("normal space retains LocalAppData",ChooseCacheDirectory1517(normal,2*CacheSpaceMinimum1517,new[]{new CacheDrive1517(@"D:\",4*CacheSpaceMinimum1517,true,true)}),normal);
  check("low normal space prefers D",ChooseCacheDirectory1517(normal,400L*1024*1024,new[]{new CacheDrive1517(@"E:\",8*CacheSpaceMinimum1517,true,true),new CacheDrive1517(@"D:\",2*CacheSpaceMinimum1517,true,true)}),d);
  check("skip low D and choose another fixed disk",ChooseCacheDirectory1517(normal,1,new[]{new CacheDrive1517(@"D:\",1,true,true),new CacheDrive1517(@"E:\",2*CacheSpaceMinimum1517,true,true)}),e);
  check("skip current disk even when listed as free",ChooseCacheDirectory1517(normal,1,new[]{new CacheDrive1517(@"C:\",8*CacheSpaceMinimum1517,true,true),new CacheDrive1517(@"D:\",2*CacheSpaceMinimum1517,true,true)}),d);
  check("skip unready and removable drives",ChooseCacheDirectory1517(normal,1,new[]{new CacheDrive1517(@"D:\",4*CacheSpaceMinimum1517,false,true),new CacheDrive1517(@"E:\",4*CacheSpaceMinimum1517,true,false)}),normal);
  check("exact normal threshold retains normal",ChooseCacheDirectory1517(normal,CacheSpaceMinimum1517,new[]{new CacheDrive1517(@"D:\",4*CacheSpaceMinimum1517,true,true)}),normal);
  check("exact alternate threshold is insufficient",ChooseCacheDirectory1517(normal,1,new[]{new CacheDrive1517(@"D:\",CacheSpaceMinimum1517,true,true)}),normal);
  check("no other drive preserves normal path",ChooseCacheDirectory1517(normal,1,new CacheDrive1517[0]),normal);
  string full=Path.GetFullPath(report);Directory.CreateDirectory(Path.GetDirectoryName(full));
  var json=new System.Web.Script.Serialization.JavaScriptSerializer();File.WriteAllText(full,json.Serialize(new{passed=true,version="1.9.9",tests=tests.Count,cases=tests,selectedPath=CacheDirectory(),normalPath=NormalCacheDirectory1517(),normalFreeBytes=CacheFreeSpace1517(NormalCacheDirectory1517()),minimumBytes=CacheSpaceMinimum1517}),new System.Text.UTF8Encoding(false));
 }
 static void Extract(string dir,Action<int,int> progress){
  Directory.CreateDirectory(dir);
  for(int i=0;i<Files.GetLength(0);i++)using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream(Files[i,0])){
   if(stream==null)throw new Exception("安装内容缺失："+Files[i,0]);
   string file=Path.Combine(dir,Files[i,1]);Directory.CreateDirectory(Path.GetDirectoryName(file));
   bool same=false;
   if(File.Exists(file)&&new FileInfo(file).Length==stream.Length){string expected=Hash(stream);stream.Position=0;using(var old=File.OpenRead(file))same=Hash(old)==expected;}
   if(!same){string temp=file+".tmp";using(var output=File.Create(temp))stream.CopyTo(output);if(File.Exists(file))File.Delete(file);File.Move(temp,file);}
   if(progress!=null)progress(i+1,Files.GetLength(0));
  }
  ExtractAssets(dir);
 }
 static void ExtractAssets(string dir){
  using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("assets.zip"))using(var zip=new ZipArchive(stream,ZipArchiveMode.Read)){
   string root=Path.GetFullPath(Path.Combine(dir,"assets"))+Path.DirectorySeparatorChar;
   Directory.CreateDirectory(root);
   foreach(var entry in zip.Entries){
    if(String.IsNullOrEmpty(entry.Name))continue;
    string file=Path.GetFullPath(Path.Combine(root,entry.FullName));
    if(!file.StartsWith(root,StringComparison.OrdinalIgnoreCase))throw new Exception("资源路径无效");
    bool same=false;
    using(var input=entry.Open())if(File.Exists(file)&&new FileInfo(file).Length==entry.Length){using(var old=File.OpenRead(file))same=Hash(input)==Hash(old);}
    if(!same){Directory.CreateDirectory(Path.GetDirectoryName(file));using(var input=entry.Open())using(var output=File.Create(file))input.CopyTo(output);}
   }
  }
 }
 static bool Ready(int port){try{
  var req=(HttpWebRequest)WebRequest.Create("http://127.0.0.1:"+port+"/api/status");req.Proxy=null;req.Timeout=900;
  using(var res=req.GetResponse())using(var r=new StreamReader(res.GetResponseStream()))if(!r.ReadToEnd().Contains("\"build\":\""+Build+"\""))return false;
  // Build 199 is protocol-compatible with earlier native clients. Reuse only
  // a host serving this exact embedded HTML, so an older running 1.9.9 host
  // cannot silently replace the new cloud-integrated client.
  var html=(HttpWebRequest)WebRequest.Create("http://127.0.0.1:"+port+"/moba_single.html");html.Proxy=null;html.Timeout=1500;
  using(var res=html.GetResponse())using(var bytes=res.GetResponseStream())using(var expected=Assembly.GetExecutingAssembly().GetManifestResourceStream("game.html"))return Hash(bytes)==Hash(expected);
 }catch{return false;}}
 static string Host(string dir,int first){for(int port=first;port<first+10;port++){if(Ready(port))return "http://127.0.0.1:"+port+"/";var psi=new ProcessStartInfo(Path.Combine(dir,@"运行环境\node.exe"),"\""+Path.Combine(dir,"lan-server.cjs")+"\" --port "+port+" --managed-host"){UseShellExecute=false,CreateNoWindow=true,WindowStyle=ProcessWindowStyle.Hidden,WorkingDirectory=dir};var process=Process.Start(psi);for(int j=0;j<50;j++){Thread.Sleep(100);if(process.HasExited)break;if(Ready(port)){File.WriteAllText(Path.Combine(dir,"内置联机服务.json"),"{\"port\":"+port+",\"pid\":"+process.Id+"}");return "http://127.0.0.1:"+port+"/";}}if(!process.HasExited){process.Kill();process.WaitForExit(2000);}}throw new Exception("内置联机服务未能启动。请查看游戏缓存目录中的“联机启动日志.txt”。");}
 // A game-owned Edge profile prevents personal mouse gestures and extensions from entering the game.
 static string PrepareBrowserProfile155(string dir){
  string profile=Path.GetFullPath(Path.Combine(dir,"browser-profile"));
  string defaults=Path.Combine(profile,"Default");Directory.CreateDirectory(defaults);
  string prefs=Path.Combine(defaults,"Preferences");
  var json=new System.Web.Script.Serialization.JavaScriptSerializer();json.MaxJsonLength=Int32.MaxValue;
  var settings=File.Exists(prefs)?json.DeserializeObject(File.ReadAllText(prefs)) as System.Collections.Generic.Dictionary<string,object>:new System.Collections.Generic.Dictionary<string,object>();
  if(settings==null)throw new Exception("游戏专属浏览器配置无效："+prefs);
  object value;var gesture=settings.TryGetValue("edge_mouse_gesture",out value)?value as System.Collections.Generic.Dictionary<string,object>:null;
  if(gesture==null){gesture=new System.Collections.Generic.Dictionary<string,object>();settings["edge_mouse_gesture"]=gesture;}
  if(gesture.TryGetValue("enabled",out value)&&value is bool&&!(bool)value)return profile;
  gesture["enabled"]=false;
  string temp=prefs+".game155.tmp";File.WriteAllText(temp,json.Serialize(settings),new System.Text.UTF8Encoding(false));
  if(File.Exists(prefs))File.Replace(temp,prefs,null);else File.Move(temp,prefs);
  return profile;
 }
 static void OpenGame(string dir,string url){
  string edge=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),@"Microsoft\Edge\Application\msedge.exe");
  if(File.Exists(edge)){
   string profile=PrepareBrowserProfile155(dir);
   string args="--app=\""+url+"\" --user-data-dir=\""+profile+"\" --disable-extensions --disable-sync --disable-back-forward-cache --no-first-run --no-default-browser-check";
   Process.Start(new ProcessStartInfo(edge,args){UseShellExecute=true,WorkingDirectory=dir});
  }else Process.Start(new ProcessStartInfo(url){UseShellExecute=true});
 }
 static void Post(SplashWindow form,Action action){if(form.IsDisposed||!form.IsHandleCreated)return;try{form.BeginInvoke((Action)delegate{if(!form.IsDisposed)action();});}catch(InvalidOperationException){}}
 static void Start(SplashWindow form,string cache){
  form.SetPhase(1,"正在整备游戏资源","正在检查离线资源，请稍候。");
  ThreadPool.QueueUserWorkItem(delegate{
   try{
    Extract(cache,delegate(int completed,int total){Post(form,delegate{form.SetPhase(1,"正在整备游戏资源","已准备 "+completed+" / "+total+" 项启动资源。",(float)completed/total);});});
    Post(form,delegate{form.SetPhase(2,"正在连接作战终端","本地终端准备中，进入后可选择云联机或离线作战。");});
    string url=ClientTheme199.AppendToUrl(Host(cache,8787),ClientTheme199.ReadSavedTheme());
    Post(form,delegate{
     form.SetPhase(3,"正在进入灰烬交汇","作战终端已就绪，正在打开游戏。",1f);form.Refresh();
     try{OpenGame(cache,url);form.Close();}catch(Exception e){form.ShowFailure(e.Message);}
    });
   }catch(Exception e){Post(form,delegate{form.ShowFailure("无法准备游戏缓存："+e.Message+"\n缓存位置："+cache+"\n请确认所选磁盘有足够的可用空间。");});}
  });
 }
 static void PrepareTestWindow177(SplashWindow form){
  // Test windows never receive activation or user keyboard input.
  form.ShowInTaskbar=false;form.Opacity=0;form.StartPosition=FormStartPosition.Manual;form.Location=new Point(-24000,-24000);
  form.HandleCreated+=delegate{SetTestStyle177(form.Handle,-20,GetTestStyle177(form.Handle,-20)|0x08000000|0x00000080);};
  form.Show();Application.DoEvents();
  if(GetForegroundWindow()==form.Handle)throw new Exception("Test window unexpectedly activated");
  if(form.ClientSize.Width<=0||form.ClientSize.Height<=0)throw new Exception("Test window client size is empty");
 }
 static void RenderTest(string dir){
  Directory.CreateDirectory(dir);
  foreach(string theme in new string[]{"prts","industrial","champion"})foreach(float scale in new float[]{1f,1.5f,2f})using(var form=new SplashWindow(scale,theme)){
   PrepareTestWindow177(form);form.SetPhase(2,"正在连接作战终端","本地终端准备中，进入后可选择云联机或离线作战。");
   using(var bitmap=new Bitmap(form.ClientSize.Width,form.ClientSize.Height)){form.DrawToBitmap(bitmap,new Rectangle(Point.Empty,form.ClientSize));bitmap.Save(Path.Combine(dir,"启动窗口_"+theme+"_"+(int)(scale*100)+".png"),ImageFormat.Png);}
   form.ValidateLayout();
  }
  using(var form=new SplashWindow(1f)){
   PrepareTestWindow177(form);form.SetPhase(1,"正在整备游戏资源","已准备 3 / 7 项启动资源。",3f/7);
   using(var bitmap=new Bitmap(form.Width,form.Height)){form.DrawToBitmap(bitmap,new Rectangle(Point.Empty,form.ClientSize));bitmap.Save(Path.Combine(dir,"启动窗口_资源准备.png"),ImageFormat.Png);}
   form.Enabled=false;form.ShowFailure("内置联机服务未能启动。请查看游戏缓存目录中的“联机启动日志.txt”。");form.Enabled=true;form.ValidateLayout();
   using(var bitmap=new Bitmap(form.Width,form.Height)){form.DrawToBitmap(bitmap,new Rectangle(Point.Empty,form.ClientSize));bitmap.Save(Path.Combine(dir,"启动窗口_异常提示.png"),ImageFormat.Png);}
   bool retry=false;form.RetryRequested+=delegate{retry=true;};form.TestRetry();if(!retry)throw new Exception("重试控件未响应");
   form.SetPhase(1,"正在整备游戏资源","正在检查离线资源，请稍候。");if(form.HasRetry)throw new Exception("重试状态未复位");
  }
  File.WriteAllText(Path.Combine(dir,"启动窗口验证.txt"),"PASS: native form rendered at 100%, 150%, 200%; all controls fit; retry callback and reset verified.");
 }
 static void FreshTestOutput177(string input){
  if(!Path.IsPathRooted(input))throw new Exception("An absolute test output is required.");
  string root=Path.GetFullPath(Path.Combine(Path.GetTempPath(),"Arknight-MOBA-native-tests")).TrimEnd(Path.DirectorySeparatorChar,Path.AltDirectorySeparatorChar);
  string full=Path.GetFullPath(input),prefix=root+Path.DirectorySeparatorChar;
  if(!full.StartsWith(prefix,StringComparison.OrdinalIgnoreCase)||String.Equals(full.TrimEnd(Path.DirectorySeparatorChar,Path.AltDirectorySeparatorChar),root,StringComparison.OrdinalIgnoreCase)||File.Exists(full)||Directory.Exists(full))throw new Exception("A fresh output below the native test temporary directory is required.");
  // A junction below the reserved test root must not redirect extraction.
  for(string parent=Path.GetDirectoryName(full.TrimEnd(Path.DirectorySeparatorChar,Path.AltDirectorySeparatorChar));parent!=null&&(String.Equals(parent,root,StringComparison.OrdinalIgnoreCase)||parent.StartsWith(prefix,StringComparison.OrdinalIgnoreCase));parent=Path.GetDirectoryName(parent)){
   if(File.Exists(parent)||(Directory.Exists(parent)&&(File.GetAttributes(parent)&FileAttributes.ReparsePoint)!=0))throw new Exception("Native test output ancestors must be ordinary directories.");
  }
 }
 [STAThread] static void Main(string[] args){
  if(args.Length==2&&(args[0]=="--cache-test"||args[0]=="--extract-test"||args[0]=="--host-test"||args[0]=="--splash-test")){try{FreshTestOutput177(args[1]);}catch{Environment.Exit(7);return;}}
  if(args.Length==2&&args[0]=="--cache-test"){try{CacheTest1517(args[1]);}catch(Exception e){string p=Path.GetFullPath(args[1]);Directory.CreateDirectory(Path.GetDirectoryName(p));File.WriteAllText(p,e.ToString());Environment.Exit(6);}return;}
  if(args.Length>0&&args[0]=="--check"){
   for(int i=0;i<Files.GetLength(0);i++)using(var s=Assembly.GetExecutingAssembly().GetManifestResourceStream(Files[i,0]))if(s==null||s.Length==0)Environment.Exit(2);
   using(var s=Assembly.GetExecutingAssembly().GetManifestResourceStream("splash.png")){if(s==null)Environment.Exit(2);using(var image=Image.FromStream(s))if(image.Width<1000)Environment.Exit(2);}return;
  }
  if(args.Length==2&&args[0]=="--extract-test"){try{Extract(Path.GetFullPath(args[1]),null);}catch{Environment.Exit(3);}return;}
  if(args.Length==2&&args[0]=="--host-test"){try{var dir=Path.GetFullPath(args[1]);Extract(dir,null);File.WriteAllText(Path.Combine(dir,"测试地址.txt"),Host(dir,18787));}catch(Exception e){File.WriteAllText(Path.Combine(Path.GetFullPath(args[1]),"测试失败.txt"),e.ToString());Environment.Exit(4);}return;}
  try{SetProcessDPIAware();}catch{}
  Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
  if(args.Length==2&&args[0]=="--splash-test"){try{RenderTest(Path.GetFullPath(args[1]));}catch(Exception e){Directory.CreateDirectory(args[1]);File.WriteAllText(Path.Combine(args[1],"启动窗口验证失败.txt"),e.ToString());Environment.Exit(5);}return;}
  float scale;using(var screen=Graphics.FromHwnd(IntPtr.Zero))scale=screen.DpiX/96f;
  Rectangle area=Screen.PrimaryScreen.WorkingArea;scale=Math.Min(scale,Math.Min((area.Width-48)/760f,(area.Height-48)/614f));
  string cache=CacheDirectory();
  using(var form=new SplashWindow(scale)){form.RetryRequested+=delegate{Start(form,cache);};form.Shown+=delegate{Start(form,cache);};Application.Run(form);}
 }
}


/* CLIENT_THEME_BRIDGE199_BEGIN */
static class ClientTheme199 {
 public const string DefaultTheme="champion";
 public static string ParseSavedTheme(string value){
  string theme=(value??String.Empty).Trim();
  return theme=="prts"||theme=="industrial"||theme=="champion"?theme:DefaultTheme;
 }
 public static string ReadSavedTheme(){
  try{return ParseSavedTheme(File.ReadAllText(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Arknight MOBA","ui-theme.txt")));}
  catch{return DefaultTheme;}
 }
 public static string AppendToUrl(string url,string value){
  var builder=new UriBuilder(url);
  var parts=new System.Collections.Generic.List<string>();
  foreach(string part in builder.Query.TrimStart('?').Split('&')){
   if(part.Length==0)continue;
   string key=part.Split('=')[0];
   if(Uri.UnescapeDataString(key)=="clientTheme199")continue;
   parts.Add(part);
  }
  parts.Add("clientTheme199="+Uri.EscapeDataString(ParseSavedTheme(value)));
  builder.Query=String.Join("&",parts.ToArray());
  return builder.Uri.AbsoluteUri;
 }
}
/* CLIENT_THEME_BRIDGE199_END */
sealed class SplashWindow:Form {
 readonly Color ink=Color.FromArgb(36,37,40),signal;
 readonly string theme;
 static string SavedTheme(){return ClientTheme199.ReadSavedTheme();}
 readonly float scale;
 readonly Bitmap artwork;
 readonly Label status,detail;
 readonly Button retry,minimize,close;
 readonly ToolTip hint=new ToolTip();
 readonly System.Windows.Forms.Timer pulse=new System.Windows.Forms.Timer();
 readonly Font micro=new Font("Consolas",10,FontStyle.Regular,GraphicsUnit.Pixel),heading=new Font("Microsoft YaHei UI",44,FontStyle.Bold,GraphicsUnit.Pixel),sub=new Font("Microsoft YaHei UI",13,FontStyle.Regular,GraphicsUnit.Pixel),caption=new Font("Microsoft YaHei UI",10,FontStyle.Regular,GraphicsUnit.Pixel);
 int phase=1,frame;float fraction;bool failed;
 public event EventHandler RetryRequested;
 [DllImport("user32.dll")] static extern bool ReleaseCapture();
 [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr hwnd,int msg,int wparam,int lparam);
 int S(float n){return (int)Math.Round(n*scale);}
 Rectangle R(int x,int y,int w,int h){return new Rectangle(S(x),S(y),S(w),S(h));}
 public SplashWindow(float displayScale):this(displayScale,SavedTheme()){}
 public SplashWindow(float displayScale,string selectedTheme){
  theme=selectedTheme;signal=theme=="champion"?Color.FromArgb(213,43,78):theme=="industrial"?Color.FromArgb(244,209,49):Color.FromArgb(90,199,218);
  scale=displayScale;AutoScaleMode=AutoScaleMode.None;ClientSize=new Size(S(760),S(614));FormBorderStyle=FormBorderStyle.None;MaximizeBox=false;StartPosition=FormStartPosition.CenterScreen;
  Text="灰烬交汇 · 作战终端";AccessibleName=Text;BackColor=ink;DoubleBuffered=true;KeyPreview=true;
  using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("splash.png"))using(var source=Image.FromStream(stream))artwork=new Bitmap(source);
  status=MakeLabel("正在整备游戏资源",34,486,690,26,16,Color.FromArgb(245,246,240));
  detail=MakeLabel("正在检查离线资源，请稍候。",34,522,690,34,11,Color.FromArgb(187,191,199));
  minimize=MakeButton("−","最小化",666,5,40,30,ink,Color.FromArgb(228,232,233));minimize.Click+=delegate{WindowState=FormWindowState.Minimized;};
  close=MakeButton("×","关闭启动器",710,5,40,30,ink,Color.FromArgb(228,232,233));close.FlatAppearance.MouseOverBackColor=Color.FromArgb(172,64,51);close.Click+=delegate{Close();};
  retry=MakeButton("重试启动  ›","重新尝试启动游戏",623,521,101,34,signal,ink);retry.Visible=false;retry.Click+=delegate{if(RetryRequested!=null)RetryRequested(this,EventArgs.Empty);};
  pulse.Interval=90;pulse.Tick+=delegate{frame=(frame+1)%80;Invalidate(R(32,568,696,10));};pulse.Start();
 }
 Label MakeLabel(string text,int x,int y,int w,int h,int size,Color color){var c=new Label{Text=text,AccessibleName=text,Bounds=R(x,y,w,h),Font=new Font("Microsoft YaHei UI",size*scale,FontStyle.Regular,GraphicsUnit.Pixel),BackColor=ink,ForeColor=color,AutoSize=false,UseMnemonic=false};Controls.Add(c);return c;}
 Button MakeButton(string text,string accessible,int x,int y,int w,int h,Color back,Color color){var b=new Button{Text=text,AccessibleName=accessible,Bounds=R(x,y,w,h),Font=new Font("Microsoft YaHei UI",(h==30?18:12)*scale,FontStyle.Regular,GraphicsUnit.Pixel),FlatStyle=FlatStyle.Flat,BackColor=back,ForeColor=color,UseVisualStyleBackColor=false,Cursor=Cursors.Hand};b.FlatAppearance.BorderSize=0;b.FlatAppearance.MouseOverBackColor=Color.FromArgb(86,90,97);Controls.Add(b);hint.SetToolTip(b,accessible);return b;}
 public void SetPhase(int step,string message,string explanation){SetPhase(step,message,explanation,0);}
 public void SetPhase(int step,string message,string explanation,float progress){phase=step;fraction=Math.Max(0,Math.Min(1,progress));failed=false;retry.Visible=false;detail.Width=S(690);status.ForeColor=Color.FromArgb(245,246,240);status.Text=message;detail.Text=explanation;status.AccessibleName=message;detail.AccessibleName=explanation;hint.SetToolTip(detail,explanation);pulse.Start();Invalidate();}
 public void ShowFailure(string message){failed=true;pulse.Stop();retry.Visible=true;detail.Width=S(575);status.Text="启动未完成";status.AccessibleName=status.Text;status.ForeColor=Color.FromArgb(247,213,95);detail.Text=message;detail.AccessibleName=message;hint.SetToolTip(detail,message);retry.Focus();Invalidate();}
 public bool HasRetry{get{return retry.Visible;}}
 public void TestRetry(){retry.PerformClick();}
 public void ValidateLayout(){foreach(Control c in Controls){if(c.Left<0||c.Top<0||c.Right>ClientSize.Width||c.Bottom>ClientSize.Height)throw new Exception("启动窗口控件越界："+c.AccessibleName);}}
 protected override void OnMouseDown(MouseEventArgs e){base.OnMouseDown(e);if(e.Button==MouseButtons.Left&&e.Y<S(468)){ReleaseCapture();SendMessage(Handle,0xA1,2,0);}}
 protected override void OnKeyDown(KeyEventArgs e){if(e.KeyCode==Keys.Escape){Close();e.Handled=true;}base.OnKeyDown(e);}
 protected override void OnPaint(PaintEventArgs e){
  base.OnPaint(e);var g=e.Graphics;g.ScaleTransform(scale,scale);g.InterpolationMode=InterpolationMode.HighQualityBicubic;g.SmoothingMode=SmoothingMode.AntiAlias;g.TextRenderingHint=System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;
  // Preserve the full authored poster; no map capture, crop or color wash.
  g.DrawImage(artwork,new RectangleF(0,40,760,428),new RectangleF(0,0,artwork.Width,artwork.Height),GraphicsUnit.Pixel);
  using(var titleInk=new SolidBrush(theme=="prts"?Color.FromArgb(226,239,241):ink))using(var black=new SolidBrush(ink))using(var yellow=new SolidBrush(signal))using(var white=new SolidBrush(Color.FromArgb(241,243,237)))using(var muted=new SolidBrush(Color.FromArgb(126,133,145))){
   g.FillRectangle(black,0,0,760,40);g.FillRectangle(yellow,18,14,14,12);g.DrawString("FIELD OPERATIONS  /  灰烬交汇",caption,white,43,13);
   g.FillRectangle(black,0,468,760,146);g.FillRectangle(yellow,0,468,5,146);
   string[] labels={"01 / 资源准备","02 / 连接终端","03 / 进入游戏"};
   for(int i=0;i<3;i++){
    float x=34+i*235;using(var track=new SolidBrush(Color.FromArgb(75,79,88)))g.FillRectangle(track,x,572,222,3);
    if(i+1<phase||fraction>=1&&i+1==phase)g.FillRectangle(i+1==phase?yellow:white,x,572,222,3);
    else if(i+1==phase&&!failed){float width=phase==1&&fraction>0?Math.Max(8,fraction*222):46;float pos=phase==1&&fraction>0?0:(frame%60)/59f*(222-width);g.FillRectangle(yellow,x+pos,572,width,3);}
    g.DrawString(labels[i],caption,i+1==phase?yellow:muted,x,586);
   }
   using(var border=new Pen(Color.FromArgb(98,103,112)))g.DrawRectangle(border,.5f,.5f,759,613);
  }
 }
 protected override void Dispose(bool disposing){if(disposing){pulse.Dispose();hint.Dispose();artwork.Dispose();micro.Dispose();heading.Dispose();sub.Dispose();caption.Dispose();foreach(Control c in Controls)c.Font.Dispose();}base.Dispose(disposing);}
}
