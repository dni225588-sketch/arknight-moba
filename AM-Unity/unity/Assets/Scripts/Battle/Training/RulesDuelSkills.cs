using System;
using AshRules;
using UnityEngine;

namespace AshLan
{
    public sealed partial class LanClient
    {
        readonly AimShape[] duelShapes = new AimShape[3];
        readonly AimShape duelAutoRange = new AimShape { shape = "selfCircle" };
        readonly string[] duelSkillNames = new string[3];
        ContentEntry duelHero;
        int duelSkillSlot, duelSwordMax;
        float duelBaseRange;

        DuelSkillSnapshot DuelSkills => rulesDuel?.State?.Private?.Skills;

        void PrepareDuelSkills()
        {
            bool blue = rulesDuel.Team == "A";
            string id = blue ? "chen" : "eyja";
            duelHero = Array.Find(frontCatalog.heroes, h => h.id == id);
            var hero = frontRules.GetHero(id);
            duelBaseRange = (float)hero["range"];
            media.QueueDockIcons(new System.Collections.Generic.List<ResourceRequest>(), id,
                blue ? duelBlueSpells : duelRedSpells);
            if (!blue)
            {
                duelSkillNames[0] = "随行星术师";
                duelSkillNames[1] = "部署星术师";
                duelSkillNames[2] = "火山";
                duelShapes[0] = duelShapes[2] = null;
                duelShapes[1] = NetworkProjection.Aim(hero["skills"][1]);
                return;
            }
            var rules = hero["mechanics152"];
            duelSwordMax = (int)rules["passive"]["max"];
            for (int i = 0; i < 3; i++)
            {
                var spec = rules["qer"[i].ToString()];
                duelSkillNames[i] = (string)hero["skills"][i]["name"];
                duelShapes[i] = new AimShape {
                    shape = i == 0 ? "cone" : "rectangle", range = (float)spec["range"],
                    angle = (float?)spec["angle"] ?? 0, radius = ((float?)spec["width"] ?? 0) * .5f
                };
            }
        }

        string DuelCombatHint(DuelUnit me)
        {
            var skills = DuelSkills;
            if (me.Cast != null)
                return $"{duelSkillNames[me.Cast.Slot]}  {me.CastRemaining:0.0}s" +
                    (me.Cast.Invulnerable ? $"   无敌 · 已斩 {me.Cast.Strikes} 次" : "");
            if (me.Eyja != null && (me.Eyja.RRemaining > 0 || me.Eyja.QRemaining > 0))
                return $"自动索敌 {me.Eyja.AutoRange:0.##} 单位   指定普攻 {me.Eyja.Range:0.##} 单位" +
                    (me.Eyja.RRemaining > 0 ? "   溅射 6.3 单位" : "");
            if (skills != null && skills.Points > 0)
                return $"技能点 {skills.Points}   " + (TouchInterface ? "点 + 学习或升级" : "点 + 或 Ctrl + 技能键升级");
            var gear = rulesDuel.Loadout;
            if (gear?.Shield > 0) return $"屏障 {gear.Shield:0} · {gear.ShieldTime:0.0}s";
            if (gear?.SlowTime > 0) return $"减速 {gear.SlowTime:0.0}s";
            if (gear?.GhostTime > 0) return $"疾跑 {gear.GhostTime:0.0}s";
            return TouchInterface ? "摇杆移动 · 点图看视野 · 点敌普攻" : "右键移动 · 左右键点敌普攻";
        }

