using System;
using System.Collections.Generic;
using UnityEngine;

namespace AshLan
{
    public sealed partial class LanClient
    {
        const string RosterSearch = "deployment-operator-search";
        static readonly string[] RosterRoles = { "全部", "战士", "重装", "狙击", "术师", "辅助", "特种", "先锋", "打野" };
        readonly List<ContentEntry> rosterMatches = new List<ContentEntry>(48);
        ContentEntry[] rosterSource;
        int rosterRole, appliedRole, rosterPage;
        bool rosterNew, onlyAvailable, onlyFavorites;
        bool[] blockedCards=Array.Empty<bool>();
        string favoritePrefsKey="ash.roster.favorites";
        HashSet<string> favorites;
        HashSet<string> Favorites
        {
            get
            {
                if(favorites==null)
                {
                    favorites=new HashSet<string>(PlayerPrefs.GetString(favoritePrefsKey,"").Split(','));
                    favorites.Remove("");
                }
                return favorites;
            }
        }

        void ToggleFavorite(string id)
        {
            if(!Favorites.Remove(id))Favorites.Add(id);
            PlayerPrefs.SetString(favoritePrefsKey,string.Join(",",Favorites));
            PlayerPrefs.Save();
            rosterSource=null;
        }
        float nextRosterWheel;
        string rosterQuery = "", appliedQuery;
        GUIStyle rosterName, rosterChosenName, rosterSelected, rosterTag, rosterEdit, rosterHint;
        readonly Dictionary<string,string> shortRoles=new Dictionary<string,string>();
        bool trackingRosterSwipe;
        Vector2 rosterSwipeStart;
        int rosterSearchControl;
        string inspectedHero;
        string SelectedCard => draftView!=null?draftPick:editingSeat?editHero:options.hero;
        string ProfileId => inspectedHero??SelectedCard;

        string CardBlock(ContentEntry hero)
        {
            if(RoomLeaders.Excluded(nativeRoom?.NoLeaders==true,hero.id))return RoomLeaders.Label;
            if(draftView!=null)return DraftBlock(hero.id);
            if(editingSeat && hero.id=="amiya")return "仅限本地";
            if(editingSeat && UnsupportedInRoom(hero.id) && hero.id!="weedy")return "该服缺少";
            if(hero.unavailable)return hero.id=="theresis"||hero.id=="duke234"?"试炼解锁":hero.id=="amiya"?"可试用":"仅预览";
            if(editingSeat)return EditConflict(hero.id)==null?null:"已占用";
            return null;
        }

        // Looking at an operator in the collection does not change the
        // deployment. Both the full portrait and the dossier use this label.
        string ProfileStatus(ContentEntry hero)
        {
            if(draftView!=null)
            {
                if(draftView.phase=="confirm" || draftView.phase=="complete")return "已锁定";
                return CardBlock(hero)??(draftView.phase=="ban"?"预选禁用":"预选干员");
            }
            if(editingSeat)return CardBlock(hero)??"席位预选";
            if(hero.id=="amiya")return "本地试用";
            if(hero.id=="weedy")return "仅供预览";
            return CardBlock(hero)??(hero.id==options.hero?"当前出战":"档案预览");
        }

        void InspectCard(ContentEntry hero)
        {
            dossierScroll=Vector2.zero;
            profileSection=profileSkill=profileForm=0;
            notice="";
            inspectedHero=hero.id;
            if(PickOpen && hero.unavailable)pickDetails=true;
            if(CardBlock(hero)==null)media?.PlaySelection(hero.id);
            else media?.StopSelection();
            if(draftView!=null){draftPick=hero.id;PlayDraftCue("select");}
            else if(!BrowsingCollection && CardBlock(hero)==null)
            {
                if(editingSeat)editHero=hero.id;
                else
                {
                    if(options.hero!=hero.id)options.scrim=null;
                    options.hero=hero.id;
                }
            }
            GUI.FocusControl(null);
        }

        void ResetRosterBrowser()
        {
            media?.StopSelection();
            inspectedHero=null;
            pickDetails=false;
            profileSection=profileSkill=profileForm=0;
            dossierScroll=Vector2.zero;
            rosterSource=null;
            rosterRole = rosterPage = 0;
            trackingRosterSwipe = false;
            rosterNew = onlyAvailable = onlyFavorites = false;
            rosterQuery = "";
            selectScroll = Vector2.zero;
            // May also be called from a coroutine outside OnGUI.
            if(rosterSearchControl!=0 && GUIUtility.keyboardControl==rosterSearchControl)
                GUIUtility.keyboardControl=0;
            rosterSearchControl=0;
        }

