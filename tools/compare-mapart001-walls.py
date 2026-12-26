import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_capture(directory):
    report = json.loads((directory / "report.json").read_text(encoding="utf-8"))
    if not report["passed"]:
        raise ValueError("Capture harness did not pass")
    return report, {entry["id"]: entry for entry in report["views"]}


def font(size, bold=False):
    return ImageFont.truetype("msyhbd.ttc" if bold else "msyh.ttc", size)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("before", type=Path)
    parser.add_argument("after", type=Path)
    args = parser.parse_args()
    receipt, before = read_capture(args.before)
    final, after = read_capture(args.after)
    assert final["comparison"]["baselineSHA256"] == receipt["runtimeSHA256"]
    crops = [
        ("mid", "中路尖角", (0, 218, 544, 450)),
        ("blue-base", "基地外墙 · 转角", (0, 390, 544, 622)),
        ("baron", "首领外墙 · 长斜面", (231, 269, 775, 501)),
        ("jungle", "野区 · 折形墙基", (467, 319, 1011, 551)),
        ("river-bank", "河岸 · 斜向堤墙", (215, 380, 759, 612)),
        ("dragon", "元素龙坑 · 入口侧墙", (283, 85, 827, 317)),
    ]
    width, header, row_height, margin = 1166, 147, 280, 28
    image = Image.new("RGB", (width, header + row_height * len(crops) + 43), "#f3f0e8")
    pen = ImageDraw.Draw(image)
    pen.rectangle((margin, 21, width-margin, 25), fill="#397367")
    pen.text((margin, 34), "FIELD ATLAS   /   MASONRY DETAILS", font=font(14), fill="#3c695e")
    pen.text((margin, 57), "圣堂遗迹 · 墙体细部", font=font(32, True), fill="#203b3c")
    pen.text((margin, 112), "原版　PERF-005", font=font(17), fill="#3e514f")
    pen.text((width//2+12, 112), "新版　MAP-ART-001", font=font(17), fill="#3e514f")
    records = []
    for index, (key, label, region) in enumerate(crops):
        top = header + index * row_height
        pen.text((margin, top), f"{index+1:02d}　{label}", font=font(16, True), fill="#254841")
        entry = {"id": key, "cropXYXY": list(region), "label": label, "imageSHA256": []}
        assert all(abs(a-b) < 0.00001 for a, b in zip(before[key]["camera"], after[key]["camera"], strict=True))
        for left, directory, view in [(margin, args.before, before[key]), (width//2+12, args.after, after[key])]:
            path = directory / view["image"]["file"]
            assert sha(path) == view["image"]["sha256"]
            with Image.open(path) as capture:
                assert capture.width >= region[2] and capture.height >= region[3]
                image.paste(capture.crop(region), (left, top+28))
            entry["imageSHA256"].append(sha(path))
        records.append(entry)
    pen.text((margin, image.height-40), "同机位原始截图局部，按原像素展示；保留局内战争迷雾。", font=font(15), fill="#55625d")
    art = args.after / "wall-comparison.png"
    with art.open("xb") as output:
        image.save(output, format="PNG")
    report = {"runtimeSHA256":final["runtimeSHA256"], "sourceRuntimeSHA256":receipt["runtimeSHA256"],
              "sourceReports":[sha(args.before/"report.json"),sha(args.after/"report.json")],
              "harnessSHA256":sha(Path(__file__)), "nearestOriginalPixels":True,
              "image":{"file":art.name,"sha256":sha(art)}, "crops":records}
    with (args.after / "wall-comparison.json").open("x",encoding="utf-8") as output:
        json.dump(report,output,indent=2,ensure_ascii=False)


if __name__ == "__main__":
    main()
