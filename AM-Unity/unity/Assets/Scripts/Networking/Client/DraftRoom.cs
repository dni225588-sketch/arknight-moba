using System;
using System.Linq;
using UnityEngine;

namespace AshLan
{
    [Serializable] public class DraftTurn
    {
        public string kind,team,seatId;
        public string[] seatIds;
        public bool Includes(string id)=>seatId==id || (seatIds!=null && Array.IndexOf(seatIds,id)>=0);
    }
    [Serializable] public class DraftSides
    {
        public string[] A,E;
        public string[] For(string team)=>(team=="A"?A:E)??Array.Empty<string>();
        public bool Has(string hero)=>Array.IndexOf(For("A"),hero)>=0 || Array.IndexOf(For("E"),hero)>=0;
    }
    [Serializable] public class DraftSwap
    {
        public string from,to;
        public int version;
    }
    [Serializable] public class DraftView
    {
        public int revision, turnIndex, remainingMs, turnMs, confirmMs, teamSize, banCount;
        public string phase,id;
        public DraftTurn turn;
        public DraftTurn[] sequence;
        public DraftSwap[] swaps;
        public Seat[] seats;
        public DraftSides bans,picks;
        public string[] available;
    }
    [Serializable] class DraftChoice
    {
        public string player,pick,draftId,swapAction,swapTarget;
        public int revision;
        public string[] summons,online;
    }
    [Serializable] class WebPick {public string type,draftId,hero,swapAction,swapTarget;public int revision;public string[] summons;}

    public sealed partial class LanClient
    {
        DraftView activeDraft;
        DraftView draftView
        {
            get=>activeDraft;
            set
            {
                bool playing=activeDraft!=null && activeDraft.phase!="complete";
                activeDraft=value;
                bool play=value!=null && value.phase!="complete";
                if(play!=playing)media?.SetDraftMusic(play);
            }
        }
        float draftRefresh,draftClock,draftPendingUntil;
        string draftPick;
        string[] draftSpells;
        bool draftDetails;
        Seat DraftMine => draftView?.seats?.FirstOrDefault(s=>s.id==LocalId);
        bool DraftTurnMine => draftView?.turn?.Includes(LocalId)==true;
        float DraftSeconds => Mathf.Max(0,draftClock-Time.realtimeSinceStartup);
        bool DraftPending => busy || Time.realtimeSinceStartup<draftPendingUntil;
        bool CanConfirmDraft => !DraftPending && DraftSeconds>0 && nativeRoom?.Reconnecting!=true &&
            (room==null || connected) && (draftView.phase=="confirm" ? DraftMine?.confirmed==false :
            DraftTurnMine && !string.IsNullOrEmpty(draftPick) && DraftBlock(draftPick)==null);

#if UNITY_STANDALONE_WIN
        bool SoloDraft110 => localMatch!=null && nativeRoom==null && room==null && playingReplay==null &&
            !connected && string.IsNullOrEmpty(token) && options.draft && !options.training && !options.trial &&
            !(options.seats?.Length>0) && !(options.scrim?.Length>0);

        bool ChooseLane110(string draftId,string lane)
        {
            if(!SoloDraft110 || busy || frontTransition || draftView?.teamSize!=5 || draftView.id!=draftId ||
                string.IsNullOrEmpty(lane) || draftView.remainingMs<=0)return false;
            var mine=Array.Find(draftView.seats,s=>s.id==LocalId);
            if(mine==null || mine.bot || !string.IsNullOrEmpty(mine.hero))return false;
            try
            {
                string update=localMatch.ChooseLane110(draftId,lane);
                if(string.IsNullOrEmpty(update))return false;
                SetDraft(update);
                return true;
            }
            catch(Exception e){notice=e.Message;return false;}
        }
#endif
        string BeginSelectedDraft()
        {
#if UNITY_STANDALONE_WIN
            if(SoloDraft110 && !TouchInterface)return localMatch.BeginSoloDraft110(options);
#endif
            return localMatch.BeginDraft(options);
        }