        // Roles are authored descriptions. Hybrid operators should appear in
        // each applicable group, including both spellings of the caster role.
        static bool RosterHasRole(string role, int group)
        {
            if(group == 0) return true;
            if(string.IsNullOrEmpty(role)) return false;
            switch(RosterRoles[group])
            {
                case "重装": return role.Contains("重装") || role.Contains("坦克");
                case "狙击": return role.Contains("狙击") || role.Contains("射手");
                case "战士": return role.Contains("战士") || role.Contains("近卫");
                case "术师": return role.Contains("术师") || role.Contains("术士") ||
                                   role.Contains("法师") || role.StartsWith("源石技艺 ·",StringComparison.Ordinal);
                case "特种": return role.Contains("特种") || role.Contains("刺客");
                default: return role.Contains(RosterRoles[group]);
            }
        }

        void FilterRoster(ContentEntry[] entries)
        {
            // A ban, pick or seat change can alter availability without replacing the catalogue.
            bool changed=false;
            if(onlyAvailable)
            {
                if(blockedCards.Length!=entries.Length)blockedCards=new bool[entries.Length];
                for(int n=0;n<entries.Length;n++)
                {
                    bool blocked=CardBlock(entries[n])!=null;
                    if(blocked!=blockedCards[n])changed=true;
                    blockedCards[n]=blocked;
                }
            }
            if(rosterSource==entries && appliedQuery==rosterQuery && appliedRole==rosterRole)
            {
                if(!changed)return;
            }
            else
            {
                rosterPage=0;
                selectScroll=Vector2.zero;
            }
            rosterSource = entries;
            appliedRole = rosterRole;
            appliedQuery = rosterQuery;
            string term = rosterQuery.Trim().Replace(" ","").Replace("　","");
            rosterMatches.Clear();
            foreach(var hero in entries)
            {
                if(rosterNew && !hero.isNew || onlyFavorites && !Favorites.Contains(hero.id) ||
                    onlyAvailable && CardBlock(hero)!=null)continue;
                if(editingSeat && FixedEdit && !Scrim.HasSeat(editTeam,hero.id))continue;
                if(!RosterHasRole(hero.role, rosterRole) && !RosterHasRole(hero.search,rosterRole))continue;
                if(term.Length != 0 && (hero.name ?? "").IndexOf(term,StringComparison.OrdinalIgnoreCase) < 0 &&
                   (hero.id ?? "").IndexOf(term,StringComparison.OrdinalIgnoreCase) < 0 &&
                   (hero.role ?? "").IndexOf(term,StringComparison.OrdinalIgnoreCase) < 0 &&
                   (hero.search ?? "").IndexOf(term,StringComparison.OrdinalIgnoreCase) < 0) continue;
                if(term.Length!=0 && (string.Equals(hero.name,term,StringComparison.OrdinalIgnoreCase) ||
                   string.Equals(hero.id,term,StringComparison.OrdinalIgnoreCase)))rosterMatches.Insert(0,hero);
                else rosterMatches.Add(hero);
            }
            // Stable catalogue order within both groups. A favorite never reserves a seat.
            if(hallPage==HallPage.Pick && !editingSeat && draftView==null && term.Length==0)
            {
                int first=0;
                for(int i=0;i<rosterMatches.Count;i++)
                {
                    var hero=rosterMatches[i];
                    if(!Favorites.Contains(hero.id))continue;
                    rosterMatches.RemoveAt(i);
                    rosterMatches.Insert(first++,hero);
                }
            }
        }

        void PrepareRosterStyles()
        {
            if(rosterName != null) return;
            GUIStyle Centered(int size, Color color, bool bold = false)
            {
                var style = DeployStyle(size,color,bold);
                style.wordWrap = false;
                style.alignment = TextAnchor.MiddleCenter;
                return style;
            }
            rosterName = Centered(12,Color.white,true);
            rosterChosenName = Centered(12,Ink,true);
            rosterSelected = Centered(12,HallCyan,true);
            rosterTag = Centered(10,Color.white,true);
            rosterEdit = DeployStyle(12,Body);
            rosterEdit.wordWrap = false;
            rosterEdit.padding = new RectOffset(8,4,0,0);
            rosterEdit.focused.textColor = rosterEdit.hover.textColor = rosterEdit.active.textColor = Body;
            rosterHint = DeployStyle(11,Muted);
            rosterHint.wordWrap = false;
        }

