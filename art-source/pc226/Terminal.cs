// Windows shell only. All coordinates are logical pixels at 96 DPI.
sealed class Terminal226 : Form {
 const int Width96=528,Height96=178;
 readonly float scale;
 readonly Color panel=Color.FromArgb(18,22,28),cyan=Color.FromArgb(41,201,248);
 readonly Font title,caption,body,nums,percent;
 readonly Button minimize,close,retry;
 readonly ToolTip tips=new ToolTip();
 readonly Bitmap plate;
 readonly TextBox error;
 string status="正在准备启动文件",counter="";
 int pct=-1;
 bool failed;
 public event EventHandler RetryRequested;
 [DllImport("user32.dll")] static extern bool ReleaseCapture();
 [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr h,int msg,int wp,int lp);
 int S(int n){return (int)Math.Round(scale*n);}
 Rectangle R(int x,int y,int w,int h){return new Rectangle(S(x),S(y),S(w),S(h));}
 Font Face(string family,float size,FontStyle style){return new Font(family,size*scale,style,GraphicsUnit.Pixel);}
 public Terminal226(float dpi){
  scale=dpi; AutoScaleMode=AutoScaleMode.None;FormBorderStyle=FormBorderStyle.None;
  ClientSize=new Size(S(Width96),S(Height96));MaximizeBox=false;StartPosition=FormStartPosition.CenterScreen;
  Text="灰烬交汇 · 启动";AccessibleName=Text;BackColor=panel;DoubleBuffered=true;KeyPreview=true;
  title=Face("Microsoft YaHei UI",28,FontStyle.Bold);caption=Face("Consolas",12,FontStyle.Regular);
  body=Face("Microsoft YaHei UI",14,FontStyle.Regular);nums=Face("Consolas",14,FontStyle.Regular);percent=Face("Segoe UI",26,FontStyle.Bold);
  plate=new Bitmap(S(Width96),S(Height96));
  using(Graphics g=Graphics.FromImage(plate)){DrawPlate(g);}
  minimize=MakeButton("–","最小化",448,4,36,32,panel,Color.White);
  minimize.Click+=delegate{WindowState=FormWindowState.Minimized;};
  close=MakeButton("×","关闭启动器",486,4,36,32,panel,Color.White);
  close.FlatAppearance.MouseOverBackColor=Color.FromArgb(194,52,60);close.Click+=delegate{Close();};
  retry=MakeButton("重新启动","重新尝试启动游戏",393,188,105,36,cyan,panel);
  retry.Visible=false;retry.Click+=delegate{if(RetryRequested!=null)RetryRequested(this,EventArgs.Empty);};
  error=new TextBox{Bounds=R(29,138,348,87),Multiline=true,ReadOnly=true,ScrollBars=ScrollBars.Vertical,BorderStyle=BorderStyle.None,
   BackColor=panel,ForeColor=Color.FromArgb(211,220,228),Font=body,Visible=false,AccessibleName="错误详情"};
  Controls.Add(error);
 }
 Button MakeButton(string text,string name,int x,int y,int w,int h,Color bg,Color fg){
  var b=new Button{Text=text,AccessibleName=name,Bounds=R(x,y,w,h),FlatStyle=FlatStyle.Flat,BackColor=bg,ForeColor=fg,
   UseVisualStyleBackColor=false,Cursor=Cursors.Hand,TabStop=true,Font=Face("Microsoft YaHei UI",h==32?18:14,FontStyle.Regular)};
  b.FlatAppearance.BorderSize=0;b.FlatAppearance.MouseOverBackColor=h==32?Color.FromArgb(52,60,70):Color.FromArgb(117,220,255);
  Controls.Add(b);tips.SetToolTip(b,name);return b;
 }
 void DrawPlate(Graphics g){
  g.Clear(panel);g.ScaleTransform(scale,scale);g.SmoothingMode=SmoothingMode.AntiAlias;
  using(var facet=new SolidBrush(Color.FromArgb(25,32,40)))
  using(var wing=new SolidBrush(Color.FromArgb(31,42,51)))
  using(var hair=new Pen(Color.FromArgb(55,79,93),.8f))
  using(var grid=new Pen(Color.FromArgb(43,58,69),.6f))
  using(var accent=new SolidBrush(cyan)){
   g.FillPolygon(facet,new Point[]{new Point(251,0),new Point(433,0),new Point(374,95),new Point(192,95)});
   g.FillPolygon(wing,new Point[]{new Point(306,0),new Point(415,0),new Point(357,95),new Point(247,95)});
   g.SetClip(new Rectangle(200,0,230,95));
   for(int i=201;i<439;i+=15)g.DrawLine(grid,i,95,i+68,0);
   for(int i=13;i<93;i+=16)g.DrawLine(grid,249-i*.6f,i,430-i*.6f,i);
   g.DrawEllipse(hair,283,5,117,117);g.DrawEllipse(grid,290,12,103,103);
   // Draw the citadel as an architectural section behind the wordmark.
   var city=new Point[]{new Point(222,95),new Point(222,87),new Point(253,87),new Point(253,77),new Point(272,77),
    new Point(272,71),new Point(283,71),new Point(287,40),new Point(291,71),new Point(302,71),new Point(302,53),
    new Point(312,53),new Point(317,25),new Point(321,53),new Point(331,45),new Point(335,27),new Point(338,28),
    new Point(342,2),new Point(346,28),new Point(349,27),new Point(353,45),new Point(363,53),new Point(367,25),
    new Point(372,53),new Point(382,53),new Point(382,71),new Point(393,71),new Point(397,40),new Point(401,71),
    new Point(412,71),new Point(412,82),new Point(430,82),new Point(430,95)};
   using(var bg=new SolidBrush(panel))g.FillPolygon(bg,city);g.DrawLines(hair,city);
   for(int x=286;x<403;x+=14){g.DrawArc(hair,x,75,14,18,180,180);g.DrawLine(hair,x,84,x,95);}
   g.DrawLine(hair,342,32,342,87);g.DrawLine(hair,328,58,356,58);g.DrawEllipse(hair,335,51,14,14);
   g.FillRectangle(accent,340,17,4,4);g.ResetClip();
   g.FillPolygon(accent,new Point[]{new Point(30,55),new Point(48,23),new Point(60,23),new Point(42,55)});
   g.FillPolygon(Brushes.White,new Point[]{new Point(45,55),new Point(55,37),new Point(66,37),new Point(56,55)});
   g.FillPolygon(accent,new Point[]{new Point(59,55),new Point(65,45),new Point(74,55)});
   g.DrawLine(grid,0,95,528,95);
  }
  g.ResetTransform();
  Write(g,"灰烬交汇",title,Color.White,83,17,168,43,false);
  Write(g,"P R T S    /    2.1.0",caption,Color.FromArgb(153,179,195),31,60,215,22,false);
 }
 void Write(Graphics g,string s,Font f,Color c,int x,int y,int w,int h,bool right){
  TextRenderer.DrawText(g,s,f,R(x,y,w,h),c,TextFormatFlags.SingleLine|TextFormatFlags.VerticalCenter|TextFormatFlags.NoPadding|TextFormatFlags.NoPrefix|(right?TextFormatFlags.Right:TextFormatFlags.Left));
 }
 public void State(string text,string detail,int value){
  if(failed){failed=retry.Visible=error.Visible=false;ClientSize=new Size(S(Width96),S(Height96));}
  status=text;counter=detail;pct=value;AccessibleDescription=text+" "+detail;
  Invalidate();
 }
 public void Files(int done,int total){
  State("正在校验游戏资源",done.ToString("N0")+" / "+total.ToString("N0"),(int)(100L*done/total));
 }
 public void ShowFailure(string text){
  failed=true;ClientSize=new Size(S(Width96),S(251));status="启动未完成";error.Text=text.Replace("\r\n","\n").Replace("\n","\r\n");
  error.Visible=retry.Visible=true;AccessibleDescription=text;error.SelectionStart=0;error.ScrollToCaret();
  retry.Focus();Invalidate();
 }
 public void TestRetry(){retry.PerformClick();if(failed||error.Visible||retry.Visible)throw new Exception("重试状态未复位");}
 public void ValidateLayout(){
  foreach(Control c in Controls)if(c.Visible&&!ClientRectangle.Contains(c.Bounds))throw new Exception("控件超出窗口 "+c.Name);
  if(TextRenderer.MeasureText(status,body).Width>S(264))throw new Exception("状态文字宽度超限");
 }
 protected override void OnMouseDown(MouseEventArgs e){base.OnMouseDown(e);if(e.Button==MouseButtons.Left&&e.Y<S(95)){ReleaseCapture();SendMessage(Handle,0xA1,2,0);}}
 protected override void OnKeyDown(KeyEventArgs e){if(e.KeyCode==Keys.Escape){Close();e.Handled=true;}base.OnKeyDown(e);}
 protected override void OnPaint(PaintEventArgs e){
  var g=e.Graphics;g.DrawImageUnscaled(plate,0,0);
  Write(g,status,body,failed?Color.FromArgb(255,181,92):Color.FromArgb(225,233,241),30,105,264,32,false);
  if(!failed){
   Write(g,counter,nums,Color.FromArgb(171,192,207),267,107,142,32,true);
   if(pct>=0)Write(g,pct.ToString()+"%",percent,cyan,414,98,84,42,true);
   using(var track=new SolidBrush(Color.FromArgb(52,64,76)))g.FillRectangle(track,R(30,146,468,5));
   using(var fill=new SolidBrush(cyan))g.FillRectangle(fill,R(30,146,Math.Max(0,468*pct/100),5));
  }
  using(var line=new Pen(Color.FromArgb(57,73,86)))g.DrawRectangle(line,0,0,ClientSize.Width-1,ClientSize.Height-1);
 }
 protected override void Dispose(bool disposing){
  if(disposing){tips.Dispose();plate.Dispose();title.Dispose();caption.Dispose();body.Dispose();nums.Dispose();percent.Dispose();minimize.Font.Dispose();close.Font.Dispose();retry.Font.Dispose();}
  base.Dispose(disposing);
 }
}