        void Deploy()
        {
            try
            {
                if(nativeRoom!=null)
                {
                    if(!nativeRoom.CanStart){notice="请等待所有队员准备并确认出战阵容。";return;}
                    options.seats=nativeRoom.Seats;
                }
                options.noLeaders=nativeRoom?.NoLeaders==true;
                if(options.draft && !options.trial)
                {
                    SetDraft(BeginSelectedDraft());return;
                }
                StartSelectedMatch();
            }catch(Exception e){notice=e.Message;}
        }

        void StartSelectedMatch()
        {
            bool fromDraft=draftView!=null;
            if(fromDraft)
            {
                nativeRoom?.CommitDraft(draftView.seats);
                var seat=DraftMine;
                if(seat!=null){options.hero=seat.hero;options.summons=(string[])seat.summons.Clone();}
            }
            draftView=null;
            if(fromDraft && nativeRoom==null && room==null){LaunchDeployment(false,true);return;}
            BeginLocal();
            if(localView!=null && nativeRoom?.Host==true)
            {
                // The host has the live walkable brush anchors. Send that
                // same geometry on both initial join and reconnect.
                bool deployedMap=activeMap.GrandSanctuary || activeMap.id==MapData.TideId ||
                    localView.balanceP0 && activeMap.id=="summoners-rift-14-1";
                string custom=deployedMap?JsonUtility.ToJson(new Config{map=activeMap}):
                    options.map.StartsWith("custom-")?JsonUtility.ToJson(new Config{map=localMatch.Map(options.map)}):null;
                nativeRoom.StartMatch(custom);nativeRoom.Publish(localMatch);
                foreach(var player in nativeRoom.Seats)
                    if(!nativeRoom.Connected(player.id))localMatch.Disconnect(player.id);
            }
        }

        void SetDraft(string json)
        {
            var state=JsonUtility.FromJson<DraftView>(json);
            ApplyDraft(state);
            if(nativeRoom?.Host==true)nativeRoom.DraftState(json);
            if(state.phase=="complete" && (nativeRoom==null || nativeRoom.Host))StartSelectedMatch();
        }

        void ApplyDraft(DraftView state)
        {
            if(state==null){draftView=null;return;}
            bool start=draftView==null || draftView.id!=state.id;
            if(!start && state.revision<draftView.revision)return;
            bool phase=start || draftView.phase!=state.phase;
            bool turn=phase || draftView.turnIndex!=state.turnIndex;
            if(!start && !turn && state.phase=="confirm" && state.revision>draftView.revision)
            {
                var previous=SwapFor(LocalId);
                var mine=Array.Find(state.seats,s=>s.id==LocalId);
                if(mine?.hero!=DraftMine?.hero)
                {
                    media?.StopSelection();
                    notice="已交换干员 · "+RosterHero(mine?.hero)?.name;
                }
                else if(previous!=null && !Array.Exists(state.swaps??Array.Empty<DraftSwap>(),o=>o.version==previous.version))
                    notice="交换申请已结束";
            }
            draftView=state;
            float deadline=Time.realtimeSinceStartup+state.remainingMs*.001f;
            // Repeated SSE snapshots must not reset the countdown on every frame.
            draftClock=turn?deadline:Mathf.Min(deadline,draftClock);
            if(phase)
            {
                draftPick=null;
                draftDetails=false;
                ResetRosterBrowser();
                supportSlot=0;
                notice="";
            }
            if(start)
            {
                editingSeat=false;
                leavePrompt=false;
                draftSpells=(string[])(DraftMine?.summons?.Length==2?DraftMine.summons:options.summons).Clone();
            }
            if(turn)media?.StopSelection();
            if(turn || DraftMine?.confirmed==true || !DraftTurnMine && state.phase=="pick")draftPendingUntil=0;
            if(draftPick!=null && DraftBlock(draftPick)!=null){draftPick=null;draftDetails=false;}
        }