        void DrawRosterFilters(Rect area)
        {
            float searchWidth = Mathf.Clamp(area.width*.25f, 94, 172);
            var search = new Rect(area.xMax-searchWidth,area.y,searchWidth,area.height);
            var e = Event.current;
            if(GUI.enabled && e.type==EventType.KeyDown && (e.control || e.command) && e.keyCode==KeyCode.F)
            {
                GUI.FocusControl(RosterSearch);
                e.Use();
            }
            bool focused=GUI.GetNameOfFocusedControl()==RosterSearch;
            if(focused && e.type==EventType.KeyDown && (e.keyCode==KeyCode.Return || e.keyCode==KeyCode.KeypadEnter) &&
                string.IsNullOrEmpty(Input.compositionString))
            {
                FilterRoster(frontCatalog.cards);
                if(rosterMatches.Count>0 && rosterQuery.Trim().Length>0)InspectCard(rosterMatches[0]);
                e.Use();
            }
            if(focused && e.type==EventType.KeyDown && e.keyCode==KeyCode.Escape)
            {
                rosterQuery="";
                GUI.FocusControl(null);
                e.Use();
            }
            if(focused && e.type==EventType.MouseDown && !search.Contains(e.mousePosition))
                GUI.FocusControl(null);

            float tabWidth=(area.width-searchWidth-6)/RosterRoles.Length;
            int tabSize=tabWidth<31?10:12;
            rosterName.fontSize=rosterSelected.fontSize=tabSize;
            Glass(new Rect(area.x,area.y,area.width-searchWidth-6,area.height),Card,3);
            for(int i=0;i<RosterRoles.Length;i++)
            {
                var tab = new Rect(area.x+i*tabWidth, area.y,tabWidth,area.height);
                if(GUI.Button(tab,GUIContent.none,GUIStyle.none))
                {
                    rosterRole=i==rosterRole?0:i;
                    if(i==0) { rosterQuery="";rosterNew=onlyAvailable=onlyFavorites=false;rosterSource=null; }
                }
                if(e.type!=EventType.Repaint)continue;
                if(rosterRole==i)
                {
                    Glass(tab,CoolSelection,3);
                    DeployFill(new Rect(tab.x+5,tab.yMax-2,tab.width-10,2),HallCyan);
                }
                else if(!TouchInterface && tab.Contains(e.mousePosition))Glass(tab,Line,3);
                GUI.Label(tab,RosterRoles[i],rosterRole==i?rosterSelected:rosterName);
            }
            Glass(search,Ink,3);
            Glass(search,focused?DockMint:Line,3,1);
            bool magnify=searchWidth>=122 && rosterQuery.Length==0 && !focused;
            if(magnify)
            {
                var center=new Vector2(search.x+12,search.center.y-1);
                Glass(new Rect(center.x-5,center.y-5,10,10),Muted,6,1.4f);
                TerminalLine(center+new Vector2(4,4),center+new Vector2(8,8),1.6f,Muted);
            }
            // The placeholder and its magnifier are also part of the input.
            var input=search;
            if(rosterQuery.Length>0)input.width-=24;
            GUI.SetNextControlName(RosterSearch);
            rosterQuery=GUI.TextField(input,rosterQuery,30,rosterEdit);
            rosterSearchControl=GUI.GetNameOfFocusedControl()==RosterSearch?GUIUtility.keyboardControl:0;
            if(rosterQuery.Length==0)
            {
                if(!focused && e.type==EventType.Repaint)
                {
                    input.xMin+=magnify?25:8;
                    GUI.Label(input,searchWidth>=122?"姓名 / 拼音 / 职业":"搜索干员",rosterHint);
                }
            }
            else
            {
                var clear = new Rect(search.xMax-24,search.y,24,search.height);
                if(GUI.Button(clear,GUIContent.none,GUIStyle.none))
                {
                    rosterQuery="";
                    GUI.FocusControl(null);
                }
                if(e.type==EventType.Repaint)GUI.Label(clear,"×",rosterSelected);
            }
        }

