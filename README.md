<div align="center">

<strong>简体中文</strong> · <a href="README.en.md">English</a>

<p><img src="docs/mark.svg" width="64" alt="潮汐夜市鱼形标志"></p>

<h1>潮汐夜市 · Tidal Night Market</h1>

<p><strong>白天下海捕鱼，黄昏开摊做饭。给第一桌客人，留一尾鱼。</strong></p>

<p><a href="https://yuezehan49-dot.github.io/tidal-night-market/"><strong>▶ 立即试玩</strong></a>　·　<a href="https://yuezehan49-dot.github.io/tidal-night-market/try.html">分章试玩</a>　·　<a href="https://github.com/yuezehan49-dot/tidal-night-market/releases/latest/download/Tidal-Night-Market.html">下载离线版</a></p>

<p>JavaScript · HTML5 Canvas · CSS · 单人像素冒险</p>

<a href="https://yuezehan49-dot.github.io/tidal-night-market/"><img width="100%" src="docs/screenshots/title.png" alt="霞光下的海港与依山而建的夜市，点击进入游戏"></a>

[第一天](#first-day) · [实机画面](#gallery) · [操作与存档](#controls) · [运行和测试](#build) · [许可](#rights)

</div>

奶奶的老屋漏雨了。你可以先把二楼的屋顶补好，也可以把攒下的钱拿去修一楼的灶。等红棚下第一盘葱香煎鱼上桌，海龟邮差又捎来一封信，指向海底的旧管线和一艘叫「锈潮号」的船。

**[从头开始](https://yuezehan49-dot.github.io/tidal-night-market/)** 会在当前浏览器保存进度。只想先试一段，可以直接去 [红棚晚市](https://yuezehan49-dot.github.io/tidal-night-market/try.html#play=C03) 或 [锈潮号终战](https://yuezehan49-dot.github.io/tidal-night-market/try.html#play=C07)。分章试玩有 90 个临时起点，含后期剧透，独立于正式存档。游戏界面与对白为简体中文。

<a id="first-day"></a>
## 第一天 · 从一尾鱼到第一桌菜

1. 点 **开始旅程**。在老屋依次看看搪瓷盆、试着点火、揭开蓝边碗，拿上字条和钥匙。点左上角的任务条可查看下一步。
2. 到码头栈桥下海。游到鱼身发亮，按空格收网。捕够两尾后按 `R` 返港，去隔壁面摊分两次交鱼。老摊主会教你做葱香煎鱼，练手的鱼由他出。
3. 再捕几尾换钱。修一楼开摊需要 **48 枚**，先修二楼安家需要 **36 枚**。想早点开张，卖鱼时留一尾给第一桌。
4. 修好一楼，黄昏去夜市点红棚。选菜后按提示备菜、掌握火候、按客人口味调味，端上桌就能看到账单。

五章故事中，第四章之后是独立的三阶段海战。返港后，第五章《一条鱼，两碗面》把大家请到同一张长桌。散席时，你可以自由选择**留店、接下海上邮路或开办净海船队**。三个选择都能继续经营。

<a id="gallery"></a>
## 实机画面

| 黄昏回港 | 浅海收网 |
| --- | --- |
| ![落日下的码头与船坞](docs/screenshots/harbor.png) | ![浅水中捕到银鳍鱼](docs/screenshots/dive.png) |
| **[红棚晚市 · 给第一桌调味](https://yuezehan49-dot.github.io/tidal-night-market/try.html#play=C03)** | **[锈潮号 · 击破机械臂](https://yuezehan49-dot.github.io/tidal-night-market/try.html#play=C07)** |
| ![选择清淡或香辣](docs/screenshots/kitchen.png) | ![锈潮号第一阶段](docs/screenshots/rust.png) |

<a id="controls"></a>
## 操作与存档

| 场景 | 操作 |
| --- | --- |
| 码头 | 用 `A` / `D` 或左右键移动，按 `E` 互动，按 `Q` 打开菜单。 |
| 水下 | 方向键或 `WASD` 游动，空格收网， `R` 返港。 |
| 终战 | 避开红色预警，游近发亮的弱点，按住空格攻击。 |
| 触屏 | 建议横屏。拖动摇杆或点水面移动，点画面上的动作按钮。 |

在码头按 `Esc`，选择 **导出存档**，保存 JSON 文件。换设备或切换在线版与离线版时，从标题页的 **存档簿 → 导入存档** 读回。进度保存在本机，清理浏览器数据前请先备份。

**[离线版](https://github.com/yuezehan49-dot/tidal-night-market/releases/latest/download/Tidal-Night-Market.html)** 是约 46 MiB 的单个 HTML 文件。下载后用桌面浏览器打开，图片、字体和脚本都已内嵌。

<a id="build"></a>
## 运行和测试

源码版无需安装前端依赖。用 Python 3.9 或更高版本构建，用 Node.js 22 或更高版本运行测试。

```sh
git clone https://github.com/yuezehan49-dot/tidal-night-market.git
cd tidal-night-market
python3 tools/build.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

用浏览器访问本机 8000 端口。根路径显示游戏标题页，打开 `/try.html#play=C03` 可从红棚晚市开始。另开终端，在项目根目录运行测试。

```sh
node --test tests/*.test.js
```

- [index.html](index.html) 负责装载， [game.js](game.js) 处理交互与场景切换， [model.js](model.js) 管理进度和经济规则。
- [tests/entry.js](tests/entry.js) 负责分章试玩入口。测试覆盖任务、做菜、战斗、存档与通关后经营。
- [tools/build.py](tools/build.py) 生成静态站点 `dist/` 和离线单文件 `offline/Tidal-Night-Market.html`。

<a id="rights"></a>
## 许可

游戏代码、剧情及美术素材未附带通用开源许可。融合像素字体（Fusion Pixel Font）由 TakWolf 制作，按 [SIL Open Font License 1.1](art/font/LICENSE) 分发。
