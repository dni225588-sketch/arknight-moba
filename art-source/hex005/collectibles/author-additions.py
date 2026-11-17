"""Supplement UC06..UC12 without rewriting the original 13-item draft."""
from pathlib import Path
from urllib.parse import quote
import json
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
NOTES = [
    {"id":"UC06","name":"锈蚀的铁锤","suggestedRarity":5,"original":"商店购买道具所耗源石锭减半；原作没有提高敌方商店价格的效果。","introduction":"压低自己的购装支出，同时抬高对面的装备成本。","userRequested":"保留自己购买价-50%，额外使敌方商店价格+20%。","proposedMOBA":"自己的商店购买价格-50%；敌方商店价格+20%。","limitations":["降价与涨价的生效对象、出售返还/撤销购买、同名团队叠加及取整待审；不把涨价说成原作效果。"],"sourceSection":"21–45"},
    {"id":"UC07","name":"维多利亚“废铁”勋章","suggestedRarity":2,"original":"战斗结束获得的指挥经验增加20%；这是肉鸽指挥等级经验，不是每名干员的养成经验。","introduction":"以经验增长换取更早的等级节奏。","userRequested":"加入图示维多利亚“废铁”勋章。","proposedMOBA":"建议将指挥经验转为持有者对局经验+20%；转换方式仍待审。","limitations":["击杀、兵线共享、野怪与被动经验是否全部加成，由总稿明确，不把指挥经验当作已实装的MOBA经验。"],"sourceSection":"重定向页面22–46"},
    {"id":"UC08","name":"演出用香水","suggestedRarity":4,"original":"我方全体每秒恢复各自最大生命的1%。","introduction":"持续恢复型团队藏品，与脱战型迷醉荷谟伊区分。","userRequested":"加入图示演出用香水。","proposedMOBA":"沿用持续恢复方向：我方全体每秒回复1%最大生命；范围与适配规则待审。","limitations":["团队唯一、召唤物资格、重伤结算和持续战斗强度均待审；不得覆写C01既有脱战规则。"],"sourceSection":"21–51"},
    {"id":"UC09","name":"半洗孤钻","suggestedRarity":6,"original":"我方持有的负面藏品：敌方攻击、防御、最大生命各增加25%，且战斗指挥经验减少50%。","introduction":"原作是一件同时提高敌人强度、压低成长的负面藏品。","userRequested":"加入图示半洗孤钻。","proposedMOBA":"原作负面方向已核实；MOBA施加对象及具体改编由总稿单独列出，不自动反转为我方增益。","limitations":["避免只写+25%漏掉敌方主体或经验-50%代价；任何把对象转为己方的设计都属于改编。"],"sourceSection":"21–35"},
    {"id":"UC10","name":"深蓝之心","suggestedRarity":6,"original":"获得时使一名随机己方干员发生排异，灯火减少50，并关联不同结局。","introduction":"将一次不可逆的随机排异施加到对方核心单位。","userRequested":"仅保留随机一名敌方干员永久随机一种排异；去掉灯火与结局。","proposedMOBA":"随机一名敌方干员永久获得随机一种排异；本局永久，排异清单由总稿单独核对。","limitations":["随机池、抽中已有排异者、可见性与断线重连保留待审。", "敌方对象与去掉灯火/结局属于用户改编；原作随机对象是己方。"],"sourceSection":"21–32"},
    {"id":"UC11","name":"“分浪”","suggestedRarity":4,"original":"水月主题：所有己方干员最大生命降低25%，再部署等待时间缩短50%；由传统技术事件中选择长矛获得。","introduction":"牺牲生命上限，换取更短的回场等待。","userRequested":"加入图示“分浪”，需要查原机制。","proposedMOBA":"建议将再部署等待转换为被击败后的复活等待-50%，生命上限-25%；MOBA转换待审。","limitations":["不是技能冷却-50%，也不是位移距离增益。", "PRTS水月当前图鉴编号236；用户给的234与当前表不同，已按名称、长矛图像与原生资源确认，不能据编号误认成岁怒。"],"sourceSection":"水月图鉴No.236（约1540–1545行）","alternateSourceURL":"https://prts.wiki/w/水月与深蓝之树/生物制品陈设#“分浪”"},
    {"id":"UC12","name":"海潮的气息","suggestedRarity":6,"original":"水月主题：可同时部署的人数增加1；获得后友方猎潮的骑士出现在战场，持续到被击败。","introduction":"召出猎潮的骑士并跟随持有者作战。","userRequested":"召唤猎潮的骑士，且跟随召唤者。","proposedMOBA":"获得一名跟随召唤者的猎潮骑士召唤物；原作可部署人数+1不直接等同于MOBA召唤数量。","limitations":["模型和作战素材另有子任务核对；本文件只提供藏品原图与原机制。", "数值、复活、召唤者死亡后的去留、寻路、视野、伤害归属及是否使用原作冰冻反击均待审。"],"sourceSection":"21–35"},
]


