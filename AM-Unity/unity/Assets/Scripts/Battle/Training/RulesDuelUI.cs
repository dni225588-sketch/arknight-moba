using System;
using AshRules;
using UnityEngine;

namespace AshLan
{
    public sealed partial class LanClient
    {
        // Keep the original single-player match paused, so the player can come
        // back to exactly the same dummy, damage counter and cooldowns.
        bool duelSetup;
        RulesDuelSession rulesDuel;
        DuelSnapshot drawnDuel;
        string duelAddress = "127.0.0.1";
#if UNITY_EDITOR || UNITY_STANDALONE_WIN
        bool manualDuelTicks;
#endif

        string CloseRulesDuel()
        {
            ClearBattleExit();
            string message = FinishDuelRecording();
            lanes = null;
            CloseDuelPlayback();
            ClearDuelControls();
            rulesDuel?.Dispose();
            rulesDuel = null;
            drawnDuel = null;
            duelSetup = false;
            return message;
        }

        void OpenDuelSetup(string message = "")
        {
            if (rulesDuel == null && !duelSetup && string.IsNullOrEmpty(message)) duelHasLanes = false;
            string saved = CloseRulesDuel();
            CancelPointerDrag();
            previewMode = PreviewAim.None;
            movement = default;
            rulesTraining.Move(PreviewSeat, 0, 0);
            media.Reset();
            duelSetup = true;
            notice = string.IsNullOrEmpty(message) ? saved : message;
        }

        void StartRulesDuel(DuelRole role, int loopbackPort = -1)
        {
            try
            {
                CloseRulesDuel();
                rulesDuel = new RulesDuelSession(frontRules, frontCatalog, role, duelAddress,
                    duelBlueSpells, duelRedSpells, loopbackPort, lanes: duelHasLanes, record: recordDuel);
                ResetDuelView();
                SyncRulesDuel();
            }
            catch (Exception e) { OpenDuelSetup(e.Message); }
        }

        void ResetDuelView()
        {
            notice = "";
            CancelPointerDrag();
            ClearDuelControls();
            movement = default;
            drawnDuel = null;
            rulesClock = new FixedStepClock();
            previousClockTime = ClockTime();
            media.Reset();
            if (rulesDuel != null) PrepareDuelSkills();
            battlefield.ResetPresentation();
        }

        void ResumeRulesTraining()
        {
            CloseRulesDuel();
            ResetDuelView();
            SyncRulesTraining();
            ConfigureBattleCamera();
        }

        void SyncRulesDuel()
        {
            if (!rulesDuel.Ready || drawnDuel == rulesDuel.State) return;
            var s = rulesDuel.State;
            var id = rulesDuel.PlayerId;
            var view = RulesDuelView.Convert(s, rulesDuel.Team, drawnDuel);
            foreach (var unit in view.units)
                if (unit.id == id) unit.range = (float)(rulesDuel.Self.Eyja?.Range ?? duelBaseRange);
            battlefield.Sync(view, rulesDuel.Team, id);
            if (drawnDuel == null)
            {
                media.Prime(view, id);
                ConfigureBattleCamera();
            }
            else
            {
                media.Play(view, id);
                if (battlefield.CameraLocked && rulesDuel.Self.Alive && Array.Exists(drawnDuel.Units, u => u.Id == id && !u.Alive))
                    battlefield.RecenterCamera();
            }
            if (rulesDuel.Role == DuelRole.Guest && s.Private != null && drawnDuel?.Private != null &&
                s.Private.ActionSequence > drawnDuel.Private.ActionSequence)
                notice = s.Private.Accepted ? (duelStore ? "交易已确认" : "") : "房主拒绝指令，请检查状态、距离或余额";
            drawnDuel = s;
            if (s.Ended) ClearDuelControls();
            if (!rulesDuel.Self.Alive || rulesDuel.Self.Stun > 0)
            { previewMode = PreviewAim.None; duelAimedSlot = -1; }
        }

