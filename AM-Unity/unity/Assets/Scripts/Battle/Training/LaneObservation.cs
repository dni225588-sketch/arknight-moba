using System;
using System.Collections.Generic;
using AshRules;

namespace AshLan
{
    // Offline, omniscient observation only. Never use this projection as a
    // network frame. No player, bot or jungle is added to the lane authority.
    internal sealed class LaneObservation
    {
        internal const string Sanctuary = MapData.SanctuaryId;
        internal const string Arena = MapData.TideId;
        internal readonly string MapId;
        internal readonly MapData Map;
        internal LaneFrame Frame { get; private set; }
        internal Snapshot View { get; private set; }
        internal int BlueTowers, RedTowers, BlueMinions, RedMinions, BlueCalls, RedCalls;
        internal LaneUnit BlueBase, RedBase;
        internal int Hits, Deaths;
        internal string Message { get; private set; }
        internal int MessageAt { get; private set; }
        internal bool Finished => Frame.Winner != null;
        readonly LaneMatch match;
        readonly List<CombatEvent> events = new List<CombatEvent>();
        readonly Dictionary<string, Unit> previous = new Dictionary<string, Unit>();
        readonly Dictionary<string, LaneShot> lastShots = new Dictionary<string, LaneShot>();
        readonly Dictionary<string, Unit> units = new Dictionary<string, Unit>();

        internal LaneObservation(RuleCatalog catalog, string mapId)
        {
            mapId = RuleCatalog.ForSelection(mapId);
            if (mapId != Arena && mapId != Sanctuary) throw new ArgumentException("请选择三路地图");
            MapId = mapId;
            Map = NetworkProjection.Map(catalog, mapId);
            match = new LaneMatch(catalog, mapId);
            Frame = match.Snapshot();
            Project();
        }

        void MessageNow(string text)
        {
            Message = text;
            MessageAt = Frame.Tick;
        }

        internal bool Reinforce(string side)
        {
            if (Finished || (side != "A" && side != "E")) return false;
            // Reserve 3 lanes x 4 slots. Manual reinforcements bypass the
            // normal wave timer, so limit the button to the natural capacity.
            if (BlueMinions + RedMinions + 12 > 160)
            {
                MessageNow("兵力已满，请等待交战后再增援");
                return false;
            }
            match.Reinforce(side);
            if (side == "A") BlueCalls++; else RedCalls++;
            Frame = match.Snapshot();
            events.Clear();
            Project();
            MessageNow((side == "A" ? "蓝方" : "红方") + "增援 · 三路各 4 名士兵");
            return true;
        }

        internal void Advance(int count)
        {
            if (Finished || count <= 0) return;
            events.Clear();
            for (int step = 0; step < count && !Finished; ++step)
            {
                match.Step();
                Frame = match.Snapshot();
                // Lane events only survive one step. Keep their original times
                // even if several fixed steps are drawn together at fast speed.
                foreach (var e in Frame.Events)
                {
                    if (e.Type == "hit") Hits++;
                    else if (e.Type == "minionDeath") Deaths++;
                    else if (e.Type == "towerDestroyed")
                        MessageNow((e.Team == "A" ? "蓝方" : "红方") + "防御塔被摧毁");
                    previous.TryGetValue(e.From ?? "", out var source);
                    float x = (float)(e.X ?? 0), z = (float)(e.Z ?? 0);
                    events.Add(new CombatEvent {
                        id = e.Id, time = (float)Frame.TimeSeconds, type = e.Type, from = e.From,
                        to = e.To, minion = e.Type == "minionDeath" ? e.Subject : null,
                        n = (float)e.Amount, x = x, z = z, tx = x, tz = z,
                        ox = source?.x ?? x, oz = source?.z ?? z, slot = -1, audioSlot = -1
                    });
                }
            }
            Project();
        }

        void Project()
        {
            var bodies = new Unit[Frame.Units.Length];
            BlueMinions = RedMinions = BlueTowers = RedTowers = 0;
            units.Clear();
            for (int i = 0; i < bodies.Length; ++i)
            {
                var u = Frame.Units[i];
                bool blue = u.Team == "A";
                if (u.Kind == "base") { if (blue) BlueBase = u; else RedBase = u; }
                else if (u.Alive && u.Kind == "tower") { if (blue) BlueTowers++; else RedTowers++; }
                else if (u.Alive && u.Kind == "minion") { if (blue) BlueMinions++; else RedMinions++; }
                previous.TryGetValue(u.Id, out var last);
                float x = (float)u.X, z = (float)u.Z;
                float dx = last == null ? 0 : x - last.x, dz = last == null ? 0 : z - last.z;
                var actor = new Unit {
                    id = u.Id, name = u.Kind == "base" ? "核心" : u.Kind == "tower" ? "防御塔" :
                        u.Role == "siege" ? "攻城兵" : u.Role == "ranged" ? "远程兵" : "近战兵",
                    kind = u.Kind, role = u.Role, team = u.Team, alive = u.Alive, x = x, z = z,
                    hp = (float)u.Hp, maxHp = (float)u.MaxHp, stun = (float)u.Stun, speed = (float)u.Speed,
                    face = Math.Abs(dx) > .001f ? Math.Sign(dx) : last?.face ?? (blue ? 1 : -1),
                    anim = !u.Alive ? "die" : u.AttackEnd > Frame.TimeSeconds ? "attack" :
                        dx * dx + dz * dz > .000001f ? "move" : "idle"
                };
                bodies[i] = actor;
                units.Add(u.Id, actor);
            }
            var flights = new WorldEffect[Frame.Shots.Length];
            for (int i = 0; i < flights.Length; i++)
            {
                var shot = Frame.Shots[i];
                bool tracked = lastShots.TryGetValue(shot.Id, out var origin);
                if (!units.TryGetValue(shot.From, out var source)) previous.TryGetValue(shot.From, out source);
                // Shot position already accounts for flight progress.
                flights[i] = new WorldEffect {
                    id = shot.Id, owner = shot.From, slot = -1, team = source?.team, hero = "",
                    x = (float)shot.X, z = (float)shot.Z,
                    ox = (float)(tracked ? origin.X : shot.X), oz = (float)(tracked ? origin.Z : shot.Z)
                };
            }
            lastShots.Clear();
            foreach (var shot in Frame.Shots) lastShots[shot.Id] = shot;
            previous.Clear();
            foreach (var item in bodies) previous.Add(item.id, item);
            View = new Snapshot {
                time = (float)Frame.TimeSeconds, winner = Frame.Winner, units = bodies,
                events = events.ToArray(), flyingProjectiles195 = flights, vision = Array.Empty<WorldEffect>()
            };
        }

        // Both mirrored routes run from negative to positive X+Z. Retain the
        // observer's own side across a wipe, falling back to its outer tower.
        internal LaneUnit Front(string lane, string side)
        {
            LaneUnit best = side == "A" ? BlueBase : RedBase;
            double score = double.MinValue;
            foreach (var u in Frame.Units)
            {
                if (u.Lane != lane || u.Team != side || !u.Alive) continue;
                double candidate = (side == "A" ? 1 : -1) * (u.X + u.Z);
                if (candidate <= score) continue;
                score = candidate;
                best = u;
            }
            return best;
        }
    }
}
