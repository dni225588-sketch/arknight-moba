using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace AshRules
{
    /// <summary>Static rule data imported from lan-config.json. Each match owns its returned data.</summary>
    public sealed class RuleCatalog
    {
        public const string TideMapId = "ash-tide-11";
        public const string LegacyArenaId = "summoners-rift-14-1";
        // Map old menu/scene selections only. Replays and map tools still need the exact legacy geometry.
        public static string ForSelection(string id) => id == LegacyArenaId ? TideMapId : id;

        readonly JObject sections;
        readonly JObject maps;
        readonly JObject heroes;
        readonly Dictionary<string, JObject> items = new Dictionary<string, JObject>(StringComparer.Ordinal);

        public IReadOnlyList<string> MapIds { get; }
        public IReadOnlyList<string> HeroIds { get; }
        public IReadOnlyList<string> DefaultHeroIds { get; }
        public IReadOnlyList<string> TrialUnlockedHeroIds { get; }
        public IReadOnlyList<string> ItemIds { get; }
        public IReadOnlyList<string> ShopItemIds { get; }

        // Match.summon in lan-core.cjs supplies these IDs outside the JSON config.
        public static IReadOnlyList<string> SummonerIds { get; } = Array.AsReadOnly(
            new[] { "flash", "heal", "ghost", "barrier", "ignite", "exhaust", "smite" });

        public static RuleCatalog Parse(string json) => Parse(json, null);

        // The match bridge selects a complete layer from maps17. Reuse the
        // catalog reader's skip boundaries so the VM never parses duplicate
        // default geometry or archived maps. Copy raw text to preserve numbers.
        public static RuleCatalog ParseForMatch(string json, out byte[] payload)
        {
            var omitted = new List<(int Start, int End)>(4);
            var rules = Parse(json, omitted);
            omitted.Add((json.Length, json.Length));
            int source = 0, count = 0;
            foreach (var range in omitted)
            {
                count += Encoding.UTF8.GetByteCount(json.AsSpan(source, range.Start - source));
                source = range.End;
            }
            payload = new byte[count];
            source = 0;
            int offset = 0;
            foreach (var range in omitted)
            {
                offset += Encoding.UTF8.GetBytes(json, source, range.Start - source, payload, offset);
                source = range.End;
            }
            return rules;
        }

        static RuleCatalog Parse(string json, List<(int Start, int End)> omitted)
        {
            if (json == null) throw new ArgumentNullException(nameof(json));
            using (var text = new StringReader(json))
            using (var reader = new JsonTextReader(text) { DateParseHandling = DateParseHandling.None })
            {
                if (!reader.Read() || reader.TokenType != JsonToken.StartObject)
                    throw new InvalidDataException("Expected a rule configuration object.");

                var sections = new JObject();
                var seen = new HashSet<string>(StringComparer.Ordinal);
                var settings = new JsonLoadSettings { DuplicatePropertyNameHandling = DuplicatePropertyNameHandling.Error };
                while (reader.Read() && reader.TokenType == JsonToken.PropertyName)
                {
                    string key = (string)reader.Value;
                    if (!seen.Add(key)) throw new InvalidDataException("Duplicate configuration section: " + key);
                    if (!reader.Read()) throw new InvalidDataException("Missing configuration section: " + key);
                    // maps17 contains complete playable maps. Avoid building another DOM for the
                    // top-level default map, its solids, and historical non-playable maps.
                    if (key == "map" || key == "solids" || key == "archivedMaps171")
                    {
                        int start = reader.LinePosition;
                        var token = reader.TokenType;
                        reader.Skip();
                        // Only on line one are the reader's columns absolute.
                        // Leave brackets in place, and keep other formats intact.
                        int end = reader.LinePosition - 1;
                        if (omitted != null && reader.LineNumber == 1 && start > 0 && start < end && end < json.Length &&
                            ((token == JsonToken.StartObject && json[start - 1] == '{' && json[end] == '}') ||
                             (token == JsonToken.StartArray && json[start - 1] == '[' && json[end] == ']')))
                            omitted.Add((start, end));
                    }
                    else sections.Add(key, JToken.ReadFrom(reader, settings));
                }
                if (reader.TokenType != JsonToken.EndObject || reader.Read())
                    throw new InvalidDataException("Invalid end of rule configuration.");
                return new RuleCatalog(sections);
            }
        }

        RuleCatalog(JObject sections)
        {
            this.sections = sections;
            maps = Require<JObject>(sections, "maps17");
            heroes = Require<JObject>(sections, "heroes");
            var sourceItems = Require<JArray>(sections, "items");
            var itemIds = new List<string>();
            var shopIds = new List<string>();
            foreach (var token in sourceItems)
            {
                var item = token as JObject ?? throw Invalid(token.Path, "expected an item record");
                string id = RequireId(item, "id");
                if (items.ContainsKey(id)) throw Invalid(item.Path, "duplicate item ID " + id);
                items.Add(id, item);
                itemIds.Add(id);
                if ((bool?)item["hidden160"] != true) shopIds.Add(id);
            }
            foreach (var item in items.Values) CheckItemReferences(item, "recipe");
            ItemIds = itemIds.AsReadOnly();
            ShopItemIds = shopIds.AsReadOnly();

            var defaultHeroIds = new List<string>();
            var unlockedHeroIds = new List<string>();
            foreach (var prop in heroes.Properties())
            {
                var hero = RequireRecord(prop, "key");
                Require<JObject>(hero, "base");
                Require<JArray>(hero, "skills");
                CheckItemReferences(hero, "recommendedBuild149m");
                // Match.theresisTrialRules.humanPool applies explicit ID and strict boolean checks.
                if (prop.Name == "weedy" || prop.Name == "amiya" ||
                    HasFlag(hero, "disabled", true) || HasFlag(hero, "previewOnly", true) ||
                    HasFlag(hero, "implemented", false)) continue;
                unlockedHeroIds.Add(prop.Name);
                if ((prop.Name != "theresis" && prop.Name != "duke234") || HasFlag(hero, "trialUnlocked", true))
                    defaultHeroIds.Add(prop.Name);
            }
            HeroIds = Array.AsReadOnly(heroes.Properties().Select(prop => prop.Name).ToArray());
            DefaultHeroIds = defaultHeroIds.AsReadOnly();
            TrialUnlockedHeroIds = unlockedHeroIds.AsReadOnly();

            foreach (var prop in maps.Properties())
            {
                var pack = prop.Value as JObject ?? throw Invalid(prop.Path, "expected a map package");
                var map = Require<JObject>(pack, "map");
                if (RequireId(map, "id") != prop.Name) throw Invalid(map.Path, "map ID differs from its key");
                Require<JArray>(pack, "solids");
                Require<JArray>(map, "lanes");
                foreach (string field in new[] { "allyBase", "enemyBase" })
                {
                    var point = Require<JObject>(map, field);
                    foreach (string axis in new[] { "x", "z" })
                    {
                        var coordinate = point[axis];
                        if (coordinate == null || (coordinate.Type != JTokenType.Float && coordinate.Type != JTokenType.Integer)
                            || double.IsNaN((double)coordinate) || double.IsInfinity((double)coordinate))
                            throw Invalid(point.Path + "." + axis, "expected a finite coordinate");
                    }
                }
            }
            var mapIds = maps.Properties().Select(prop => prop.Name);
            if (maps[TideMapId] != null) mapIds = mapIds.Select(ForSelection).Distinct(StringComparer.Ordinal);
            MapIds = Array.AsReadOnly(mapIds.ToArray());
        }

        static InvalidDataException Invalid(string path, string message) =>
            new InvalidDataException(path + ": " + message);

        static bool HasFlag(JObject obj, string key, bool value) =>
            obj[key]?.Type == JTokenType.Boolean && (bool)obj[key] == value;

        static T Require<T>(JObject obj, string key) where T : JToken =>
            obj[key] as T ?? throw Invalid(obj.Path + "." + key, "expected " + typeof(T).Name);

        static string RequireId(JObject obj, string key)
        {
            var token = obj[key];
            if (token?.Type != JTokenType.String || string.IsNullOrWhiteSpace((string)token))
                throw Invalid(obj.Path + "." + key, "expected a non-empty ID");
            return (string)token;
        }

        static JObject RequireRecord(JProperty prop, string key)
        {
            var record = prop.Value as JObject ?? throw Invalid(prop.Path, "expected a record");
            if (RequireId(record, key) != prop.Name) throw Invalid(record.Path, "ID differs from its key");
            return record;
        }

        void CheckItemReferences(JObject record, string key)
        {
            if (record[key] == null || record[key].Type == JTokenType.Null) return;
            foreach (var reference in Require<JArray>(record, key))
                if (reference.Type != JTokenType.String || !items.ContainsKey((string)reference))
                    throw Invalid(reference.Path, "unknown item " + reference);
        }

        static JObject CopyRecord(JObject source, string id)
        {
            var value = source[id] ?? throw new KeyNotFoundException(id);
            return (JObject)value.DeepClone();
        }

        public JObject GetMap(string id) => CopyRecord(maps, id);
        public JObject GetHero(string id) => CopyRecord(heroes, id);
        public JObject GetItem(string id) => (JObject)items[id].DeepClone();
        // The scoreboard counts completed and transformed equipment too,
        // including upgraded items that cannot be purchased directly.
        public int ItemValue(string id) =>
            id != null && items.TryGetValue(id, out var item) ? (int?)item["cost"] ?? 0 : 0;

        /// <summary>Optional rule section. Missing fields return null, explicit JSON null remains a JValue.</summary>
        public JToken GetSection(string key) => sections[key]?.DeepClone();
    }
}
