using System;
using System.IO;
using UnityEngine;

namespace AshLan
{
    public sealed partial class LanClient
    {
        [Serializable] class MapHandle {public float x,z;public int i,j;public string label;}
        [Serializable] class MapHandleList {public MapHandle[] rows;}
        [Serializable] class MoveHandle {public string category;public int i,j;public float x,z;}
        static readonly string[] Layers={"lanes","walls23","brushes","camps","objectives","crabs","towersA","towersE","fountains28","river23"};
        static readonly string[] LayerNames={"兵线","墙体","草丛","野区营地","地图目标","河蟹","蓝方防御塔","红方防御塔","泉水","河道"};
        GUIStyle layerInput;
        readonly GUIContent layerContent=new GUIContent();
        string rawMap,layer="lanes",layerJson,undoMap;
        Vector2 layerScroll;
        MapData editMap;
        MapHandle[] handles;
        MapHandle grabbed;
        static string MapFolder => Path.Combine(Application.persistentDataPath,"maps");

        void LoadCustomMaps()
        {
            if(!Directory.Exists(MapFolder))return;
            foreach(var file in Directory.GetFiles(MapFolder,"*.json"))
            {
                try{localMatch.RegisterMap(File.ReadAllText(file));}
                catch(Exception e){Debug.LogWarning(Path.GetFileName(file)+": "+e.Message);}
            }
        }
        string savedMap,initialLayer;
        bool discardMap;
        void OpenWorkshop()
        {
            notice="";
            layerScroll=Vector2.zero;
            discardMap=false;
            undoMap=layerJson=initialLayer=null;
            rawMap=savedMap=localMatch.EditMap(options.map);
            RefreshGeometry();
        }
        void RefreshGeometry()
        {
            editMap=JsonUtility.FromJson<MapData>(rawMap);
            arena.Configure(editMap,useChart:false);
            handles=JsonUtility.FromJson<MapHandleList>(localMatch.MapHandles(layer)).rows;
        }
        void CloseWorkshop()
        {
            rawMap=savedMap=layerJson=initialLayer=undoMap=null;
            discardMap=false;
            grabbed=null;
            arena.Clear();
            GUI.FocusControl(null);
        }
        void DrawWorkshop(float width,float height)
        {
            DeploymentStyles();
            PrepareBattleStyles();
            BoardBackdrop(new Rect(0,0,width,height));
            if(discardMap)
            {
                var box=new Rect(width*.5f-204,height*.5f-87,408,174);
                SkySurface(box);
                SkyText(new Rect(box.x,box.y+15,box.width,38),"放弃未保存的修改？",19,Ivory);
                SkyText(new Rect(box.x,box.y+54,box.width,33),"返回大厅会丢失本次未保存的地图和图层修改。",12,Body,bold:false);
                if(LeaveButton(new Rect(box.x+23,box.yMax-62,156,41),"放弃并返回")){CloseWorkshop();return;}
                if(SkyCommand(new Rect(box.xMax-205,box.yMax-62,182,41),"继续编辑") || MenuEscape())
                {
                    if(MenuEscape())Event.current.Use();
                    discardMap=false;
                }
                return;
            }
            const float left=150, top=52;
            float bottom=height-34;
            DeployFill(new Rect(0,0,width,44),HallInk);
            HallIcon(new Rect(8,3,37,37),5);
            SkyText(new Rect(52,0,width-464,43),"地图工坊   ·   "+MapLabel(options.map),16,Ivory,LeftText,shadow:true);
            float x=width-402;
            if(DeployButton(new Rect(x,5,101,33),layerJson==null?"编辑图层数据":"取消编辑"))
            {
                initialLayer=layerJson=layerJson==null?localMatch.ReadLayer(layer):null;
                layerScroll=Vector2.zero;
                GUI.FocusControl(null);
                notice="";
            }
            GUI.enabled=undoMap!=null;
            if(DeployButton(new Rect(x+108,5,64,33),"撤销"))
            {
                rawMap=localMatch.RestoreMap(undoMap);
                undoMap=layerJson=null;
                RefreshGeometry();
                notice="";
            }
            GUI.enabled=true;
            var save=new Rect(x+179,5,105,33);
            if(layerJson!=null)
            {
                if(DeployButton(save,"应用并校验",true))
                {
                    try
                    {
                        var next=localMatch.ReplaceLayer(layer,layerJson);
                        undoMap=rawMap;rawMap=next;layerJson=null;
                        RefreshGeometry();
                        notice="已应用图层修改，可保存为地图副本。";
                    }
                    catch(Exception ex){notice=ex.Message;}
                }
            }
            else if(HallButton(save,"保存副本",HallOrange,Color.white,13))
            {
                try{
                    var entry=localMatch.RegisterMap(rawMap);
                    Directory.CreateDirectory(MapFolder);
                    var target=Path.Combine(MapFolder,entry.id+".json");
                    string stage=target+".tmp";File.WriteAllText(stage,rawMap);
                    if(File.Exists(target))File.Replace(stage,target,null);else File.Move(stage,target);
                    options.map=entry.id;frontCatalog.maps=localMatch.Catalog.maps;
                    savedMap=rawMap;
                    notice="已保存 "+entry.name;
                }catch(Exception saveError){notice=saveError.Message;}
            }
            if(DeployButton(new Rect(width-111,5,105,33),"返回大厅") || MenuEscape())
            {
                if(MenuEscape())Event.current.Use();
                grabbed=null;
                GUI.FocusControl(null);
                discardMap=rawMap!=savedMap || layerJson!=null && layerJson!=initialLayer;
                if(!discardMap)CloseWorkshop();
                return;
            }
            var sidebar=new Rect(0,top,left-8,bottom-top);
            HallPanel(sidebar);
            float row=(sidebar.height-10)/Layers.Length;
            for(int i=0;i<Layers.Length;i++)
            {
                var r=new Rect(5,top+5+i*row,sidebar.width-10,row-2);
                bool selected=layer==Layers[i];
                if(!HallButton(r,LayerNames[i],selected?CoolSelection:HallLine,selected?Color.white:HallInk,13) || selected)continue;
                layer=Layers[i];
                if(layerJson!=null)initialLayer=layerJson=localMatch.ReadLayer(layer);
                handles=JsonUtility.FromJson<MapHandleList>(localMatch.MapHandles(layer)).rows;
                layerScroll=Vector2.zero;
                GUI.FocusControl(null);
                notice="";
            }
            var panel=new Rect(left,top,width-left,bottom-top);
            HallPanel(panel,true);
            string help=layerJson!=null?"编辑当前图层的 JSON 数组，应用并校验后可保存副本。":
                handles.Length==0?"当前图层没有可拖动的点位，可直接编辑图层数据。":"拖动蓝色点位调整位置。保存副本后，在「对战」的「地图与规则」中选择。";
            var hint=new Rect(10,bottom+3,width-20,31);
            SkyText(hint,string.IsNullOrEmpty(notice)?help:notice,12,HallInk,LeftText,false);
            if(layerJson!=null)
            {
                DrawLayerEditor(panel);
                return;
            }
            float hx=editMap.halfX,hz=editMap.halfZ;
            float scale=Mathf.Min((panel.width-14)/(2*hx),(panel.height-14)/(2*hz));
            var center=panel.center;
            var area=new Rect(center.x-hx*scale,center.y-hz*scale,2*hx*scale,2*hz*scale);
            GUI.DrawTexture(area,arena.Texture);
            var e=Event.current;
            MapHandle near=null;
            float distance=TouchInterface?16:10;
            Vector2 Pixel(MapHandle p)=>new Vector2(center.x+p.x*scale,center.y-p.z*scale);
            foreach(var p in handles)
            {
                var pt=Pixel(p);
                float d=Vector2.Distance(e.mousePosition,pt);
                if(d<distance){near=p;distance=d;}
                if(e.type!=EventType.Repaint || p==grabbed)continue;
                Glass(new Rect(pt.x-5,pt.y-5,10,10),Ink,5);
                Glass(new Rect(pt.x-3,pt.y-3,6,6),DockMint,3);
            }
            if(e.type==EventType.Repaint && (grabbed??near)!=null)
            {
                var pt=grabbed!=null?new Vector2(Mathf.Clamp(e.mousePosition.x,area.xMin,area.xMax),
                    Mathf.Clamp(e.mousePosition.y,area.yMin,area.yMax)):Pixel(near);
                Glass(new Rect(pt.x-7,pt.y-7,14,14),Ink,7);
                Glass(new Rect(pt.x-5,pt.y-5,10,10),Signal,5);
                var label=new Rect(Mathf.Clamp(pt.x-67,panel.x,panel.xMax-135),pt.y>top+36?pt.y-34:pt.y+11,135,22);
                Glass(label,Ink,3);
                GUI.Label(label,$"X  {(pt.x-center.x)/scale:0.0}    Z  {(center.y-pt.y)/scale:0.0}",terminalCenter);
            }
            if(e.type==EventType.MouseDown && area.Contains(e.mousePosition)){grabbed=near;e.Use();}
            if(e.type==EventType.MouseUp && grabbed!=null)
            {
                try{
                    var move=new MoveHandle{category=layer,i=grabbed.i,j=grabbed.j,
                        x=Mathf.Clamp((e.mousePosition.x-center.x)/scale,-hx+.2f,hx-.2f),
                        z=Mathf.Clamp((center.y-e.mousePosition.y)/scale,-hz+.2f,hz-.2f)};
                    var next=localMatch.MoveHandle(JsonUtility.ToJson(move));undoMap=rawMap;rawMap=next;
                    RefreshGeometry();
                    notice="";
                }catch(Exception ex){notice=ex.Message;}
                grabbed=null;e.Use();
            }
        }

        void DrawLayerEditor(Rect panel)
        {
            layerInput??=DeployStyle(13,Body);
            layerInput.alignment=TextAnchor.UpperLeft;
            var text=new Rect(panel.x+9,panel.y+8,panel.width-17,panel.height-16);
            layerContent.text=layerJson;
            float width=text.width-12;
            var bounds=new Rect(0,0,width,Mathf.Max(text.height,layerInput.CalcHeight(layerContent,width)+12));
            text=DeckScrollTrack(text,bounds.height,ref layerScroll,11);
            layerScroll=GUI.BeginScrollView(text,layerScroll,bounds,false,false,GUIStyle.none,GUIStyle.none);
            layerJson=GUI.TextArea(bounds,layerJson,layerInput);
            GUI.EndScrollView();
        }
    }
}