        bool DuelOrder(BattleOrder order)
        {
            if (order.type == "moveTo") SteerCursorAttack();
            else
            {
                if (order.action == "cursorAttack") order.resumeMove |= resumeBufferedMove;
                resumeBufferedMove = pendingCursorAttack = false;
                queuedTouchTarget = null;
            }
            previewMode = PreviewAim.None;
            duelAimedSlot = -1;
            var stick = mobileTouches.Move;
            bool steering = TouchInterface && order.type == "attack" && stick != Vector2.zero;
            if (steering)
            {
                order.action = "cursorAttack";
                order.resumeMove = true;
            }
            bool accepted = rulesDuel.Submit(order);
            if (accepted && steering)
            {
                RecordAttackStick(stick, rulesDuel.HasAuthority);
                rulesDuel.Submit(new BattleOrder { type = "move", x = stick.x, z = stick.y });
            }
            notice = accepted ? "" : "当前无法执行该指令";
            return accepted;
        }

        void DuelSwitch()
        {
            if (rulesDuel.Role != DuelRole.Local) return;
            rulesDuel.SwitchSeat();
            ResetDuelView();
            SyncRulesDuel();
        }

        void DuelMeet()
        {
            // A local shortcut is two normal move orders. A TCP peer can never
            // steer the other seat. Nobody teleports or ignores collision.
            for (int i = 0; i < (rulesDuel.Role == DuelRole.Local ? 2 : 1); i++)
            {
                float at = rulesDuel.Team == "A" ? -3 : 3;
                DuelOrder(new BattleOrder { type = "moveTo", x = at, z = at });
                if (rulesDuel.Role == DuelRole.Local) rulesDuel.SwitchSeat();
            }
        }

        bool DuelAttack(string requested = null)
        {
            if (rulesDuel.HasLanes || rulesDuel.State.Companions != null) return AttackVisibleTarget(requested);
            var target = rulesDuel.Enemy;
            if (target == null || !target.Alive || requested != null && target.Id != requested)
            { notice = "视野内没有可攻击的敌人"; return false; }
            return DuelOrder(new BattleOrder { type = "attack", target = target.Id });
        }

        void DuelSkill(bool keyboard, int slot = 0, bool upgrade = false)
        {
            var me = rulesDuel.Self;
            var skills = DuelSkills;
            if (skills == null || slot < 0 || slot > 3) return;
            duelAimedSlot = -1;
            if (upgrade || slot == 3 || skills.Ranks[slot] == 0)
            {
                previewMode = PreviewAim.None;
                if (skills.CanLearn[slot]) DuelOrder(new BattleOrder { type = "learn", i = slot });
                else notice = skills.Points == 0 ? "升级后可获得技能点" : "等级不足或技能已满级";
                return;
            }
            bool cancel = previewAim && duelSkillSlot == slot;
            previewMode = PreviewAim.None;
            notice = "";
            if (cancel) return;
            if (!skills.CanCast[slot])
            {
                notice = !me.Alive ? "阵亡中" : me.Stun > 0 ? "眩晕中" : me.Cast != null ? "正在施法" :
                    me.Eyja?.RRemaining > 0 && slot == 0 ? "火山期间无法召唤随行星术师" :
                    skills.Cooldowns[slot] > 0 ? "技能冷却中" : me.Mp < skills.ManaCosts[slot] ?
                    $"需要 {skills.ManaCosts[slot]:0} 法力" : me.Eyja == null ? "需要满剑意" : "当前无法施法";
                return;
            }
            if (me.Eyja != null && slot != 1)
            {
                DuelOrder(new BattleOrder { type = "skill", i = slot });
                return;
            }
            duelSkillSlot = slot;
            previewMode = PreviewAim.Skill;
            if (keyboard) ResetCursorAttack();
        }

        void DesktopDuelClick(Point point, Unit enemy)
        {
            if (Event.current.button == 1)
            {
                previewMode = PreviewAim.None;
                duelAimedSlot = -1;
                DuelPoint(point,enemy);
            }
            else if (DuelAiming || enemy != null) DuelPoint(point,enemy);
        }

        void DuelPoint(Point point, Unit enemy)
        {
            if (duelStore || rulesDuel.State.Ended) return;
            if (duelAimedSlot >= 0)
                DuelOrder(new BattleOrder { type = "summon", i = duelAimedSlot, p = point });
            else if (previewAim)
                DuelOrder(new BattleOrder { type = "skill", i = duelSkillSlot, p = point });
            else if (enemy != null) DuelAttack(enemy.id);
            else if (!TouchInterface) DuelOrder(new BattleOrder { type = "moveTo", x = point.x, z = point.z });
        }

