#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
using System;
using System.Collections.Generic;
using UnityEngine;
using Page127=AshLan.EquipmentBook127.Page;
using Part127=AshLan.EquipmentBook127.Part;

namespace AshLan
{
    public sealed partial class LanClient
    {
        EquipmentBook127 book127;
        GUIStyle h127,body127,foot127,bold127,tag127;
        Page127 page127;
        readonly List<(Page127 page,Vector2 pos,Vector2 detail)> breadcrumbs127=new List<(Page127,Vector2,Vector2)>(12);
        Vector2 graphScroll127,detailScroll127;
        string dockHover127;
        Vector2 dockPointer127,reportPointer127;
        bool openedScore127;
        readonly GUIContent sizing127=new GUIContent();
        static readonly Color32 bg127=new Color32(15,21,25,255),card127=new Color32(35,43,50,255),
            bar127=new Color32(49,59,68,255),muted127=new Color32(181,198,208,255);
        bool ActiveBook127=>!TouchInterface && frontRules!=null && playingReplay==null && room==null && nativeRoom==null &&
            !connected && localView!=null && (localMatch!=null || !string.IsNullOrEmpty(localView.winner));
        Page127 Item127(string id)
        {
            if(id==null||!ActiveBook127)return null;
            bool tide=activeMap?.id==MapData.TideId;
            if(book127==null || book127.rules!=frontRules || book127.tide!=tide)
                book127=new EquipmentBook127(frontRules,tide);
            return book127.Get(id);
        }
        void StyleBook127()
        {
            if(h127!=null)return;
            h127=TerminalText(20,Color.white,true);
            body127=TerminalText(14,Color.white,false,TextAnchor.UpperLeft);
            body127.wordWrap=true;
            body127.clipping=TextClipping.Clip;
            foot127=TerminalText(11,Color.white);
            bold127=TerminalText(13,Color.white,true);
            tag127=TerminalText(12,Color.white,true,TextAnchor.MiddleCenter);
        }
        void CloseBook127()
        {
            page127=null;
            breadcrumbs127.Clear();
            graphScroll127=detailScroll127=Vector2.zero;
        }
        void OpenBook127(string id,bool fromScore=false)
        {
            var item=Item127(id);
            if(item==null)return;
            CloseBook127();
            page127=item;openedScore127=fromScore;
            storeTextFocused=false;releasePanelFocus=true;
            UiSound(UiCue.Toggle);
        }
        void Follow127(Page127 dest)
        {
            if(dest==null || page127==dest)return;
            if(breadcrumbs127.Count==24)breadcrumbs127.RemoveAt(0);
            breadcrumbs127.Add((page127,graphScroll127,detailScroll127));
            page127=dest;
            graphScroll127=detailScroll127=Vector2.zero;
            UiSound(UiCue.Toggle);
        }
        void Back127()
        {
            int i=breadcrumbs127.Count-1;
            if(i<0){CloseBook127();return;}
            var was=breadcrumbs127[i];
            breadcrumbs127.RemoveAt(i);
            page127=was.page;graphScroll127=was.pos;detailScroll127=was.detail;
        }
        bool Button127(Rect r,string label,bool lit=false)
        {
            bool hot=r.Contains(Event.current.mousePosition);
            if(Event.current.type==EventType.Repaint)
            {
                DeployFill(r,lit?hot?Color.white:PrtsCyan:hot?BattleHover:bar127);
                BattleLabel(r,label,tag127,lit?PrtsBlack:Color.white);
            }
            return GUI.Button(r,GUIContent.none,GUIStyle.none);
        }
        void Icon127(Rect slot,Page127 row)
        {
            DeployFill(slot,PrtsBlack);
            var tex=media.VisibleIcon(row.id);
            if(tex)GUI.DrawTexture(slot,tex,ScaleMode.ScaleToFit);
        }
        float H127(string value,float w)
        {
            if(string.IsNullOrEmpty(value))return 0;
            sizing127.text=value;
            return Mathf.Ceil(body127.CalcHeight(sizing127,w))+4;
        }
        float Block127(float y,float width,string label,string text,Color tint)
        {
            if(string.IsNullOrEmpty(text))return y;
            float dy=H127(text,width);
            if(Event.current.type==EventType.Repaint)
            {
                BattleLabel(new Rect(0,y,width,19),label,foot127,tint);
                BattleLabel(new Rect(0,y+24,width,dy),text,body127,Color.white);
            }
            return y+dy+37;
        }
        void Summary127(Rect panel,Page127 entry)
        {
            float x=panel.x+16,y=panel.y+15,w=panel.width-32;
            if(Event.current.type==EventType.Repaint)
            {
                DeployFill(panel,card127);
                DeployFill(new Rect(panel.x,panel.y,3,76),PrtsCyan);
                Icon127(new Rect(x,y,58,58),entry);
                float head=w-68;
                var title=head>entry.name.Length*21?h127:bold127;
                BattleLabel(new Rect(x+68,y,head,25),entry.name,title,Color.white);
                BattleLabel(new Rect(x+68,y+24,head,17),entry.category,foot127,muted127);
                BattleLabel(new Rect(x+68,y+42,head,18),entry.price,bold127,BattleGold);
                DeployFill(new Rect(x,y+72,w,1),bar127);
            }
            var region=new Rect(x,y+82,w,panel.height-107);
            var inner=w-21;
            float full=0;
            foreach(var text in new[]{entry.stats,entry.effect,entry.condition})
                if(!string.IsNullOrEmpty(text))full+=37+H127(text,inner);
            detailScroll127=GUI.BeginScrollView(region,detailScroll127,new Rect(0,0,inner,full));
            float row=Block127(0,inner,"基础属性",entry.stats,PrtsCyan);
            row=Block127(row,inner,entry.active??"装备效果",entry.effect,BattleGold);
            Block127(row,inner,"持有条件",entry.condition,muted127);
            GUI.EndScrollView();
        }
        static float SectionHeight127(int count,int columns)=>count==0?76:38+Mathf.CeilToInt(count/(float)columns)*62;
        void Lines127(float width,int columns,float y,string caption,string empty,List<Part127> links,Color color,ref Page127 next)
        {
            bool paint=Event.current.type==EventType.Repaint;
            if(paint)
            {
                DeployFill(new Rect(0,y+5,3,15),color);
                BattleLabel(new Rect(11,y,width-16,25),caption,bold127,color);
                if(links.Count==0)BattleLabel(new Rect(11,y+27,width-20,22),empty,foot127,muted127);
            }
            float cell=(width+6)/columns;
            for(int i=0;i<links.Count;i++)
            {
                var link=links[i];var row=link.page;
                var r=new Rect((i%columns)*cell,y+31+(i/columns)*62,cell-6,56);
                bool hover=r.Contains(Event.current.mousePosition);
                if(GUI.Button(r,GUIContent.none,GUIStyle.none))next=row;
                if(!paint)continue;
                DeployFill(r,hover?BattleHover:card127);
                Icon127(new Rect(r.x+7,r.y+7,42,42),row);
                if(hover)PrtsFrame(r,color);
                string name=row.name+(link.count>1?"  ×"+link.count:"");
                BattleLabel(new Rect(r.x+58,r.y+5,r.width-64,23),name,r.width-65<name.Length*14?foot127:bold127,Color.white);
                string meta=link.note??(row.hidden?"仅供查看":row.price);
                BattleLabel(new Rect(r.x+58,r.y+29,r.width-65,19),meta,foot127,link.note==null&&!row.hidden?muted127:BattleGold);
            }
        }
        void DrawBook127(float width,float height)
        {
            InitPrts();StyleBook127();
            float w=Mathf.Min(1056,width-36),left=(width-w)*.5f;
            float top=44,h=height-top-14;
            var current=page127;
            if(Event.current.type==EventType.Repaint)
            {
                DeployFill(new Rect(0,34,width,height-34),bg127);
                PrtsShade(new Rect(0,34,width,66),new Color32(42,57,66,170),true);
                BattleLabel(new Rect(left,top,w-215,29),"装备详情",h127,Color.white);
                BattleLabel(new Rect(left,top+28,w-215,18),"PRTS     /     EQUIPMENT     +     BUILD PATH",foot127,PrtsCyan);
            }
            bool back=breadcrumbs127.Count>0 && Button127(new Rect(left+w-193,top+6,81,30),"上一步");
            bool close=Button127(new Rect(left+w-104,top+6,104,30),openedScore127?"返回战绩":"返回商店",true);
            float split=Mathf.Clamp(w*.395f,302,410);
            Summary127(new Rect(left,top+57,split,h-57),current);
            float x=left+split+19,right=w-split-19;
            var window=new Rect(x,top+57,right,h-88);
            int columns=right>=468?2:1;
            float content=SectionHeight127(current.inputs.Count,columns)+SectionHeight127(current.outputs.Count,columns)+12;
            float size=right-21;
            graphScroll127=GUI.BeginScrollView(window,graphScroll127,new Rect(0,0,size,content));
            Page127 next=null;
            Lines127(size,columns,0,"合成材料与来源","无需合成材料",current.inputs,PrtsCyan,ref next);
            Lines127(size,columns,SectionHeight127(current.inputs.Count,columns)+12,"可合成与进阶","已是末级装备",current.outputs,BattleGold,ref next);
            GUI.EndScrollView();
            if(Event.current.type==EventType.Repaint)
                BattleLabel(new Rect(x,top+h-24,right,20),right>=420?"点选任意装备继续查询    /    标价不含折扣    /    Esc 返回":"点选图标继续查询    /    Esc 返回",foot127,muted127);
            if(close||back){UiSound(UiCue.Back);if(back)Back127();else CloseBook127();}
            else if(next!=null)Follow127(next);
        }
        string BriefLinks127(List<Part127> links)
        {
            if(links.Count==0)return "无";
            string line="";
            for(int i=0;i<links.Count&&i<3;i++)
            {
                var it=links[i];
                line=(line.Length==0?"":line+"   /   ")+(it.page.name+(it.count>1?" ×"+it.count:""));
            }
            return links.Count>3?line+" 等 "+links.Count+" 件":line;
        }
        void Hover127(string id,float width,float height,bool dock)
        {
            if(id==null||Event.current.type!=EventType.Repaint)return;
            var d=Item127(id);
            if(d==null)return;
            StyleBook127();
            string meta=(d.active??d.category)+"    /    "+d.price;
            string links="来源    "+BriefLinks127(d.inputs)+"\n去向    "+BriefLinks127(d.outputs);
            var pointer=dock?dockPointer127:reportPointer127;
            float w=Mathf.Min(width-18,404);
            float h1=H127(d.brief,w-28),h2=H127(links,w-28),h=98+h1+h2;
            float x=Mathf.Clamp(pointer.x-w-18,8,width-w-8);
            float y=Mathf.Clamp(dock?pointer.y-h-22:pointer.y-h*.5f,36,Mathf.Max(36,height-h-8));
            var r=new Rect(x,y,w,h);
            DeployFill(r,bg127);PrtsFrame(r,bar127);DeployFill(new Rect(x,y,3,h),PrtsCyan);
            Icon127(new Rect(x+14,y+12,41,41),d);
            BattleLabel(new Rect(x+65,y+8,w-77,25),d.name,bold127,Color.white);
            BattleLabel(new Rect(x+65,y+31,w-77,18),meta,foot127,BattleGold);
            BattleLabel(new Rect(x+14,y+62,w-28,h1),d.brief,body127,Color.white);
            BattleLabel(new Rect(x+14,y+68+h1,w-28,h2),links,body127,muted127);
            BattleLabel(new Rect(x+14,y+h-23,w-24,16),dock?"右键装备查看完整介绍与合成链":"单击装备查看完整合成链",foot127,PrtsCyan);
        }
        // Score cards live in a scrolled view. This pass runs before that view, in client coordinates.
        string PointScore127(Unit[] roster,Rect viewport,float w,float heading,float row)
        {
            reportPointer127=Event.current.mousePosition;
            if(!ActiveBook127 || !viewport.Contains(reportPointer127))return null;
            var cur=Event.current.mousePosition-viewport.position+scoreScroll;
            float y=0;
            for(int side=0;side<2;side++)
            {
                y+=heading;
                foreach(var hero in roster)
                {
                    if(hero.team!=(side==0?"A":"E"))continue;
                    if(cur.y>=y&&cur.y<y+row)
                    {
                        int slots=Mathf.Max(6,hero.items?.Length??0);
                        float pitch=Mathf.Min(row,w*.28f/slots),d=pitch-4;
                        for(int i=0;i<(hero.items?.Length??0);i++)
                        {
                            if(!new Rect(w*.85f+pitch*(i-slots*.5f)+2,y+(row-d)*.5f,d,d).Contains(cur))continue;
                            string id=hero.items[i];
                            if(id!=null && Event.current.type==EventType.MouseDown && Event.current.button==0)
                            {OpenBook127(id,true);Event.current.Use();}
                            return id;
                        }
                        return null;
                    }
                    y+=row;
                }
                y+=7;
            }
            return null;
        }
    }
}
#endif
