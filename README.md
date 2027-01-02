<div align="center">

<strong>简体中文</strong> · <a href="README.en.md">English</a>

<p><img src="docs/mark.svg" width="64" alt="潮汐夜市鱼形标志"></p>

<h1>潮汐夜市 · Tidal Night Market</h1>

<p><strong>白天下海捕鱼，黄昏开摊做饭。给第一桌客人，留一尾鱼。</strong></p>

<p><a href="https://yuezehan49-dot.github.io/tidal-night-market/"><strong>▶ 立即试玩</strong></a>　·　<a href="https://yuezehan49-dot.github.io/tidal-night-market/try.html">分章试玩</a>　·　<a href="https://github.com/yuezehan49-dot/tidal-night-market/releases/latest/download/Tidal-Night-Market.html">下载离线版</a></p>

<p>JavaScript · HTML5 Canvas · CSS · 单人像素冒险</p>

<a href="https://yuezehan49-dot.github.io/tidal-night-market/"><img width="100%" src="docs/screenshots/title.png" alt="霞光下的海港与依山而建的夜市，点击进入游戏"></a>

[夜市新玩法](#market) · [第一天](#first-day) · [实机画面](#gallery) · [操作与存档](#controls) · [运行和测试](#build) · [许可](#rights)

</div>

奶奶的老屋漏雨了。你可以先把二楼的屋顶补好，也可以把攒下的钱拿去修一楼的灶。等红棚下第一盘葱香煎鱼上桌，海龟邮差又捎来一封信，指向海底的旧管线和一艘叫「锈潮号」的船。

**[从头开始](https://yuezehan49-dot.github.io/tidal-night-market/)** 会在当前浏览器保存进度。只想先试一段，可以直接去 [红棚晚市](https://yuezehan49-dot.github.io/tidal-night-market/try.html#play=C03) 或 [锈潮号终战](https://yuezehan49-dot.github.io/tidal-night-market/try.html#play=C07)。分章试玩有 90 个临时起点，含后期剧透，独立于正式存档。游戏界面与对白为简体中文。

<a id="market"></a>
## 重大更新 · v1.2.0（横版沿岸、动态配乐与音美焕新）

- **原创主题配乐体系《潮灯海风》全场景铺开**：彻底清除旧版合成配乐，全游戏统一为同一 8 音主题动机《潮灯海风》的真实多采样乐器编曲（白昼码头、夜市开摊、老屋安家、浅海珊瑚、深海沉船、锈潮号终战、潮汐庆典、灯塔岬共 9 首场景曲），并加入横版晚市三段动态切歌（开摊 / 客满 / 打烊）与客满叠轨（同起拍打击乐 + 真实人群烟火底声）。
- **水下剪影与深海荧光美术 + 角色表情差分 + 夜市灯光特效包**：新增四层无断层深海剪影与高饱和灯光氛围全景、光柱/水面焦散/气泡叠加层及 8 种高饱和荧光深海鱼透明图集；新增 8 位主要角色三档表情差分（笑 / 惊 / 怒，24 枚透明头像）；新增夜市红金灯笼、招牌、辉光、白汽与炭火火星特效素材包。
- **横版沿岸与进阶玩法**：新增横版沿岸步行与老屋室内走动、礁岸鱼竿对决、三层随机海域采集与蓝图、异色鱼多渔具巧捕、单双灶自动做与雇厨分工、退潮赶海与夜市传菜小赛、潮汐日历备料与随机晚市事件（天气突变 / 美食家暗访 / 醉汉闹事）。

### 夜市新玩法 · v1.1.0

**[试玩满月晚市](https://yuezehan49-dot.github.io/tidal-night-market/try.html#play=H10)** · **[试玩双节与工作台](https://yuezehan49-dot.github.io/tidal-night-market/try.html#play=H04)**

1. 在满月晚市点 **挂灯开席 → 返回**。按 E 进入自家摊位，点 **口碑墙** 比较 12 道菜。每行按一份三星合口的菜试算，扣掉直接卖鱼的收入和香料补货价。「估」表示缺货，暂按参考鱼价计算。
2. 选 **街坊口碑 → 恢复常价**，再点 **招牌菜 → 月华金汤鱼面 → 掌勺**。切三刀，指针进绿框时捞面，选 **清淡**。放灯人会付 608 枚。扣掉鱼价 154 枚、小葱 6 枚，这碗面比直接卖鱼多赚 448 枚。
3. 在双节场景点 **工作台 → 装备成长**，可查看潜水服、气瓶、渔具和鱼篓的升级条件。节庆页点鱼名可看水层。回到岸边按 **Shift+K**，选 **老摊主 → 问候**，试试夸师父或向他下战书。每位街坊每天只计一次。

| 比比做菜和卖鱼哪个划算 | 看放灯人给这碗面的短评 |
| --- | --- |
| ![招牌菜常价与单份差额](docs/screenshots/prices.png) | ![月华金汤鱼面三星合口，实收 608 枚](docs/screenshots/moonlight.png) |
| ![工作台查看潜水服的升级条件](docs/screenshots/workbench.png) | ![跟老摊主问好时有两种答法](docs/screenshots/greeting.png) |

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
