using System;
using System.Collections.Generic;
using System.Globalization;
using AshRules;
using UnityEngine;

namespace AshLan
{
    internal sealed partial class ShopCatalog
    {
        // A display projection for this match only. The lobby catalog is shared.
        internal static string TideDescription(string id,string text)
        {
            if(string.IsNullOrEmpty(text))return text;
            switch(id)
            {
                case "arena_1101":case "arena_1102":case "arena_1103":
                    return text.Replace("并获得25%额外经验","。击杀普通营地或河蟹额外获得80经验，首次再加150，附近队友不分摊");
                case "arena_1001":return text.Replace("+1.38 移速","+0.5 移速");
                case "arena_3009":return text.Replace("+3.03 移速","+1.1 移速");
                case "arena_3006":case "arena_3008":case "arena_3020":case "arena_3047":
                case "arena_3111":case "arena_3158":return text.Replace("+2.48 移速","+0.9 移速");
                default:return text;
            }
        }

        internal enum Use { Passive, Instant, Unit, Ground }

        internal sealed class Item
        {
            internal readonly ContentEntry entry;
            internal readonly Use use;
            internal readonly string price;
            internal Item(ContentEntry entry)
            {
                this.entry=entry;
                price=entry.cost.ToString(CultureInfo.InvariantCulture)+" 源石锭";
                switch(entry.active)
                {
                    case null: case "": use=Use.Passive;break;
                    case "supportWard":case "controlWard":case "ward":case "farWard":
                    case "redemption":case "rocket":use=Use.Ground;break;
                    case "vow":case "mikael":case "gunblade":use=Use.Unit;break;
                    default:use=Use.Instant;break;
                }
            }
        }

        // UC06 transforms the whole catalog before quote159g. Rounding only
        // the net upgrade price would overcharge recipes with odd-cost parts.
        internal static int PurchaseCost(ContentEntry item,EquipmentQuote quote,RuleCatalog rules,double factor)
        {
            if(factor==1)return quote?.Cost??item.cost;
            int due=(int)Math.Ceiling(item.cost*factor);
            if(quote!=null)
                for(int i=0;i<quote.Used.Count;i++)
                    due-=(int)Math.Ceiling(rules.ItemValue(quote.Used[i])*factor);
            return Math.Max(0,due);
        }

        internal const int RowHeight=98;
        int category;
        string[] recommended;
        internal static readonly string[] Categories={"全部","推荐","攻击","防御","技艺","移动","辅助","通用","打野","消耗"};

        internal void Filter(int index,string[] build)
        {
            if(category==index && ReferenceEquals(recommended,build))return;
            category=index;
            recommended=build;
            input=null;
        }

        bool InCategory(ContentEntry e)
        {
            switch(category)
            {
                case 0:return true;
                case 1:return Array.IndexOf(recommended??Array.Empty<string>(),e.id)>=0;
                case 4:return e.category=="源石技艺";
                case 7:return e.category=="基础";
                default:return e.category==Categories[category];
            }
        }
        internal readonly List<Item> matches=new List<Item>();
        readonly List<Item> all=new List<Item>();
        readonly Dictionary<string,Item> byId=new Dictionary<string,Item>(StringComparer.Ordinal);
        ContentEntry[] source;
        bool training;
        string input;

        internal void Clear()
        {
            source=null;input=null;heldRules30=null;training=false;category=0;recommended=null;
            SetStat(0);Refine(0,false,0);
            all.Clear();byId.Clear();matches.Clear();
        }
        internal void Ensure(ContentEntry[] entries) => Load(entries,false);
        internal void EnsureTraining(ContentEntry[] entries) => Load(entries,true);
        void Load(ContentEntry[] entries,bool practice)
        {
            if(ReferenceEquals(source,entries) && training==practice)return;
            Clear();source=entries;training=practice;
            if(entries==null)return;
            foreach(var entry in entries)
            {
                if(training && !DuelPractice.Item(entry.id))continue;
                var item=new Item(entry);
                all.Add(item);byId[entry.id]=item;
            }
        }
        internal Item Find(string id) => id!=null && byId.TryGetValue(id,out var row)?row:null;

