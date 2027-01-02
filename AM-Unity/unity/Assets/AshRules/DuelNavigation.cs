using System;
using System.Collections.Generic;
using Newtonsoft.Json.Linq;

namespace AshRules
{
    // PRTS duel uses circular solid samples and rotated play bounds in Navigator.
    // The two 5v5 arenas have different collision rules.
    public sealed partial class DuelNavigation
    {
        struct Solid { public double X, Z, Radius; }
        readonly Dictionary<(int, int), List<Solid>> buckets = new Dictionary<(int, int), List<Solid>>();
        static readonly List<Solid> Empty = new List<Solid>();
        readonly double half, halfLength, halfWidth;
        static readonly double Diagonal = Math.Sqrt(2);
        const int Step = 2;
        static readonly (int X, int Z)[] Directions = {
            (1,0), (-1,0), (0,1), (0,-1), (1,1), (-1,-1), (-1,1), (1,-1)
        };
        readonly int size;
        readonly bool[] blocked, closed;
        readonly double[] cost, priority;
        readonly int[] previous;
        readonly List<int> open = new List<int>();

        public DuelNavigation(JObject pack) : this(pack, false) { }

        internal DuelNavigation(JObject pack, bool laneMovement)
        {
            LaneMovement = laneMovement;
            var map = pack["map"];
            string id = (string)map["id"];
            half = (double)map["halfX"];
            if (id == "prts-duel149h")
            {
                halfLength = (double)map["duel149h"]["halfLength"];
                halfWidth = (double)map["duel149h"]["halfWidth"];
                AddSolids(pack["solids"]);
            }
            else if (laneMovement && (id == RuleCatalog.TideMapId || id == RuleCatalog.LegacyArenaId || id == "sanctuary-forest-185"))
                Arena = new ArenaGeometry(map);
            else throw new ArgumentException("Unsupported navigation map.", nameof(pack));
            size = (int)Math.Ceiling(half * 2 / Step) + 1;
            int count = size * size;
            blocked = new bool[count];
            closed = new bool[count];
            cost = new double[count];
            priority = new double[count];
            previous = new int[count];
            for (int i = 0; i < count; i++)
            {
                var p = GridPoint(i);
                blocked[i] = !Clear(p.X, p.Z, 1.25);
            }
        }

        void AddSolids(JToken solids)
        {
            foreach (var s in solids)
            {
                var solid = new Solid { X = (double)s["x"], Z = (double)s["z"], Radius = (double)s["r"] };
                double pad = solid.Radius + 2;
                for (int x = Bucket(solid.X - pad); x <= Bucket(solid.X + pad); x++)
                    for (int z = Bucket(solid.Z - pad); z <= Bucket(solid.Z + pad); z++)
                    {
                        if (!buckets.TryGetValue((x, z), out var list)) buckets[(x, z)] = list = new List<Solid>();
                        list.Add(solid);
                    }
            }
        }

        static int Bucket(double value) => (int)Math.Floor(value / 6);
        List<Solid> Near(double x, double z) =>
            buckets.TryGetValue((Bucket(x), Bucket(z)), out var list) ? list : Empty;

        public bool Walkable(double x, double z) => Clear(x, z, 1.05 - 1e-7);

        bool Clear(double x, double z, double padding)
        {
            if (Arena != null)
                return Math.Abs(x) <= half - 3 && Math.Abs(z) <= half - 3 && Arena.Clear(x, z);
            if (!(Math.Abs(x) <= half - 3 && Math.Abs(z) <= half - 3 &&
                  Math.Abs((x + z) / Diagonal) <= halfLength - 1.05 + 1e-7 &&
                  Math.Abs((z - x) / Diagonal) <= halfWidth - 1.05 + 1e-7))
                return false;
            foreach (var s in Near(x, z))
            {
                double radius = s.Radius + padding;
                if (Squared(x - s.X, z - s.Z) < radius * radius) return false;
            }
            return true;
        }

