using UnityEngine;

namespace AshLan
{
    public sealed partial class LanClient
    {
        static readonly string[] ArenaTitles={"自由选人","禁选对战","单挑对决","自由训练"};
        static readonly string[] ArenaTags={"5v5","5v5  ·  BP","1v1","训练场"};
        static readonly string[] ArenaNotes={"选好干员，AI 补位","双方轮流禁用与选取","机关直道，一路对决","调整等级、源石锭与冷却"};
        static readonly string[] PracticeTitles={"自由训练","专项练习","干员试炼"};
        static readonly string[] PracticeNotes={"使用当前阵容练习技能和出装","陈与艾雅法拉的技能练习","挑战对手，解锁更多干员"};

        static Rect GalleryCard(Rect area,int index,int count)
        {
            float gap=Mathf.Clamp(area.width*.017f,12,28);
            float h=area.height-26;
            float w=Mathf.Min((area.width-(count+1)*gap)/count,h*(count==4?.64f:.85f));
            float start=area.center.x-(w*count+(count-1)*gap)*.5f;
            return new Rect(start+(gap+w)*index,area.y+13,w,h);
        }

        static readonly string[] ModeOperators={"wisdel","logos","talulah","magallan","chen","theresis"};
        int CurrentArena()
        {
            if(FixedLineup)return -1;
            if(options.map=="prts-duel149h" && !options.training && !options.draft)return 2;
            if(!MapData.FivePlayerMap(options.map))return -1;
            return options.hexMode?4:options.training?3:options.draft?1:0;
        }

        bool ModeCard(Rect card,int art,string title,string note,string tag,bool current=false)
        {
            bool hit=GUI.Button(card,GUIContent.none,GUIStyle.none);
            if(Event.current.type!=EventType.Repaint)return hit;
            bool hot=SkyOver(card);
            float h=card.height;
            var photo=new Rect(card.x,card.y,card.width,h-Mathf.Clamp(h*.255f,78,103));
            var detail=new Rect(card.x,photo.yMax,card.width,card.yMax-photo.yMax);
            var hero=RosterHero(ModeOperators[art]);
            var portrait=hero==null?null:PortraitOf(hero);
            DeployFill(photo,Line);
            if(portrait!=null)GUI.DrawTexture(photo,portrait,ScaleMode.ScaleAndCrop);
            float shade=Mathf.Min(photo.height*.5f,107);
            Fade(new Rect(photo.x,photo.yMax-shade,photo.width,shade),Opacity(Ink,.93f),true);
            DeployFill(detail,hot?Color.white:current?new Color32(203,239,250,255):HallPaper);
            float x=detail.x+13;
            if(tag!=null)
                SkyText(new Rect(x,photo.yMax-35,photo.width-24,26),tag,14,Ivory,LeftText,shadow:true);
            if(current)
            {
                var mark=new Rect(photo.xMax-57,photo.y,57,23);
                SlopedFill(mark,6,HallCyan);
                DrawMark(SkySquare(new Vector2(mark.x+16,mark.center.y),13),Mark.Check,Ink);
                SkyText(new Rect(mark.x+25,mark.y,29,mark.height),"当前",11,Ink);
            }
            SkyText(new Rect(x,detail.y+detail.height*.09f,detail.width-33,detail.height*.42f),title,21,Ink,LeftText);
            TerminalArrow(new Vector2(detail.xMax-17,detail.y+detail.height*.32f),Ink,4);
            int size=Mathf.Min(12,Mathf.FloorToInt((detail.width-21)/note.Length));
            SkyText(new Rect(x,detail.y+detail.height*.51f,detail.width-19,detail.height*.34f),note,size,Paper,LeftText,false);
            if(hot || current)Glass(card,HallBlue,0,2);
            return hit;
        }

        void SelectArena(int id)
        {
            if(id==1)BeginRules();
            else pickSnapshot=new RuleSnapshot(options);
            options.scrim=null;
            options.map=id==2?"prts-duel149h":SelectedFiveMap;
            SelectMode(id==1?1:id==3?2:id==4?3:0);
            Navigate(id==1?HallPage.Rules:HallPage.Pick);
        }

        void DrawModeGallery(Rect area,Rect footer)
        {
            int current=CurrentArena();
            for(int i=0;i<ArenaTitles.Length;i++)
            {
                if(ModeCard(GalleryCard(area,i,4),i,ArenaTitles[i],ArenaNotes[i],ArenaTags[i],i==current))
                {
                    SelectArena(i);
                    return;
                }
            }
            var side=new Rect(footer.x,footer.y,212,footer.height);
            DrawTeamSwitch(side);
            if(PcSettingsSupported && !TouchInterface)
            {
                var hex=new Rect(side.xMax+12,footer.y,Mathf.Min(180,footer.xMax-side.xMax-355),footer.height);
                if(DeployButton(hex,"海克斯  5v5",selected:current==4)){SelectArena(4);return;}
            }
            else SkyText(new Rect(side.xMax+14,footer.y,footer.width-570,footer.height),"出战阵营",12,HallInk,LeftText);
            if(DeployButton(new Rect(footer.xMax-332,footer.y,150,footer.height),"固定阵容"))
            {
                BeginRules();
                if(!FixedLineup)SwitchLineup();
                Navigate(HallPage.Rules);
            }
            if(SkyCommand(new Rect(footer.xMax-174,footer.y,174,footer.height),"地图与规则",false))Navigate(HallPage.Rules);
        }

        void DrawPracticeGallery(Rect area,Rect footer)
        {
            for(int i=0;i<3;i++)
            {
                if(!ModeCard(GalleryCard(area,i,3),i+3,PracticeTitles[i],PracticeNotes[i],null))continue;
                if(i==0)SelectArena(3);
                else if(i==1)LaunchRulesPreview();
                else trialPrompt=true;
                return;
            }
            SkyText(new Rect(footer.x+6,footer.y,footer.width-214,footer.height),
                "出战干员    "+RosterHero(options.hero)?.name+"      /      "+SpellLabel(options.summons[0])+"   +   "+SpellLabel(options.summons[1]),14,Body,LeftText);
            if(SkyCommand(new Rect(footer.xMax-177,footer.y,177,footer.height),"操作教学",false))ShowControls();
        }
    }
}