        void DrawDuelSkills(Rect rect)
        {
            PrepareDock();
            var skills = DuelSkills;
            var gear = rulesDuel.Loadout;
            var me = rulesDuel.Self;
            bool tight = rect.width < 506;
            float width = (rect.width - 20) / 7;
            Rect Cell(int i) => new Rect(rect.x + 4 + (width + 2) * i, rect.y + 4, width, 56);
            Glass(rect, BattlePaper);
            Glass(rect, DockEdge, 4, 1);
            var shop = Cell(0);
            if (GUI.Button(shop, GUIContent.none, GUIStyle.none)) { ToggleDuelStore(); return; }
            Glass(shop, shop.Contains(Event.current.mousePosition) ? DockOver : DockTile);
            BattleLabel(new Rect(shop.x, shop.y + 3, width, 15), TouchInterface ? "商店" : "商店 B", dockBadge, BattleWhite);
            BattleLabel(new Rect(shop.x, shop.y + 18, width, 19), gear.Gold.ToString(), dockTime, BattleGold);
            BattleLabel(new Rect(shop.x, shop.y + 37, width, 16), rulesDuel.State.Private.CanShop ?
                "可交易" : $"装备 {gear.Items.Length}/6", dockHint, rulesDuel.State.Private.CanShop ? DockMint : BattleDim);

            var stacks = Cell(1);
            bool passive = skills.CanLearn[3];
            if (GUI.Button(stacks, GUIContent.none, GUIStyle.none) && passive) DuelSkill(false, 3);
            Glass(stacks, passive ? DockOver : DockTile);
            if (me.Eyja != null)
            {
                bool volcano = me.Eyja.RRemaining > 0;
                double remaining = volcano ? me.Eyja.RRemaining : me.Eyja.QRemaining;
                string title = remaining <= 0 ? "火山学者" : (volcano ? "火山" : "强化") + $" {remaining:0.0}s";
                BattleLabel(new Rect(stacks.x, stacks.y + 2, width, 19), title, dockValue,
                    volcano ? BattleGold : BattleWhite);
                var bar = new Rect(stacks.x + 4, stacks.y + 22, width - 8, 7);
                DeployFill(bar, DockLine);
                bar.width *= Mathf.Clamp01((float)(remaining / (volcano ? 10 : 7)));
                if (bar.width > 0) DeployFill(bar, volcano ? BattleGold : DockMint);
            }
            else
            {
                BattleLabel(new Rect(stacks.x, stacks.y + 2, width, 19), $"剑意 {me.SwordStacks}/{duelSwordMax}",
                    dockValue, me.SwordStacks >= duelSwordMax ? BattleGold : BattleWhite);
                float step = (width - 8) / duelSwordMax;
                for (int i = 0; i < duelSwordMax; i++)
                    DeployFill(new Rect(stacks.x + 4 + i * step, stacks.y + 22, Mathf.Max(1, step - .8f), 7),
                        i >= me.SwordStacks ? DockLine : me.SwordStacks >= duelSwordMax ? BattleGold : DockMint);
            }
            BattleLabel(new Rect(stacks.x, stacks.y + 31, width, 23),
                $"被动 {skills.PassiveRank}" + (passive ? "  +" : ""), dockBadge, passive ? BattleGold : BattleDim);

            for (int i = 0; i < 5; i++)
            {
                Rect tile = Cell(i + 2);
                bool support = i >= 3;
                int index = support ? i - 3 : i;
                bool learn = !support && skills.CanLearn[index];
                bool active = support ? duelAimedSlot == index : previewAim && duelSkillSlot == index;
                double cooldown = support ? gear.SummonCooldowns[index] : skills.Cooldowns[index];
                bool usable = support ? me.Alive && cooldown <= 0 : skills.CanCast[index];
                var plus = new Rect(tile.xMax - 23, tile.y, 23, 25);
                if (learn && GUI.Button(plus, GUIContent.none, GUIStyle.none)) DuelSkill(false, index, true);
                if (GUI.Button(tile, GUIContent.none, GUIStyle.none) && !(learn && plus.Contains(Event.current.mousePosition)))
                {
                    if (support) DuelSummon(index);
                    else DuelSkill(false, index);
                }
                if (Event.current.type != EventType.Repaint) continue;
                bool hover = tile.Contains(Event.current.mousePosition);
                Glass(tile, active || hover ? DockOver : DockTile);
                if (active) Glass(tile, BattleGold, 4, 1);
                var icon = support ? media.VisibleTexture("FrontEnd/" + gear.Summons[index]) : OperatorSkillIcon(duelHero, index);
                var art = new Rect(tile.center.x - 16, tile.y + 3, 32, 32);
                if (!TouchInterface && !duelStore && art.Contains(Event.current.mousePosition) &&
                    !(learn && plus.Contains(Event.current.mousePosition)))
                    DrawSkillDescription(duelHero,index,support ? gear.Summons[index] : null,
                        new Rect(rect.x,0,rect.width,rect.y),rect.y-8);
                Glass(art, DockInk, 2);
                if (icon != null) GUI.DrawTexture(art, icon, ScaleMode.ScaleToFit);
                if (!usable) Glass(art, new Color32(6, 18, 28, 144), 2);
                if (cooldown > 0)
                    BattleLabel(art, Math.Ceiling(cooldown).ToString("0"), dockTime, BattleWhite);
                var key = new Rect(tile.x + 1, tile.y + 1, 16, 17);
                Glass(key, active ? BattleGold : DockInk, 2);
                string label = support ? (index + 1).ToString() : SkillKeys[index].ToString();
                BattleLabel(key, label, dockBadge, active ? BattlePaper : BattleWhite);
                if (learn)
                {
                    Glass(plus, plus.Contains(Event.current.mousePosition) ? BattleWhite : DockMint);
                    BattleLabel(plus, "+", dockTime, BattlePaper);
                }
                string text;
                if (support) text = SpellName(gear.Summons[index]);
                else if (skills.Ranks[index] == 0) text = learn ? "学习" : index == 2 && me.Level < 6 ? "6 级解锁" : "未学习";
                else if (me.Mp < skills.ManaCosts[index]) text = "法力不足";
                else if (index == 0 && me.Eyja?.RRemaining > 0) text = "火山期间禁用";
                else if (index == 2 && me.Eyja == null && me.SwordStacks < duelSwordMax && cooldown <= 0) text = "需满剑意";
                else text = tight ? $"Lv.{skills.Ranks[index]}" : $"Lv.{skills.Ranks[index]}   {skills.ManaCosts[index]:0} MP";
                BattleLabel(new Rect(tile.x, tile.y + 36, width, 18), text, dockValue,
                    active ? BattleGold : usable || learn ? BattleWhite : BattleDim);
            }
        }
    }
}
