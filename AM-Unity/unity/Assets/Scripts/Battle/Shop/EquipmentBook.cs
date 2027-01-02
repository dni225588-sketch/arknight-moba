#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
using System;
using System.Collections.Generic;
using AshRules;
using Newtonsoft.Json.Linq;

namespace AshLan
{
    // Read-only pages are built from the actual match records, including evolutions.
    // No page can issue a transaction or write a custom build.
    internal sealed class EquipmentBook127
    {
        internal sealed class Part
        {
            internal Page page;
            internal string note;
            internal int count=1;
        }
        internal sealed class Page
        {
            internal string id,name,category,stats,effect,condition,active,brief,price;
            internal bool hidden;
            internal int cost;
            internal readonly List<Part> inputs=new List<Part>(),outputs=new List<Part>();
        }
        internal readonly RuleCatalog rules;
        internal readonly bool tide;
        internal readonly Dictionary<string,Page> pages=new Dictionary<string,Page>(StringComparer.Ordinal);
        internal Page Get(string id)=>id!=null&&pages.TryGetValue(id,out var page)?page:null;
        static void Link(Page a,Page b,string note)
        {
            if(a==null||b==null||a==b)return;
            foreach(var link in b.inputs)
                if(link.page==a&&link.note==note){link.count++;return;}
            b.inputs.Add(new Part{page=a,note=note});
            a.outputs.Add(new Part{page=b,note=note});
        }
        static string Group(string key)
        {
            switch(key)
            {
                case "boots":return "鞋类";
                case "manaflow":return "法力积累";
                case "support":return "辅助";
                case "spellblade":return "咒刃";
                case "lastwhisper":return "百分比护甲穿透";
                case "lifeline":return "救主";
                case "jungle":return "打野";
                case "void":return "百分比法术穿透";
                default:return "";
            }
        }
        static string Add(string s,string piece)=>string.IsNullOrEmpty(s)?piece:s+"   /   "+piece;
        internal EquipmentBook127(RuleCatalog source,bool tide=false)
        {
            rules=source;
            this.tide=tide;
            var items=new List<JObject>(source.ItemIds.Count);
            foreach(var id in source.ItemIds)
            {
                var item=source.GetItem(id);items.Add(item);
                var fx=item["effects160"];
                var d=new Page{id=id,name=(string)item["name"],category=(string)item["category"]+"   /   "+(string)item["tier160"],
                    hidden=(bool?)item["hidden160"]==true,cost=(int?)item["cost"]??0};
                string desc=(string)item["desc"]??(string)fx?["text"]??"";
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
                desc=Guide259.Item(id,desc);
                if(tide)desc=ShopCatalog.TideDescription(id,desc);
#endif
                // The live quote consumes 2420 only, despite the older descriptions.
                if(id=="arena_2420")desc=desc.Replace("耗尽，可继续合成","耗尽。当前配方只抵扣未使用的雕像");
                if(id=="arena_2421")desc=desc.Substring(0,desc.IndexOf('。')+1)+"凝滞次数已耗尽。当前配方不再抵扣此物品。";
                d.price=d.hidden?"仅供查看":d.cost+" 源石锭";
                int cut=desc.StartsWith("+",StringComparison.Ordinal)?desc.IndexOf('。'):-1;
                d.stats=cut<0?"":desc.Substring(0,cut+1);
                d.effect=cut<0?desc:desc.Substring(cut+1);
                var active=(string)fx?["active"];
                var cd=(double?)fx?["cd"]??0;
                if(!string.IsNullOrEmpty(active))d.active="主动装备"+(cd>0?"    冷却 "+cd.ToString("0.##")+" 秒":"");
                if(d.hidden)d.condition="转化获得，不能直接购买";
                if((bool?)item["needsSmite"]==true)d.condition=Add(d.condition,"需要携带惩戒");
                if((bool?)item["unique"]==true)d.condition=Add(d.condition,"唯一");
                var group=Group((string)item["group"]);
                if(group.Length>0)d.condition=Add(d.condition,"互斥组 · "+group);
                d.brief=desc;
                pages.Add(id,d);
            }
            foreach(var it in items)
            {
                var dest=Get((string)it["id"]);
                if(it["recipe"] is JArray recipe)
                    foreach(var key in recipe)Link(Get((string)key),dest,null);
            }
            // These conversions take place in Core without a purchasable recipe.
            Link(Get("arena_2420"),Get("arena_2421"),"使用凝滞");
            Link(Get("arena_3003"),Get("arena_3040"),"储能 360");
            Link(Get("arena_3004"),Get("arena_3042"),"储能 360");
            Link(Get("arena_3119"),Get("arena_3121"),"储能 360");
            Link(Get("arena_3865"),Get("arena_3866"),"任务收益 500");
            Link(Get("arena_3866"),Get("arena_3867"),"任务收益 1000");
        }
    }
}
#endif
