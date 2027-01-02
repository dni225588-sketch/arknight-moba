#if UNITY_EDITOR
using System;
using Newtonsoft.Json.Linq;
using UnityEngine;

namespace AshLan
{
    public sealed partial class Battlefield
    {
        // Exercise replacement, restoration and the actual HUD formatter. These
        // small fixtures are independent of balance patches to the live roster.
        internal static void VerifySkillPreview()
        {
            void Check(bool ok, string stage)
            {
                if (!ok) throw new InvalidOperationException("Skill preview " + stage);
            }
            ContentEntry Card(string id) => new ContentEntry {
                id = id, aim = new[] { new AimShape { range = 1 }, new AimShape(), new AimShape() },
                skillDescriptions = new[] { "lobby", "", "" }
            };
            var roster = Card("ulpian");
            var me = new Unit { hero = roster.id };
            var data = JObject.Parse(@"{
                'key':'ulpian', 'skills':[{
                    'shape':'circle','range':18,'width':3.6,'markDistance':2.7,'desc':'original'
                }]
            }");
            SkillFootprint Read(ContentEntry entry) => SkillFootprint.For(me, 0, entry.aim[0]);
            var first = SkillPreview.Project(roster, data);
            var changed = (JObject)data.DeepClone();
            changed["skills"][0]["range"] = 24;
            changed["skills"][0]["width"] = 6;
            changed["skills"][0]["desc"] = "edited";
            var edited = SkillPreview.Project(roster, changed);
            var restored = SkillPreview.Project(roster, data);
            var point = new Vector2(5, 3);
            string Hint(SkillFootprint spec)
            {
                var end = Vector2.right * spec.reach;
                var hit = spec.Contains(point, end, Vector2.right);
                return SkillIndicatorText.Hint(me, 0, spec, default, end, hit ? "范围内 1" : "范围内 0");
            }
            var reach = Read(edited);
            string text = Hint(reach);
            Check(reach.area == SkillArea.Capsule && reach.reach == 24 && Math.Abs(reach.FullWidth - 7.8f) < .001f,
                "capsule size");
            Check(text.Contains("射程 24 单位") && text.Contains($"宽 {7.8f:0.##} 单位") &&
                text.Contains($"标记宽 {5.4f:0.##} 单位") && text.EndsWith("范围内 1"), "yellow line");
            Check(Hint(Read(first)).Contains("范围内 0") && Hint(Read(restored)) == Hint(Read(first)),
                "restore in place");
            Check(roster.aim[0].range == 1 && roster.skillDescriptions[0] == "lobby" &&
                first.skillDescriptions[0] == "original" && edited.skillDescriptions[0] == "edited", "isolated cards");


            var source = JObject.Parse(@"{
                'key':'silence2',
                'skills':[{'skillId':'q','desc':'每次治疗 45'}],
                'talents':[{'talentId':'a','name':'光环','desc':'周围 8'}],
                'extraSkills':[{'skillId':'drone','desc':'探机 5%'}],
                'textBindings':{'windows':{
                    'standard':{'q':'自动治疗 45','a':'周围 9'},
                    'practice':{'q':'自动治疗 90','drone':'探机 7%'}
                }}
            }");
            var profile = Card("silence2");
            SkillPreview.Bind(profile, source);
            var descriptions = profile.Descriptions;
            Check(descriptions.Skill(0, "base", true, true) == "自动治疗 45" &&
                descriptions.Skill(0, "base", false, true) == "自动治疗 90" &&
                descriptions.Skill(0, "base", true, false) == "base", "Windows text layers");
            Check(descriptions.Talent(0, "", true, true) == "光环　周围 9" &&
                descriptions.AuxiliaryBody(descriptions.Auxiliary[0], false, true) == "探机 7%", "talent and auxiliary text");
            source["skills"][0]["desc"] = "本局治疗 123";
            var activeCard = SkillPreview.Project(profile, source);
            Check(activeCard.Descriptions.Skill(0, activeCard.skillDescriptions[0], true, true) == "本局治疗 123" &&
                descriptions.Skill(0, "base", true, true) == "自动治疗 45", "live text takes precedence over defaults");

            var lava = SkillPreview.Project(Card("eyja"), JObject.Parse(
                @"{'key':'eyja','skills':[{}, {'shape':'circle','range':16,'radius':8.75}]}"));
            Check(SkillFootprint.For(new Unit { hero = "eyja" }, 1, lava.aim[1]).radius == 8.75f, "circle radius");
            var small = SkillPreview.Project(Card("surtr"), JObject.Parse(
                @"{'key':'surtr','skills':[{'shape':'cone','range':8,'angle':5}]}"));
            Check(SkillFootprint.For(new Unit { hero = "surtr" }, 0, small.aim[0]).angle == 5, "small angle in degrees");
            var sentry = SkillPreview.Project(Card("ines"), JObject.Parse(
                @"{'key':'ines','skills':[{}, {}, {'shape':'self','range':45,'rangePerRank':10}]}"));
            for (int rank = 1; rank <= 3; rank++)
            {
                var caster = new Unit { hero = "ines", skillLv = new[] { 1, 1, rank } };
                var recall = SkillFootprint.For(caster, 2, sentry.aim[2]);
                Check(recall.reach == 45 + (rank - 1) * 10, "sentry return by rank");
            }
            var rush = SkillPreview.Project(Card("hellagur"), JObject.Parse(
                @"{'key':'hellagur','skills':[{'shape':'line','range':12,'width':4,'dashRange':6}]}"));
            var swordsman = new Unit { hero = "hellagur" };
            var slash = SkillFootprint.For(swordsman, 0, rush.aim[0]);
            string distances = SkillIndicatorText.Hint(swordsman, 0, slash, default, Vector2.right * 12, "");
            Check(distances.Contains("射程 12 单位") && distances.Contains("冲锋 6 单位"), "slash and dash");
            var hunt = SkillPreview.Project(Card("typhon"), JObject.Parse(
                @"{'key':'typhon','skills':[{}, {}, {'shape':'target','range':17.25}]}"));
            Check(OperatorTargeting.Hint("typhon",hunt.aim[2].Parameters).Contains($"{17.25f:0.##}单位内"),
                "target hint uses the current range");
            Check(Battlefield.SummonerHelp("flash").Contains("最远 9 单位"), "summoner range");
            var form = Card("amiya");
            form.forms = new[] { Card("amiya"), Card("amiya"), Card("amiya") };
            var kit = SkillPreview.Project(form, JObject.Parse(@"{
                'key':'amiya','skills':[{}],'forms1512':{'guard':{'skills':[{'mana':31}]}}
            }"));
            Check(kit.forms[1].aim[0].mana == 31 && form.forms[1].aim[0].mana == 0, "form isolation");
        }
    }
}
#endif
