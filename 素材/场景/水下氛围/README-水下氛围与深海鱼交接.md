# 《潮汐夜市》P0-2 水下场景氛围重做 + 深海鱼美术交接说明

> **视觉路线**：严格执行「剪影 + 高饱和灯光氛围」——渐变深海纵深、斜射体积光柱、水面焦散反光、逆光气泡与荧光微粒、暗色礁石/海藻/沉船剪影，搭配 8 种高饱和荧光深海鱼精灵。
> **同步目录**：已同时写入主项目 `素材/场景/水下氛围/` 与横版 `潮汐夜市-横版/素材/场景/水下氛围/`，零付费外部依赖。

---

## 一、水下分层背景与视差氛围叠加层（直接对接 `deepArt.js`）

| 文件 | 尺寸与格式 | 用途与接入方式 |
| :--- | :--- | :--- |
| `underwater-depth-panorama.png` | `640×1120` RGB PNG | 四层无断层纵深全景图，严格匹配 `deepArt.js` 的 `drawImage(bg, 0, -[10,312,607,751][k], 640, 1120)` 视差偏移 |
| `layer-0-intertidal.png` | `640×360` RGB PNG | 第 0 层：潮间浅海（0–15m），高饱和碧蓝阳光、水面波光、浅海礁石剪影 |
| `layer-1-reef.png` | `640×360` RGB PNG | 第 1 层：浅海暗礁（16–31m），宝石蓝纵深、海藻礁壁剪影、青粉荧光海葵 |
| `layer-2-shipwreck.png` | `640×360` RGB PNG | 第 2 层：深海沉船（32–48m），幽蓝紫调、旧拱门与沉船剪影、暖金鱼灯高饱和焦点光 |
| `layer-3-trench.png` | `640×360` RGB PNG | 第 3 层：荧光海沟（48–100m），深渊靛黑、火山裂谷剪影、电光青+霓虹品红热泉 |
| `underwater-hero-keyvisual.png` | `1280×720` RGB PNG | 水下剪影 + 高饱和灯光主视觉（图鉴/章节/宣传/过场主图） |
| `underwater-hero-640x360.png` | `640×360` RGB PNG | 同款主视觉游戏原生分辨率版 |
| `fx-godrays.png` | `640×360` RGBA PNG | 斜射体积光柱叠加层（推荐 `lighter` / `screen` 混合，各水层建议透明度 `[0.75, 0.55, 0.28, 0.08]`） |
| `fx-water-caustics.png` | `640×560` RGBA PNG | 4 帧无缝循环水面焦散反光动画条（单帧 `640×140`，建议 5 FPS 顶缘 `lighter` 叠加） |
| `fx-reef-silhouettes.png` | `1280×360` RGBA PNG | 横向无缝循环近景礁石/拱门/沉船/海藻剪影视差条（含电光青逆光轮廓边，推荐视差系数 `0.45`） |
| `fx-bubbles-sheet.png` | `256×64` RGBA PNG | 8 枚多尺度逆光像素气泡（首行）+ 8 枚荧光浮游光斑（次行），单格 `32×32` |
| `underwater-atmosphere.json` | JSON | 上述所有图层尺寸、视差偏移、混合模式与色板配置清单 |
| `preview-4layers-showcase.png` | `1280×720` RGB PNG | 四层水深 + 光柱 + 气泡 + 荧光深海鱼实机合成效果验收图 |

---

## 二、高饱和荧光深海鱼美术（8 种核心物种，透明底 RGBA，零串格裁切）

- **打包图集**：`deep-fish-biolum-sheet.png`（`512×256` RGBA，`4×2` 格，每格 `128×128`）
- **单鱼透明 PNG**：`deep-fish/*.png`（8 枚独立 `128×128` RGBA）
- **数据映射表**：`deep-fish-catalog.json`（直接对齐 `marine.js` 物种编号 `marineId`）

| `marineId` | 键名 | 中文名 | 出没水层 | 主发光色 | 单图文件 |
| :---: | :--- | :--- | :---: | :---: | :--- |
| `26` | `angler` | 灯笼鮟鱇 | 第 3 层海沟 | `#FFE870` | `deep-fish/26-angler.png` |
| `32` | `moon` | 月光鱿 | 第 2 层沉船 | `#E5B4FF` | `deep-fish/32-moon.png` |
| `33` | `lamp` | 金灯鱼 | 第 2 层沉船 | `#FFD859` | `deep-fish/33-lamp.png` |
| `28` | `oarfish` | 深渊皇带鱼 | 第 3 层海沟 | `#FF6A3D` | `deep-fish/28-oarfish.png` |
| `30` | `ray` | 星斑魔鬼鱼 | 第 3 层海沟 | `#66F8FF` | `deep-fish/30-ray.png` |
| `29` | `horse` | 霓虹海马 | 第 1 层暗礁 | `#FF78E2` | `deep-fish/29-horse.png` |
| `24` | `ghost` | 幽灵鳗 | 第 2 层沉船 | `#62F2FF` | `deep-fish/24-ghost.png` |
| `31` | `dragon` | 翡翠龙鱼 | 第 3 层海沟 | `#5BFFCC` | `deep-fish/31-dragon.png` |