        Rect DuelMini(Rect area)
        {
            float size = Mathf.Clamp(area.height * .32f, 80, 144);
            if(TouchInterface && largeMini)size=Mathf.Max(size,Mathf.Min(area.height*.49f,area.height-220));
            return new Rect(8, TouchInterface ? area.y + 6 : area.yMax - size - 8, size, size);
        }

        void DuelInput()
        {
            if (Input.GetKeyDown(KeyCode.Tab) && rulesDuel.Role == DuelRole.Local) { DuelSwitch(); return; }
            if (Input.GetKeyDown(KeyCode.B) || MouseScheme && Input.GetKeyDown(KeyCode.P) ||
                duelStore && Input.GetKeyDown(KeyCode.Escape))
            { ToggleDuelStore(); return; }
            ReadBattleCamera(duelStore || cancelMovement || Input.GetKeyDown(KeyCode.Escape),true);
            if(battlefield.ChoosingMapPing || pingInputFrame==Time.frameCount){ReadDuelMotion(KeyboardDirection());return;}
            if (duelStore) { ResetCursorAttack(); return; }
            if (Input.GetKeyDown(KeyCode.Escape)) { previewMode = PreviewAim.None; duelAimedSlot = -1; }
            if (Input.GetKeyDown(KeyCode.Alpha1) || Input.GetKeyDown(MouseScheme ? KeyCode.D : KeyCode.F)) DuelSummon(0);
            if (Input.GetKeyDown(KeyCode.Alpha2) || Input.GetKeyDown(MouseScheme ? KeyCode.F : KeyCode.G)) DuelSummon(1);
            if (Input.GetKeyDown(KeyCode.M)) DuelMeet();
            if (Input.GetKeyDown(KeyCode.V)) DuelAttack();
            else if (ReadCursorAttack() && !DuelAiming && !Input.GetKeyDown(KeyCode.Q) &&
                !Input.GetKeyDown(KeyCode.W) && !Input.GetKeyDown(KeyCode.E))
            {
                var area = TrainingPointerArea(out var cursor);
                if (!DuelMini(area).Contains(cursor) && !DuelHotbar(area).Contains(cursor))
                {
                    var target = CursorTarget(area, cursor, rulesDuel.PlayerId);
                    if (target != null) DuelOrder(new BattleOrder { type = "attack", action = "cursorAttack", target = target.id, resumeMove = SustainCursorAttack });
                }
            }
            bool learn = Input.GetKey(KeyCode.LeftControl) || Input.GetKey(KeyCode.RightControl);
            if (Input.GetKeyDown(KeyCode.Q)) DuelSkill(true, 0, learn);
            if (Input.GetKeyDown(MouseScheme ? KeyCode.W : KeyCode.E)) DuelSkill(true, 1, learn);
            if (Input.GetKeyDown(MouseScheme ? KeyCode.E : KeyCode.R)) DuelSkill(true, 2, learn);
            if (learn && Input.GetKeyDown(KeyCode.T)) DuelSkill(true, 3);
            if (TouchInterface) ReadTrainingTouches(true);
            ReadDuelMotion(KeyboardDirection());
        }

        void ReadDuelMotion(Vector2 dir)
        {
            if (TouchInterface && mobileTouches.Move != Vector2.zero) dir = mobileTouches.Move;
            dir = cancelMovement ? Vector2.zero : Vector2.ClampMagnitude(dir, 1);
            if (movement.Read(dir, Time.unscaledTime, rulesDuel.HasAuthority, cancelMovement))
                rulesDuel.Submit(new BattleOrder { type = "move", x = dir.x, z = dir.y });
            cancelMovement = false;
        }

