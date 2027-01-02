using System.Collections.Generic;
using Newtonsoft.Json.Linq;
using UnityEngine;

namespace AshLan
{
    public sealed partial class LanClient
    {
        // IDs match tools/art/status-atlas.cjs. A resolved source takes priority over
        // its status mark. Historic events without an item ID retain an effect-specific mark.
        const float StatusCell=1f/8, StatusInset=2f/1024;
        static readonly Dictionary<string,(int icon,string name,string detail)> BuffInfo =
            new Dictionary<string,(int,string,string)>
        {
            {"red",(0,"红 Buff","普攻附加 18 点伤害，并使目标减速 1.5 秒。")},
            {"blue",(1,"蓝 Buff","法力回复翻倍，技能冷却恢复速度提高 20%。")},
            {"fountainSpeed159g",(2,"泉水疾行","移动速度提高 {v}%。离开泉水后短暂保留。")},
            {"haste",(3,"疾行","移动速度提高 40%。")},
            {"shield",(4,"护盾","当前护盾还可吸收 {v} 点伤害。")},
            {"guard",(5,"坚守","受到的伤害降低 30%。")},
            {"sprint23",(6,"冲刺","移动速度提高 {v}%。")},
            {"coop23",(7,"协同作战","攻击速度提高 {v}%。")},
            {"double23",(8,"连击","下一次普攻打出两段攻击，造成额外伤害。")},
            {"reconstruct23",(9,"重构","在光环范围内，攻击力提高 5%。")},
            {"tenacity23",(10,"抵抗","受到的控制效果持续时间缩短 20%。")},
            {"diffusion23",(11,"扩散","技能急速提高 15 点。")},
            {"mlynarEmp38",(12,"强化普通攻击","下次普通攻击命中非建筑目标时，额外造成真实伤害并回复生命值。")},
            {"m3Regen41",(13,"再生","每秒为自身和附近友方英雄回复生命值。")},
            {"bagpipeArmor149y",(14,"防御强化","护甲提高 {v} 点。")},
            {"harukaSpeed149y",(15,"轻盈步伐","移动速度提高 {v}%。")},
            {"ishar",(16,"深海猎人的祝福","普攻附加 20 点真实伤害，击杀单位时回复 3% 最大生命值。")},
            {"sui",(17,"天有四时","最大生命值提高 15%，攻击速度提高 25%。")},
            {"sami",(18,"安玛的爱","每秒回复 1.5% 最大生命值，免疫减速和眩晕。")},
            {"item_sweep",(19,"扫描","侦测周围 15 单位内的隐藏目标。")},
            {"boss23",(20,"首领祝福","攻击力提高 8%，护甲和魔抗各提高 12 点。")},
            {"bossIshar",(21,"深海猎人的祝福","攻击力、法术强度、最大生命值、护甲和魔抗提高 10%。")},
            {"bossSui",(22,"天有四时","技能冷却时间缩短 15%。")},
            {"bossSami",(23,"安玛的爱","造成的伤害提高 15%，受到的伤害降低 20%。")},
            {"fire",(24,"火龙祝福","每层提高 5% 攻击力和法术强度。")},
            {"electric",(25,"电龙祝福","每层提高 5% 攻击速度，缩短 5% 技能冷却时间。")},
            {"earth",(26,"土龙祝福","每层提高 5% 护甲和魔抗。")},
            {"ice",(27,"冰龙祝福","每层提高 10% 移动速度。")},
            {"water",(28,"水龙祝福","每层每 5 秒回复 2% 最大生命值。")},
            {"stasis",(29,"凝滞","免疫伤害，期间无法移动或行动。")},
            {"item_shield",(30,"装备护盾","剩余护盾可吸收 {v} 点伤害。")},
            {"item_magicShield",(31,"法术护盾","剩余护盾可吸收 {v} 点法术伤害。")},
            {"item_potion",(32,"生命药水","每秒回复 {v} 点生命值。")},
            {"item_ironElixir",(33,"钢铁合剂","韧性提高 25%。")},
            {"item_artsElixir",(34,"法术合剂","法术强度提高 50 点，每秒额外回复 3 点法力。")},
            {"item_wrathElixir",(35,"愤怒合剂","攻击力提高 30 点，生命偷取提高 12%。")},
            {"item_move",(36,"加速","移动速度提高 {v}%。")},
            {"item_flatMove",(37,"轻盈","移动速度提高 {v} 点。")},
            {"item_force",(38,"自然之力","叠满 8 层时获得 70 点魔抗和 8% 移动速度。")},
            {"item_guinsoo",(39,"狂怒","每层提高 8% 攻击速度，最多叠加 4 层。")},
            {"item_ardent",(40,"炽热","攻击速度提高 25%，普攻附加 20 点魔法伤害。")},
            {"item_pipesAura",(41,"攻速光环","攻击速度提高 {v}%。")},
            {"item_hexplate",(42,"超载","攻击速度提高 30%，移动速度提高 15%。")},
            {"item_yuntal",(43,"疾射","攻击速度提高 30%。")},
            {"item_fiend",(44,"狂袭","攻击速度提高 50%，普攻消耗层数。")},
            {"item_hunger",(45,"渴血","全能吸血提高 15%。")},
            {"item_maw",(46,"救主","全能吸血提高 10%。")},
            {"item_terminus",(47,"明暗交替","交替获得双抗和双穿，最多叠加 6 层。")},
            {"item_protoplasm",(48,"复苏","每秒回复 {v} 点生命值，并获得 10% 移速和 25% 韧性。")},
            {"item_optics",(49,"远见","普通攻击射程增加 3.4 单位。")},
            {"item_actualize",(50,"法力涌动","技能消耗翻倍，增强技能伤害和护盾，加快前两个技能的冷却恢复。")},
            {"item_celestial",(51,"星界庇护","受到的伤害降低 25%。")},
            {"item_dream",(52,"梦境","抵挡下一次伤害的一部分，并强化下一次普攻。")},
            {"item_shojin",(53,"聚焦","每层提高 3% 技能伤害，最多叠加 4 层。")},
            {"item_zeke",(54,"冰霜风暴","持续对周围敌人造成魔法伤害并使其减速 30%。")},
            {"item_titanic",(55,"巨型冲击","下一次普攻附加自身最大生命值 6% 的伤害。")},
            {"item_hurtRegen",(56,"受击回复","每秒额外回复 {v} 点生命值。")},
            {"item_hubris",(57,"盛名","攻击力提高 {v} 点。")},
            {"item_water",(58,"流水","法术强度提高 40 点，技能急速提高 15 点。")}
        };

