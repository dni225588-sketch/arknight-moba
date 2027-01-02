using UnityEngine;

namespace AshLan
{
    public sealed partial class LanClient
    {
        static readonly string[] HallConnections={"公网房间","局域网","网页互通"};
        int customMapIndex,hallRoomMode;
        bool customDraft;

        static Rect RoomChoice(float y,int i,int count)
        {
            float w=497f/count;
            return new Rect(374+i*w,y,w-8,52);
        }

        void RoomLabel(float y,string label)
        {
            SkyText(new Rect(45,y,310,52),label,21,HallInk,LeftText);
            DeployFill(new Rect(45,y+66,818,1),HallLine);
        }

        void OpenRoomSettings(bool join)
        {
            int tab=internetSetup?0:lanSetup?1:2;
            if(join && JoinHint() is string error){notice=error;return;}
            CloseHallDialog();
            SetConnectionTab(tab);
            if(!join)
            {
                options.map=hallRoomMode==2?"prts-duel149h":SelectedFiveMap;
                options.scrim=null;
                SelectMode(hallRoomMode==1?1:0);
            }
            Navigate(HallPage.Squad);
            if(join)ConnectRoom(false);
        }

        void DrawHallNetwork()
        {
            int tab=internetSetup?0:lanSetup?1:2;
            RoomLabel(116,"连接方式");
            for(int i=0;i<3;i++)
                if(HallChip(RoomChoice(116,i,3),HallConnections[i],i==tab) && i!=tab)
                {SetConnectionTab(i);return;}
            RoomLabel(199,"建房模式");
            for(int i=0;i<3;i++)
                if(HallChip(RoomChoice(199,i,3),i==0?"自由选人":i==1?"禁选 BP":"单挑 1v1",i==hallRoomMode))
                    hallRoomMode=i;

            if(webSetup)
            {
                SkyText(new Rect(45,282,180,55),"服务器地址",19,HallInk,LeftText);
                server=PastedField(new Rect(226,282,637,55),server,"room-server","IP 或域名与端口");
            }
            else
            {
                string info=internetSetup?"粘贴房号、IP 或网页邀请，自动识别连接方式。":"请与房主连接同一局域网，填写房主分享的地址。";
                SkyText(new Rect(45,282,818,55),info,19,HallGray,LeftText,false);
            }
            string field=internetSetup?"internet-code":webSetup?"room-code":"room-host";
            bool submit=GUI.GetNameOfFocusedControl()==field && Event.current.type==EventType.KeyDown &&
                (Event.current.keyCode==KeyCode.Return || Event.current.keyCode==KeyCode.KeypadEnter);
            if(submit)Event.current.Use();
            var entry=new Rect(45,355,621,62);
            if(internetSetup)invite=PastedField(entry,invite,field,"输入 8 或 14 位房间号");
            else if(webSetup)code=PastedField(entry,code,field,"输入 6 位房间号");
            else lanAddress=PastedField(entry,lanAddress,field,"房主 IP 或 IP:端口");
            var hint=JoinHint();
            if(HallButton(new Rect(678,355,185,62),"加入房间",hint==null?HallBlue:HallLine,hint==null?Color.white:HallGray) || submit)
            {OpenRoomSettings(true);return;}
            string current=internetSetup?invite:webSetup?code:lanAddress;
            var infoText=string.IsNullOrEmpty(current)?"前往建房后可调整地图、阵营与出战配置。":
                hint??(webSetup?"请核对服务器地址和房号。":internetSetup?"请核对房间号。":"请核对房主地址。");
            SkyText(new Rect(45,437,818,48),infoText,18,HallGray,LeftText,false);
            if(HallButton(new Rect(45,522,401,62),"返回",HallBlue,Color.white))CloseHallDialog();
            if(HallButton(new Rect(462,522,401,62),"前往建房",HallOrange,Color.white))OpenRoomSettings(false);
        }

        void DrawHallCustom()
        {
            var maps=frontCatalog.maps;
            var map=maps[customMapIndex];
            int count=map.teamSize;
            DeployFill(new Rect(45,116,818,100),HallInk);
            SkyText(new Rect(411,116,86,100),"VS",26,Color.white);
            for(int side=0;side<2;side++)
            {
                float start=(side==0?237:671)-count*34;
                for(int j=0;j<count;j++)
                {
                    var slot=new Rect(start+68*j,135,62,62);
                    bool local=j==0 && side==(options.team=="A"?0:1);
                    var hero=local?RosterHero(options.hero):null;
                    if(hero!=null)GUI.DrawTexture(slot,PortraitOf(hero),ScaleMode.ScaleAndCrop);
                    else {DeployFill(slot,new Color32(49,72,94,255));SkyText(slot,"AI",17,Body);}
                    DeployFill(new Rect(slot.x,slot.yMax-3,slot.width,3),side==0?HallCyan:HallOrange);
                }
            }
            RoomLabel(237,"对战人数");
            for(int i=0;i<2;i++)
            {
                int size=i==0?1:5;
                bool available=System.Array.Exists(maps,m=>m.teamSize==size);
                if(!available)
                {
                    SkyText(RoomChoice(237,i,2),size+"v"+size+" 未开放",16,HallGray);
                    continue;
                }
                if(HallChip(RoomChoice(237,i,2),size+"v"+size,count==size) && size!=count)
                {customMapIndex=System.Array.FindIndex(maps,m=>m.teamSize==size);return;}
            }
            RoomLabel(318,"选择战场");
            int choices=0;
            foreach(var option in maps)if(option.teamSize==count)choices++;
            if(choices>2)
            {
                int direction=0;
                if(HallChip(new Rect(374,318,83,52),"上一张"))direction=-1;
                if(HallChip(new Rect(780,318,83,52),"下一张"))direction=1;
                if(direction!=0)
                {
                    do { customMapIndex=(customMapIndex+direction+maps.Length)%maps.Length; }
                    while(maps[customMapIndex].teamSize!=count);
                }
                SkyText(new Rect(467,318,303,52),MapLabel(maps[customMapIndex].id),19,HallInk);
            }
            else
            {
                int index=0;
                for(int i=0;i<maps.Length;i++)
                {
                    if(maps[i].teamSize!=count)continue;
                    if(HallChip(RoomChoice(318,index++,choices),MapLabel(maps[i].id),customMapIndex==i))customMapIndex=i;
                }
            }
            RoomLabel(399,"选人规则");
            if(HallChip(RoomChoice(399,0,2),"自由选人",!customDraft))customDraft=false;
            if(HallChip(RoomChoice(399,1,2),"禁选 BP",customDraft))customDraft=true;
            SkyText(new Rect(45,469,818,46),"本地对战由 AI 补齐空位。联机时可在下一步选择连接方式。",18,HallGray,LeftText,false);
            bool localGame=HallButton(new Rect(45,522,401,62),"本地对战",HallBlue,Color.white);
            if(HallButton(new Rect(462,522,401,62),"联机建房",HallOrange,Color.white) || localGame)
            {
                if(localGame)BeginRules();
                options.map=maps[customMapIndex].id;
                options.scrim=null;
                SelectMode(customDraft?1:0);
                Navigate(localGame?HallPage.Rules:HallPage.Squad);
            }
        }
    }
}