        string DraftBlock(string hero)
        {
            if(draftView.bans?.Has(hero)==true)return "已禁用";
            if(draftView.picks?.Has(hero)==true)return "已选取";
            if(hero=="amiya" || hero=="weedy")return "仅预览";
            if(hero=="theresis" && draftView.phase!="ban" && DraftMine?.theresisTrialUnlocked!=true)return "试炼解锁";
            if(hero=="duke234" && draftView.phase!="ban" && DraftMine?.dukeTrialUnlocked!=true)return "试炼解锁";
            if(draftView.available==null || Array.IndexOf(draftView.available,hero)<0)return "不可选";
            return null;
        }

        DraftSwap SwapFor(string id)=>draftView?.swaps?.FirstOrDefault(o=>o.from==id || o.to==id);

        void SendSwap(string action,string target,int version)
        {
            if(DraftPending || DraftSeconds<=0 || draftView?.phase!="confirm" ||
                DraftMine?.confirmed!=false || nativeRoom?.Reconnecting==true || room!=null && !connected)return;
            notice="";
            AdvanceDraft(new DraftChoice{player=LocalId,draftId=draftView.id,revision=version,
                swapAction=action,swapTarget=target});
        }

        void ConfirmDraft()
        {
            if(!CanConfirmDraft)return;
            bool spells=draftView.phase=="confirm";
            notice="";
            draftPendingUntil=Time.realtimeSinceStartup+3;
            AdvanceDraft(new DraftChoice{
                player=LocalId,draftId=draftView.id,revision=draftView.revision,
                pick=spells?null:draftPick,summons=spells?draftSpells:null
            });
        }

        void AdvanceDraft(DraftChoice choice=null)
        {
            if(RoomLeaders.Excluded(nativeRoom?.NoLeaders==true,choice?.pick)){notice=RoomLeaders.Label;return;}
            if(room!=null)
            {
                if(choice!=null && !busy)StartCoroutine(LobbyAction("draft149s",JsonUtility.ToJson(new WebPick{
                    type=choice.swapAction!=null?"swap":choice.pick==null?"confirm":"choose",
                    swapAction=choice.swapAction,swapTarget=choice.swapTarget,draftId=choice.draftId,revision=choice.revision,
                    hero=choice.pick,summons=choice.summons})));
                return;
            }
            if(nativeRoom!=null && !nativeRoom.Host)
            {
                if(choice!=null)nativeRoom.DraftChoice(new RoomMessage{
                    type=choice.swapAction!=null?"swap":choice.pick==null?"confirm":"pick",
                    swapAction=choice.swapAction,swapTarget=choice.swapTarget,hero=choice.pick,summons=choice.summons,
                    draftId=choice.draftId,revision=choice.revision});
                return;
            }
            try
            {
                if(nativeRoom!=null)
                {
                    choice??=new DraftChoice();
                    choice.online=nativeRoom.Seats.Where(s=>nativeRoom.Connected(s.id)).Select(s=>s.id).ToArray();
                }
                SetDraft(localMatch.DraftUpdate(choice==null?"null":JsonUtility.ToJson(choice)));
            }
            catch(Exception e)
            {
                if(!string.IsNullOrEmpty(choice?.player) && choice.player!=LocalId)
                    nativeRoom?.DraftError(choice.player,e.Message);
                else {notice=e.Message;draftPendingUntil=0;}
            }
        }

        void BackToLobby()
        {
            leavePrompt=false;
            if(room!=null)
            {
                if(!busy)StartCoroutine(LobbyAction("draft149s",JsonUtility.ToJson(new WebPick{type="cancel",draftId=draftView.id})));
            }
            else if(nativeRoom?.CanCancelDraft==true)
            {
                nativeRoom.CancelDraft();
                draftView=null;
                options.seats=null;
                waitingForReadyAgain=true;
                notice="";
            }
            else if(nativeRoom==null)CloseLocal();
        }
    }
}