        const int BuffColumns=18, BuffStep=37, BuffRow=46;
        Texture2D buffAtlas;
        GUIStyle buffTime,buffBody,buffRemaining;
        static readonly string[] BuffTimes=MakeBuffTimes();

        static string[] MakeBuffTimes()
        {
            var labels=new string[301];
            labels[0]="常驻";
            for(int i=1;i<labels.Length;i++)labels[i]=i<60?i+"s":$"{i/60}:{i%60:00}";
            return labels;
        }

        Rect BuffBounds(Rect dock,Unit me,bool hideAmmo=false)
        {
            int n=me?.alive==true?me.statusBuffs?.Length??0:0;
            if(n==0)return default;
            int columns=BuffColumns;
            float left=dock.x+6,bottom=dock.y-(hideAmmo?0:AmmoBounds(dock,me).height);
            float h=BuffRow*((n+columns-1)/columns);
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            // Leave the practice meter readable even when a large set of effects wraps.
            var meter=battlefield!=null?battlefield.FrameReadout:default;
            if(meter.width>0 && meter.xMax>left && meter.yMax>bottom-h && meter.y<bottom)
            {
                left=Mathf.Max(left,meter.xMax+6);
                columns=Mathf.Clamp(Mathf.FloorToInt((dock.xMax-left)/BuffStep),1,BuffColumns);
                h=BuffRow*((n+columns-1)/columns);
            }
#endif
            return new Rect(left,bottom-h,Mathf.Min(n,columns)*BuffStep-3,h-3);
        }

