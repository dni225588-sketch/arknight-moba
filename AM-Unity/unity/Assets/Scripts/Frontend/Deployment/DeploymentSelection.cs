using System;
using System.Collections.Generic;
using UnityEngine;

namespace AshLan
{
    public sealed partial class LanClient
    {
        static readonly string[] SupportNames = { "闪现", "点燃", "治疗", "疾跑", "屏障", "虚弱", "惩戒" };
        readonly Texture2D[] supportIcons = new Texture2D[7];
        // Surfaces, dividers and type are shared by the lobby, BP and setup pages.
        static readonly Color Ink = new Color32(15,18,22,255);
        static readonly Color Paper = new Color32(54,61,69,246);
        static readonly Color Card = new Color32(32,38,44,245);
        static readonly Color Line = new Color32(79,88,98,255);
        static readonly Color Body = new Color32(235,238,240,255);
        static readonly Color WarmSelection = new Color32(73,65,42,255);
        static readonly Color CoolSelection = new Color32(30,77,96,255);
        GUIStyle depTitle,depHeading,depText,depFine,depWhite,depWhiteSmall,depButton;
        GUIStyle depAction,depActive,depTag,depTab,depInput,depHint;
        Vector2 dossierScroll, setupScroll;
        bool deployDragging, internetSetup, lanSetup, tryDirect, preferDomestic=true;
        string invite="";
        float dragStartY, dragStartOffset;
        int supportSlot, dragPane, profileSection, measuredSection;
        readonly Dictionary<string, Texture2D> mapThumbnails = new Dictionary<string, Texture2D>();
        readonly string[] supportLabels = new string[2];
        readonly string[] supportChoices = new string[2];
        string supportKeys;
        static readonly string[] ProfileTabs={"技能","天赋","推荐装备"};

        static void DeployFill(Rect rect, Color color)
        {
            if (Event.current.type != EventType.Repaint) return;
            Color prev = GUI.color;
            GUI.color = color;
            GUI.DrawTexture(rect, Texture2D.whiteTexture);
            GUI.color = prev;
        }

        static GUIStyle DeployStyle(int size, Color color, bool bold = false)
        {
            var style = new GUIStyle(GUI.skin.label) {
                fontSize = size, alignment = TextAnchor.MiddleLeft, wordWrap = true,
                // Unity's synthetic bold can fill the counters of small CJK
                // glyphs on Android, especially in 置 and 量.
                fontStyle = bold && (!Application.isMobilePlatform || size>=20) ? FontStyle.Bold : FontStyle.Normal,
                clipping = TextClipping.Clip, padding = new RectOffset(0, 0, 0, 0)
            };
            style.normal.textColor = style.hover.textColor = style.active.textColor = style.focused.textColor = color;
            return style;
        }

        void DeploymentStyles()
        {
            PrepareTerminalStyles();
            if (depText != null) return;
            depTitle = TerminalText(21,Color.white,true);
            depHeading = TerminalText(14,Color.white,true);
            depText = DeployStyle(12,Body);
            depFine = TerminalText(11,Muted);
            depWhite = TerminalText(13,Color.white,true);
            depWhiteSmall = TerminalText(12,Color.white,true);
            depButton = TerminalText(12,Body,true,TextAnchor.MiddleCenter);
            depAction = TerminalText(12,Color.white,true,TextAnchor.MiddleCenter);
            depActive = TerminalText(12,DockMint,true,TextAnchor.MiddleCenter);
            depTag = TerminalText(10,Muted,true);
            depTab = TerminalText(11,Muted,true,TextAnchor.MiddleCenter);
            depInput = TerminalText(13,Color.white);
            depInput.padding = new RectOffset(9,9,2,2);
            depHint = TerminalText(11,BattleRed,true);
        }

        bool DeployButton(Rect r,string text,bool primary=false,bool selected=false)
        {
            bool hit=GUI.Button(r,GUIContent.none,GUIStyle.none);
            if(Event.current.type!=EventType.Repaint)return hit;
            bool hover=GUI.enabled && !TouchInterface && r.Contains(Event.current.mousePosition);
            bool active=GUI.enabled && (primary || selected);
            DeployFill(r,active?CoolSelection:hover?Line:GUI.enabled?Paper:Ink);
            if(active)DeployFill(new Rect(r.x,r.yMax-2,r.width,2),DockMint);
            GUI.Label(r,text,!GUI.enabled?depTab:active?depActive:depButton);
            return hit;
        }

