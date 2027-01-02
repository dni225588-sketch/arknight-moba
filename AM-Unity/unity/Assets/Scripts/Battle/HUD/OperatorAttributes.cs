using System;
using System.Globalization;
using UnityEngine;

namespace AshLan
{
    // Optional in older rooms. Missing values must not be shown as real zeroes.
    [Serializable]
    public struct OperatorAttributes
    {
        // JsonUtility can construct empty nested records even when the field is absent.
        public bool Available;
        public float Attack, Arts, Armor, Resistance, AttacksPerSecond, Haste, Crit, CritPower, Move;
        public float ArmorFlat, ArmorRatio, ArtsFlat, ArtsRatio, LifeSteal, Omni, HealPower;
        public float Tenacity, SlowResist, HealthRegen, ResourceRegen, GeneralBonus, GeneralReduction;
    }

    public partial class Unit { public OperatorAttributes Attributes; }

    // Ctrl is already a skill-up modifier. Only a complete standalone tap toggles the sheet.
    internal struct AttributeShortcut
    {
        bool armed;

        internal bool Read(bool down,bool held,bool released,bool chord)
        {
            if(down)armed=true;
            if(chord)armed=false;
            bool tap=armed && released && !held;
            if(!held)armed=false;
            return tap;
        }
    }

    public sealed partial class LanClient
    {
        bool attributesOpen;
        AttributeShortcut attributeShortcut;
        BattleExitPress attributePress;

        const float AttributeWidth=546, AttributeHeight=420;
        static readonly Color StatInk=new Color32(18,23,30,251);
        static readonly Color StatLabel=new Color32(191,203,213,255);
        static readonly Color StatCyan=new Color32(120,222,255,255);
        static readonly Color StatGold=new Color32(255,211,128,255);

        static Rect AttributeBounds(Rect safe)
        {
            float scale=Mathf.Clamp01(Mathf.Min((safe.width-16)/AttributeWidth,(safe.height-16)/AttributeHeight));
            return new Rect(Mathf.Round(safe.center.x-AttributeWidth*scale*.5f),
                Mathf.Round(safe.center.y-AttributeHeight*scale*.5f),AttributeWidth*scale,AttributeHeight*scale);
        }

        static Rect AttributeClose(Rect bounds)
        {
            float s=bounds.width/AttributeWidth;
            return new Rect(bounds.xMax-53*s,bounds.y+4*s,48*s,48*s);
        }

        bool ReadAttributesInput(bool escape)
        {
            if(escape || cancelMovement || mobileGate.Blocked || dockMenu || store || tactics || score ||
                MonitorOpen || hexPanel || emoteOpen || aiming!=null || FistHeld ||
                battlefield?.ChoosingMapPing==true || releaseKey!=KeyCode.None)
            {
                attributeShortcut=default;
                attributePress=default;
                return false;
            }
            if(!TouchInterface)
            {
                bool down=Input.GetKeyDown(KeyCode.LeftControl) || Input.GetKeyDown(KeyCode.RightControl);
                bool held=Input.GetKey(KeyCode.LeftControl) || Input.GetKey(KeyCode.RightControl);
                bool up=Input.GetKeyUp(KeyCode.LeftControl) || Input.GetKeyUp(KeyCode.RightControl);
                // anyKeyDown also covers mouse chords. Check skill keys explicitly for same-frame downs.
                bool chord=(down || held || up) && ((!down && Input.anyKeyDown) ||
                    Input.GetKeyDown(KeyCode.Q) || Input.GetKeyDown(KeyCode.W) || Input.GetKeyDown(KeyCode.E) ||
                    Input.GetKeyDown(KeyCode.R) || Input.GetKeyDown(KeyCode.Space) || Input.GetKeyDown(KeyCode.X) ||
                    Input.GetMouseButtonDown(0) || Input.GetMouseButtonDown(1) ||
                    Input.GetKey(KeyCode.LeftAlt) || Input.GetKey(KeyCode.RightAlt) ||
                    Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift));
                if(attributeShortcut.Read(down,held,up,chord))
                {
                    SwitchPanel(BattlePanel.Attributes);
                    return true;
                }
            }
            if(!attributesOpen)return false;
            // Poll touch phases directly. A thumb left on the stick must never dismiss the sheet.
            var area=DesktopBattleArea(out var cursor);
            var box=AttributeBounds(MobileSafe(area));
            if(Application.isMobilePlatform)
            {
                if(Input.touchCount!=1){attributePress=default;return false;}
                var f=Input.GetTouch(0);
                return AttributePointer(box,f.fingerId,f.phase,MobileBattleLayout.ToGui(f.position,Screen.height,InterfaceScale));
            }
            if(!Input.GetMouseButton(0) && !Input.GetMouseButtonUp(0))return false;
            var phase=Input.GetMouseButtonDown(0)?TouchPhase.Began:Input.GetMouseButtonUp(0)?TouchPhase.Ended:TouchPhase.Moved;
            return AttributePointer(box,0,phase,cursor);
        }