        static Rect BuffTile(Rect bounds,int i)
        {
            int columns=Mathf.Max(1,Mathf.RoundToInt((bounds.width+3)/BuffStep));
            return new Rect(bounds.x+i%columns*BuffStep,bounds.yMax-(BuffRow-3)-i/columns*BuffRow,BuffStep-3,BuffRow-3);
        }

        // Use the shop's cache even for a consumed potion or an aura granted by a teammate.
        // An external skill must never change the local caster’s icon owner.
        readonly Dictionary<string,string[]> buffSkillPaths=new Dictionary<string,string[]>();
        Texture2D StatusArtwork(StatusBuff b,ContentEntry hero)
        {
            if(!string.IsNullOrEmpty(b.item))return media.VisibleIcon(b.item);
            if(!string.IsNullOrEmpty(b.spell))
            {
                int id=System.Array.IndexOf(summonerIds,b.spell);
                if(id>=0)return supportIcons[id]??(supportIcons[id]=media.VisibleTexture("FrontEnd/"+b.spell));
            }
            if(b.key=="skill")return OperatorSkillIcon(hero,b.slot);
            if(string.IsNullOrEmpty(b.sourceHero) || b.slot<0 || b.slot>3)return null;
            if(b.sourceHero==hero?.id)return OperatorSkillIcon(hero,b.slot);
            if(!buffSkillPaths.TryGetValue(b.sourceHero,out var paths))
                buffSkillPaths[b.sourceHero]=paths=new string[4];
            var name=paths[b.slot]??(paths[b.slot]="SkillIcons/"+b.sourceHero+"_"+b.slot);
            return media.VisibleTexture(name);
        }

        static Color BuffAccent(string key) => key=="red" ? BattleRed :
            key=="blue" ? new Color32(108,202,255,255) : DockMint;

        static Color StatusColor(StatusBuff b)
        {
            if(!string.IsNullOrEmpty(b.item))return BattleGold;
            if(b.key=="skill" || !string.IsNullOrEmpty(b.sourceHero))return new Color32(79,207,255,255);
            return BuffAccent(b.key);
        }

