using System;
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using AshRules;
using Newtonsoft.Json.Linq;
using UnityEngine;

namespace AshLan
{
    public sealed partial class LanClient
    {
        RuleCatalog frontRules;
        EquipmentRecipes recipes;
        [NonSerialized] byte[] matchSettings;
        MatchCatalog frontCatalog;
        MatchCatalog BattleCatalog => localMatch?.Catalog ?? frontCatalog;
        // Full sheets for the two opening views. List views retain their
        // compact face crops and do not load extra full sheets on a scroll.
        const string TitlePortraitPath="FrontEnd/Posters/chen";
        Texture2D titlePortrait,firstPortrait;
        float loadFraction;
        string loadStage, loadFailure;
        bool frontReady, frontTransition, initialSelection = true;

        IEnumerator LoadFrontEnd()
        {
            RestoreTerminal();
            loadFailure = null;
            loadStage = "正在连接战术终端";
            loadFraction = 0;
            var art = Resources.LoadAsync<Texture2D>(TitlePortraitPath);
            var first = Resources.LoadAsync<Texture2D>("FrontEnd/Posters/ulpian");
            yield return art;
            titlePortrait = art.asset as Texture2D;
            yield return first;
            firstPortrait = first.asset as Texture2D;
            loadFraction = .2f;
            loadStage = "正在读取作战配置";
            var config = Resources.LoadAsync<TextAsset>("Match/Config");
            yield return config;
            if (config.asset == null) { loadFailure = "未找到对局配置 Match/Config"; yield break; }

            loadFraction = .48f;
            loadStage = "正在编制干员与地图目录";
            string json = ((TextAsset)config.asset).text;
            var bindings = Resources.Load<TextAsset>("FrontEnd/Roster");
            string rosterJson = bindings != null ? bindings.text : "{}";
            bool unlocked = PlayerPrefs.GetInt("theresisTrial") == 1;
            bool dukeUnlocked = PlayerPrefs.GetInt("dukeTrial234") == 1;
#if UNITY_EDITOR_WIN
            // Queue the default arena while the roster is loading. A menu visit
            // must not instantiate the arena, start the VM or wait for this task.
            if (!Application.isBatchMode)
            {
                Resources.LoadAsync<GameObject>("Battlefields/sanctuary-forest-185");
                Resources.LoadAsync<GameObject>("Relief/GardenSanctuary");
            }
#endif
            var read = Task.Run(() => {
#if UNITY_EDITOR_WIN || UNITY_STANDALONE_WIN
                var rules = RuleCatalog.ParseForMatch(json, out var settings);
#else
                var rules = RuleCatalog.Parse(json);
                byte[] settings = null;
#endif
                return (rules, ProjectCatalog(rules, unlocked, dukeUnlocked, JObject.Parse(rosterJson)), settings, new EquipmentRecipes(rules));
            });
            while (!read.IsCompleted) yield return null;
            if (read.IsFaulted) { loadFailure = read.Exception.GetBaseException().Message; yield break; }
            (frontRules, frontCatalog, matchSettings, recipes) = read.Result;
            if (initialSelection) options.map = DefaultFiveMap;

            loadStage = "部署资源准备完毕";
            loadFraction = 1;
            yield return new WaitForSecondsRealtime(.30f);
            frontReady = true;
        }

        string DefaultFiveMap => Array.Exists(frontCatalog.maps, m => m.id == MapData.TideId && m.teamSize == 5)
            ? MapData.TideId : MapData.SanctuaryId;

        string SelectedFiveMap => MapData.FivePlayerMap(options.map) ? options.map : DefaultFiveMap;

