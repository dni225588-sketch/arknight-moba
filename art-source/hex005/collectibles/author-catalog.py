"""Join preserved draft rules, source notes and original icon provenance."""
from pathlib import Path
import hashlib
import json
from urllib.parse import quote
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
HERE = Path(__file__).resolve().parent
REPORT = ROOT / "reports/hex005"


def digest(data):
    return hashlib.sha256(data).hexdigest()


DATA = [
    {"id": "C01", "name": "“迷醉荷谟伊”", "original": "傀影主题藏品：我方全体持续回复生命，每秒为各自最大生命的2%。", "lines": "21–29", "introduction": "回复型藏品，原稿改编为脱战续航。"},
    {"id": "C02", "name": "国王的新枪", "original": "关卡目标生命恰为1时，我方全体干员增加50点攻速。这里的生命指关卡目标，不是持有者生命比例。", "lines": "移动版36–65", "introduction": "绝境强化型藏品，原稿改编为个人低血反打。"},
    {"id": "C03", "name": "缠斗之手", "original": "银凇主题藏品：铁卫、驭法铁卫、决战者每2秒对附近敌人施加1秒束缚，附带自身攻击力100%的真实伤害；备注半径为0.7格。", "lines": "21–32", "introduction": "近身控制型藏品，原稿保留贴身缠斗主题。"},
    {"id": "C04", "name": "衍生者终端-超级改", "original": "水月主题藏品：召唤物最大生命与攻击各增加30%，攻速增加30点。", "lines": "21–29", "introduction": "召唤体系藏品，原稿改编为本体与召唤物协同护盾。"},
    {"id": "C05", "name": "复还之手", "original": "银凇主题藏品：群愈师、链愈师、行医攻击范围内的干员承受致命伤时回满生命，每名干员同一作战仅触发一次。", "lines": "21–32", "introduction": "医疗救援藏品，原稿改编为主动保护队友的有限救援。"},
    {
        "id": "UC01", "name": "紧急活性剂", "suggestedRarity": 4,
        "original": "低生命提高攻速，生命比例到30%时达到上限。用户截图对应的岁/萨卡兹/水月主题版本上限为60点攻速。",
        "sourceVariants": [{"theme": "沉沦者的黑流树海", "difference": "同名原作当前版本上限为100点攻速；本审核稿不以该值覆盖用户截图的60。"}],
        "lines": "21–41", "introduction": "低血量持续增益，适合以风险换取普攻效率。",
        "userRequested": "加入截图中的紧急活性剂。",
        "proposedMOBA": "生命越低，攻速越高；30%生命时达到+60攻速的截图上限。",
        "limitations": ["持有者/全队生效范围、MOBA攻速属性换算及曲线仍待审。", "建议由既有攻速系统统一结算，避免额外复制普攻与弹体；此边界尚未批准。"]
    },
    {
        "id": "UC02", "name": "《大静谧》", "suggestedRarity": 5,
        "original": "截图对应的多个早期主题使敌方全体最大生命降低20%，并非每次命中额外造成20%伤害。",
        "sourceVariants": [{"theme": "沉沦者的黑流树海", "difference": "当前同名版本为敌方最大生命降低30%；本审核稿保留用户截图的20%。"}],
        "lines": "21–53", "introduction": "削弱敌方生命上限的团队型藏品。",
        "userRequested": "加入截图中的《大静谧》。", "proposedMOBA": "敌方单位最大生命-20%，沿用截图方向。",
        "limitations": ["对干员/小兵/野怪/建筑的范围及获得时如何调整当前生命仍待审。", "建议同名团队唯一、当前生命按比例调整，以避免多人叠成负生命；这是未批准补充。"]
    },
    {
        "id": "UC03", "name": "损坏的左轮弹巢", "suggestedRarity": 5,
        "original": "截图与多数肉鸽主题：我方原始远程部署类型单位攻击力+35%。原作按部署类型筛选，不能直接等同于MOBA远程普攻标签。",
        "sourceVariants": [{"theme": "刻俄柏的灰蕈迷境", "difference": "该早期主题为+25%；不覆盖用户截图的+35%。"}],
        "lines": "21–62", "introduction": "远程体系的团队攻击强化。",
        "userRequested": "用户更正后，本卡保留我方远程单位攻击+35%方向；击杀成长改动属于UC04。",
        "proposedMOBA": "我方远程单位攻击力+35%。",
        "limitations": ["MOBA中远程单位的资格标签与召唤物继承口径仍待审。", "建议同名团队唯一，防止五人持有产生重复团队增幅；该补充尚未批准。"]
    },
    {
        "id": "UC04", "name": "生还者合约", "suggestedRarity": 6,
        "original": "原作在战斗开始时随机指定一名干员，提高其攻击与防御20%；后续每场战斗再累计20%。萨卡兹/水月为战斗结束后累计，岁主题写为胜利后累计。原作不是击杀叠血攻。",
        "lines": "21–43", "introduction": "本局击杀成长核心；用户指定用血量与攻击替代原作的攻防成长。",
        "userRequested": "每击杀一名敌人为自己永久叠加20%血攻。更正目标是第4图，非第3图。",
        "proposedMOBA": "每击杀一名敌人，为自己永久叠加20%最大生命与20%攻击力。",
        "limitations": ["击杀口径（干员或所有敌方单位）未定，不把任一口径写成已批准。", "20%取值基准、层间加算/乘算、继承与击杀归属仍待审；不擅加封顶或降低20%。", "永久按用户的每局海克斯语境理解为本局保留；跨局成长若要加入需单独确认。"]
    },
    {
        "id": "UC05", "name": "骑士戒律·新编", "suggestedRarity": 5,
        "original": "傀影/水月/萨卡兹主题：每持有5源石锭，为我方全体提供5点攻速。",
        "lines": "21–40", "introduction": "保留现金换取团队攻速，以购买装备和积累龙门币形成取舍。",
        "userRequested": "将截图原机制中的源石锭换为龙门币。",
        "proposedMOBA": "每持有5龙门币，所有我方单位攻击速度+5。",
        "limitations": ["此处仅替换币种，保留5币/+5的字面规则；不静默换成500币。", "经济量级折算、攻速上限、同名是否团队唯一及召唤物范围均待审；任何调整必须另列建议。"]
    },
    {
        "id": "NC01", "name": "皇帝的恩宠", "suggestedRarity": 2,
        "original": "我方原始近战部署类型单位攻击力+15%，原作不是按当前站位或攻击距离临时判断。",
        "lines": "21–52", "introduction": "为近战普攻体系补充简单、易理解的基础强化。",
        "proposedMOBA": "建议：近战持有者攻击力+15%。把全队加成改为个人，作为II阶候选。",
        "limitations": ["全部数值、II阶与个人作用域均为未批准建议。", "建议角色资格按开局基础标签固定；变身、召唤物和临时远程形态不重复继承。"]
    },
    {
        "id": "NC02", "name": "古旧乐谱残章", "suggestedRarity": 1,
        "original": "常见主题提供希望+4；萨卡兹/银凇/黑流高难版本另提供4至6点全队攻速。岁主题为希望+3，附远程攻击增幅。希望不是技力，也不是技能急速。",
        "lines": "21–61", "introduction": "低阶、无复杂触发的攻速备选，可供普攻角色稳定过渡。",
        "proposedMOBA": "建议：采用原作高难攻速支线，持有者获得+6攻速；MOBA不引入希望资源。",
        "limitations": ["+6攻速、I阶与个人作用域均为未批准建议。", "不宣称原作提供技力回复或冷却返还；若后续改为急速，必须明确标为再改编。"]
    },
    {
        "id": "NC03", "name": "湖中神盾", "suggestedRarity": 4,
        "original": "关卡护盾值+1；战斗开始时若仍有护盾值，我方全体最大生命+60%。这里是关卡容错用的护盾计数，不是干员护盾血量。",
        "lines": "21–47", "introduction": "围绕护盾保持状态的坦克藏品，强调开战前准备。",
        "proposedMOBA": "建议：脱战后获得一次护盾，护盾保持期间提供额外生存增益；把关卡护盾条件转换为英雄护盾条件。",
        "limitations": ["IV阶、护盾量、重置冷却与生存增益的具体属性/数值全部待审。", "不直接移植全队+60%最大生命；也不把原作护盾值+1误写为1点英雄护盾。", "建议只读本卡自身护盾状态，不让其他海克斯循环施盾触发；该边界未批准。"]
    },
]


