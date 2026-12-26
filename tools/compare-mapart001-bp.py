import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument("before", type=Path)
    cli.add_argument("after", type=Path)
    args = cli.parse_args()
    pairs = [("exusiai", "新约能天使"), ("mon3tr", "Mon3tr"), ("mlynar", "玛恩纳"), ("wang", "望"), ("dionysus", "酒神")]
    board = Image.new("RGB",(1060,480),"#f2efe7")
    draw = ImageDraw.Draw(board)
    font = lambda size: ImageFont.truetype("msyh.ttc",size)
    draw.rectangle((24,16,1036,21), fill="#306c66")
    draw.text((24,32),"禁选席位 · 头像修复对照",font=font(29),fill="#233e3b")
    for index, (_, name) in enumerate(pairs):
        draw.text((175+172*index,102),name,font=font(17),fill="#253b39")
    for label, directory, top in [("原版",args.before,146),("修复后",args.after,297)]:
        meta = json.loads((directory/"report.json").read_text(encoding="utf-8"))
        assert meta["passed"] and meta["profile"]=="pc"
        view=next(view for view in meta["views"] if view["label"]=="picked-champion")
        screenshot=directory/view["image"]["file"]
        assert hashlib.sha256(screenshot.read_bytes()).hexdigest() == view["image"]["sha256"]
        draw.text((27,top+46),label,font=font(20),fill="#37655d")
        with Image.open(screenshot) as image:
            for index,(key,_) in enumerate(pairs):
                row=next(row for row in view["rows"] if row["key"]==key and "draftSlot149s" in row["kind"])
                left,y,width,height=row["frame"]
                crop=image.crop((round(left),round(y),round(left+width),round(y+height)))
                board.paste(crop,(175+172*index,top))
    draw.line((24,443,1036,443),fill="#b8c0b5")
    draw.text((24,451),"同阵容 · 两侧真实锁定席位 · 原始截图局部",font=font(14),fill="#47605b")
    with (args.after/"seat-comparison.png").open("xb") as output:
        board.save(output,format="PNG")
    # Both crops show the same left corner of the active ban roster at its initial scroll position.
    if not json.loads((args.after/"report.json").read_text(encoding="utf-8")).get("grid"):
        return
    image = Image.new("RGB", (1232,498), "#f2efe7")
    draw = ImageDraw.Draw(image)
    draw.rectangle((23,16,1208,21), fill="#306c66")
    draw.text((23,35),"禁选名单 · 卡片行距",font=font(28),fill="#233e3b")
    for label, directory, y in [("原版",args.before,104),("修复后",args.after,298)]:
        meta=json.loads((directory/"report.json").read_text(encoding="utf-8"))
        view=next(v for v in meta["views"] if v["label"]=="ban-entry")
        screenshot=directory/view["image"]["file"]
        assert hashlib.sha256(screenshot.read_bytes()).hexdigest()==view["image"]["sha256"]
        cards=[r for r in view["rows"] if "draftHero149s" in r["kind"].split()]
        x=round(min(r["frame"][0] for r in cards))
        top=round(min(r["frame"][1] for r in cards))
        right=round(max(r["frame"][0]+r["frame"][2] for r in cards))
        draw.text((24,y+49),label,font=font(19),fill="#37655d")
        with Image.open(screenshot) as shot:
            image.paste(shot.crop((x-4,top-5,right+4,top+141)),(128,y))
    draw.line((24,465,1208,465),fill="#b8c0b5")
    draw.text((24,470),"1440 × 900 · 同一禁选入口 · 原始像素局部",font=font(14),fill="#47605b")
    with (args.after/"grid-comparison.png").open("xb") as output:
        image.save(output,format="PNG")


if __name__ == "__main__":
    main()