        internal bool Search(string query)
        {
            query=query??string.Empty;
            if(query==input)return false;
            input=query;
            var term=query.Trim();
            matches.Clear();
            foreach(var item in all)
            {
                var entry=item.entry;
                if(!InCategory(entry) || ActiveOnly && item.use==Use.Passive)continue;
                var recipe=Recipes?.Find(entry.id);
                if(Tier!=0 && recipe?.tier!=Tiers[Tier])continue;
                if(Stat!=0 && recipe?.Grants(Stat)!=true)continue;
                if(term.Length==0 || entry.id.IndexOf(term,StringComparison.OrdinalIgnoreCase)>=0 ||
                    entry.category==term || recipe?.tier==term ||
                    (entry.category=="打野" && (term=="打野装" || term=="打野刀" || term=="惩戒" || term=="野刀")) ||
                    (entry.category=="消耗" && term=="药水") ||
                    (entry.desc!=null && entry.desc.IndexOf(term,StringComparison.OrdinalIgnoreCase)>=0) ||
                    (entry.name!=null && entry.name.IndexOf(term,StringComparison.OrdinalIgnoreCase)>=0))matches.Add(item);
            }
            if(SortPrice!=0)
                matches.Sort((a,b)=>{
                    int delta=a.entry.cost.CompareTo(b.entry.cost);
                    return delta==0?string.CompareOrdinal(a.entry.id,b.entry.id):delta*SortPrice;
                });
            else if(category==1 && recommended!=null)
                matches.Sort((a,b)=>Array.IndexOf(recommended,a.entry.id).CompareTo(Array.IndexOf(recommended,b.entry.id)));
            return true;
        }

        internal static float Window(int count,float height,float scroll,out int first,out int end)
        {
            height=Mathf.Max(0,height);
            scroll=Mathf.Clamp(scroll,0,Mathf.Max(0,count*RowHeight-height));
            first=Mathf.Clamp(Mathf.FloorToInt(scroll/RowHeight),0,count);
            end=Mathf.Clamp(Mathf.CeilToInt((scroll+height)/RowHeight),first,count);
            return scroll;
        }
    }

    public sealed partial class LanClient
    {
        readonly ShopCatalog shopCatalog=new ShopCatalog();
        string autoEquipPrefsKey="ash.shop.autoEquip.v1";
        bool autoEquipWanted;
        float receiptTime;
        string receipt;

        void BeginBattleShopping()
        {
            ResetShopEditor();
            receipt=null;
            autoEquipWanted=room?.trainingShop!=true && PlayerPrefs.GetInt(autoEquipPrefsKey,1)!=0;
            if(room?.trainingShop==true || library || playingReplay!=null || localView?.units==null || !string.IsNullOrEmpty(localView.winner))return;
            var me=Array.Find(localView.units,u=>u.id==LocalId);
            if(me!=null && media!=null && battlefield!=null)
                StartCoroutine(PrimeShop(battlefield,me));
            root59=room==null && nativeRoom==null ? PlayerPlans59.Root() : null;
            StartPlans59(me);
        }

        // Load the six planned items first. Stream only the opening viewport
        // in small batches, outside both the deployment wait and the draw loop.
        System.Collections.IEnumerator PrimeShop(Battlefield field,Unit me)
        {
            var plan=me.customBuild171?.Length>0?me.customBuild171:BattleHero(me.hero)?.build;
            if(plan!=null)
                for(int i=0;i<plan.Length && i<6;i++)media.QueueItemIcon(plan[i]);
            var panel=BattlePanelBounds(Screen.width/InterfaceScale,Screen.height/InterfaceScale);
            var items=BattleCatalog.items;
            int limit=Mathf.Min(items.Length,ShopOpeningCount(panel));
            for(int i=0;i<limit;i++)
            {
                if(i%4==0)yield return null;
                if(field!=battlefield)yield break;
                media.QueueItemIcon(items[i].id);
            }
        }

        void SetAutoEquip(bool enabled)
        {
            autoEquipWanted=enabled;
            PlayerPrefs.SetInt(autoEquipPrefsKey,enabled?1:0);
            PlayerPrefs.Save();
            Order(new BattleOrder{type="autoEquip171",enabled=enabled});
        }

        string ShopItemName(string id) => shopCatalog.Find(id)?.entry.name??id;

        string PurchaseReceipt(Unit me)
        {
            var shop=me?.autoShop;
            if(!autoEquipWanted || shop?.inside!=true || !(shop.bought?.Length>0))return null;
            if(receipt==null || receiptTime!=shop.at)
            {
                shopCatalog.Ensure(BattleCatalog.items);
                receiptTime=shop.at;
                receipt="自动购买    "+string.Join("、",Array.ConvertAll(shop.bought,ShopItemName));
            }
            return receipt;
        }

