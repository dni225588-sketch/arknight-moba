using System;
using AshRules;
using UnityEngine;

namespace AshLan
{
    public sealed partial class LanClient
    {
        LaneObservation lanes;
        bool lanesPaused;
        int lanesSpeed;
        string lanesFollow, lanesSide;
        Vector2 lanesCenter;
        static readonly string[] LaneIds = { "top", "mid", "bot" };
        static readonly string[] LaneLabels = { "上路", "中路", "下路" };

        void ReplaceTrainingField(MapData map)
        {
            battlefield?.Dispose();
            battlefield = null;
            PrepareBattleFloor(map);
            battlefield = new Battlefield(arenaCamera, map, arena.Texture) { SmoothMovement = true, ReduceFlashes = LessFlash, MinimapMedia = media };
        }

        // Keep the paused dummy authority intact. Only its presentation and
        // fixed-step accumulator are replaced while inspecting another map.
        void EnterLanes(string mapId)
        {
            if (!duelSetup || duelLibrary || duelPlayback != null || rulesDuel != null) return;
            try
            {
                var next = new LaneObservation(frontRules, mapId);
                bool same = lanes?.MapId == mapId;
                lanes = next;
                if (!same)
                {
                    ReplaceTrainingField(lanes.Map);
                    StartCoroutine(PrepareWave(battlefield));
                }
                ResetDuelView();
                lanesPaused = false;
                lanesSpeed = 2;
                lanesSide = "A";
                lanesFollow = "mid";
                battlefield.SetCameraScale(.86f);
                SyncLanes(true);
                previousClockTime = ClockTime();
            }
            catch (Exception e) { LeaveLanes(e.Message); Debug.LogException(e); }
        }

        void LeaveLanes(string message = "")
        {
            try
            {
                lanes = null;
                ReplaceTrainingField(NetworkProjection.Map(frontRules, PreviewMap));
                ResetDuelView();
                notice = message;
            }
            catch (Exception e) { CloseLocal(); notice = e.Message; Debug.LogException(e); }
        }

        void SyncLanes(bool jump = false)
        {
            battlefield.Sync(lanes.View, "A", "");
            if (lanesFollow == null) return;
            var target = lanes.Front(lanesFollow, lanesSide);
            var focus = new Vector2((float)target.X, (float)target.Z);
            if (jump || (focus - lanesCenter).sqrMagnitude > 34 * 34) lanesCenter = focus;
            else lanesCenter = Vector2.Lerp(lanesCenter, focus, .34f);
            battlefield.LookAtGround(lanesCenter.x, lanesCenter.y);
        }

        void StepLanes(int count)
        {
            if (lanes.Finished || count < 1) return;
            lanes.Advance(count);
            SyncLanes();
        }

        void ReinforceLanes(string side)
        {
            if (lanes.Reinforce(side)) SyncLanes();
        }

        void UpdateLanes()
        {
            if (BlockBattleInput) return;
            if (Input.GetKeyDown(KeyCode.Escape)) { RequestBattleExit(ExitDestination.LanesMenu); return; }
            if (!TouchInterface && Input.GetKeyDown(KeyCode.Space)) lanesPaused = !lanesPaused;
            long now = ClockTime();
            long elapsed = Math.Max(0L, now - previousClockTime);
            previousClockTime = now;
            if (lanesPaused || lanes.Finished || mobileGate.Blocked) return;
            // Don't fast-forward through a stalled desktop or a mobile resume.
            long scaled = Math.Min(elapsed, TimeSpan.TicksPerSecond / 5) * lanesSpeed;
            StepLanes(rulesClock.Advance(TimeSpan.FromTicks(scaled), 32));
        }

        void InspectLanes(Rect mini, Vector2 pixel)
        {
            if (!mini.Contains(pixel)) return;
            lanesFollow = null;
            float x = (pixel.x - mini.center.x) * (2 * lanes.Map.halfX / mini.width);
            float z = (mini.center.y - pixel.y) * (2 * lanes.Map.halfZ / mini.height);
            battlefield.LookAtGround(x, z);
        }

        void DrawLaneTeam(Rect area, bool blue)
        {
            var core = blue ? lanes.BlueBase : lanes.RedBase;
            var ink = blue ? BattleBlue : BattleRed;
            int towers = blue ? lanes.BlueTowers : lanes.RedTowers;
            int soldiers = blue ? lanes.BlueMinions : lanes.RedMinions;
            float health = core.MaxHp > 0 ? Mathf.Clamp01((float)(core.Hp / core.MaxHp)) : 0;
            string team = blue ? "蓝方" : "红方";
            var bar = new Rect(area.x, area.yMax - 5, area.width, 4);
            DeployFill(bar, BattleBand);
            DeployFill(new Rect(bar.x, bar.y, bar.width * health, bar.height), ink);
            BattleLabel(new Rect(area.x, area.y, area.width, 20),
                $"{team}   {towers} 塔    {soldiers} 兵", battleText, ink);
            BattleLabel(new Rect(area.x, area.y + 18, area.width, 19),
                $"核心 {Math.Ceiling(core.Hp)}    {(core.Protected ? "受保护" : core.Alive ? "可攻击" : "摧毁")}",
                battleSmall, BattleWhite);
        }

