using System;
using System.Collections.Generic;
using System.Linq;
using Newtonsoft.Json.Linq;

namespace AshRules
{
    /// <summary>
    /// Autonomous lanes. The map supplies routes, defenses, brushes and
    /// collision. WithLanes attaches operators. This class never adds AI or camps.
    /// </summary>
    public sealed partial class LaneMatch
    {
        const double Dt = FixedStepClock.TickMilliseconds / 1000.0;
        const double Epsilon = 1e-6;
        const int PopulationLimit = 160;
        static readonly string[] Teams = { "A", "E" };
        readonly List<Unit> units = new List<Unit>();
        readonly List<LaneEvent> events = new List<LaneEvent>();
        readonly List<Shot> shots = new List<Shot>();
        readonly List<Lane> lanes = new List<Lane>();
        readonly DuelNavigation nav;
        readonly Brush[] brushes;
        readonly double minionSense, projectileSpeed, minimumFlight, armorPen;
        readonly bool tide;
        double time, nextWave = 7;
        int wave, sequence, eventId;

        public int Tick { get; private set; }
        public string Winner { get; private set; }

        internal readonly struct Point
        {
            internal readonly double X, Z;
            internal Point(double x, double z) { X = x; Z = z; }
            internal Point(JToken token) : this((double)token["x"], (double)token["z"]) { }
            public static Point operator +(Point a, Point b) => new Point(a.X + b.X, a.Z + b.Z);
            public static Point operator -(Point a, Point b) => new Point(a.X - b.X, a.Z - b.Z);
            public static Point operator *(Point p, double k) => new Point(p.X * k, p.Z * k);
            public static Point operator /(Point p, double k) => new Point(p.X / k, p.Z / k);
            internal double Dot(Point b) => X * b.X + Z * b.Z;
            internal double Squared => X * X + Z * Z;
            internal double Length => DuelNavigation.Hypot(X, Z);
        }

        readonly struct Brush
        {
            readonly Point center;
            readonly ArenaGeometry.Polygon polygon;
            readonly double sin, cos, rx, rz;
            internal Brush(JToken row)
            {
                center = new Point(row);
                polygon = row["points28"] is JArray points && points.Count != 0 ? new ArenaGeometry.Polygon(points) : null;
                double angle = (double?)row["a"] ?? 0;
                sin = Math.Sin(angle); cos = Math.Cos(angle);
                rx = (double)row["rx"]; rz = (double)row["rz"];
            }
            internal bool Contains(Point p)
            {
                if (polygon != null) return polygon.Contains(p);
                var d = p - center;
                double u = d.X * cos + d.Z * sin, v = d.Z * cos - d.X * sin;
                return u * u / (rx * rx) + v * v / (rz * rz) <= 1;
            }
        }

        sealed class Lane
        {
            internal string Id;
            internal Point[] Forward, Reverse;
        }

        internal sealed partial class Unit
        {
            internal string Id, Team, Kind, Role, Lane;
            internal bool Alive = true, FirstWave, Terminal, BeforeObjectives;
            internal Point At;
            internal Point? Start;
            internal Point[] Route;
            internal int RouteIndex, Generation;
            internal double Hp, MaxHp, Ad, Armor, Mr, Range, Interval, Speed, Radius;
            internal double MarchStart, MarchBonus;
            internal double Cooldown, MoveUntil, PushBudget;
            internal Unit Target;
            internal Pursuit Pursuit;
            internal Detour Detour;
            internal RoutePlan Plan;
            internal Unit[] Guards;
            internal ArenaGeometry.Polygon Footprint;
            internal bool Minion => Kind == "minion";
            internal double Distance(Unit other) => (At - other.At).Length;
            internal Point Forward
            {
                get
                {
                    var d = Route[RouteIndex] - Route[RouteIndex - 1];
                    return d.Length > 1e-8 ? d / d.Length : default;
                }
            }
        }