        void UpdateRulesDuel()
        {
#if UNITY_EDITOR || UNITY_STANDALONE_WIN
            if (manualDuelTicks) return;
#endif
            if (lanes != null)
            {
                try { UpdateLanes(); }
                catch (Exception error) { LeaveLanes(error.Message); Debug.LogException(error); }
                return;
            }
            if (duelPlayback != null) { UpdateDuelPlayback(); return; }
            if (duelSetup) return;
            try
            {
                bool ready = rulesDuel.Ready;
                rulesDuel.Pump();
                if (!rulesDuel.Ready) { previousClockTime = ClockTime(); return; }
                if (!ready) { ResetDuelView(); SyncRulesDuel(); }
                if (rulesDuel.State.Ended) { SyncRulesDuel(); return; }
                if (!BlockBattleInput) DuelInput();
                if (rulesDuel.HasAuthority)
                {
                    long now = ClockTime();
                    int steps = rulesClock.Advance(TimeSpan.FromTicks(Math.Max(0, now - previousClockTime)), 24);
                    previousClockTime = now;
                    if (steps > 0)
                    {
                        rulesDuel.Advance(1);
                        if (movement.AfterTick()) rulesDuel.Submit(new BattleOrder { type = "move" });
                        rulesDuel.Advance(steps - 1);
                    }
                }
                SyncRulesDuel();
            }
            catch (Exception e) { OpenDuelSetup(e.Message); }
        }

        void DrawDuelSetup(float width, float height)
        {
            DeployFill(new Rect(0, 0, width, height), BattlePaper);
            float w = Mathf.Min(600, width - 24), left = (width - w) / 2, top = Mathf.Max(4, (height - (duelSetup ? 396 : 318)) / 2);
            BattleLabel(new Rect(left, top, w, 28), "机关直道   /   双人训练   1v1", battleCenter, BattleWhite);
            BattleLabel(new Rect(left, top + 27, w, 24), $"蓝方 陈 · 剑意    /    红方 艾雅法拉 · 星术师    /    {SkillKeys}", battleCenter, BattleGold);
            if (duelSetup) DrawDuelMode(left, top + 54, w);
            else BattleLabel(new Rect(left, top + 56, w, 24), duelHasLanes ? "兵线推塔 · 先拆塔，再击破核心" :
                "无兵线 · 仅干员对战，阵亡后自动复活", battleKey, BattleDim);
            float half = (w - 8) / 2;
            if (duelSetup)
            {
                DrawDuelSpells(left, top + 85, w);
                top += 40;
                if (BattleButton(new Rect(left, top + 92, w, 36), TouchInterface ? "本机轮换    点「换边」切换双方" : "本机轮换    Tab 切换双方", true))
                { StartRulesDuel(DuelRole.Local); return; }
                BattleLabel(new Rect(left, top + 140, 130, 28), "房主 IP 或 IP:端口", battleText, BattleWhite);
                duelAddress = GUI.TextField(new Rect(left + 132, top + 140, w - 132, 28), duelAddress, 128);
                if (BattleButton(new Rect(left, top + 178, half, 36), "创建训练房 · 蓝方"))
                { StartRulesDuel(DuelRole.Host); return; }
                if (BattleButton(new Rect(left + half + 8, top + 178, half, 36), "加入训练房 · 红方"))
                { StartRulesDuel(DuelRole.Guest); return; }
                if (BattleButton(new Rect(left, top + 221, half, 32), recordDuel ? "录制本机和房主局 · 开" : "录制本机和房主局 · 关", recordDuel))
                { recordDuel = !recordDuel; notice = ""; }
                if (BattleButton(new Rect(left + half + 8, top + 221, half, 32), "C# 训练录像"))
                { OpenDuelLibrary(); return; }
                top += 38;
                BattleLabel(new Rect(left, top + 224, w, 30), string.IsNullOrEmpty(notice) ?
                    $"同版本训练房 · 默认 TCP {NativeRoom.DuelPort} · 两人就绪后开始" : notice,
                    battleKey, string.IsNullOrEmpty(notice) ? BattleDim : notice == DuelSaved ? BattleBlue : BattleRed);
            }
            else
            {
                bool host = rulesDuel.Role == DuelRole.Host;
                string status = rulesDuel.Paused ? "正在恢复连接，训练暂停" :
                    host ? "已创建蓝方训练房，等待红方加入" : "正在连接房主 " + duelAddress;
                BattleLabel(new Rect(left, top + 100, w, 30), status, battleCenter, BattleBlue);
                if (host)
                {
                    localAddresses ??= LanAddresses();
                    if (localAddresses.Length == 0)
                        BattleLabel(new Rect(left, top + 134, w, 26), $"请分享本机 IP 和端口 {rulesDuel.RoomPort}", battleKey, BattleDim);
                    else
                    {
                        addressIndex %= localAddresses.Length;
                        var hostIp = NativeRoom.LanEndpoint(localAddresses[addressIndex], rulesDuel.RoomPort, NativeRoom.DuelPort);
                        BattleLabel(new Rect(left, top + 134, w - 165, 30), hostIp, battleKey, BattleWhite);
                        if (BattleButton(new Rect(left + w - 81, top + 134, 81, 30),
                            Time.realtimeSinceStartup < copiedUntil ? "已复制" : "复制地址"))
                        { GUIUtility.systemCopyBuffer = hostIp; copiedUntil = Time.realtimeSinceStartup + 1.6f; }
                        if (localAddresses.Length > 1 && BattleButton(new Rect(left + w - 162, top + 134, 77, 30), "切换地址"))
                        { addressIndex = (addressIndex + 1) % localAddresses.Length; copiedUntil = 0; }
                    }
                }
                else BattleLabel(new Rect(left, top + 134, w, 26), $"TCP {rulesDuel.RoomPort}   /   房主负责推进对局", battleKey, BattleDim);
                if (LeaveButton(new Rect(left, top + 178, w, 36), "离开训练房"))
                {
                    if (rulesDuel.State != null) RequestBattleExit(ExitDestination.DuelSetup);
                    else OpenDuelSetup();
                    return;
                }
            }
            float back = duelSetup ? (w - 16) / 3 : half;
            if (BattleButton(new Rect(left, top + 268, back, 36), "返回假人训练"))
            {
                if (rulesDuel?.State != null) RequestBattleExit(ExitDestination.DummyTraining);
                else ResumeRulesTraining();
                return;
            }
            if (duelSetup && BattleButton(new Rect(left + back + 8, top + 268, back, 36), "三路兵线推演"))
            { EnterLanes(options.map==LaneObservation.Arena ? LaneObservation.Arena : LaneObservation.Sanctuary); return; }
            if (LeaveButton(new Rect(left + w - back, top + 268, back, 36), "返回大厅")) RequestBattleExit();
        }