        static double Limit(double value, double bound) => Math.Max(-bound, Math.Min(value, bound));

        void Clamp(ref double x, ref double z)
        {
            x = Limit(x, half - 3);
            z = Limit(z, half - 3);
            if (Arena != null) return;
            for (int i = 0; i < 8; i++)
            {
                double u = Limit((x + z) / Diagonal, halfLength - 1.05);
                double v = Limit((z - x) / Diagonal, halfWidth - 1.05);
                x = Limit((u - v) / Diagonal, half - 3);
                z = Limit((u + v) / Diagonal, half - 3);
            }
        }

        // Only requested destinations are projected. Walking never snaps the actor.
        public (double X, double Z) Resolve(double x, double z)
        {
            Clamp(ref x, ref z);
            if (Arena != null) return ResolveArena(x, z);
            for (int i = 0; i < 3; i++)
            {
                foreach (var s in Near(x, z))
                {
                    double d = Math.Sqrt(Squared(x - s.X, z - s.Z)), radius = s.Radius + 1.05;
                    if (d >= radius) continue;
                    x = s.X + (d > 0 ? (x - s.X) / d : 1) * radius;
                    z = s.Z + (d > 0 ? (z - s.Z) / d : 0) * radius;
                }
                Clamp(ref x, ref z);
            }
            return (x, z);
        }

        public bool WalkLine(double x, double z, double tx, double tz)
        {
            double dx = tx - x, dz = tz - z;
            if (Arena != null)
            {
                int samples = Math.Max(1, (int)Math.Ceiling(Hypot(dx, dz) / .25));
                for (int i = 1; i <= samples; i++)
                    if (!Walkable(x + dx * i / samples, z + dz * i / samples)) return false;
                return true;
            }
            if (!(Math.Abs(x) <= half && Math.Abs(z) <= half) || !Walkable(tx, tz)) return false;
            int count = Math.Max(1, (int)Math.Ceiling(Math.Sqrt(Squared(dx, dz)) / .25));
            for (int i = 1; i < count; i++)
                if (!Walkable(x + dx * i / count, z + dz * i / count)) return false;
            return true;
        }

        (double X, double Z) GridPoint(int cell) => (cell % size * Step - half, cell / size * Step - half);
        int GridIndex(double value) => Math.Max(0, Math.Min(size - 1, (int)Math.Floor((value + half) / Step + .5)));

        // Navigator.path uses the exact goal as its heuristic, even when the
        // nearest cell is blocked. Equal priorities retain insertion order.
        internal void FindPath(double x, double z, double tx, double tz, List<(double X, double Z)> route)
        {
            route.Clear();
            if (Arena != null) { ArenaPath(x, z, tx, tz, route); return; }
            Clamp(ref tx, ref tz);
            int start = GridIndex(z) * size + GridIndex(x);
            int end = GridIndex(tz) * size + GridIndex(tx);
            if (blocked[end])
            {
                int origin = end;
                double best = double.PositiveInfinity;
                for (int dz = -4; dz <= 4; dz++)
                    for (int dx = -4; dx <= 4; dx++)
                    {
                        int id = origin + dz * size + dx;
                        if (id < 0 || id >= blocked.Length || blocked[id]) continue;
                        var q = GridPoint(id);
                        double d = Squared(q.X - tx, q.Z - tz);
                        if (d < best) { best = d; end = id; }
                    }
            }

            open.Clear();
            Array.Clear(closed, 0, closed.Length);
            Array.Clear(cost, 0, cost.Length);
            open.Add(start);
            for (int attempt = 0; open.Count > 0 && attempt < 15000; attempt++)
            {
                int first = 0;
                for (int i = 1; i < open.Count; i++)
                    if (priority[open[i]] < priority[open[first]]) first = i;
                int cell = open[first];
                open.RemoveAt(first);
                if (cell == end)
                {
                    for (; cell != start; cell = previous[cell]) route.Add(GridPoint(cell));
                    route.Reverse();
                    return;
                }
                closed[cell] = true;
                var from = GridPoint(cell);
                if (cell == start) from = (x, z);
                foreach (var dir in Directions)
                {
                    int col = cell % size + dir.X, row = cell / size + dir.Z;
                    if (col < 1 || row < 1 || col >= size - 1 || row >= size - 1) continue;
                    int next = row * size + col;
                    bool diagonal = dir.X != 0 && dir.Z != 0;
                    if (closed[next] || blocked[next] ||
                        diagonal && (blocked[cell + dir.X] || blocked[cell + dir.Z * size])) continue;
                    double score = cost[cell] + (diagonal ? Diagonal : 1) * Step;
                    if (cost[next] > 0 && score >= cost[next]) continue;
                    var q = GridPoint(next);
                    if (!WalkLine(from.X, from.Z, q.X, q.Z)) continue;
                    if (cost[next] == 0) open.Add(next);
                    previous[next] = cell;
                    cost[next] = score;
                    priority[next] = score + Math.Sqrt(Squared(q.X - tx, q.Z - tz));
                }
            }
        }