        void DrawRosterBrowser(Rect area, MatchCatalog catalog,bool gallery=false)
        {
            PrepareRosterStyles();
            float bar=30;
            DrawRosterFilters(new Rect(area.x,area.y,area.width,bar));
            FilterRoster(catalog.cards??catalog.heroes);
            var view=new Rect(area.x,area.y+bar+6,area.width,Mathf.Max(1,area.height-bar-6));
            bool draft=draftView!=null && !editingSeat;
            bool large=PickOpen || gallery;
            int pageSize=large?8:24;
            var tools=new Rect(view.x,view.yMax-28,view.width,28);
            view.height-=34;
            if(gallery)DeployFill(tools,HallInk);
            DrawRosterTools(tools,view,draft?0:pageSize);
            if(rosterMatches.Count==0)
            {
                Glass(view,Card,4);
                var reset=new Rect(view.center.x-54,view.center.y+2,108,24);
                string empty=onlyFavorites && Favorites.Count==0?"还没有收藏，在干员档案上点击「收藏」":"没有匹配的干员";
                GUI.Label(new Rect(view.x,reset.y-28,view.width,25),empty,rosterSelected);
                if(GUI.Button(reset,GUIContent.none,GUIStyle.none))ResetRosterBrowser();
                Glass(reset,CoolSelection,3);
                GUI.Label(reset,"清空筛选",rosterName);
                return;
            }

            if(draft)
            {
                DrawDraftGrid(view);
                return;
            }

            float gap=view.width>=620?7:5;
            int columns=large?4:view.height>.59f*view.width || view.width<466?6:8;
            int first=rosterPage*pageSize, end=Mathf.Min(first+pageSize,rosterMatches.Count);
            // Keep the full page stable, give smaller result sets room to show
            // faces and roles instead of leaving half the panel empty.
            int count=end-first;
            bool few=count<=4;
            int rows=few?1:Mathf.Max(2,Mathf.CeilToInt((float)count/columns));
            int minimum=few?Mathf.Max(3,Mathf.CeilToInt(view.width/170)):Mathf.Max(5,Mathf.CeilToInt(view.width/116));
            if(large)rows=2;
            else columns=Mathf.Min(columns,Mathf.Max(minimum,Mathf.CeilToInt((float)count/rows)));
            float step=(view.width+gap)/columns;
            float stride=large?(view.height+gap)/rows:Mathf.Min(step*1.55f,(view.height+gap)/rows);
            for(int i=first;i<end;i++)
            {
                var hero=rosterMatches[i];
                int pos=i-first;
                var r=new Rect(view.x+pos%columns*step,view.y+pos/columns*stride,step-gap,stride-gap);
                if(GUI.Button(r,GUIContent.none,GUIStyle.none))InspectCard(hero);
                if(Event.current.type==EventType.Repaint)DrawRosterPortrait(r,hero);
            }
        }

        const int DraftColumns=8;
        const float DraftGap=4;

        static float DraftCellSize(Rect area)
        {
            // Keep the same eight columns when filtering. Fit the last row's caption
            // inside the viewport when it would otherwise be cut off by a few pixels.
            float size=(area.width-DeckScrollWidth-(DraftColumns-1)*DraftGap)/DraftColumns;
            int rows=Mathf.Max(1,Mathf.RoundToInt((area.height+DraftGap)/(size+DraftGap)));
            return Mathf.Min(size,(area.height+DraftGap)/rows-DraftGap);
        }

        void DrawDraftGrid(Rect area)
        {
            float size=DraftCellSize(area);
            float stride=(area.width-DeckScrollWidth-size)/(DraftColumns-1);
            float step=size+DraftGap;
            int rows=(rosterMatches.Count+DraftColumns-1)/DraftColumns;
            float total=rows*step-DraftGap;
            var e=Event.current;
            if(GUI.enabled && e.type==EventType.ScrollWheel && area.Contains(e.mousePosition))
            {
                selectScroll.y+=e.delta.y*step/3;
                e.Use();
            }
            if(GUI.enabled && e.type==EventType.KeyDown && GUI.GetNameOfFocusedControl()!=RosterSearch &&
                (e.keyCode==KeyCode.PageDown || e.keyCode==KeyCode.PageUp))
            {
                selectScroll.y+=(e.keyCode==KeyCode.PageDown?1:-1)*Mathf.Max(step,area.height-step);
                e.Use();
            }
            var view=DeckScrollTrack(area,total,ref selectScroll,1,mouseDrag:true);
            int first=Mathf.FloorToInt((selectScroll.y+DraftGap)/step)*DraftColumns;
            int end=Mathf.Min(rosterMatches.Count,Mathf.CeilToInt((selectScroll.y+view.height)/step)*DraftColumns);
            // Clip the artwork, but hit-test visible portions in the same coordinates as the scroll track.
            bool draw=e.type==EventType.Repaint;
            if(draw)GUI.BeginClip(view);
            for(int i=first;i<end;i++)
            {
                var hero=rosterMatches[i];
                var card=new Rect(i%DraftColumns*stride,i/DraftColumns*step-selectScroll.y,size,size);
                if(draw)DrawRosterPortrait(card,hero);
                else
                {
                    card.position+=view.position;
                    card.yMin=Mathf.Max(view.yMin,card.yMin);
                    card.yMax=Mathf.Min(view.yMax,card.yMax);
                    if(card.height>0 && GUI.Button(card,GUIContent.none,GUIStyle.none))InspectCard(hero);
                }
            }
            if(draw)GUI.EndClip();
        }