        static MatchCatalog ProjectCatalog(RuleCatalog rules, bool unlocked, bool dukeUnlocked, JObject display)
        {
            var selectable = new HashSet<string>(rules.DefaultHeroIds);
            if (unlocked && rules.TrialUnlockedHeroIds.Contains("theresis")) selectable.Add("theresis");
            if (dukeUnlocked && rules.TrialUnlockedHeroIds.Contains("duke234")) selectable.Add("duke234");
            var cards = (display["heroes"] as JArray ?? new JArray()).ToDictionary(h => (string)h["id"]);
            var heroIds = (display["heroes"] as JArray ?? new JArray()).Select(h => (string)h["id"])
                .Intersect(rules.HeroIds).Union(rules.HeroIds);
            var mapIds = (display["maps"] as JArray ?? new JArray()).Values<string>()
                .Select(RuleCatalog.ForSelection).Intersect(rules.MapIds).Union(rules.MapIds)
                .Where(id => id != RuleCatalog.LegacyArenaId);
            var items = rules.ShopItemIds.Select(id => {
                var item = rules.GetItem(id);
                return new ContentEntry { id = id, name = (string)item["name"], cost = (int?)item["cost"] ?? 0,
                    category = (string)item["category"], group = (string)item["group"], desc = ContentEntry.Currency((string)item["desc"]),
                    unique = (bool?)item["unique"] ?? false, active = (string)item["effects160"]?["active"] };
            }).ToArray();
            var names = items.ToDictionary(i => i.id, i => i.name);
            var catalog = new MatchCatalog {
                items = items,
                maps = mapIds.Select(id => {
                    var map = rules.GetMap(id)["map"];
                    return new ContentEntry { id = id, name = (string)map["name"], teamSize = (int)map["teamSize"] };
                }).ToArray(),
                heroes = heroIds.Select(id => {
                    var h = rules.GetHero(id);
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
                    // UNITY-FEEDBACK-257E/E-A. GetHero returns a copy, never mutate the shared catalog.
                    if (!(h["recommendedBuild149m"] is JArray preset257E) || preset257E.Count==0)
                    {
                        string peer257E=null;
                        switch(id)
                        {
                            case "jian": peer257E="chen"; break;
                            case "talulah": peer257E="surtr"; break;
                            case "kaltsit": peer257E="mon3tr"; break;
                            case "qiubai": peer257E="chen"; break;
                            case "hellagur": peer257E="chen"; break;
                            case "chongyue": peer257E="chen"; break;
                            case "crownslayer": peer257E="mlynar"; break;
                        }
                        if (peer257E!=null && rules.HeroIds.Contains(peer257E) &&
                            rules.GetHero(peer257E)["recommendedBuild149m"] is JArray plan257E &&
                            plan257E.Count==6 && plan257E.Values<string>().All(it=>it!=null && names.ContainsKey(it)))
                            h["recommendedBuild149m"]=plan257E.DeepClone();
                    }
#endif
                    string role = cards.TryGetValue(id, out var card) ? (string)card["role"] : null;
                    var build = ((h["recommendedBuild149m"] ?? (id=="theresis" ? rules.GetHero("chen")["recommendedBuild149m"] : null)) as JArray
                        ?? new JArray()).Values<string>().ToArray();
                    var talents = (h["talents"] as JArray ?? new JArray()).Select(t => (string)t["name"] + "　" + (string)t["desc"]).ToArray();
                    var recommended = build.Select(item => names.TryGetValue(item, out var name) ? name : item).ToArray();
                    ContentEntry Card(JToken data)
                    {
                        return new ContentEntry {
                            id = id, art = (string)data["battleModel"] ?? id, name = (string)h["name"],
                            role = role ?? (string)h["role"], search = (string)card?["search"],
                            unavailable = !selectable.Contains(id), isNew = (bool?)card?["isNew"] ?? false,
                            skills = data["skills"].Select((skill,i) => (string)card?["skills"]?[i] ?? (string)skill["name"]).ToArray(),
                            aim = data["skills"].Select(NetworkProjection.Aim).ToArray(),
                            skillDescriptions = data["skills"].Select(s => (string)s["desc"] ?? "").ToArray(),
                            talents = talents, build = build, recommended = recommended
                        };
                    }
                    var entry = Card(h);
                    entry.art = id;
                    if (h["extraSkill202"] is JObject extra)
                    {
                        entry.skills = entry.skills.Append((string)extra["name"]).ToArray();
                        entry.skillDescriptions = entry.skillDescriptions.Append((string)extra["desc"]).ToArray();
                        var aim = NetworkProjection.Aim(extra);
                        if (id=="talulah") aim.shape="target";
                        entry.aim = entry.aim.Append(aim).ToArray();
                    }
                    else if (id=="kaltsit")
                    {
                        entry.skills = entry.skills.Append("调遣 Mon3tr").ToArray();
                        entry.skillDescriptions = entry.skillDescriptions.Append("").ToArray();
                        entry.aim = entry.aim.Append(PetPlacement).ToArray();
                    }
                    if (h["forms1512"] is JObject forms)
                        entry.forms = new[]{"caster","guard","medic"}.Select(key => Card(forms[key])).ToArray();
                    SkillPreview.Bind(entry, h);
                    return entry;
                }).ToArray()
            };
            var previews = (display["previews"] as JArray ?? new JArray())
                .Where(p => !rules.HeroIds.Contains((string)p["id"]))
                .Select(p => new ContentEntry {
                    id=(string)p["id"], art=(string)p["id"], name=(string)p["name"], role=(string)p["role"],
                    search=(string)p["search"], desc=(string)p["desc"], unavailable=true
                });
            catalog.cards = catalog.heroes.Concat(previews).ToArray();
            return catalog;
        }

        ContentEntry RosterHero(string key)
        {
            if (frontCatalog?.cards != null)
                foreach (var h in frontCatalog.cards) if (h.id == key) return h;
            return BattleCatalog == null ? null : BattleHero(key);
        }

        bool EnsureLocalEngine()
        {
            if (localMatch == null) OpenLocal();
            return localMatch != null;
        }

        void LaunchRulesPreview()
        {
            StartCoroutine(EnterRulesFromMenu());
        }

        IEnumerator EnterRulesFromMenu()
        {
            if (frontTransition) yield break;
            frontTransition = true;
            loadStage = "正在部署陈与训练场";
            loadFraction = 0;
            yield return null;
            yield return null;
            CloseLocal();
            OpenRulesTraining();
            frontTransition = false;
        }

        void DrawFrontEnd(float width, float height)
        {
            if(frontTransition && deployment!=null && frontCatalog!=null){DrawMatchLoading(width,height);return;}
            if (!frontReady || frontTransition) { DrawTerminal(width, height); return; }
            if (!terminalEntered) { DrawTerminal(width, height); return; }
            if (ControlsOpen) { DrawControlSetup(width, height); return; }
            if (initialSelection)
            {
                initialSelection = false;
                LoadSelection();
            }
            if (NeedsControlSetup) SaveControls("ark");
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN || UNITY_ANDROID
            if(ShowBalanceBulletin258(width,height))return;
#endif
            GUI.enabled = !busy;
            DrawSelection(width, height);
            GUI.enabled = true;
        }

#if UNITY_EDITOR
        public void DrawEditorLaunchPreview(float width, float height)
        {
            if(titlePortrait==null)titlePortrait=Resources.Load<Texture2D>(TitlePortraitPath);
            DrawTerminal(width, height, true);
        }
#endif

    }
}