        bool DrawBuffStrip(Rect bounds,Unit me,ContentEntry hero,bool recalling)
        {
            if(bounds.width==0)return false;
            if(buffTime==null)
            {
                buffAtlas=Resources.Load<Texture2D>("FrontEnd/BuffAtlas");
                buffTime=TerminalText(11,Color.white,true,TextAnchor.MiddleCenter);
                buffRemaining=TerminalText(10,Color.white,false,TextAnchor.MiddleRight);
                buffBody=TerminalText(11,Color.white);
                buffBody.wordWrap=true;
            }
            Vector2 pointer=Event.current.mousePosition;
#if UNITY_STANDALONE_WIN
            if(smokeBuffPointer.HasValue)pointer=smokeBuffPointer.Value;
#endif
            int hovered=-1;
            for(int i=0;i<me.statusBuffs.Length;i++)
            {
                var b=me.statusBuffs[i];
                var tile=BuffTile(bounds,i);
                bool hover=tile.Contains(pointer);
                if(hover)hovered=i;
                if(Event.current.type!=EventType.Repaint)continue;
                var accent=StatusColor(b);
                bool expiring=b.t>0 && b.t<=Mathf.Min(3,b.duration>0?b.duration*.3f:3);
                var color=expiring?(Color)new Color32(255,136,75,255):accent;
                Glass(tile,new Color32(7,15,23,242),1);
                var icon=new Rect(tile.x+3,tile.y+1,28,28);
                var art=StatusArtwork(b,hero);
                if(art!=null)GUI.DrawTexture(icon,art,ScaleMode.ScaleToFit);
                else if(buffAtlas!=null)
                {
                    int index=BuffInfo.TryGetValue(b.key,out var info)?info.icon:
                        b.key=="skill"?60:!string.IsNullOrEmpty(b.item)?61:59;
                    const float span=StatusCell-2*StatusInset;
                    GUI.DrawTextureWithTexCoords(icon,buffAtlas,new Rect(
                        (index%8)*StatusCell+StatusInset,(7-index/8)*StatusCell+StatusInset,span,span));
                }
                // Thin brackets leave the silhouette visible. The line follows simulation
                // time, including replay pause, and never fabricates a duration for a stack.
                Glass(new Rect(tile.x,tile.y,2,12),accent,0);
                Glass(new Rect(tile.x,tile.y,9,1),accent,0);
                float fill=b.t>0 && b.duration>0?Mathf.Clamp01(b.t/b.duration):1f;
                Glass(new Rect(tile.x+1,tile.y+29,tile.width-2,2),DockLine,0);
                Glass(new Rect(tile.x+1,tile.y+29,(tile.width-2)*fill,2),color,0);
                if(b.stacks>0 && b.t>0)
                {
                    var count=new Rect(tile.xMax-(b.stacks<10?14:20),tile.y+14,b.stacks<10?13:19,15);
                    Glass(count,new Color32(0,6,10,232),1);
                    BattleLabel(count,b.stacks.ToString(),buffTime,BattleGold);
                }
                int seconds=Mathf.Max(0,Mathf.CeilToInt(b.t));
                string clock=b.key=="fountainSpeed159g" && activeMap?.id==MapData.TideId?"赶路":
                    seconds==0 && b.stacks>0?b.stacks+" 层":
                    seconds<BuffTimes.Length?BuffTimes[seconds]:$"{seconds/60}:{seconds%60:00}";
                BattleLabel(new Rect(tile.x,tile.y+30,tile.width,13),clock,buffTime,expiring?color:Color.white);
                if(hover)Glass(tile,Color.white,1,1);
            }
            if(hovered>=0)DrawBuffTooltip(bounds,BuffTile(bounds,hovered),me.statusBuffs[hovered],hero,recalling);
            return hovered>=0;
        }

        // In game (including replays), trust the frame. Before deployment use
        // the selected mode so a room and a local match show the same kit.
        bool OperatorRulesP0 => localView!=null?localView.balanceP0:
            playingReplay==null && !options.training && !options.trial && !options.dukeTrial && !options.hexMode &&
            (options.map==MapData.TideId || options.map==MapData.SanctuaryId && options.grandSanctuary);

        // A web-hosted room and a legacy recording keep their own base catalogue.
        bool UsesUnityText => playingReplay == null && (nativeRoom != null ||
            (room == null && !connected && !webSetup && string.IsNullOrEmpty(token)));

        string SkillDescription123(ContentEntry hero, int slot)
        {
            string fallback = hero.skillDescriptions[slot];
            return hero.Descriptions?.Skill(slot, fallback, OperatorRulesP0, UsesUnityText) ?? fallback;
        }