        bool DeckTab(Rect r,string text,bool active=false)
        {
            bool hit=GUI.Button(r,GUIContent.none,GUIStyle.none);
            if(Event.current.type!=EventType.Repaint)return hit;
            bool hover=GUI.enabled && !TouchInterface && r.Contains(Event.current.mousePosition);
            if(!GUI.enabled){GUI.Label(r,text,depTag);return hit;}
            if(active || hover)Glass(r,active?WarmSelection:HeaderBlue,3);
            if(active)DeployFill(new Rect(r.x+5,r.yMax-2,r.width-10,2),Signal);
            GUI.Label(r,text,active?terminalCenter:hover?depAction:depButton);
            return hit;
        }

        string DeckInput(Rect area,string value,int length,string id)
        {
            bool focus=GUI.GetNameOfFocusedControl()==id;
            Glass(area,Ink,3);
            Glass(area,focus?DockMint:Line,3,1);
            GUI.SetNextControlName(id);
            return GUI.TextField(area,value,length,depInput);
        }

        void DeployScroll(Rect area, float maxOffset, ref Vector2 scroll, int pane)
        {
            if (maxOffset <= .1f || !GUI.enabled) return;
            var e = Event.current;
            if (e.type == EventType.MouseDown)
            {
                if (!area.Contains(e.mousePosition) || e.button != 0)
                {
                    if (dragPane == pane) dragPane = 0;
                    return;
                }
                dragPane = pane;
                dragStartY = e.mousePosition.y;
                dragStartOffset = scroll.y;
                deployDragging = false;
            }
            if (dragPane != pane || (e.type != EventType.MouseDrag && e.type != EventType.MouseUp)) return;

            // Android can report delta.y in touch space (positive up), opposite
            // to GUI space. Measure from the press in one coordinate system.
            float distance = dragStartY - e.mousePosition.y;
            deployDragging |= Mathf.Abs(distance) >= 6;
            if (e.type == EventType.MouseUp) dragPane = 0;
            if (!deployDragging) return;
            scroll.y = Mathf.Clamp(dragStartOffset + distance, 0, maxOffset);
            // A scroll ending over a different virtualized card must not buy it.
            GUIUtility.hotControl = 0;
            e.Use();
        }

        static Rect DeployCell(Rect area, int index, int columns, float rowHeight)
        {
            float step = (area.width + 5) / columns;
            return new Rect(area.x + index % columns * step, area.y + index / columns * rowHeight, step - 5, rowHeight - 4);
        }

        Texture2D MapThumbnail(string key)
        {
            if(!mapThumbnails.TryGetValue(key,out var texture))
            {
                // The active sanctuary layout uses the garden minimap. The old
                // surface is still required for replays and stripped builds.
                if(key==MapData.TideId)
                    texture=Resources.Load<Texture2D>(MapData.TideChart);
                else if(key==MapData.SanctuaryId)
                    texture=Resources.Load<Texture2D>("Relief/GardenSanctuary/Minimap");
                mapThumbnails[key]=texture=texture??Resources.Load<Texture2D>("Relief/"+key+"/Surface")??
                    Resources.Load<Texture2D>("Arenas/"+key);
            }
            return texture;
        }

        void DrawMapChoice(Rect r,string key,int players)
        {
            bool compact=r.height<46;
            bool active=options.map==key;
            bool over=!TouchInterface && r.Contains(Event.current.mousePosition);
            Glass(r,active?CoolSelection:over?Line:Paper,4);
            if(active || over)Glass(r,active?DockMint:Muted,4,1);
            var texture=MapThumbnail(key);
            float size=r.height-8;
            float x=r.x+9;
            if(texture!=null)
            {
                GUI.DrawTexture(new Rect(r.x+4,r.y+4,size,size),texture,ScaleMode.ScaleAndCrop,true,0,Color.white,0,2);
                x=r.x+size+(compact?10:16);
            }
            string title=MapLabel(key);
            var label=new Rect(x,r.center.y-(compact?17:22),r.xMax-x-(compact?4:28),compact?19:24);
            GUI.Label(label,title,compact?depWhiteSmall:depHeading);
            label.y=label.yMax;
            label.height=compact?14:20;
            GUI.Label(label,players==1?"1 v 1":"5 v 5",compact?terminalCaption:depFine);
            if(!active || compact)return;
            var mark=new Rect(r.xMax-28,r.center.y-9,18,18);
            Glass(mark,DockMint,9);
            DrawMark(InsetBox(mark,2),Mark.Check,Ink);
        }

        // Keep a one-pixel edge as scroll views snap to the device pixel grid.
        static bool DeploymentRowVisible(Rect row, float top, float height) =>
            row.yMax > top - 1 && row.yMin < top + height + 1;


        struct ProfileLine
        {
            public GUIContent text;
            public Rect bounds;
            public bool heading;
        }
        readonly List<ProfileLine> profileLines = new List<ProfileLine>(16);
        ContentEntry profileEntry;
        bool profileRulesP0;
        string profileKeys;
        Font profileFont;
        float profileWidth, profileHeight;