        public LaneMatch(RuleCatalog catalog, string mapId)
        {
            if (catalog == null) throw new ArgumentNullException(nameof(catalog));
            var pack = catalog.GetMap(mapId);
            var map = pack["map"];
            tide = (string)map["id"] == RuleCatalog.TideMapId;
            nav = new DuelNavigation(pack, true);
            AddObjectives(map);
            foreach (var row in map["lanes"])
            {
                var route = row["points"].Select(p => new Point(p)).ToArray();
                if (route.Length < 2) throw new ArgumentException("Lane needs at least two points.", nameof(mapId));
                lanes.Add(new Lane { Id = (string)row["id"], Forward = route, Reverse = route.Reverse().ToArray() });
            }
            brushes = map["brushes"].Select(b => new Brush(b)).ToArray();
            var cost = catalog.GetSection("cost");
            blue = new DeploymentPoints(cost);
            red = new DeploymentPoints(cost);
            var rules = catalog.GetSection("structures154");
            var tower = rules["tower"];
            var core = rules["base"];
            double hp = (double?)catalog.GetSection("balance")["coreHp"] ?? 6800;
            var aggro = catalog.GetSection("aggro170");
            minionSense = (double)aggro["minionSense"];
            minionChase = (double)aggro["minionChase"];
            helpDuration = (double)aggro["helpDuration"];
            towerAggro = (double)rules["aggroDuration"];
            heatStep = (double)tower["heroStep"];
            resetHeat = (double)tower["resetAfter"];
            maxHeat = (int)tower["maxStacks"];
            projectileSpeed = (double)rules["projectileSpeed"];
            minimumFlight = (double)rules["minimumFlight"];
            armorPen = (double)tower["armorPen"];
            foreach (string team in Teams)
            {
                units.Add(new Unit {
                    Id = "base" + team, Kind = "base", Team = team, At = new Point(map[team == "A" ? "allyBase" : "enemyBase"]),
                    Hp = hp, MaxHp = hp, Armor = 60, Mr = 60, Range = (double)core["range"],
                    Ad = (double)core["ad"], Interval = (double)core["attackInterval"]
                });
                int i = 0;
                foreach (var d in map[team == "A" ? "towersA" : "towersE"])
                {
                    bool inner = (bool?)d["inner"] ?? false;
                    double towerHp = Round(((double?)d["hp"] ?? (inner ? 3000 : 2400)) * 1.25);
                    units.Add(new Unit {
                        Id = "tower" + team + i++, Kind = "tower", Team = team, Lane = (string)d["lane"],
                        At = new Point(d), Hp = towerHp, MaxHp = towerHp, Armor = (double?)d["armor"] ?? 50,
                        Mr = (double?)d["mr"] ?? 50, Range = (double?)d["range"] ?? 19,
                        Ad = (double?)d["ad"] ?? (inner ? 234 : 204), Interval = (double)tower["attackInterval"]
                    });
                }
                BuildGuards(team);
            }
        }

        // Protection is defined by the initial lineup. Destroying a tower
        // cannot promote its sibling to be a new outer guard for the core.
        void BuildGuards(string team)
        {
            var home = units.Find(u => u.Kind == "base" && u.Team == team);
            home.Footprint = nav.Arena?.Footprint(home.At);
            var towers = units.Where(u => u.Kind == "tower" && u.Team == team).ToArray();
            var groups = towers.GroupBy(u => u.Lane);
            home.Guards = nav.Arena == null ? towers : groups.Where(g => g.Count() >= 2)
                .Select(g => g.OrderByDescending(t => t.Distance(home)).First()).ToArray();
            foreach (var lane in groups)
            foreach (var tower in lane)
                tower.Guards = lane.Where(t => t.Distance(home) > tower.Distance(home) + Epsilon).ToArray();
        }

        static double Round(double n) => Math.Floor(n + .5);

        /// <summary>
        /// Match.spawnWaveFor101 creates a normal wave, then drops the other
        /// side. It consumes both sets of IDs and leaves the natural timer alone.
        /// </summary>
        public void Reinforce(string team)
        {
            if (team != "A" && team != "E") throw new ArgumentException("Expected A or E.", nameof(team));
            if (Winner == null) Spawn(team);
        }

        // Keep the independent lane simulator in step with ashTidePace11.
        static double TideSpeed(double born, double bonus, double age)
        {
            var stage = Math.Min(4, Math.Max(0, Math.Floor((born - 660) / 300) + 1));
            return (350 + 25 * stage + Math.Max(0, bonus - 15 * Math.Floor((age + 1e-7) / 7))) / 50;
        }

