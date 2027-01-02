# 《潮汐夜市》P1-1 主要角色三档表情差分交接说明

> **规格**：8 位主要角色 × 3 档情绪（`happy` 笑 / `surprised` 惊 / `angry` 怒）= **24 枚透明底 `256×256` RGBA 像素头像**（下缘贴底对齐，直接适配对话框立绘槽），同步写入主项目 `素材/立绘/表情差分/` 与横版 `潮汐夜市-横版/素材/立绘/表情差分/`。

## 角色清单与索引（详见 `portraits-expressions.json`）

| 角色 ID | 中文名 | 对应原立绘 | 笑 (`happy`) | 惊 (`surprised`) | 怒 (`angry`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `hero` | 主角 | `主角-橘红头巾.png` | `hero-happy.png` | `hero-surprised.png` | `hero-angry.png` |
| `vendor` | 老摊主 | `老摊主.png` | `vendor-happy.png` | `vendor-surprised.png` | `vendor-angry.png` |
| `keeper` | 守灯人 | `守灯人与橘猫阿葱.png` | `keeper-happy.png` | `keeper-surprised.png` | `keeper-angry.png` |
| `qian` | 钱万顺 | `清运老板-钱万顺.png` | `qian-happy.png` | `qian-surprised.png` | `qian-angry.png` |
| `ahhai` | 阿海 | `船工父子.png` | `ahhai-happy.png` | `ahhai-surprised.png` | `ahhai-angry.png` |
| `seaking` | 海王 | `海王与海龟邮差.png` | `seaking-happy.png` | `seaking-surprised.png` | `seaking-angry.png` |
| `turtle` | 海龟邮差 | `海王与海龟邮差.png` | `turtle-happy.png` | `turtle-surprised.png` | `turtle-angry.png` |
| `acong` | 橘猫阿葱 | `守灯人与橘猫阿葱.png` | `acong-happy.png` | `acong-surprised.png` | `acong-angry.png` |

- **打包图集**：`expressions-atlas.png`（`1536×1024` RGBA，`6×4` 格，每格 `256×256`）
- **自检预览图**：`preview-expressions-24.png`（已逐格核验无绿/品红边、无眼镜框残留底色、服装发色与原立绘高度一致）