        void DrawLanes(float width, float height)
        {
            float side = Mathf.Clamp(height - 260, 150, Mathf.Min(310, width * .34f));
            var field = new Rect(side + 14, 46, width - side - 14, Mathf.Max(1, height - 88));
            var map = new Rect(7, 49, side, side);
            var state = lanes.Frame;
            TrainingViewport(field);
            DeployFill(new Rect(0, 0, field.x, height), BattlePaper);
            DeployFill(new Rect(field.x, 0, field.width, field.y), BattlePaper);
            DeployFill(new Rect(field.x, field.yMax, field.width, height - field.yMax), BattlePaper);
            bool sanctuary = lanes.MapId == LaneObservation.Sanctuary;
            BattleLabel(new Rect(9, 5, 150, 34), "C#   /   兵线推演", battleText, BattleWhite);
            float right = width - 308;
            if (BattleButton(new Rect(151, 5, 90, 34), "圣堂遗迹", sanctuary) && !sanctuary)
            { EnterLanes(LaneObservation.Sanctuary); return; }
            if (BattleButton(new Rect(245, 5, 104, 34), "潮痕遗迹", !sanctuary) && sanctuary)
            { EnterLanes(LaneObservation.Arena); return; }
            BattleLabel(new Rect(353, 5, right - 356, 34), DuelTime(state.Tick), battleCenter, BattleGold);
            if (BattleButton(new Rect(right, 5, 68, 34), lanes.Finished ? "已结束" : lanesPaused ? "继续" : "暂停",
                lanesPaused) && !lanes.Finished) lanesPaused = !lanesPaused;
            if (BattleButton(new Rect(right + 72, 5, 63, 34), lanesSpeed + " 倍速"))
                lanesSpeed = lanesSpeed == 8 ? 1 : lanesSpeed * 2;
            if (BattleButton(new Rect(right + 139, 5, 73, 34), "重开"))
            { EnterLanes(lanes.MapId); return; }
            if (BattleButton(new Rect(right + 216, 5, 86, 34), "训练菜单"))
            { RequestBattleExit(ExitDestination.LanesMenu); return; }

            battlefield.DrawMinimap(map, "A", "");
            var ev = Event.current;
            if (ev.type == EventType.MouseDown && ev.button == 0 && map.Contains(ev.mousePosition))
            {
                InspectLanes(map, ev.mousePosition);
                ev.Use();
            }
            if (ev.type == EventType.Repaint) battlefield.Overlay(field, "A", "", null, false, null);
            float y = map.yMax + 4;
            BattleLabel(new Rect(7, y, side, 22), "点小地图定位  ·  选择路线跟随", battleKey, BattleDim);
            float part = (side - 8) / 3;
            for (int i = 0; i < LaneIds.Length; i++)
            {
                if (!BattleButton(new Rect(7 + i * (part + 4), y + 25, part, 32), LaneLabels[i],
                    lanesFollow == LaneIds[i])) continue;
                lanesFollow = LaneIds[i];
                SyncLanes(true);
            }
            DrawLaneTeam(new Rect(9, y + 63, side - 4, 45), true);
            DrawLaneTeam(new Rect(9, y + 114, side - 4, 45), false);
            float next = Mathf.Max(0, (float)state.NextWave);
            string wave = lanes.Finished ? "核心被摧毁" : $"第 {state.Wave} 波    距出兵 {next:0.0} 秒";
            var info = new Rect(field.x + 8, field.y + 8, 207, 29);
            DeployFill(info, BattlePaper);
            BattleLabel(info, wave, battleKey, BattleWhite);
            if (BattleButton(new Rect(field.xMax - 182, field.y + 8, 84, 30), "跟随蓝方", lanesSide == "A" && lanesFollow != null))
            { lanesSide = "A"; lanesFollow = lanesFollow ?? "mid"; SyncLanes(true); }
            if (BattleButton(new Rect(field.xMax - 94, field.y + 8, 84, 30), "跟随红方", lanesSide == "E" && lanesFollow != null))
            { lanesSide = "E"; lanesFollow = lanesFollow ?? "mid"; SyncLanes(true); }
            float bottom = height - 37;
            float half = (side - 4) / 2;
            if (!lanes.Finished)
            {
                if (BattleButton(new Rect(7, bottom, half, 33), "增援蓝方")) ReinforceLanes("A");
                if (BattleButton(new Rect(11 + half, bottom, half, 33), "增援红方")) ReinforceLanes("E");
            }
            string result = lanes.Finished ? (state.Winner == "A" ? "蓝方" : "红方") + "胜利 · 核心被摧毁" :
                state.Tick - lanes.MessageAt <= 90 && !string.IsNullOrEmpty(lanes.Message) ? lanes.Message :
                $"全图观战 · 无英雄、野怪或 AI    增援 {lanes.BlueCalls} / {lanes.RedCalls}";
            BattleLabel(new Rect(field.x + 8, bottom, field.width - 139, 33), result, battleSmall,
                lanes.Finished ? BattleGold : BattleWhite);
            if (BattleButton(new Rect(width - 122, bottom, 116, 33), "推进 1 秒") && !lanes.Finished)
            { lanesPaused = true; StepLanes(20); }
        }
    }
}