        static string ProfileSkillName(string name,int index)
        {
            if(string.IsNullOrEmpty(name) || name.StartsWith("Skill_",StringComparison.OrdinalIgnoreCase) || name=="Skill")
                return index==2?"终极技能":index==0?"第一技能":"第二技能";
            return name;
        }

        // The catalog replaces hero entries on reload. Cache only the current
        // entry's layout, including the selected key scheme and wrapping width.
        bool profileUnityText;
        float MeasureProfile(ContentEntry hero, float width, string keys, Font font)
        {
            bool unityText=UsesUnityText;
            if (profileUnityText==unityText && profileRulesP0==OperatorRulesP0 && measuredSkill==profileSkill && measuredSection==profileSection && profileEntry == hero && profileWidth == width && profileKeys == keys && profileFont == font)
                return profileHeight;
            profileRulesP0=OperatorRulesP0;
            measuredSkill=profileSkill;
            profileUnityText=unityText;
            measuredSection=profileSection;
            profileLines.Clear();
            float y = 0;
            void Label(string text, bool heading = false)
            {
                if (string.IsNullOrWhiteSpace(text)) return;
                GUIStyle style = heading ? depWhiteSmall : depText;
                var content = new GUIContent(text);
                float h = Mathf.Max(heading ? 20 : 17, Mathf.Ceil(style.CalcHeight(content, width - 9))) + 2;
                profileLines.Add(new ProfileLine { text = content, bounds = new Rect(0, y, width, h), heading = heading });
                y += h + 1;
            }
            if (profileSection==2 && hero.recommended?.Length > 0)
            { Label("推荐装备", true); Label(string.Join(" · ", hero.recommended)); }
            if (profileSection==1 && hero.talents?.Length > 0)
            {
                Label("天赋", true);
                for (int i = 0; i < hero.talents.Length; ++i)
                    Label(hero.Descriptions?.Talent(i, hero.talents[i], OperatorRulesP0, unityText) ?? hero.talents[i]);
                if (hero.Descriptions?.Auxiliary != null)
                    foreach (var row in hero.Descriptions.Auxiliary)
                    {
                        Label((string)row["name"], true);
                        Label(hero.Descriptions.AuxiliaryBody(row, OperatorRulesP0, unityText));
                    }
            }
            for (int i = 0; profileSection==0 && i < (hero.skills?.Length ?? 0); i++)
            {
                if(i!=Mathf.Clamp(profileSkill,0,hero.skills.Length-1))continue;
                string key=i>=keys.Length?"":keys[i]=='空'?"空格   ":keys[i]+"   ";
                Label(key+ProfileSkillName(hero.skills[i],i),true);
                if (i < (hero.skillDescriptions?.Length ?? 0)) Label(SkillDescription123(hero,i));
            }
            profileEntry = hero;
            profileWidth = width;
            profileKeys = keys;
            profileFont = font;
            return profileHeight = y;
        }

        string SpellLabel(string spell)
        {
            int i=Array.IndexOf(summonerIds,spell);
            return i<0?"—":SupportNames[i];
        }

        void SetSupport(string[] spells,string id)=>SetSupport(spells,id,supportSlot);

        static void SetSupport(string[] spells,string id,int slot)
        {
            int other=1-slot;
            if(spells[other]==id)spells[other]=spells[slot];
            spells[slot]=id;
        }

        void DrawDeploySupport(Rect area,string[] spells)
        {
            DeployFill(area,Card);
            float label=area.width>=680?96:0;
            if(label>0)
            {
                GUI.Label(new Rect(area.x+9,area.y+3,label-9,19),"携带技能",depHeading);
                GUI.Label(new Rect(area.x+9,area.y+20,label-9,18),"选择槽位后更换",terminalCaption);
            }
            float slotW=Mathf.Min(98,area.width*.119f);
            var keys=TouchInterface?"12":SummonKeys;
            for(int i=0;i<2;i++)
            {
                if(keys!=supportKeys || supportChoices[i]!=spells[i])
                {
                    supportChoices[i]=spells[i];
                    supportLabels[i]=keys[i]+"   "+SpellLabel(spells[i]);
                }
                var r=new Rect(area.x+label+i*slotW,area.y+5,slotW-3,area.height-10);
                if(DeployButton(r,supportLabels[i],selected:supportSlot==i))supportSlot=i;
            }
            supportKeys=keys;
            float start=area.x+label+2*slotW+6;
            float step=(area.xMax-start-3)/summonerIds.Length;
            for(int i=0;i<summonerIds.Length;i++)
            {
                string id=summonerIds[i];
                var r=new Rect(start+i*step,area.y+3,step-2,area.height-6);
                if(GUI.Button(r,GUIContent.none,GUIStyle.none))SetSupport(spells,id);
                if(Event.current.type!=EventType.Repaint)continue;
                bool taken=spells[1-supportSlot]==id;
                bool active=spells[supportSlot]==id;
                if(active || taken || (!TouchInterface && r.Contains(Event.current.mousePosition)))
                    Glass(r,active?CoolSelection:Paper,3);
                if(active || taken)DeployFill(new Rect(r.x+3,r.yMax-2,r.width-6,2),active?DockMint:Muted);
                var icon=supportIcons[i]??(supportIcons[i]=Resources.Load<Texture2D>("FrontEnd/"+id));
                float size=Mathf.Clamp(r.width-36,18,27);
                if(icon!=null)GUI.DrawTexture(new Rect(r.center.x-(size+29)*.5f,r.center.y-size/2,size,size),icon,ScaleMode.ScaleToFit);
                GUI.Label(new Rect(r.center.x+(size-28)*.5f,r.y,29,r.height),SupportNames[i],active?depActive:taken?depAction:depTab);
            }
        }

