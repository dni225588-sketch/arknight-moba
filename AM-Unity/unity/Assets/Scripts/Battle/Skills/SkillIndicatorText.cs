using UnityEngine;

namespace AshLan
{
    // The yellow line describes the same footprint and lanes that were drawn.
    // Never infer measurements from localized skill descriptions.
    internal static class SkillIndicatorText
    {
        internal static string Size(Unit me, int slot, SkillFootprint spec, SkillPaths paths, Vector2 end)
        {
            var rules = spec.parameters;
            string width = $"宽 {spec.FullWidth:0.##} 单位";
            var skill = rules?.Skill;
            var kit = rules?.Mechanism;
            if (me.hero == "viviana" && slot == 1 && kit?["angle"] != null && kit["radius"] != null)
                return $"后撤 {end.magnitude:0.##} 单位   后续横扫 {((float)kit["radius"]):0.##} 单位 / {((float)kit["angle"]):0.##}°";
            if (me.hero == "logos" && slot == 1 && kit?["breakRange"] != null)
                return $"断链距离 {(float)kit["breakRange"]:0.##} 单位";
            if (me.hero == "logos" && slot == 2 && kit?["maximumTargets"] != null)
                return $"扇形 {spec.angle:0.##}°   每次至多 {SkillParameters.Rank(kit["maximumTargets"],me,2,3):0} 人";
            if (me.hero == "typhon" && slot == 1 && skill?["secondaryRange"] != null)
                return $"第二箭搜索 {(float)skill["secondaryRange"]:0.##} 单位";
            if (me.hero == "ines" && skill != null)
            {
                if (slot == 0) return $"{width}   影哨半径 {(float)skill["radius"]:0.##} 单位";
                if (slot == 1) return $"{width}   普攻射程 +{(float)skill["rangeBonus149q"]:0.##} 单位";
                return $"返回范围 {spec.reach:0.##} 单位   最早可用影哨";
            }
            if (me.hero == "dusk" && slot == 0 && kit?["splashRadius"] != null)
                return $"强化普攻   溅射半径 {(float)kit["splashRadius"]:0.##} 单位";
            if (me.hero == "mlynar" && slot == 2 && skill?["maxTargets"] != null)
                return $"强化普攻   至多 {(int)skill["maxTargets"]} 个目标";
            if (me.hero == "exusiai" && slot != 1 && skill?[slot == 0 ? "splashRadius" : "attackRange"] != null && spec.area == SkillArea.Dash)
                return slot == 0 ? $"位移 {end.magnitude:0.##} 单位   溅射半径 {(float)skill["splashRadius"]:0.##} 单位" :
                    $"位移 {end.magnitude:0.##} 单位   普攻射程 {rules.AdjustRange((float)skill["attackRange"]):0.##} 单位";
            if (me.hero == "ray" && slot == 1 && spec.area == SkillArea.Disk)
                return $"残骸选取半径 {spec.radius:0.##} 单位";
            if (me.hero == "nearl2" && slot == 1 && kit?["auraRadius"] != null)
                return $"落地半径 {spec.radius:0.##} 单位   光环半径 {(float)kit["auraRadius"]:0.##} 单位";
            if (me.hero == "qiubai" && slot == 2 && skill?["opening"]?["angle"] != null && skill["finisher"]?["radius"] != null)
                return $"首击 {(float)skill["opening"]["angle"]:0.##}°   终结半径 {(float)skill["finisher"]["radius"]:0.##} 单位";
            if (me.hero == "hellagur" && slot == 0 && skill?["dashRange"] != null)
                return $"{width}   冲锋 {Mathf.Min(end.magnitude, (float)skill["dashRange"]):0.##} 单位";
            if (me.hero == "talulah" && slot == 3 && skill?["pathRadius"] != null)
                return $"路径半径 {(float)skill["pathRadius"]:0.##} 单位   抵达 {(float)skill["arrivalRadius"]:0.##} 单位";
            if (me.hero == "kaltsit" && slot == 3) return "部署 Mon3tr";
            if (me.hero == "kaltsit" && slot == 1 && kit?["coneRange"] != null && !paths.fromPet)
                return $"点按横扫 {(float)kit["coneRange"]:0.##} 单位 / {(float)kit["coneAngle"]:0.##}°";
            if (paths.bloodColumn)
                return width + (paths.stoppedBy != null ? "   首名干员截断" : "   贯穿小兵");
            if (me.hero == "cqbw" && slot == 1)
            {
                float trigger = (float?)rules?.Mechanism?["triggerRadius"] ?? 1.8f;
                return $"触发 {trigger:0.##} 单位   爆炸 {spec.radius:0.##} 单位";
            }
            if (paths.Count > 0)
            {
                var first = paths[0];
                if (me.hero == "cqbw")
                    return slot == 2 ? $"D12 × {paths.Count}   爆炸 {first.blast:0.##} 单位" : $"爆炸半径 {first.blast:0.##} 单位";
                if (paths.fromPet)
                {
                    string dash = $"Mon3tr 冲锋   宽 {2*first.halfWidth:0.##} 单位";
                    return kit?["coneRange"] != null ? dash + $"   点按 {(float)kit["coneRange"]:0.##} 单位 / {(float)kit["coneAngle"]:0.##}°" : dash;
                }
                if (me.hero == "chongyue") return $"落点出拳 {(first.end-first.start).magnitude:0.##} 单位   {width}";
                if (me.hero == "talulah") return $"火雨 × {paths.Count}   {width}   单柱半径 {first.halfWidth:0.##} 单位";
                if (me.hero == "theresis") return slot == 0 ? $"剑气 × {paths.Count}   {width}" : $"卫护   {width}";
                if (me.hero == "lee") return $"符咒 × {paths.Count}   {width}";
                if (me.hero == "magallan") return (slot == 0 ? "收回" : "激光") + $" × {paths.Count}   宽 {2*first.halfWidth:0.##} 单位";
            }
            if (me.hero == "mlynar" && slot < 2) return width + (slot == 1 ? "   穿过蓄刃" : "   突进斩击");
            if (me.hero == "dionysus" && slot == 0)
            {
                int waves = (int?)rules?.Hero["mechanics1511"]?["qWavesPerRound"] ?? 2;
                return $"波次 × {waves}   {width}   首波续段";
            }
            if (me.hero == "ulpian" && slot == 0 && rules?.Skill?["markDistance"] != null)
            {
                float mark = (float)rules.Skill["markDistance"];
                if (Mathf.Abs(mark - spec.radius) > .0001f) return $"{width}   标记宽 {mark*2:0.##} 单位";
            }
            if (me.hero == "typhon" && slot == 2 && spec.area == SkillArea.Lock) return $"爆炸半径 {spec.radius:0.##} 单位";
            if (me.hero == "lee" && slot == 2) return $"落地半径 {spec.radius:0.##} 单位";
            if (spec.pick == SkillLock.Heal) return $"跳跃范围 {spec.radius:0.##} 单位";
            string size;
            switch (spec.area)
            {
                case SkillArea.Square: size = $"边长 {2*spec.radius:0.##} 单位"; break;
                case SkillArea.Sector: size = $"扇形 {spec.angle:0.##}°"; break;
                case SkillArea.Strip: case SkillArea.Capsule: size = width; break;
                case SkillArea.Disk: size = $"半径 {spec.radius+spec.Padding:0.##} 单位"; break;
                case SkillArea.Dash: size = $"位移 {end.magnitude:0.##} 单位"; break;
                case SkillArea.Empower: size = "强化普攻"; break;
                case SkillArea.Aura: size = "自身范围"; break;
                default: size = "单体"; break;
            }
            if (spec.texas && spec.secondary > 0)
                size += slot == 0 ? $"   沉默起点 {spec.secondary:0.##} 单位" : $"   剑雨 {spec.secondary+spec.Padding:0.##} 单位";
            if (spec.outerAura > 0) size += $"   外圈 {spec.outerAura:0.##} 单位";
            if (spec.endBlast > 0) size += $"   落点半径 {spec.endBlast:0.##} 单位";
            return size;
        }

        internal static string Hint(Unit me, int slot, SkillFootprint spec, SkillPaths paths, Vector2 end, string state)
        {
            string size = Size(me,slot,spec,paths,end);
            if (spec.area == SkillArea.Self) return paths.Count > 0 || me.hero == "ines" && slot == 2 ? size : "自身施放";
            if (me.hero == "patriot" && spec.area == SkillArea.Aura && slot == 2)
                return $"阵型半径 {spec.reach:0.##} 单位";
            if (me.hero == "nearl2" && slot == 1 && spec.parameters?.Mechanism?["auraRadius"] != null)
                return size + "    " + state;
            string label = spec.area == SkillArea.Aura ? $"半径 {spec.reach:0.##} 单位" : $"射程 {spec.reach:0.##} 单位    {size}";
            return string.IsNullOrEmpty(state) ? label : label + "    " + state;
        }
    }
}
