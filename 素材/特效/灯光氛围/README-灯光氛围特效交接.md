# 《潮汐夜市》P1-2 夜市灯光氛围特效素材包交接说明

> **视觉定位**：暖色红金灯笼 + 霓虹/木牌招牌 + 加法径向辉光 + 升腾铁锅热汽 + 炭火火星烟火气 + 港湾湿板倒影。同步写入主项目 `素材/特效/灯光氛围/` 与横版 `潮汐夜市-横版/素材/特效/灯光氛围/`。

## 一、发光夜市物件（8 枚透明底 `192×192` RGBA，零黑晕杂边）

- **打包图集**：`night-lights-props-sheet.png`（`768×384` RGBA，`4×2` 格）
- **单件目录**：`props/01-lantern-red.png`（红金纸灯笼）、`02-lantern-trio.png`（三联喜庆灯笼架）、`03-fish-oil-lamp.png`（铜铸鱼形暖灯）、`04-sign-fish-wood.png`（灯串鲜鱼木招牌）、`05-sign-noodle-neon.png`（霓虹热面挂牌）、`06-festoon-bulbs.png`（五灯暖光串灯）、`07-wok-brazier.png`（炭火爆油铁锅灶）、`08-umbrella-lamp.png`（暖光油纸伞灯）

## 二、动态氛围特效贴图（RGBA，全部像素对齐、低开销）

| 文件 | 尺寸与帧数 | 建议混合模式 | 用途 |
| :--- | :--- | :---: | :--- |
| `fx-lantern-halos.png` | `512×128`（4 枚 `128×128`） | `lighter` | 暖金 / 绯红 / 炭火橘 / 海港青 4 色径向辉光光晕 |
| `fx-steam-plumes.png` | `512×128`（8 帧 `64×128`，7 FPS） | `source-over` | 铁锅热汤白汽无缝循环升腾动画 |
| `fx-wok-embers.png` | `512×128`（8 帧 `64×128`，9 FPS） | `lighter` | 炭火火星与夜市烟火气光点无缝上升序列 |
| `fx-wet-plank-reflections.png` | `640×120`（4 帧 `640×30`，5 FPS） | `lighter` | 夜市灯火在潮湿码头木板与海面的波光倒影 |

- **元数据配置**：`night-lights-vfx.json`
- **实机效果合图预览**：`preview-night-lights-showcase.png`