        double ShopFactor(Unit me)
        {
            if(localView?.hexMode!=true)return 1;
            float multiplier=me?.hex254?.shopMultiplier??1;
            // Undo single-precision snapshot noise (1.2f * 100 can round up to 121).
            return multiplier>0?Math.Round((double)multiplier,4):1;
        }

        string ShopStatus(Unit me)
        {
            if(localView?.balanceP0==true && me.gear30?.jungleP0>=20 && me.items?.Length>=5 &&
               Array.Exists(me.items,id=>id=="arena_1101" || id=="arena_1102" || id=="arena_1103"))
                return "惩戒已升级，可手动换下打野装";
            if(!autoEquipWanted)return "已关闭，需手动购买";
            if(!me.autoEquip171)return "正在同步自动购买…";
            var shop=me.autoShop;
            if(shop?.inside!=true)return "出生或回到泉水后按出装购买";
            if(shop.done)return "出装已完成";
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(room==null && nativeRoom==null && shop.blocked && !string.IsNullOrEmpty(shop.next))
                return "已手动出售，下次回泉恢复自动购买";
#endif
            if(shop.blocked)return "暂时无法合成，请检查装备栏和出装";
            if(string.IsNullOrEmpty(shop.next))return "正在检查出装…";
            double factor=ShopFactor(me);
            var item=factor!=1?shopCatalog.Find(shop.next):null;
            var cost=item==null?shop.cost:ShopCatalog.PurchaseCost(item.entry,
                frontRules!=null?TrainingQuote(shop.next,me.items):null,frontRules,factor);
            int need=Mathf.CeilToInt(cost-me.gold);
            return "下一件    "+ShopItemName(shop.next)+(need>0?"    还差 "+need+" 源石锭":"    等待购买");
        }

        GUIStyle shopName,shopSmall,shopBody,shopSearch;

        bool ShopGroundTarget(int slotIndex)
        {
            if(slotIndex==6 || slotIndex==7)return AimingWardP0;
            if(localView?.units==null)return false;
            string self=LocalId;
            foreach(var unit in localView.units)
                if(unit.id==self && unit.items!=null && (uint)slotIndex<unit.items.Length)
                    return shopCatalog.Find(unit.items[slotIndex])?.use==ShopCatalog.Use.Ground;
            return false;
        }

        void UseShopItem(ShopCatalog.Item item,int index,Unit me)
        {
            if(item==null || item.use==ShopCatalog.Use.Passive)return;
            if(PcItems30 || localView?.balanceP0==true && (index>=6 || item.use!=ShopCatalog.Use.Instant))
            {
                aiming=null;
                var reason=EquipmentState30.Block(me,index,item.entry);
                if(reason!=null){EquipmentNotice30(reason);return;}
                itemOwner30=me.id;itemAim30=item.entry;
            }
            if(item.use==ShopCatalog.Use.Instant)
            {
                Order(new BattleOrder{type="item160",slot=index,p=new Point{x=me.x,z=me.z}});
                return;
            }
            SwitchPanel(BattlePanel.None);
            Aim("item160",index);
        }

        // The draft stays local until Apply. The snapshot owns the active purchase order.
        readonly List<string> shopDraft=new List<string>(6);
        bool draftEdited;
        int buildSlot=-1, bagSlot=-1, shopCategory;
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
        // The extra starter is only a shelf recommendation, never a seventh saved slot.
        string[] source257E,smite257E;
        string[] RecommendShop257E(Unit me,string[] plan)
        {
            if(localMatch==null || nativeRoom!=null || room!=null)return plan;
            if(plan.Length==0 && frontCatalog?.heroes!=null)
                foreach(var h in frontCatalog.heroes)
                    if(h.id==me.hero && h.build?.Length>0){plan=h.build;break;}
            var spells=me.summons?.Length==2?me.summons:options?.summons;
            if(spells==null || Array.IndexOf(spells,"smite")<0 || shopCatalog.Find("arena_1103")==null ||
                Array.IndexOf(plan,"arena_1103")>=0)return plan;
            if(!ReferenceEquals(source257E,plan))
            {
                source257E=plan;
                smite257E=new string[plan.Length+1];
                smite257E[0]="arena_1103";
                Array.Copy(plan,0,smite257E,1,plan.Length);
            }
            return smite257E;
        }
#endif
        string bagSelection,previewItem,editorHint;
        float editorHintUntil;
        static readonly string[] ShopNumbers={"1","2","3","4","5","6"};