        bool AttributePointer(Rect box,int id,TouchPhase phase,Vector2 point)
        {
            if(attributePress.Read(id,phase,point,AttributeClose(box),default)!=BattleExitPress.Action.Stay)return false;
            SwitchPanel(BattlePanel.None);
            return true;
        }

        void DrawAttributesShortcut(Rect button)
        {
            if(Event.current.type!=EventType.Repaint)return;
            Glass(button,DockInk,8);
            Glass(button,DockMint,8,1);
            DrawMark(new Rect(button.center.x-10,button.y+3,21,21),Mark.Operators,DockMint);
            BattleLabel(new Rect(button.x,button.y+23,button.width,19),"属性",dockBadge,Ivory);
        }

        static string StatNumber(float n,string format="0.#") => n.ToString(format,CultureInfo.InvariantCulture);
        static string StatRange(float n) => StatNumber(n,"0.##")+" 单位";
        static string StatPercent(float n) => StatNumber(n*100)+"%";
        static string StatPair(float flat,float ratio) => StatNumber(flat)+"  /  "+StatPercent(ratio);

        void AttributeGauge(float x,string label,float value,float max,Color accent)
        {
            SkyText(new Rect(x,63,85,23),label,14,StatLabel,LeftText,false);
            string count=max>0?StatNumber(Mathf.Max(0,value),"0")+" / "+StatNumber(max,"0"):"无消耗";
            SkyText(new Rect(x+86,62,157,24),count,16,max>0?Ivory:StatLabel,RightText);
            DeployFill(new Rect(x,91,243,5),DockOver);
            if(max>0)DeployFill(new Rect(x,91,243*Mathf.Clamp01(value/max),5),accent);
        }

        void AttributeGroup(float x,string name,string code,Color color)
        {
            DeployFill(new Rect(x,110,3,15),color);
            SkyText(new Rect(x+10,105,133,24),name,14,Ivory,LeftText);
            SkyText(new Rect(x+135,106,108,23),code,11,color,RightText);
            DeployFill(new Rect(x,131,243,1),DockLine);
        }

        void AttributeRow(bool left,int row,string label,string value)
        {
            float x=left?20:283,y=133+row*23;
            if(row%2==0)DeployFill(new Rect(x,y,243,23),new Color32(146,184,212,13));
            SkyText(new Rect(x+8,y,119,23),label,14,StatLabel,LeftText,false);
            SkyText(new Rect(x+122,y,113,23),value,14,left?StatGold:StatCyan,RightText);
        }

        // Never format the sheet on the normal battle HUD. Cache for 100 ms while visible.
        readonly string[] statValues=new string[AttackLabels.Length+DefenseLabels.Length];
        float nextStatSample;
        void SampleAttributes(Unit me,in OperatorAttributes s)
        {
            if(Time.unscaledTime<nextStatSample)return;
            nextStatSample=Time.unscaledTime+.1f;
            statValues[0]=StatNumber(s.Attack);
            statValues[1]=StatNumber(s.Arts);
            statValues[2]=StatNumber(s.AttacksPerSecond,"0.00");
            statValues[3]=StatRange(me.range);
            statValues[4]=StatPercent(s.Crit);
            statValues[5]=StatPercent(s.CritPower);
            statValues[6]=StatPair(s.ArmorFlat,s.ArmorRatio);
            statValues[7]=StatPair(s.ArtsFlat,s.ArtsRatio);
            statValues[8]=StatPercent(s.LifeSteal);
            statValues[9]=StatPercent(s.Omni);
            statValues[10]=StatPercent(s.GeneralBonus);
            statValues[11]=StatNumber(s.Armor);
            statValues[12]=StatNumber(s.Resistance);
            statValues[13]=StatNumber(s.Move);
            statValues[14]=StatPercent(s.Haste/(100+s.Haste))+"  /  "+StatNumber(s.Haste);
            statValues[15]=StatNumber(s.HealthRegen);
            statValues[16]=me.ResourceLimit>0?StatNumber(s.ResourceRegen):"—";
            statValues[17]=StatNumber(me.TotalShield);
            statValues[18]=StatPercent(s.HealPower);
            statValues[19]=StatPercent(s.Tenacity);
            statValues[20]=StatPercent(s.SlowResist);
            statValues[21]=StatPercent(s.GeneralReduction);
        }