def main():
    native = json.loads((HERE/"addition-native-provenance.json").read_text("utf-8"))
    icons = {i["id"]:i for i in native["sprites"]}
    for item in NOTES:
        item["category"] = "collectible"
        item["sourceURL"] = "https://prts.wiki/w/"+quote(item["name"],safe="")
        item["icon"] = icons[item["id"]]
        item["nativeItemId"] = item["icon"]["nativeItemId"]
        item["nativeItemIdBasis"] = "原生Sprite资源名；不同主题可能共享图标，不声称是全部主题的唯一玩法ID。"
        item["proof"] = {"mechanismURL":item.get("alternateSourceURL",item["sourceURL"]),"sourceSection":item.pop("sourceSection"),"iconIdentityURL":item["icon"]["prtsIconURL"],"retrievedDate":"2026-11-16","method":"PRTS效果/图片链接与本机原客户端Sprite对象交叉核对。"}
        item["rarityBasis"] = "I–VI未批准建议，并非原作稀有度转录"
        item["userApproved"] = False
        item["implemented"] = False
        item["balanceStatus"] = "not-playtested"
    result = {"schema":1,"task":"HEX-005","status":"review-draft-additions","userApproved":False,"implemented":False,"meta":{"count":len(NOTES),"nativePNGBytes":native["totalPNGBytes"],"scope":"用户追加7藏品；原13件catalog.json保持独立。"},"items":NOTES}
    (HERE/"addition-list.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    sheet=Image.new("RGB",(1300,738),"#182427");draw=ImageDraw.Draw(sheet)
    font=ImageFont.truetype("C:/Windows/Fonts/msyh.ttc",20);small=ImageFont.truetype("C:/Windows/Fonts/msyh.ttc",13)
    draw.text((20,12),"HEX-005 追加藏品原生图标 · UC06–UC12 · 未实装",font=font,fill="#cbdedb")
    draw.text((20,42),"本机原客户端RGBA；原尺寸置中；不重绘，不从用户截图裁切。",font=small,fill="#9eb9b5")
    for n,item in enumerate(NOTES):
        x=12+(n%5)*258;y=78+(n//5)*320
        for a in range(0,246,16):
            for b in range(0,226,16):draw.rectangle((x+a,y+b,x+min(a+15,245),y+min(b+15,225)),fill=("#344043" if (a//16+b//16)%2 else "#465051"))
        image=Image.open(ROOT/item["icon"]["path"]).convert("RGBA");sheet.paste(image,(x+(246-image.width)//2,y+(226-image.height)//2),image)
        draw.text((x+5,y+234),item["id"]+" "+item["name"],font=small,fill="#e1ece8")
        draw.text((x+5,y+258),item["nativeItemId"],font=small,fill="#a0c1ba")
        draw.text((x+5,y+281),f"{image.width}×{image.height} RGBA",font=small,fill="#91aba7")
    sheet.save(ROOT/"reports/hex005/collectible-addition-contact-sheet.png",optimize=True)
    print(json.dumps({"additionCount":len(NOTES),"pngBytes":native["totalPNGBytes"]}))


if __name__=="__main__":main()