        void ResetShopEditor()
        {
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            ResetReview111();
#endif
            StopPlans59();
            shopDraft.Clear();
            draftEdited=false;
            buildSlot=bagSlot=-1;
            merchantLine=pendingShopItem=null;
            shopCategory=0;
            shopCatalog.SetStat(0);shopCatalog.Refine(0,false,0);
            CloseRecipe();
            previewItem=bagSelection=editorHint=null;
        }

        void EnsureShopCatalog()
        {
            if(room?.trainingShop==true)shopCatalog.EnsureTraining(BattleCatalog.items);
            else shopCatalog.Ensure(BattleCatalog.items);
            shopCatalog.BindRecipes(recipes);
            if(PcItems30 || localView?.balanceP0==true)shopCatalog.IndexHeld30(frontRules);
        }

        void ShopMessage(string message)
        {
            editorHint=message;
            editorHintUntil=Time.unscaledTime+2;
        }

        bool SamePlan(string[] source)
        {
            if((source?.Length??0)!=shopDraft.Count)return false;
            for(int i=0;i<shopDraft.Count;i++)if(source[i]!=shopDraft[i])return false;
            return true;
        }

        void SyncPlan(Unit me,string[] recommended)
        {
            if(draftEdited && SamePlan(me.customBuild171) && shopDraft.Count>0)draftEdited=false;
            if(draftEdited)return;
            var saved=me.customBuild171?.Length>0?me.customBuild171:recommended;
            if(SamePlan(saved))return;
            shopDraft.Clear();
            if(saved!=null)shopDraft.AddRange(saved);
            buildSlot=-1;
        }

        void PickEquipment(ContentEntry entry,bool usingRecommended)
        {
            previewItem=entry.id;
            bagSlot=-1;
            editorHint=null;
            if(usingRecommended && !draftEdited && buildSlot<0)shopDraft.Clear();
            for(int i=0;i<shopDraft.Count;i++)
            {
                if(i==buildSlot)continue;
                var other=shopCatalog.Find(shopDraft[i])?.entry;
                if(entry.unique && entry.id==shopDraft[i])
                {ShopMessage("该装备只能加入一次");return;}
                if(!string.IsNullOrEmpty(entry.group) && entry.group==other?.group)
                {ShopMessage("与「"+other.name+"」互斥，请先选中它替换");return;}
            }
            if(buildSlot>=0)shopDraft[buildSlot]=entry.id;
            else if(shopDraft.Count<6)shopDraft.Add(entry.id);
            else {ShopMessage("已满 6 件，先选中要替换的位置");return;}
            buildSlot=-1;
            draftEdited=true;
        }

        void MoveBuildSlot(int direction)
        {
            int next=buildSlot+direction;
            if(buildSlot<0 || next<0 || next>=shopDraft.Count)return;
            var id=shopDraft[buildSlot];
            shopDraft[buildSlot]=shopDraft[next];
            shopDraft[next]=id;
            buildSlot=next;
            draftEdited=true;
        }

        void RemoveBuildSlot()
        {
            if(buildSlot<0)return;
            shopDraft.RemoveAt(buildSlot);
            buildSlot=-1;
            draftEdited=true;
        }

        void ApplyShopPlan(bool restore)
        {
            if(restore)
            {
                draftEdited=false;
                SendShopPlan59(new BattleOrder{type="customBuild171",op="default"});
            }
            else if(shopDraft.Count>0)
                SendShopPlan59(new BattleOrder{type="customBuild171",items=shopDraft.ToArray()});
            buildSlot=-1;
            editorHint=null;
        }

        void ShopStyles()
        {
            if(shopName!=null)return;
            shopSmall=new GUIStyle(battleKey){fontSize=11,fontStyle=FontStyle.Normal,wordWrap=false};
            shopName=new GUIStyle(shopSmall){fontSize=12,fontStyle=FontStyle.Bold};
            shopBody=DeployStyle(12,Color.white);
            shopBody.alignment=TextAnchor.UpperLeft;
            shopSearch=new GUIStyle(GUI.skin.textField){fontSize=13,alignment=TextAnchor.MiddleLeft,
                padding=new RectOffset(8,6,0,0)};
        }