        static readonly string[] AttackLabels={
            "攻击力","源石技艺强度","攻击速度","普攻射程","暴击率","暴击伤害",
            "护甲穿透","法术穿透","普攻吸血","全能吸血","通用增伤"
        };
        static readonly string[] DefenseLabels={
            "护甲","法术抗性","移动速度","冷却缩减 / 急速","生命回复","法力回复",
            "当前护盾","治疗与护盾强度","韧性","减速抵抗","通用减伤"
        };

        void DrawAttributes(Rect area,Unit me,ContentEntry hero)
        {
            if(Event.current.type!=EventType.Repaint)return;
            var box=AttributeBounds(MobileSafe(area));
            if(box.width<=0)return;
            DeployFill(area,new Color32(3,7,12,118));
            DeployFill(new Rect(box.x+4,box.y+5,box.width,box.height),new Color32(0,0,0,80));
            var previous=GUI.matrix;
            float scale=box.width/AttributeWidth;
            GUI.matrix=previous*Matrix4x4.TRS(new Vector3(box.x,box.y),Quaternion.identity,new Vector3(scale,scale,1));
            try
            {
                var card=new Rect(0,0,AttributeWidth,AttributeHeight);
                DeployFill(card,StatInk);
                DeployFill(new Rect(0,0,AttributeWidth,55),new Color32(30,39,49,255));
                DeployFill(new Rect(0,0,4,55),StatCyan);
                DeployFill(new Rect(0,55,AttributeWidth,1),DockEdge);
                SkyText(new Rect(20,1,115,53),"干员属性",21,Ivory,LeftText);
                DeployFill(new Rect(127,17,1,22),Bevel);
                var icon=media?.VisibleIcon(hero?.art??hero?.id);
                if(icon!=null)GUI.DrawTexture(new Rect(144,10,36,36),icon,ScaleMode.ScaleAndCrop);
                UpdateBattleCaptions(me,hero);
                SkyText(new Rect(190,1,228,53),levelText,15,Chalk,LeftText);
                var close=AttributeClose(card);
                if(!TouchInterface)
                {
                    var key=new Rect(441,16,47,24);
                    Glass(key,DockLine,3);
                    SkyText(key,"CTRL",12,Chalk);
                }
                DrawMark(SkySquare(close.center,30),Mark.Close,SkyOver(close)?StatCyan:Ivory);
                if(me==null){SkyText(card,"等待干员数据",16,StatLabel);return;}
                AttributeGauge(20,"生命值",me.hp,me.maxHp,HealthFill);
                AttributeGauge(283,me.UsesBlood?"血液储量":"法力值",me.ResourceValue,me.ResourceLimit,me.ResourceTint(ManaFill));
                AttributeGroup(20,"进攻","OFFENSE",StatGold);
                AttributeGroup(283,"生存与机动","DEFENSE",StatCyan);
                DeployFill(new Rect(273,107,1,277),DockLine);
                bool available=me.Attributes.Available;
                if(available)SampleAttributes(me,in me.Attributes);
                for(int row=0;row<AttackLabels.Length;row++)
                {
                    AttributeRow(true,row,AttackLabels[row],!available?row==3?StatRange(me.range):"—":statValues[row]);
                    string label=row==5 && me.UsesBlood?"血液回复":DefenseLabels[row];
                    AttributeRow(false,row,label,!available?row==6?StatNumber(me.TotalShield):"—":statValues[row+AttackLabels.Length]);
                }
                DeployFill(new Rect(20,390,506,1),DockLine);
                SkyText(new Rect(20,391,506,27),!available?"当前对局未提供完整属性":
                    "穿透为固定值 / 百分比    ·    回复按每秒计算，不含泉水    ·    不计特定目标加成",12,StatLabel,LeftText,false);
            }
            finally { GUI.matrix=previous; }
        }
    }
}
