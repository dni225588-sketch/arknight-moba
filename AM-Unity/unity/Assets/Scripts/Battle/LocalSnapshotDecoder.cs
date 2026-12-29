using System;
using UnityEngine;

namespace AshLan
{
    // One decoder per VM, used on its owner thread. Published rows are read-only.
    // Never overwrite a published Snapshot while it may still be on screen.
    internal sealed class LocalSnapshotDecoder
    {
        [Serializable]
        sealed class Packet
        {
            public int sequence, basis;
            public Snapshot frame;
            public int[] units, roster, events;
        }

        int sequence;
        Snapshot previous;

        public void Reset()
        {
            sequence = 0;
            previous = null;
        }

        // Null requests a full frame at the current rule time, without another tick.
        public Snapshot Decode(string json)
        {
            Packet packet;
            try { packet = JsonUtility.FromJson<Packet>(json); }
            catch (ArgumentException) { return null; }
            var frame = packet?.frame;
            if (frame?.units == null || frame.roster == null || frame.events == null ||
                packet.sequence <= 0) return null;
            if (packet.basis != 0)
            {
                if (previous == null || packet.basis != sequence ||
                    !Expand(packet.units, previous.units, ref frame.units) ||
                    !Expand(packet.roster, previous.roster, ref frame.roster) ||
                    !Expand(packet.events, previous.events, ref frame.events)) return null;
            }
            previous = frame;
            sequence = packet.sequence;
            return frame;
        }

        // A positive slot is a one-based index in the preceding frame.
        // Zero consumes the next changed row. Slots also define removals and order.
        static bool Expand<T>(int[] slots, T[] prior, ref T[] changes)
        {
            if (slots == null || slots.Length < changes.Length) return false;
            var rows = slots.Length == changes.Length ? changes : new T[slots.Length];
            int next = 0;
            for (int i = 0; i < slots.Length; i++)
            {
                int slot = slots[i];
                if (slot == 0)
                {
                    if (next >= changes.Length) return false;
                    rows[i] = changes[next++];
                }
                else
                {
                    if ((uint)(slot - 1) >= prior.Length) return false;
                    rows[i] = prior[slot - 1];
                }
            }
            if (next != changes.Length) return false;
            changes = rows;
            return true;
        }
    }
}

#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
namespace AshLan
{
    // PM-01. A null report means use the existing scoreboard unchanged.
    public partial class Snapshot
    {
        public PostMatchReport257 post257;
    }

    [Serializable] public sealed class PostMatchReport257
    {
        public int schema, seconds;
        public string mode, winner;
        public PostMatchPlayer257[] players;
    }

    [Serializable] public sealed class PostMatchPlayer257
    {
        public string id, team, hero, role, grade, why, award;
        public int level, kills, deaths, assists, cs, gold, worth;
        public int damage, taken, building, epic, heals, shields, control;
        // Negative means not applicable. Rank zero is unranked.
        public int participation, score10, rank;
        public int[] points, weights;
        public string[] badges;
    }
}
#endif
