 // Real resource checks. The index is generated from the approved inventory
 // and embedded alongside the immutable archive at build time.
 static System.Collections.Generic.Dictionary<string,string> Index226(){
  var index=new System.Collections.Generic.Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
  using(var src=Assembly.GetExecutingAssembly().GetManifestResourceStream("asset-sha256.txt"))
  using(var reader=new StreamReader(src)){
   string line;
   while((line=reader.ReadLine())!=null){
    if(line.Length<66||line[64]!=' ')throw new InvalidDataException("资源校验表损坏");
    index.Add(line.Substring(65),line.Substring(0,64));
   }
  }
  return index;
 }
 static void ExtractAssets(string dir,Action<int,int> progress){
  var hashes=Index226();
  using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("assets.zip"))
  using(var zip=new ZipArchive(stream,ZipArchiveMode.Read)){
   string root=Path.GetFullPath(Path.Combine(dir,"assets"))+Path.DirectorySeparatorChar;
   Directory.CreateDirectory(root);
   int total=hashes.Count,done=0;
   if(total!=zip.Entries.Count||total==0)throw new InvalidDataException("游戏资源数量不匹配");
   if(progress!=null)progress(0,total);
   foreach(var entry in zip.Entries){
    string file=Path.GetFullPath(Path.Combine(root,entry.FullName)),digest;
    if(!file.StartsWith(root,StringComparison.OrdinalIgnoreCase)||!hashes.TryGetValue(entry.FullName,out digest))throw new InvalidDataException("资源路径无效");
    hashes.Remove(entry.FullName);
    bool same=false;
    if(File.Exists(file)&&new FileInfo(file).Length==entry.Length){
     using(var old=File.OpenRead(file))same=String.Equals(Hash(old).Replace("-",""),digest,StringComparison.OrdinalIgnoreCase);
    }
    if(!same){
     Directory.CreateDirectory(Path.GetDirectoryName(file));
     string temp=file+".partial226";
     using(var output=new FileStream(temp,FileMode.Create,FileAccess.ReadWrite,FileShare.None)){
      using(var input=entry.Open())input.CopyTo(output);
      output.Position=0;
      if(output.Length!=entry.Length||!String.Equals(Hash(output).Replace("-",""),digest,StringComparison.OrdinalIgnoreCase))throw new InvalidDataException("资源损坏 "+entry.Name);
     }
     if(File.Exists(file))File.Replace(temp,file,null);else File.Move(temp,file);
    }
    done++;
    if(progress!=null)progress(done,total);
   }
  }
 }
 static void Post(Terminal226 form,Action action){
  if(form.IsDisposed||!form.IsHandleCreated)return;
  try{form.BeginInvoke((Action)delegate{if(!form.IsDisposed)action();});}catch(InvalidOperationException){}
 }
 static void Start(Terminal226 form,string cache){
  form.State("正在准备启动文件","",0);
  ThreadPool.QueueUserWorkItem(delegate{
   string stage="准备游戏资源";
   try{
    var timer=Stopwatch.StartNew();
    Extract(cache,delegate(int done,int total){
     if(done>0&&done<total&&timer.ElapsedMilliseconds<45)return;
     timer.Restart();Post(form,delegate{form.Files(done,total);});
    });
    stage="启动本地服务";
    Post(form,delegate{form.State("正在连接本地终端","资源就绪",100);});
    string url=ClientTheme199.AppendToUrl(Host(cache,8787),ClientTheme199.ReadSavedTheme());
    Post(form,delegate{
     form.State("正在进入游戏","终端就绪",100);form.Refresh();
     try{OpenGame(cache,url);form.Close();}catch(Exception e){form.ShowFailure("无法打开游戏窗口。"+e.Message);}
    });
   }catch(Exception e){string reason=stage+"失败。"+e.Message+"\n缓存位置："+cache;Post(form,delegate{form.ShowFailure(reason);});}
  });
 }
 static void PrepareTestWindow177(Terminal226 form){
  form.ShowInTaskbar=false;form.Opacity=0;form.StartPosition=FormStartPosition.Manual;form.Location=new Point(-24000,-24000);
  form.HandleCreated+=delegate{SetTestStyle177(form.Handle,-20,GetTestStyle177(form.Handle,-20)|0x08000000|0x00000080);};
  form.Show();Application.DoEvents();
  if(GetForegroundWindow()==form.Handle)throw new Exception("Test window unexpectedly activated");
 }
 static void Snap226(Terminal226 form,string dir,string file){
  Application.DoEvents();form.ValidateLayout();
  using(var bitmap=new Bitmap(form.ClientSize.Width,form.ClientSize.Height)){
   form.DrawToBitmap(bitmap,form.ClientRectangle);bitmap.Save(Path.Combine(dir,file+".png"),ImageFormat.Png);
  }
 }
 static void RenderTest(string dir){
  Directory.CreateDirectory(dir);
  foreach(float scale in new float[]{1f,1.5f,2f})using(var form=new Terminal226(scale)){
   string suffix="-"+(int)(scale*100);
   PrepareTestWindow177(form);form.Files(2437,3806);Snap226(form,dir,"files"+suffix);
   form.State("正在连接本地终端","资源就绪",100);Snap226(form,dir,"ready"+suffix);
   form.ShowFailure("本地服务连接超时。请确认游戏目录可读，或关闭旧版客户端后重试。");Snap226(form,dir,"error"+suffix);
   bool retry=false;form.RetryRequested+=delegate{retry=true;form.State("正在准备启动文件","",0);};form.TestRetry();if(!retry)throw new Exception("重试未触发");
  }
  File.WriteAllText(Path.Combine(dir,"render.txt"),"PASS: 100%, 150%, 200%, error, retry and reset.");
 }
 // Cold, warm and repair checks use a dedicated fresh test directory only.
 static void CacheAudit226(string dir){
  string target=Path.Combine(dir,"data");
  var records=new System.Collections.Generic.List<object>();
  for(int i=0;i<3;i++){
   string sample=null;
   if(i==2){
    foreach(string path in Directory.EnumerateFiles(Path.Combine(target,"assets"))){
     if(new FileInfo(path).Length>0){sample=path;break;}
    }
    using(var file=new FileStream(sample,FileMode.Open,FileAccess.ReadWrite)){
     int v=file.ReadByte();file.Position=0;file.WriteByte((byte)(v^1));
    }
   }
   var clock=Stopwatch.StartNew();int last=-1,count=0;
   Extract(target,delegate(int n,int total){if(last+1!=n||n>total)throw new Exception("Non-monotonic progress");last=n;count=total;});
   if(count<1||last!=count)throw new Exception("Resource progress ended early");
   if(sample!=null)using(var file=File.OpenRead(sample)){
    if(!String.Equals(Hash(file).Replace("-",""),Index226()[Path.GetFileName(sample)],StringComparison.OrdinalIgnoreCase))throw new Exception("Damaged cache not repaired");
   }
   records.Add(new{pass=i,files=count,completed=last,ms=clock.ElapsedMilliseconds,repaired=sample!=null});
  }
  File.WriteAllText(Path.Combine(dir,"cache.json"),new System.Web.Script.Serialization.JavaScriptSerializer().Serialize(records));
 }
