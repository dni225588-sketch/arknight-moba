using System;
using System.Linq;
using Newtonsoft.Json.Linq;

namespace AshLan
{
    // A battle has its own rule set. Keep lookup tables, artwork and translated
    // titles from the front end, but never write a local edit into that roster.
    internal sealed class SkillPreview
    {
        static readonly string[] Forms = { "caster", "guard", "medic" };
        EmbeddedMatch match;
        ContentEntry roster, current;
        int revision;

        internal void Clear()
        {
            match = null;
            roster = current = null;
            revision = 0;
        }

        internal ContentEntry Resolve(ContentEntry card, EmbeddedMatch game, int kitRevision)
        {
            // One VM read per change. The front-end list omits some training
            // operators, so use the revision from the local seat itself.
            if (game == match && card == roster && current != null && revision == kitRevision) return current;
            match = game;
            roster = card;
            revision = kitRevision;
            current = null;
            string json = game.ReadSkillProfile(card.id);
            current = string.IsNullOrEmpty(json) ? card : Project(card, JObject.Parse(json));
            return current;
        }

        internal static ContentEntry Project(ContentEntry card, JObject hero)
        {
            var copy = card.Copy();
            if (card.forms != null)
                copy.forms = Array.ConvertAll(card.forms, form => form.Copy());
            Bind(copy, hero, true);
            return copy;
        }

        internal static void Bind(ContentEntry entry, JObject hero, bool active = false)
        {
            var talents = active && hero["talents"] is JArray rows
                ? rows.Select(t => (string)t["name"] + "　" + (string)t["desc"]).ToArray()
                : entry.talents;

            void Set(ContentEntry card, JToken data)
            {
                if (card == null || !(data?["skills"] is JArray skills)) return;
                card.Descriptions = new OperatorText(hero, data, active);
                if (active)
                {
                    card.SkillSource = hero;
                    card.talents = talents;
                    card.aim = (AimShape[])card.aim?.Clone() ?? new AimShape[skills.Count];
                    card.skillDescriptions = (string[])card.skillDescriptions?.Clone() ?? new string[card.aim.Length];
                }
                if (card.aim == null) return;
                for (int i = 0; i < card.aim.Length; ++i)
                {
                    var skill = i < skills.Count ? skills[i] : hero["extraSkill202"];
                    // The doctor's fourth order is a command on her companion,
                    // not a fourth learned spell in the simulation.
                    if (skill == null && (card.id != "kaltsit" || i != 3 || card.aim[i] == null)) continue;
                    var guide = skill != null ? NetworkProjection.Aim(skill) : card.aim[i].Copy();
                    if (i == 3 && card.id == "talulah") guide.shape = "target";
                    guide.Parameters = new SkillParameters(hero, skill, i, guide);
                    card.aim[i] = guide;
                    if (card.id == "kaltsit" && i == 3 && card.skillDescriptions?.Length > i)
                        card.skillDescriptions[i] = $"指定 {guide.range:0.##} 单位内的可通行地点让 Mon3tr 驻守。再次使用可召回，恢复跟随。";
                    if (active && skill?["desc"] != null && i < card.skillDescriptions.Length)
                        card.skillDescriptions[i] = (string)skill["desc"];
                }
            }

            Set(entry, hero);
            if (entry.forms != null)
                for (int i = 0; i < entry.forms.Length && i < Forms.Length; ++i)
                    Set(entry.forms[i], hero["forms1512"]?[Forms[i]]);
        }
    }
}