        void DrawRulesDuel(float width, float height)
        {
            PrepareBattleStyles();
            if (lanes != null) { DrawLanes(width, height); return; }
            if (duelPlayback != null) { DrawDuelPlayback(width, height); return; }
            if (duelLibrary) { DrawDuelLibrary(width, height); return; }
            if (duelSetup || !rulesDuel.Ready) { DrawDuelSetup(width, height); return; }
            if (rulesDuel.State.Ended) { DrawLaneResult(width, height); return; }
            if (duelStore) { DrawDuelStore(width, height); return; }
            var me = rulesDuel.Self;
            bool local = rulesDuel.Role == DuelRole.Local;
            bool blue = me.Team == "A";
            string role = local ? "本机" : blue ? "房主" : "客人";
            DeployFill(new Rect(0, 0, width, 62), BattlePaper);
            string mode = rulesDuel.HasLanes ? "推塔" : "1v1";
            BattleLabel(new Rect(8, 2, width - 416, 30), $"{mode} · {role} / {(blue ? "陈" : "艾雅法拉")}    {DuelTime(rulesDuel.State.Tick)}", battleText, blue ? BattleBlue : BattleRed);
            float x = width - 408;
            if (BattleButton(new Rect(x, 3, 82, 28), TouchInterface ? "会合" : "会合 M")) DuelMeet();
            if (BattleButton(new Rect(x + 86, 3, 88, 28), TouchInterface ? "普攻" : "普攻 V")) DuelAttack();
            if (local && BattleButton(new Rect(x + 178, 3, 76, 28), TouchInterface ? "换边" : "换边 Tab")) { DuelSwitch(); return; }
            if (BattleButton(new Rect(x + 258, 3, 72, 28), "训练房")) { RequestBattleExit(ExitDestination.DuelSetup); return; }
            if (LeaveButton(new Rect(x + 334, 3, 74, 28), "返回大厅")) { RequestBattleExit(); return; }
            string life = !me.Alive ? $"复活还需 {me.Respawn:0.0} 秒" :
                $"HP {me.Hp:0}/{me.MaxHp:0}   MP {me.Mp:0}   {(me.Stun > 0 ? "眩晕" : "")}";
            string target = rulesDuel.Enemy == null ? "对手不可见" : !rulesDuel.Enemy.Alive ? "对手已阵亡" : $"对手 HP {rulesDuel.Enemy.Hp:0}";
            if (rulesDuel.State.Private?.VisibleEnemyShield > 0) target += $" + {rulesDuel.State.Private.VisibleEnemyShield:0} 盾";
            string cancelHint = TouchInterface ? "点取消可中止" : "左键确认，右键移动，Esc 取消";
            string hint = duelAimedSlot >= 0 ? "点地闪现，" + cancelHint :
                previewAim ? $"点地释放 {duelSkillNames[duelSkillSlot]}，" + cancelHint :
                !string.IsNullOrEmpty(notice) ? notice : DuelCombatHint(me);
            string status = rulesDuel.HasLanes ? LaneStatus(me, life, hint) :
                $"{rulesDuel.State.TimeSeconds:0.0}s    {life}   击杀 {me.Kills} / 阵亡 {me.Deaths}    {target}    {hint}";
            BattleLabel(new Rect(8, 33, width - 16, 26), status, battleSmall, BattleWhite);

            var area = new Rect(0, 62, width, Mathf.Max(1, height - 62));
            var mini = DuelMini(area);
            var blocked = rulesDuel.Loadout == null ? default : DuelHotbar(area);
            TrainingViewport(area);
            var e = Event.current;
            if (!TouchInterface && e.type == EventType.MouseDown && e.button <= 1 &&
                area.Contains(e.mousePosition) && !blocked.Contains(e.mousePosition))
            {
                if (mini.Contains(e.mousePosition))
                {
                    var point = battlefield.MinimapPoint(mini, e.mousePosition);
                    if (e.button == 0 && !DuelAiming)
                    {
                        if (!Input.GetKey(KeyCode.Space)) LookAtMinimap(point);
                    }
                    else DesktopDuelClick(point, null);
                    e.Use();
                }
            }
            Vector2? direction = null;
            bool pointPreview = TouchInterface;
#if UNITY_EDITOR || UNITY_STANDALONE_WIN
            pointPreview |= manualDuelTicks;
#endif
            if (pointPreview && previewAim && rulesDuel.Enemy?.Alive == true)
                direction = battlefield.GroundScreen(area, (float)rulesDuel.Enemy.X, (float)rulesDuel.Enemy.Z);
            var guide = previewAim ? duelShapes[duelSkillSlot] : duelAimedSlot >= 0 ? FlashGuide : null;
            if (TouchInterface && mobileTouches.Dragging)
                direction = DuelTouchPointer(area, out var pointer) ? pointer : (Vector2?)null;
            if (!DuelAiming && me.Alive && me.Eyja != null && (me.Eyja.QRemaining > 0 || me.Eyja.RRemaining > 0))
            {
                duelAutoRange.radius = (float)me.Eyja.AutoRange;
                guide = duelAutoRange;
                direction = battlefield.GroundScreen(area, (float)me.X, (float)me.Z);
            }
            string focus = TouchInterface ? (mobileTouches.Attacking ? touchFocus : queuedTouchTarget ??
                battlefield.LockedEnemy(battlefield.AttackSource(me.Id),battlefield.PortraitLock)?.id ?? attackLock) : null;
            if (TouchInterface && e.type==EventType.Repaint) PrepareTouchPortraits(TrainingLayout(area,true),me.Alive && !DuelAiming);
            battlefield.Overlay(area, me.Team, me.Id, focus ?? me.ChaseTarget, false, DesktopDuelClick, guide,
                groundOnly: DuelAiming, blocked: blocked, minimap: mini, touchAim: direction,
                touchControls: TouchInterface, attackStick: ShowAttackGuide ? mobileTouches.AttackDrag : (Vector2?)null);
            DrawDuelHotbar(area);
            if (TouchInterface) DrawDuelTouchControls(area);
        }
    }
}
