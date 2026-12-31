<div align="center">

<a href="README.md">简体中文</a> · <strong>English</strong>

<p><img src="docs/mark.svg" width="64" alt="Tidal Night Market fish emblem"></p>

<h1>Tidal Night Market · 潮汐夜市</h1>

<p><strong>Dive at dawn, cook at dusk. Save one fish for your first customer.</strong></p>

<p><a href="https://yuezehan49-dot.github.io/tidal-night-market/"><strong>▶ Play in your browser</strong></a>　·　<a href="https://yuezehan49-dot.github.io/tidal-night-market/try.html">Scene select</a>　·　<a href="https://github.com/yuezehan49-dot/tidal-night-market/releases/latest/download/Tidal-Night-Market.html">Download offline</a></p>

<p>JavaScript · HTML5 Canvas · CSS · Single-player pixel adventure</p>

<a href="https://yuezehan49-dot.github.io/tidal-night-market/"><img width="100%" src="docs/screenshots/title.png" alt="Play Tidal Night Market, a seaside village at sunset"></a>

[Market update](#market) · [Day one](#first-day) · [Screenshots](#gallery) · [Controls and saves](#controls) · [Build and test](#build) · [Rights](#rights)

</div>

Grandma’s roof leaks. Do you spend your first coins fixing the upstairs bedroom or lighting the stove downstairs? Once you serve your first plate of scallion fish, a turtle delivers a letter about an old underwater pipeline and a ship called the Rust Tide.

**[Start a full game](https://yuezehan49-dot.github.io/tidal-night-market/)** to save progress in this browser. For a shorter visit, try [the evening stall](https://yuezehan49-dot.github.io/tidal-night-market/try.html#play=C03) or [the Rust Tide showdown](https://yuezehan49-dot.github.io/tidal-night-market/try.html#play=C07). Scene select has 90 temporary starting points and includes spoilers. It leaves your regular saves alone. **The game interface and dialogue are in Simplified Chinese.**

<a id="market"></a>
## Night at the market · v1.1.0

**[Play the full moon market](https://yuezehan49-dot.github.io/tidal-night-market/try.html#play=H10)** · **[Try the workshop and the two festivals](https://yuezehan49-dot.github.io/tidal-night-market/try.html#play=H04)**

1. In the full moon scene, choose **挂灯开席** (Light the lanterns), then **返回** (Back). Press E at your stall and open **口碑墙** (Review board). Compare all 12 dishes. Each row assumes three stars and a flavor match. It subtracts the fish’s sale price and replacement costs for spices. **估** marks an estimate when the fish is missing.
2. Choose **街坊口碑 → 恢复常价** (Reputation → Standard pricing), then **招牌菜 → 月华金汤鱼面** (Signature dishes → Moonlight fish noodles). Pick **掌勺** (Cook), cut three times, lift the noodles in the green zone and choose **清淡** (Mild). The guest pays 608 coins. Selling that fish earns 154, and replacing the scallion costs 6, so cooking earns 448 more.
3. In the two-festival scene, **工作台 → 装备成长** (Workbench → Upgrades) shows suits, air, fishing tools and storage. Tap a fish on the festival page to see its habitat. Back on shore, press **Shift+K**, choose **老摊主** (the vendor) and **问候** (Greet). Pick either reply. Each neighbor counts once a day.

| Compare the fish and the dish | Serve a bowl under the lanterns |
| --- | --- |
| ![Signature dish margins at standard pricing](docs/screenshots/prices.png) | ![The lantern keeper pays 608 coins](docs/screenshots/moonlight.png) |
| ![Gear and upgrade costs](docs/screenshots/workbench.png) | ![The vendor offers two dialogue choices](docs/screenshots/greeting.png) |

<a id="first-day"></a>
## Day one · From your first catch to your first customer

1. Select **开始旅程** (Start). Inspect the enamel basin, try the stove and lift the blue-rimmed bowl. Take the note and key. The task strip in the upper left shows your next objective.
2. Dive from the pier at **码头** (Harbor). When a fish glows, press Space to cast the net. Catch two fish and press `R` to return. Hand them to the noodle vendor one at a time. He provides a practice fish and teaches you **葱香煎鱼** (pan-fried fish with scallions).
3. Sell more fish to pay for repairs. The downstairs kitchen costs **48 coins**, the upstairs bedroom **36**. To open early, save one fish for your first order.
4. With the kitchen fixed, visit the red awning at **夜市** (Night Market) at dusk. Pick a dish, prep it, time the heat and season it to taste. Serve it to see the bill.

A three-stage sea battle follows Chapter 4. Chapter 5, *One Fish, Two Bowls of Noodles*, brings everyone back to a long table by the water. Choose freely between keeping the stall, taking the sea mail route and starting a cleanup fleet. The market stays open after each ending.

<a id="gallery"></a>
## Screenshots

| Back at the pier | Shallow-water fishing |
| --- | --- |
| ![The pier and shipyard at sunset](docs/screenshots/harbor.png) | ![A silverfin in the net](docs/screenshots/dive.png) |
| **[Evening stall · Season a dish](https://yuezehan49-dot.github.io/tidal-night-market/try.html#play=C03)** | **[Rust Tide · Disable the arms](https://yuezehan49-dot.github.io/tidal-night-market/try.html#play=C07)** |
| ![Choose a mild or spicy finish](docs/screenshots/kitchen.png) | ![The first stage of the Rust Tide fight](docs/screenshots/rust.png) |

<a id="controls"></a>
## Controls and saves

| Scene | Controls |
| --- | --- |
| Harbor | Move with `A` / `D` or the arrow keys. Press `E` to interact and `Q` to open the menu. |
| Diving | Arrow keys or `WASD` to swim, Space to catch a fish, `R` to return. |
| Showdown | Dodge the red warning lines. Swim close to a glowing joint and hold Space to attack. |
| Touch | Landscape works best. Drag the stick or tap the water to swim. Tap the action buttons to interact. |

At the harbor press `Esc` and select **导出存档** (Export save) to download a JSON file. On the title screen choose **存档簿 → 导入存档** (Save book → Import save). Use this to move between browsers, devices or the offline game. Back up your progress before clearing browser data.

The **[offline download](https://github.com/yuezehan49-dot/tidal-night-market/releases/latest/download/Tidal-Night-Market.html)** is a single HTML file, about 46 MiB. Open it in a desktop browser. It includes the images, fonts and scripts.

<a id="build"></a>
## Build and test

No frontend packages are required. Use Python 3.9+ to build and Node.js 22+ to run the tests.

```sh
git clone https://github.com/yuezehan49-dot/tidal-night-market.git
cd tidal-night-market
python3 tools/build.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open port 8000 on your computer. The root path shows the title screen. Open `/try.html#play=C03` to start at the evening stall. In another terminal, run the tests from the repository root.

```sh
node --test tests/*.test.js
```

- [index.html](index.html) loads the game. [game.js](game.js) handles input and scenes. [model.js](model.js) tracks progress and the economy.
- [tests/entry.js](tests/entry.js) routes playable scenes. Tests cover quests, cooking, combat, saves and postgame play.
- [tools/build.py](tools/build.py) builds the static site in `dist/` and a standalone game in `offline/Tidal-Night-Market.html`.

<a id="rights"></a>
## Rights

The game code, story and artwork have no general open-source license. Fusion Pixel Font by TakWolf is distributed under the [SIL Open Font License 1.1](art/font/LICENSE).
