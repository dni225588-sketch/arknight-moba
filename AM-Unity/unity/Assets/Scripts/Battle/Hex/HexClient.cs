using System;
using System.Collections.Generic;
using UnityEngine;

namespace AshLan
{
    // The authoritative rules own selection, timing and effects. This is presentation data only.
    internal static class HexCatalog254
    {
        [Serializable] internal sealed class Card
        {
            public string id, name, category, description, icon;
            public int rarity;
            public string[] rules;
            public string Category => category=="active"?"额外技能": category=="projectile"?"投掷物": category=="covenant"?"盟约":"藏品";
        }

        [Serializable] internal sealed class Tier
        {
            public string roman, frame, badge, tv;
            public int weight;
        }
        [Serializable] class Manifest { public Card[] cards; public Tier[] tiers; }
        static Manifest manifest;
        internal static Card[] All=>manifest.cards;
        static readonly Dictionary<string,Card> index=new Dictionary<string,Card>();
        static readonly Dictionary<string,ResourceRequest> textures=new Dictionary<string,ResourceRequest>();
        static readonly Color[] hues={new Color32(104,113,123,255),new Color32(37,104,179,255),
            new Color32(22,148,120,255),new Color32(87,78,197,255),new Color32(218,89,31,255),new Color32(222,36,94,255)};
        internal static void Load()
        {
            if(manifest!=null)return;
            manifest=JsonUtility.FromJson<Manifest>(Resources.Load<TextAsset>("Hex254/catalog").text);
            foreach(var c in manifest.cards)
            {
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
                Guide259.Refine(c);
#endif
                index.Add(c.id,c);
            }
            foreach(var t in manifest.tiers){Art(t.frame);Art(t.badge);Art(t.tv);}
        }
        internal static Texture2D Art(string name)
        {
            if(string.IsNullOrEmpty(name))return null;
            if(!textures.TryGetValue(name,out var req))
                textures.Add(name,req=Resources.LoadAsync<Texture2D>("Hex254/"+name));
            return req.isDone?req.asset as Texture2D:null;
        }
        internal static Card Get(string id)
        {
            Load(); return id!=null && index.TryGetValue(id,out var c)?c:null;
        }
        internal static Color Hue(Card card)=>hues[card.rarity-1];
        internal static Tier Grade(Card card)=>manifest.tiers[card.rarity-1];
    }

    public sealed partial class LanClient
    {
        const string HexCast="hexActive206";
        bool hexPanel;
        string hexPrompt, hexFocus, hexTarget, hexSent;
        Vector2 hexScroll;
        float hexRetry;
        static readonly AimShape HexWater=new AimShape {shape="hexWater",range=6,angle=90};
        static readonly AimShape HexDrone=new AimShape {shape="hexArea",range=12,radius=5};
        static readonly AimShape HexWolf=new AimShape {shape="hexArea",range=12,radius=4};
        static readonly AimShape HexMirror=new AimShape {shape="hexArea",range=8,radius=.8f};
        AimShape HexGuide()=>hexTarget=="S01"?HexWater:hexTarget=="S02"?HexDrone:hexTarget=="S03"?HexWolf:HexMirror;
        static bool HasOffer(HexSeat254 h)=>h!=null && !string.IsNullOrEmpty(h.token) && h.cards?.Length>0;
        static bool HasHex(HexSeat254 h,string id)=>h?.selected!=null && Array.IndexOf(h.selected,id)>=0;
        bool HexRecovering => nativeRoom?.Reconnecting==true || room!=null && !connected;
        bool HexPending(HexSeat254 h)=>HasOffer(h) && h.token==hexSent && Time.unscaledTime<hexRetry;
        void ResetHexState()
        {
            hexPanel=false;
            hexFocus=hexPrompt=hexSent=hexTarget=null;
            hexScroll=Vector2.zero;
            hexRetry=0;
        }
        bool DesktopHexMap=>PcSettingsSupported && !TouchInterface &&
            (MapData.FivePlayerMap(options.map) || options.map=="prts-duel149h");

        void LaunchHex254()
        {
            if(!DesktopHexMap){notice="海克斯演习支持标准单挑与 5v5 地图";return;}
            if(room!=null || nativeRoom!=null || connected || playingReplay!=null || options.seats?.Length>0 ||
                options.scrim?.Length>0 || frontTransition || draftView!=null || localView!=null)return;
            SelectMode(3);
            LaunchDeployment(false);
        }