        bool ShopButton(Rect r,string label,bool enabled=true,bool primary=false)
        {
            bool clicked=GUI.Button(r,GUIContent.none,GUIStyle.none);
            if(clicked && enabled)UiSound(label=="×"?UiCue.Back:
                label=="移除" || label=="出售" || label=="恢复推荐" || label=="清空"?UiCue.Danger:primary?UiCue.Confirm:UiCue.Toggle);
            bool hover=enabled && r.Contains(Event.current.mousePosition);
#if UNITY_EDITOR_WIN || UNITY_STANDALONE_WIN
            if(prtsStore)
            {
                DeployFill(r,!enabled?ShopDisabled:primary?(hover?Color.white:PrtsCyan):hover?BattleHover:ShopButtonGrey);
                BattleLabel(r,label,prtsShopButton,!enabled?BattleDim:primary?PrtsBlack:Color.white);
                return enabled && clicked;
            }
#endif
            Glass(r,!enabled?DockTile:primary?(hover?DockMint:BattleBlue):hover?BattleHover:DockInk,4);
            BattleLabel(r,label,shopName,!enabled?Color.gray:primary?BattlePaper:BattleWhite);
            return enabled && clicked;
        }

        void ShopIcon(Rect r,string id,bool selected,bool numbered=false,int number=0)
        {
            if(Event.current.type!=EventType.Repaint)return;
            bool hover=r.Contains(Event.current.mousePosition);
#if UNITY_EDITOR_WIN || UNITY_STANDALONE_WIN
            if(prtsStore)
            {
                DeployFill(r,PrtsBlack);
                PrtsFrame(r,selected?PrtsCyan:hover?Color.white:ShopButtonGrey,selected?2:1);
            }
            else
#endif
            {
                Glass(r,selected?BattleHover:DockInk,4);
                Glass(r,selected?DockMint:hover?BattleBlue:DockLine,4,selected?2:1);
            }
            if(!string.IsNullOrEmpty(id))
            {
                var icon=media.VisibleIcon(id);
                if(icon)GUI.DrawTexture(new Rect(r.x+2,r.y+2,r.width-4,r.height-4),icon,ScaleMode.ScaleToFit);
                var entry=shopCatalog.Recipes?.Find(id);
                if(entry!=null)DrawQualityBar(new Rect(r.x+2,r.y+2,r.width-4,r.height-4),entry.cost);
                if(hover)previewItem=id;
            }
            if(!numbered)return;
            var badge=new Rect(r.x,r.y,13,13);
            Glass(badge,selected?DockMint:DockInk,2);
            BattleLabel(badge,ShopNumbers[number],shopSmall,selected?BattlePaper:BattleWhite);
        }

        void DrawShopPlan(float x,float y,Unit me)
        {
            bool custom=me.customBuild171?.Length>0;
            DrawShopSection(new Rect(x-10,y-6,286,194));

#if UNITY_EDITOR_WIN || UNITY_STANDALONE_WIN
            bool emptyPlan=shelf80==null && prtsStore && !draftEdited && !custom && shopDraft.Count==0;
#else
            bool emptyPlan=false;
#endif
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            if(shelf80!=null)ShelfHeader80(x,y,me);
            else
#endif
            {
                BattleLabel(new Rect(x,y,92,23),"出装顺序",battleText,Color.white);
                BattleLabel(new Rect(x+82,y,96,23),draftEdited?"待应用":custom?"自定义生效":emptyPlan?"暂无推荐":"推荐生效",
                    shopName,draftEdited?BattleGold:DockMint);
                if(ShopButton(new Rect(x+191,y,75,23),"恢复推荐",custom || draftEdited))
                    ApplyShopPlan(true);
            }
            for(int i=0;i<6;i++)
            {
                var slotRect=new Rect(x+i*45,y+30,41,41);
                string id=i<shopDraft.Count?shopDraft[i]:null;
                if(GUI.Button(slotRect,GUIContent.none,GUIStyle.none))
                {
                    buildSlot=id!=null && i!=buildSlot?i:-1;
                    bagSlot=-1;
                    previewItem=id;
                    editorHint=null;
                }
                ShopIcon(slotRect,id,buildSlot==i,true,i);
            }
            string guide=emptyPlan?"点左侧装备图标建立自己的出装顺序":buildSlot>=0?"点击左侧图标替换，或调整所选装备顺序":
                !custom && !draftEdited?"点左侧图标新建出装，或选中推荐装备修改":"点左侧图标追加，选中上方装备可替换或移动";
            bool warning=editorHint!=null && Time.unscaledTime<editorHintUntil;
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            if(shelf80!=null && buildSlot<0)guide=ShelfHint80(me);
#endif
            BattleLabel(new Rect(x,y+73,266,20),warning?editorHint:guide,shopSmall,warning?BattleGold:BattleDim);
            if(ShopButton(new Rect(x,y+96,45,24),"前移",buildSlot>0))MoveBuildSlot(-1);
            if(ShopButton(new Rect(x+48,y+96,45,24),"后移",buildSlot>=0 && buildSlot<shopDraft.Count-1))MoveBuildSlot(1);
            if(ShopButton(new Rect(x+96,y+96,45,24),"移除",buildSlot>=0))RemoveBuildSlot();
            if(ShopButton(new Rect(x+144,y+96,45,24),"清空",shopDraft.Count>0))
            {
                shopDraft.Clear();buildSlot=-1;draftEdited=true;editorHint=null;
            }
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            if(shelf80!=null)
            {
                if(ShopButton(new Rect(x+192,y+96,74,24),"保存启用",!Pending80 && !shelf80.locked && shopDraft.Count>0,true))
                    Submit80(false,true);
            }
            else
#endif
            if(ShopButton(new Rect(x+192,y+96,74,24),"应用出装",draftEdited && shopDraft.Count>0,true))
                ApplyShopPlan(false);
            DeployFill(new Rect(x,y+129,266,1),DockLine);
            if(ShopButton(new Rect(x,y+137,94,23),autoEquipWanted?"自动购买  开":"自动购买  关",true,autoEquipWanted))
                SetAutoEquip(!autoEquipWanted);
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            if(shelf80!=null)ShelfControls80(x,y,me);
            else
#endif
            BattleLabel(new Rect(x+100,y+137,166,23),autoEquipWanted?"出生和回泉水时购买":"点击开启自动购买",shopSmall,BattleDim);
            BattleLabel(new Rect(x,y+161,266,21),emptyPlan && autoEquipWanted?"应用出装后可自动购买":ShopStatus(me),shopSmall,BattleGold);
        }