        GUIStyle deckScrollThumb;

        const float DeckScrollWidth=9;
        Rect DeckScrollTrack(Rect area,float total,ref Vector2 position,int pane,bool mouseDrag=false)
        {
            float max=Mathf.Max(0,total-area.height);
            position.y=Mathf.Clamp(position.y,0,max);
            var view=area;
            if(max<=.1f)return view;
            view.width-=DeckScrollWidth;
            if(mouseDrag || Input.touchSupported || TouchInterface)DeployScroll(view,max,ref position,pane);
            var track=new Rect(view.xMax,view.y,DeckScrollWidth,view.height);
            float thumb=Mathf.Min(track.height,Mathf.Max(18,track.height*track.height/total));
            if(deckScrollThumb==null)deckScrollThumb=new GUIStyle(GUIStyle.none);
            deckScrollThumb.fixedHeight=thumb;
            position.y=GUI.VerticalSlider(track,position.y,0,max,GUIStyle.none,deckScrollThumb);
            DeployFill(new Rect(track.x+4,track.y,2,track.height),Paper);
            DeployFill(new Rect(track.x+3,track.y+(track.height-thumb)*position.y/max,3,thumb),Muted);
            return view;
        }

        void OptionHeading(Rect r,string title,string caption)
        {
            DeployFill(r,HeaderBlue);
            DeployFill(new Rect(r.x,r.y+9,3,r.height-18),Signal);
            GUI.Label(new Rect(r.x+12,r.y,r.width-104,r.height),title,depWhite);
            SkyText(new Rect(r.xMax-140,r.y,127,r.height),caption,11,Muted,RightText,false);
        }

        bool RuleSwitch(Rect r,string title,bool state)
        {
            bool click=GUI.Button(r,GUIContent.none,GUIStyle.none);
            if(Event.current.type!=EventType.Repaint)return click;
            if(r.Contains(Event.current.mousePosition))DeployFill(r,Paper);
            DeployFill(new Rect(r.x,r.yMax-1,r.width,1),Paper);
            GUI.Label(new Rect(r.x+3,r.y,r.width-43,r.height),title,terminalInfo);
            var toggle=new Rect(r.xMax-36,r.center.y-8,32,16);
            Glass(toggle,state?DockMint:Line,8);
            Glass(new Rect(toggle.x+(state?18:2),toggle.y+2,12,12),state?Ink:Body,6);
            return click;
        }

        static readonly string[] ScrimLanes={"上路","打野","中路","射手","辅助"};
        static readonly string[] ScrimLabels={"陈","歌蕾蒂娅","艾雅法拉","新约能天使","赛雷娅",
            "乌尔比安","缄默德克萨斯","逻各斯","黑","遥"};

        void DrawScrimSeats(float w,float h)
        {
            float step=(w-56)*.5f, row=(h-61)/5;
            GUI.Label(new Rect(9,34,37,23),"位置",depFine);
            GUI.Label(new Rect(46,34,step,23),"A   蓝方",depActive);
            GUI.Label(new Rect(46+step,34,step,23),"E   红方",depButton);
            for(int i=0;i<10;i++)
            {
                float y=57+row*(i%5);
                if(i<5)GUI.Label(new Rect(9,y,37,row-3),ScrimLanes[i],depFine);
                if(DeployButton(new Rect(46+step*(i/5),y,step-4,row-3),ScrimLabels[i],
                    selected:options.hero==Scrim.Heroes[i]))
                {
                    Scrim.Pick(options,i);
                    notice="";
                }
            }
        }

    }
}