        int CardPageDelta(Rect view,int pages,string searchField)
        {
            var e=Event.current;
            int delta=0;
            if(TouchInterface && GUI.enabled && e.button==0)
            {
                if(e.type==EventType.MouseDown)
                {
                    trackingRosterSwipe=pages>1 && view.Contains(e.mousePosition);
                    rosterSwipeStart=e.mousePosition;
                }
                else if(trackingRosterSwipe && e.type==EventType.MouseUp)
                {
                    trackingRosterSwipe=false;
                    var drag=e.mousePosition-rosterSwipeStart;
                    if(Mathf.Abs(drag.x)>=36 && Mathf.Abs(drag.x)>Mathf.Abs(drag.y))
                    {
                        // A horizontal swipe must not select the card under the release.
                        GUIUtility.hotControl=0;
                        if(Input.touchCount<2)delta=drag.x<0?1:-1;
                        e.Use();
                    }
                }
            }
            if(GUI.enabled && pages>1 && e.type==EventType.ScrollWheel && view.Contains(e.mousePosition))
            {
                if(Time.unscaledTime>=nextRosterWheel && Mathf.Abs(e.delta.y)>.01f)
                {
                    delta=e.delta.y>0?1:-1;
                    nextRosterWheel=Time.unscaledTime+.18f;
                }
                e.Use();
            }
            if(GUI.enabled && e.type==EventType.KeyDown && GUI.GetNameOfFocusedControl()!=searchField &&
                (e.keyCode==KeyCode.PageDown || e.keyCode==KeyCode.PageUp))
            { delta=e.keyCode==KeyCode.PageDown?1:-1; e.Use(); }
            return delta;
        }

        void DrawRosterTools(Rect bar,Rect view,int pageSize)
        {
            bool paged=pageSize>0;
            int pages=paged?Mathf.Max(1,(rosterMatches.Count+pageSize-1)/pageSize):1;
            int delta=paged?CardPageDelta(view,pages,RosterSearch):0;
            bool Chip(Rect r,string label,bool active,bool disabled=false)
            {
                bool clicked=GUI.Button(r,GUIContent.none,GUIStyle.none);
                if(Event.current.type==EventType.Repaint)
                {
                    bool over=!TouchInterface && !disabled && r.Contains(Event.current.mousePosition);
                    Glass(r,active?WarmSelection:over?Line:disabled?Ink:Paper,3);
                    if(active)Glass(r,Signal,3,1);
                    var style=active?terminalCenter:disabled?depTab:depButton;
                    GUI.Label(r,label,style);
                }
                return clicked && !disabled;
            }
            float button=paged?Mathf.Min(85,(bar.width-106)/5):85;
            if(Chip(new Rect(bar.x,bar.y,button,bar.height),"新干员",rosterNew))
            { rosterNew=!rosterNew; rosterSource=null;onlyFavorites=false;rosterQuery="";rosterRole=0; }
            if(Chip(new Rect(bar.x+button+4,bar.y,button,bar.height),"仅看可选",onlyAvailable))
            { onlyAvailable=!onlyAvailable; rosterSource=null; }
            if(Chip(new Rect(bar.x+2*button+8,bar.y,button,bar.height),"我的收藏",onlyFavorites))
            { onlyFavorites=!onlyFavorites; rosterSource=null; rosterNew=false; rosterQuery=""; rosterRole=0; }
            if(!paged)
            {
                if(Event.current.type==EventType.Repaint)
                    SkyText(new Rect(bar.xMax-100,bar.y,96,bar.height),rosterMatches.Count+" 名干员",12,Body,RightText);
                return;
            }
            if(Chip(new Rect(bar.xMax-2*button-54,bar.y,button,bar.height),"上一页",false,rosterPage<=0))delta=-1;
            if(Chip(new Rect(bar.xMax-button,bar.y,button,bar.height),"下一页",false,rosterPage+1>=pages))delta=1;
            rosterPage=Mathf.Clamp(rosterPage+delta,0,pages-1);
            if(Event.current.type!=EventType.Repaint)return;
            GUI.Label(new Rect(bar.xMax-button-54,bar.y,54,bar.height),(rosterPage+1)+" / "+pages,depButton);
            GUI.Label(new Rect(bar.x+3*button+9,bar.y,bar.width-5*button-63,bar.height),rosterMatches.Count+" 名",depTab);
        }