        void DrawShopSection(Rect panel)
        {
#if UNITY_EDITOR_WIN || UNITY_STANDALONE_WIN
            if(prtsStore)
            {
                DeployFill(panel,ShopSlate);
                PrtsShade(new Rect(panel.x,panel.y,panel.width,35),new Color32(57,72,81,190),true);
                DeployFill(new Rect(panel.x,panel.y+7,3,20),PrtsCyan);
                return;
            }
#endif
            Glass(panel,BattleBand,6);
        }

        EquipmentQuote QuoteShopCard(ContentEntry e,Unit me,out int cost,out bool blocked)
        {
            var quote=frontRules!=null?TrainingQuote(e.id,me.items):null;
            cost=ShopCatalog.PurchaseCost(e,quote,frontRules,ShopFactor(me));
            blocked=quote?.Full==true || quote?.Conflict==true;
            return quote;
        }

        void RequestShopPurchase(ContentEntry e,Unit me,int cost,bool blocked)
        {
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(blocked)
            {
                var q=frontRules==null?null:TrainingQuote(e.id,me.items);
                ShopMessage(q?.Conflict==true?"与已购装备互斥或限购":"装备栏已满，需腾出位置或合成");
                return;
            }
#else
            if(blocked)return;
#endif
            if(PcItems30 && room?.trainingShop!=true)
            {
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
                string reason=EquipmentState30.PurchaseBlock(frontRules,e.id,
                    room==null && nativeRoom==null && me.summons?.Length==2?me.summons:options?.summons,me);
#else
                string reason=EquipmentState30.PurchaseBlock(frontRules,e.id,options?.summons,me);
#endif
                if(reason!=null){ShopMessage(reason);return;}
            }
            if(me.gold>=cost)SubmitShopTrade(me,e.id,false);
            else ShopMessage("购买还差 "+Mathf.CeilToInt(cost-me.gold)+" 源石锭");
        }

        void DrawStore(Unit me,float width,float height)
        {
            if(me==null)return;
            EnsureShopCatalog();
            ShopStyles();
            bool training=room?.trainingShop==true;
            string[] recommended=BattleHero(me.hero)?.build??Array.Empty<string>();
#if UNITY_STANDALONE_WIN || UNITY_EDITOR_WIN
            if(shelf80!=null)
            {
                if(!LocalShelf80(me))return;
                if(slot80<0)Select80(shelf80.active<0?0:shelf80.active);
            }
            else if(!training)SyncPlan(me,recommended);
#else
            if(!training)SyncPlan(me,recommended);
#endif
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            if(!training)recommended=RecommendShop257E(me,recommended);
#endif
            DrawMarket(me,width,height,training,recommended);
        }
    }
}