def main():
    native = json.loads((HERE / "native-provenance.json").read_text("utf-8"))
    native_map = {i["id"]: i for i in native["sprites"]}
    oldpath = ROOT / "art-source/hex001/catalog.json"
    old = {i["id"]: i for i in json.loads(oldpath.read_text("utf-8"))["cards"]}
    oldhash = digest(oldpath.read_bytes())
    items = []
    for seed in DATA:
        item = dict(seed)
        item["category"] = "collectible"
        item["sourceURL"] = "https://prts.wiki/w/" + quote(item["name"], safe="")
        item["icon"] = native_map[item["id"]]
        item["nativeItemId"] = item["icon"]["nativeItemId"]
        item["nativeItemIdBasis"] = "原生Sprite资源名；跨肉鸽主题可能共享图标，不声称这是各主题唯一玩法配置ID。"
        item["proof"] = {"mechanismURL": item["sourceURL"], "sourceSection": item.pop("lines"), "iconIdentityURL": item["icon"]["prtsIconURL"], "retrievedDate": "2026-11-16", "method": "PRTS页面效果与图片链接核对；本机客户端Sprite资源名/对象/PNG哈希独立留证。"}
        if item["id"].startswith("C"):
            previous = old[item["id"]]
            item["suggestedRarity"] = previous["rarity"]
            item["rarityBasis"] = "保留HEX-001原审核稿，不重新批准"
            item["proposedMOBA"] = previous["description"]
            item["preservedDraft"] = {"path": "art-source/hex001/catalog.json", "fileSHA256": oldhash, "card": previous}
            item["limitations"] = ["完整原规则原样保留在preservedDraft.card；本轮仅增加原生图标与来源说明。"]
        else:
            item["rarityBasis"] = "I–VI建议，待审；不是原作稀有度的转录"
        item["userApproved"] = False
        item["implemented"] = False
        item["balanceStatus"] = "not-playtested"
        items.append(item)
    result = {"schema": 1, "task": "HEX-005", "requirements": ["HEX-005-R2", "HEX-005-R4", "HEX-005-R6"], "status": "review-draft", "userApproved": False, "implemented": False, "meta": {"count": len(items), "nativePNGBytes": native["totalPNGBytes"], "scope": "原5藏品+用户5藏品+补充3候选；仅图标/来源/审核设定，不接入正式游戏。", "correction": "UC04生还者合约承接每击杀敌人永久+20%血攻；UC03左轮弹巢保留远程攻击+35%；UC05只替换币种。"}, "items": items}
    (HERE / "catalog.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    REPORT.mkdir(parents=True, exist_ok=True)
    sheet = Image.new("RGB", (1300, 1056), "#182427")
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", 20)
    small = ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", 13)
    draw.text((20, 12), "HEX-005 藏品原生图标核对 · 13件 · 未实装", font=font, fill="#cbdedb")
    draw.text((20, 42), "按原尺寸置中；背景棋盘仅用于检查透明边缘。原PNG不加框、不放大、不重绘。", font=small, fill="#9eb9b5")
    for pos, item in enumerate(items):
        x = 12 + (pos % 5) * 258
        y = 78 + (pos // 5) * 320
        for a in range(0, 246, 16):
            for b in range(0, 226, 16):
                draw.rectangle((x+a,y+b,x+min(a+15,245),y+min(b+15,225)), fill=("#344043" if (a//16+b//16)%2 else "#465051"))
        im = Image.open(ROOT/item["icon"]["path"]).convert("RGBA")
        sheet.paste(im,(x+(246-im.width)//2,y+(226-im.height)//2),im)
        draw.text((x+5,y+234),item["id"]+" "+item["name"],font=small,fill="#e1ece8")
        draw.text((x+5,y+258),item["nativeItemId"],font=small,fill="#a0c1ba")
        draw.text((x+5,y+281),f"{im.width}×{im.height} RGBA",font=small,fill="#91aba7")
    out = REPORT / "collectible-native-contact-sheet.png"
    sheet.save(out, optimize=True)
    print(json.dumps({"catalog": str(HERE/"catalog.json"), "contactSheet":str(out),"count":len(items)},ensure_ascii=False))


if __name__ == "__main__":
    main()