        string CardRole(string role,float width)
        {
            return string.IsNullOrEmpty(role) || role.Length*10+2<=width?role:Profession(role);
        }

        // Roster.role contains the profession followed by specializations.
        // Keep these descriptions intact on full dossiers and search results.
        string Profession(string role)
        {
            if(string.IsNullOrEmpty(role))return "";
            if(shortRoles.TryGetValue(role,out var brief))return brief;
            int end=role.IndexOf(" · ",StringComparison.Ordinal);
            if(end<0)end=role.IndexOf(" / ",StringComparison.Ordinal);
            return shortRoles[role]=end>0?role.Substring(0,end):role;
        }

        void DrawRosterPortrait(Rect card, ContentEntry hero)
        {
            string block=CardBlock(hero);
            bool chosen=hero.id==SelectedCard && block==null;
            bool hover=SkyOver(card);
            bool focused=hero.id==(draftView!=null?draftPick:ProfileId) && !chosen;
            bool highlight=chosen || hover || focused;
            bool draft=draftView!=null;
            bool role=!draft && card.height>=116 && card.width>=96 && !string.IsNullOrEmpty(hero.role);
            float h=draft?14:role?35:card.height<65?17:21;
            var caption=new Rect(card.x,card.yMax-h,card.width,h);
            var image=draft?card:new Rect(card.x,card.y,card.width,Mathf.Min(card.height,card.height-h+9));
            bool pending=chosen && draftView!=null;
            bool selection=PickOpen || draftView!=null || BrowsingCollection;
            var frame=pending && draftView.phase=="ban"?PickRed:chosen?(selection?HallCyan:Signal):focused?Frost:Body;
            Glass(card,chosen?WarmSelection:HeaderBlue,3);
            var portrait=draft?(media?.Icon(hero.id)??PortraitOf(hero)):selection?PortraitOf(hero):media?.Icon(hero.id);
            if(portrait!=null)GUI.DrawTexture(image,portrait,ScaleMode.ScaleAndCrop,true,0,Color.white,0,3);
            if(block!=null)DeployFill(image,new Color32(6,15,25,(byte)(draftView!=null?161:73)));
            // The name overlays a soft shade so wide tiles retain the face.
            float shade=Mathf.Min(card.height,h+(draft?10:23));
            Fade(new Rect(card.x,card.yMax-shade,card.width,shade),new Color32(4,10,19,255),true);
            if(draft)DeployFill(caption,new Color32(5,14,24,139));
            if(chosen)DeployFill(caption,frame);
            else if(focused)DeployFill(caption,CoolSelection);
            if(highlight)Glass(card,frame,3,chosen?2.2f:1.4f);
            if(block!=null)
            {
                var mark=new Rect(image.x+1,image.y+1,Mathf.Min(image.width-2,block.Length*10+8),16);
                Glass(mark,block=="已禁用"?LobbyRed:Ink,2);
                GUI.Label(mark,block,rosterTag);
            }
            else if(chosen || focused)
            {
                var mark=new Rect(image.xMax-17,image.y,17,16);
                Glass(mark,frame,2);
                DrawMark(InsetBox(mark,2),pending?Mark.Target:focused?Mark.Eye:Mark.Check,Ink);
            }
            if(Favorites.Contains(hero.id))
            {
                var flag=new Rect(card.x+2,caption.y-17,17,16);
                Glass(flag,Ink,3);
                GUI.Label(flag,"★",terminalCenter);
            }
            var style=chosen?rosterChosenName:rosterName;
            int previousSize=style.fontSize;
            style.fontSize=Mathf.Clamp(Mathf.FloorToInt((card.width-3)/Mathf.Max(1,hero.LobbyName.Length)),draft?7:9,draft?11:role?14:12);
            if(role)caption.height=20;
            GUI.Label(caption,hero.LobbyName,style);
            if(role)
            {
                style.fontSize=10;
                GUI.Label(new Rect(card.x+2,caption.yMax-1,card.width-4,15),CardRole(hero.role,card.width-4),style);
            }
            style.fontSize=previousSize;
        }
    }
}