        void DrawBuffTooltip(Rect bounds,Rect tile,StatusBuff buff,ContentEntry hero,bool recalling)
        {
            string title,body;
            if(buff.key=="skill")
            {
                int i=buff.slot;
                if(hero==null || i<0 || i>=SkillLibrary.MaxSkills)return;
                title=ProfileSkillName(i<(hero.skills?.Length??0)?hero.skills[i]:null,i);
                body=i<(hero.skillDescriptions?.Length??0)?SkillDescription123(hero,i):null;
                if(string.IsNullOrWhiteSpace(body))body="来源  "+hero.name+" · "+title;
                else body=ContentEntry.Currency(body);
            }
            else if(BuffInfo.TryGetValue(buff.key,out var info))
            {
                title=info.name;
                body=info.detail.Replace("{v}",buff.value.ToString("0.##"));
                var rules = hero?.Descriptions?.Rules;
                if (buff.key == "mlynarEmp38" && rules?["skills"]?[1] is JObject skill &&
                    (float?)skill["bonusTrueDamageRatio"] is float ratio && (float?)skill["healAdRatio"] is float heal)
                    body = $"下次普通攻击命中非建筑目标时，额外造成{ratio * 100:0.##}%攻击力的真实伤害，回复{heal * 100:0.##}%攻击力的生命值（回复不计大招增幅）。";
                if (buff.key == "bagpipeArmor149y" &&
                    (float?)rules?["mechanics149y"]?["r"]?["ammoRegenMultiplier"] is float multiplier)
                    body += $"装填速度提高至{multiplier:0.##}倍。";
                if(OperatorRulesP0 && buff.key=="bossSami")body="施加的常规控制时间增加 15%，受到的常规控制时间缩短 20%。";
                if(OperatorRulesP0 && buff.key=="tenacity23")body="受到的常规控制时间缩短 20%，不影响击飞、强制位移或施法自锁。";
            }
            else return;
            if(!string.IsNullOrEmpty(buff.item))
            {
                string label=shopCatalog.Find(buff.item)?.entry.name;
                if(!string.IsNullOrEmpty(label))body="来源  "+label+"\n"+body;
            }
            else if(!string.IsNullOrEmpty(buff.spell))
            {
                int id=System.Array.IndexOf(summonerIds,buff.spell);
                if(id>=0)body="来源  "+SupportNames[id]+"\n"+body;
            }
            else if(!string.IsNullOrEmpty(buff.sourceHero) && buff.key!="skill")
            {
                var origin=BattleHero(buff.sourceHero);
                if(origin!=null && buff.slot>=0 && buff.slot<(origin.skills?.Length??0))
                    body="来源  "+origin.name+" · "+ProfileSkillName(origin.skills[buff.slot],buff.slot)+"\n"+body;
            }
            if(buff.stacks>0)title+="  ×"+buff.stacks;
            bool transferable=buff.key=="red"||buff.key=="blue";
            string remaining=buff.t>0?$"剩余 {Mathf.Ceil(buff.t*10)/10:0.0} 秒":"常驻";
            if(buff.key=="fountainSpeed159g" && activeMap?.id==MapData.TideId)
            {
                body="当前移速加成 "+buff.value.ToString("0.#")+"%，高移速时收益递减。离开泉水后加成在 4 秒内降低，进入野区、接战或抵达前线时结束。";
                remaining="沿兵线生效";
            }
            float width=body.Length>168?360:body.Length>80?322:265;
            dockTip.text=body;
            float h=Mathf.Ceil(buffBody.CalcHeight(dockTip,width-22));
            float right=Mathf.Min(Screen.width/InterfaceScale-6,bounds.x+DockWidth-12);
            float visible = Mathf.Clamp(bounds.y-44-(recalling?36:0)-(transferable?19:0), 1, h);
            if (visible < h) title += "   ·   滚轮查看";
            var panel=new Rect(Mathf.Min(tile.x,right-width),0,width,visible+36+(transferable?19:0));
            panel.y=bounds.y-panel.height-4-(recalling?36:0);
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            // Reuse the space reserved for the FPS, reinforcement and practice widgets.
            var reserved=battlefield!=null?battlefield.FrameReadout:default;
            if(reserved.width>0 && panel.Overlaps(reserved))
                panel.x=Mathf.Min(reserved.xMax+6,right-width);
#endif
            var accent=StatusColor(buff);
            Glass(panel,BattlePaper,5);
            Glass(panel,accent,5,1);
            float x=panel.x+11,y=panel.y+4;
            BattleLabel(new Rect(x,y,width-102,18),title,dockName,accent);
            BattleLabel(new Rect(panel.xMax-99,y,88,18),remaining,buffRemaining,BattleWhite);
            Glass(new Rect(x,y+20,width-22,1),DockLine,0);
            DrawDescriptionBody(new Rect(x,y+25,width-22,visible),h,body,buffBody);
            if(transferable)BattleLabel(new Rect(x,y+27+visible,width-22,15),"击杀携带者可继承此增益，刷新至 90 秒。",buffBody,BattleGold);
        }
    }
}