        void Spawn(string only)
        {
            ++wave;
            double tier = Math.Min(20, Math.Floor(time / 90));
            foreach (var lane in lanes)
            foreach (string team in Teams)
            {
                var route = team == "A" ? lane.Forward : lane.Reverse;
                var bonus = tide && lane.Id != "mid" && wave > 1 && time < 840
                    ? Math.Max(0, 111 - 4.5 * (wave - 2)) : 0;
                var direction = route[1] - route[0];
                var length = direction.Length;
                if (length > 0) direction /= length;
                for (int j = 0; j < 4; j++)
                {
                    string id = "m" + ++sequence;
                    if (only != null && only != team) continue;
                    bool siege = j == 3, ranged = j == 2;
                    double hp = 320 * (1 + .14 * tier) * (siege ? 2.1 : 1);
                    units.Add(new Unit {
                        Id = id, Kind = "minion", Team = team, Role = siege ? "siege" : ranged ? "ranged" : "melee",
                        At = route[0] + direction * (9 - j * 2), Route = route, RouteIndex = 1, Lane = lane.Id,
                        Hp = hp, MaxHp = hp, Ad = 32 * (1 + .09 * tier) * (siege ? 1.5 : 1),
                        Armor = 10 + 2.5 * tier + (siege ? 18 : 0), Mr = 10 + 2.5 * tier,
                        Range = ranged ? 11 : 4, Interval = 1.15, Speed = tide ? TideSpeed(time, bonus, 0) : 5.8, Radius = siege ? 1.85 : 1.7,
                        MarchStart = time, MarchBonus = bonus,
                        FirstWave = wave == 1, BeforeObjectives = Tick == 0
                    });
                }
            }
        }

        public void Step()
        {
            if (Winner != null) return;
            events.Clear();
            double before = time;
            foreach (var unit in units)
            {
                if (!unit.Alive || unit.Stun > 0) unit.MoveUntil = 0;
                if (unit.Minion) unit.Start = unit.At;
            }
            if (duel == null) { blue.Advance(time); red.Advance(time); }
            time += Dt;
            if (duel == null) ResolveShots();
            else duel.ResolveLaneJobs();
            nextWave -= Dt;
            if (nextWave <= 0)
            {
                nextWave = 26;
                if (units.Count(u => u.Minion && u.Alive) < PopulationLimit) Spawn(null);
            }
            ++Tick;
            planBudget = 2;
            grid.Build(units);
            // Alternate the iteration direction. A fatal hit can change another
            // unit's selection later in this very tick.
            bool reverse = Tick % 2 == 0;
            int objectiveTurn = ObjectiveTurn(reverse);
            for (int i = 0; i < units.Count; i++)
            {
                if (i == objectiveTurn) AdvanceObjectives(reverse);
                var p = units[reverse ? units.Count - i - 1 : i];
                if (p.Hero) { duel.AdvanceOperator(p); continue; }
                if (!p.Alive) continue;
                p.Cooldown = Math.Max(0, p.Cooldown - Dt);
                p.Stun = Math.Max(0, p.Stun - Dt);
                p.Slow = Math.Max(0, p.Slow - Dt);
                if (p.Stun > 0) continue;
                if (p.Minion)
                {
                    if (tide && p.MarchBonus > 0)
                    {
                        var age = time - p.MarchStart;
                        if (p.Target != null || age >= 25 || time >= 840) p.MarchBonus = 0;
                        p.Speed = TideSpeed(p.MarchStart, p.MarchBonus, age);
                    }
                    MinionTurn(p);
                }
                else if (p.Structure) StructureTurn(p);
            }
            if (objectiveTurn == units.Count) AdvanceObjectives(reverse);
            WarnObjectives();
            units.RemoveAll(u => u.Minion && !u.Alive);
            LastStep = time - before;
            if (duel == null && Winner == null) Separate(LastStep);
        }

        public LaneFrame Snapshot()
        {
            return new LaneFrame {
                Tick = Tick, TimeSeconds = time, Wave = wave, Sequence = sequence, NextWave = nextWave, Winner = Winner,
                CostA = duel?.LaneBalance("A") ?? blue.Balance, CostE = duel?.LaneBalance("E") ?? red.Balance,
                Units = units.Where(u => !u.Hero).Select(u => new LaneUnit {
                    Id = u.Id, Team = u.Team, Kind = u.Kind, Role = u.Role, Lane = u.Lane, Alive = u.Alive,
                    FirstWave = u.FirstWave, RouteIndex = u.RouteIndex, X = u.At.X, Z = u.At.Z,
                    Hp = u.Hp, MaxHp = u.MaxHp, Ad = u.Ad, Armor = u.Armor, Mr = u.Mr, Range = u.Range,
                    Speed = u.Speed, BodyRadius = u.Radius, Stun = u.Stun, Slow = u.Slow, Target = u.Target?.Id, Generation = u.Generation,
                    AttackCooldown = u.Cooldown, AttackEnd = u.MoveUntil, Protected = Protected(u),
                    SeenA = Visible("A", u), SeenE = Visible("E", u)
                }).ToArray(),
                Events = events.ToArray(), Shots = shots.Select(q => q.View).ToArray()
            };
        }
    }
}