        void ToggleHex(bool open,string inspect=null)
        {
            hexPanel=open;
            if(open)emoteOpen=false;
            hexFocus=inspect;
            hexScroll=Vector2.zero;
            waitingCast=null;
            ClearRelease();
            aiming=null;selected=null;dockMenu=false;
            CancelPointerDrag();ResetCursorAttack();
            suppressLeftFrame=Time.frameCount;
        }
        void ObserveHex(HexSeat254 h)
        {
            if(!HasOffer(h))
            {
                if(hexSent!=null){hexSent=null;ToggleHex(false);}
                hexPrompt=null;
                return;
            }
            if(hexPrompt==h.token)return;
            hexSent=null;
            hexPrompt=h.token;
            foreach(string id in h.cards)HexCatalog254.Art(HexCatalog254.Get(id)?.icon);
            ToggleHex(true);
        }
        bool ChooseHex(HexSeat254 h,int index)
        {
            if(HexRecovering||!HasOffer(h)||HexPending(h)||(uint)index>=h.cards.Length)return false;
            hexSent=h.token;
            hexRetry=Time.unscaledTime+1.2f;
            Order(new BattleOrder{type="hexSelect206",round=h.round,token=h.token,cardId=h.cards[index]});
            return true;
        }
        float HexCooldown(HexSeat254 h,string id)
        {
            if(id=="S05" && h.foxUntil>localView.time || id=="S04" && !string.IsNullOrEmpty(h.mirrorId))return 0;
            int i=h.activeCards==null?-1:Array.IndexOf(h.activeCards,id);
            return i>=0 && h.readyAt!=null && i<h.readyAt.Length?Mathf.Max(0,h.readyAt[i]-localView.time):0;
        }
        void HexUse(Unit me,string id)
        {
            var h=me?.hex254;
            if(!HasHex(h,id))return;
            var card=HexCatalog254.Get(id);
            if(card==null)return;
            if(card.category!="active"){ToggleHex(true,id);return;}
            if(HexRecovering)return;
            if(!me.alive || HexCooldown(h,id)>0)
            {
                cooldownTip=!me.alive?"等待复活":card.name+"   "+Mathf.CeilToInt(HexCooldown(h,id))+" 秒";
                cooldownTipUntil=Time.unscaledTime+1.2f;
                return;
            }
            bool cancel=aiming==HexCast && hexTarget==id;
            ToggleHex(false);
            if(cancel)return;
            if(id=="S05" || id=="S04" && !string.IsNullOrEmpty(h.mirrorId))
            {
                Order(new BattleOrder{type=HexCast,cardId=id,x=me.x,z=me.z});
                return;
            }
            aiming=HexCast;hexTarget=id;slot=-1;
        }
        void CommitHexTarget(Point point)
        {
            if(HexRecovering)return;
            string id=hexTarget;
            hexTarget=null;aiming=null;
            if(point==null || !HasHex(InputCaster()?.hex254,id))return;
            Order(new BattleOrder{type=HexCast,cardId=id,x=point.x,z=point.z});
        }
        // The overlay consumes battle input but never stops the host/VM clocks.
        bool ReadHexKeys()
        {
            if(localView?.hexMode!=true || Application.isMobilePlatform || TouchInterface || store || tactics || score)return false;
            Unit me=InputCaster();
            var h=me?.hex254;
            if(h==null)return false;
            ObserveHex(h);
            if(aiming==HexCast && Input.GetMouseButtonDown(1))
            { DismissDesktopAim(Time.frameCount);return true; }
            if(Input.GetKeyDown(KeyCode.H)){ToggleHex(!hexPanel);return true;}
            if(hexPanel && Input.GetKeyDown(KeyCode.Escape))
            { ToggleHex(hexFocus!=null);return true; }
            if(!Input.GetKey(KeyCode.LeftControl) && !Input.GetKey(KeyCode.RightControl))
                for(int i=0;i<6;i++)
                    if(Input.GetKeyDown((KeyCode)((int)KeyCode.Alpha1+i)))
                    {
                        if(hexPanel){if(hexFocus==null)ChooseHex(h,i);}
                        else if(i<(h.selected?.Length??0))HexUse(me,h.selected[i]);
                        return true;
                    }
            return hexPanel;
        }
    }
}
