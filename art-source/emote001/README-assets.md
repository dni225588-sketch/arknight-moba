# EMOTE-001 原生表情素材

从本机原版客户端 `ui/emoticon/theme/[uc]emoticon_autochess_basic_2.ab` 提取用户截图中的六个表情。没有裁截图、改色、重画或 AI 生成。

| ID | 标签 | 原生对象 |
| --- | --- | --- |
| 0 | 赞同 | pic_noproblem_battle |
| 1 | 敬礼 | pic_respect_battle |
| 2 | 胜利 | pic_call_battle |
| 3 | 酷 | pic_playingcool_battle |
| 4 | 大哭 | pic_sad_battle |
| 5 | 光环 | pic_dying_battle |

`assets/emote001-0.png` 至 `emote001-5.png` 为原生 124×124 RGBA 图片，整个运行时目录只需复制这六张。`catalog.json` 的 `items` 给出 ID、标签、路径、原生对象名、尺寸、字节数和 SHA256；`provenance.json` 另绑定原 AB 和 Unity 对象来源。

已逐图对比截图：点赞实际是 `noproblem`，双 V 手实际是 `call`，不是名字容易混淆的 `thanks`（红爱心）或 `happy`（握拳笑脸）。`contact-sheet.png` 只是审看辅助，不作为运行时资源。

复提取：固定本机 Python 执行 `py -3 -B art-source/emote001/extract-native.py`。原生小图的微弱压缩边缘 alpha 保持原样，未额外阈值抠图；局内大小与位置仍需独立验收。
