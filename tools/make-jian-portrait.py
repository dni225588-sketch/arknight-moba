"""把锏的整张立绘裁成客户端要的 180x180 头像（带 alpha 边缘留白）。"""
import sys
from pathlib import Path
from PIL import Image

SRC = Path(r'D:\CodexBuild\ark-moba-collaboration\.local\ark\char_4116_blkkgt\char_4116_blkkgt_1.png')
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else r'D:\CodexBuild\ark-moba-collaboration\.local\ark\char_4116_blkkgt_1_180.png')

img = Image.open(SRC).convert('RGBA')
bbox = img.getbbox()
if bbox:
    img = img.crop(bbox)
w, h = img.size
side = max(w, h)
canvas = Image.new('RGBA', (side, side), (0, 0, 0, 0))
canvas.paste(img, ((side - w) // 2, (side - h) // 2), img)
# 头部大致在上方 60% 区域；取上中部正方形做头像
top = canvas.crop((0, 0, side, side))
icon = top.resize((180, 180), Image.LANCZOS)
icon.save(OUT)
print('src', w, 'x', h, '-> out', OUT, icon.size)