        // In a mixed lane, tiny rounding differences can affect target ties
        // several waves later. Preserve Match.move's normalization and step
        // order there while retaining the legacy preview's walking arithmetic.
        internal bool LaneMovement { get; set; }

        internal static double Hypot(double dx, double dz)
        {
            double scale = Math.Max(Math.Abs(dx), Math.Abs(dz));
            return scale == 0 ? 0 : scale * Math.Sqrt(Squared(dx / scale, dz / scale));
        }

        // One walking budget per simulation tick. Try the axis closest to the
        // destination first on collision, matching Match.move's stable tie order.
        public void Walk(ref double x, ref double z, double targetX, double targetZ, double budget,
            Func<double, double, bool> allowed = null)
        {
            double dx = targetX - x, dz = targetZ - z;
            double distance = LaneMovement ? Hypot(dx, dz) : Math.Sqrt(dx * dx + dz * dz);
            if (!(distance >= .02 && budget > 0) || double.IsInfinity(distance)) return;
            double length = Math.Min(distance, budget);
            int count = checked((int)Math.Ceiling(length / .25));
            double stepX = LaneMovement ? dx / distance * (length / count) : dx / distance * length / count;
            double stepZ = LaneMovement ? dz / distance * (length / count) : dz / distance * length / count;
            for (int i = 0; i < count; i++)
            {
                double nextX = x + stepX, nextZ = z + stepZ;
                if (!Walkable(nextX, nextZ))
                {
                    bool canX = Walkable(nextX, z), canZ = Walkable(x, nextZ);
                    if (!canX && !canZ) break;
                    double errorX = Squared(targetX - nextX, targetZ - z);
                    double errorZ = Squared(targetX - x, targetZ - nextZ);
                    if (canX && (!canZ || errorX <= errorZ)) nextZ = z;
                    else nextX = x;
                }
                // OpeningFountain171 intercepts each coordinate assignment independently.
                if (allowed != null)
                {
                    if (!allowed(nextX, z)) nextX = ClipAxis(x, z, nextX, true, allowed);
                    if (!allowed(nextX, nextZ)) nextZ = ClipAxis(nextX, z, nextZ, false, allowed);
                }
                x = nextX;
                z = nextZ;
            }
        }

        internal static double ClipAxis(double x, double z, double target, bool horizontal, Func<double, double, bool> allowed)
        {
            double from = horizontal ? x : z;
            double lo = 0, hi = 1;
            for (int i = 0; i < 30; i++)
            {
                double fraction = (lo + hi) * .5;
                double value = from + (target - from) * fraction;
                if (allowed(horizontal ? value : x, horizontal ? z : value)) lo = fraction;
                else hi = fraction;
            }
            return from + (target - from) * lo;
        }

        static double Squared(double x, double z) => x * x + z * z;
    }
}
