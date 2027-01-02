/* 玩法检索。名称、别名和按键各自匹配，直接打开仍由原模块判断是否可用。 */
((root)=>{
'use strict';
const V=typeof module!=='undefined'?require('./visitors'):root.TideVisitors;
const Money=typeof module!=='undefined'?require('./pierBudget'):root.TidePierBudget;
const P=typeof module!=='undefined'?require('./model'):root.Port;
const Path=typeof module!=='undefined'?require('./guidePath'):root.TideGuidePath;
const groups=['全部','起步','潜水','经营','街坊','续玩','存档'];
// 代号、分组、手册页、名称、按键、操作说明、同义词、入口。
const specs=[
 ['start',1,'first','从老屋到第一网','E','按左上角的任务提示去栈桥。入水后找发亮的银鳞鱼，靠近按空格收网，R 带鱼返港。','新手 入门 开始 第一条鱼 第一份鱼 启程 旧钥匙 旧屋 新游戏 去哪 走路','H'],
 ['steps',1,'first','下一步去哪儿','H','码头按 H 看每章的进展和还没做的事。左上角任务能带你走到当前目标。','卡关 目标 卡住 过不去 主线 任务 章节 旅程 升级 主线进度 卡住不动 过关 任务进度 接下来干嘛 任务做完 去哪 下一步 现在干嘛 迷路','H'],
 ['harbor',1,'port','码头菜单','Q','按 Q 按主题找功能。方向键选中，回车进入，按 Esc 返回。海里的 Q 用来切换渔具。','港口 入口 回码头 菜单 地点 快捷键 键盘','dock'],
 ['notebook',1,'first','航海手记','J Tab','J 或 Tab 翻手记。任务、鱼篓、食谱、旧事和归宿都能在这里查到。','图鉴 背包 旧事 故事 回顾 记录','J'],
 ['today',1,'port','今日清单','O','学会煎鱼后按 O 查委托、熟客、备货、回信和每日差事。数字 1 至 4 选当页待办。','今日要做什么 日程 任务 订单 待办 今日清单','O'],
 ['story',1,'first','对白与选择','Z','点下一步或按空格翻句。分支自己选，Z 放大字。中途切换完整或精简模式，主线续完这段才换。到航海手记看旧事。','大字 字太小 字幕 看不清 调大 对话框 跳过 对话 剧情 短剧 精简 快速 台词 选项 翻页','prefs'],
 ['pace',1,'first','舒缓节奏和触屏摇杆','Esc P','操作设置能调节奏、减弱动态、显示摇杆。舒缓模式增加 30 秒氧气，火候走慢些，终战多三格护甲。','新手难度 简单 操作 设置 触控 手机 游戏速度 手指 音效 喇叭 震动 闪屏','prefs'],
 ['practice',1,'first','六项练习','?','在手册选 2 捕鱼、3 抛网、4 煎鱼、5 双灶或 8 刺豚和巨鱼救援。练习不动旅程库存和经验。','试做 演练 教程 上手 训练 试捕 试抛 试救',''],
 ['apprentice',1,'first','交两尾鱼学煎鱼','','一趟能捕齐两尾。先卖给老摊主一尾，听完再交一尾。学会煎鱼，铁桶换成 8 格鱼篓，练习鱼由老摊主出。','学煎鱼 怎么学菜 供货两次 第一条鱼 老摊主 收鱼 铁桶 换鱼篓 两条鱼 两尾鱼',''],
 ['catch',2,'dive','捕第一尾鱼','Space 空格','点鱼追踪，鱼发亮时按空格。点鱼篓数量或按 Y 看网圈，按 1 至 4 换目标。装满自动返航。','第一网 银鳞鱼 亮鱼 渔网 捕鱼 抓鱼 经验 试捕一网 网圈 可捕 空位 锁定','try'],
 ['net',2,'net','手抛网一次收多尾','T Q Space','学会煎鱼后按 T。移动网圈，Q 可选只补订单。空格抛出，等网沿变金再按空格合网。','撒网 收网 渔网 多条 合网 筛选 试抛一网','try'],
 ['upgrade',2,'dive','渔具升级路线','J M','手记点「升级路线」，或在潜点图点还差经验的鱼。先算鱼篓余格。锁定后手动出招，收网后按 F 追下一尾。','升到二级 升到三级 升级路线 经验不够 攒经验 解锁鱼叉 解锁声波炮 升级渔具 月光鱿解锁 金灯鱼解锁 XP 10 30 10XP 30XP 等级不够 解锁月光鱿 解锁金灯鱼','upgrade'],
 ['gear',2,'dive','切换武器和蓄力','Q Space','10 经验解锁鱼叉，30 经验解锁声波炮。拿到潮汐之心，按住空格蓄满会自动释放，轻点也能卷起碎网。按 Q 换渔具。','渔具 等级 升级 装备 获得武器 经验 XP 巨浪 潮波 潮汐之心 武器 碎网 返航水道','species'],
 ['research',3,'cook','菜单研发与开摊','','红棚摊位打开口碑墙，选菜单研发。白天、黄昏可用后院未预留的香料改良菜谱，永久增加单价。定价页逐道选择固定价或按星收款。确认黄昏开摊会结束白天。','菜单研发 菜谱研发 改良菜谱 黄昏开摊 定价 固定价','renewal'],
 ['buzz',3,'cook','口碑墙与菜价','','在红棚晚市点「口碑墙」。按单份三星合口比较做菜和直接卖鱼的差价，招牌菜还要扣除香料补货价。声望 4 级可切换高端定价。','食客短评 食客热评 口碑墙 高端定价 菜钱 估价 多赚','renewal'],
 ['workshop',3,'port','工作台与装备成长','R','开垦后院后，在工作台点「装备成长」。可升级潜水服、气瓶和鱼篓。10 XP 后可用零件打造加长鱼叉。','装备成长 工坊 加长鱼叉 潜水服 轻潜衣 抗压衣 深潜服 呼吸阀 伸缩网柄','renewal'],
 ['moonFair',3,'port','满月节庆与限定鱼','R','每七天满月，十四天两节同庆。先挂灯，点等到夜晚追满月鱼。点鱼名查水层，看缺料备菜。','满月挂灯 潮汐之夜 海王诞 节日鱼 月光银带鱼 星潮荧光斑 皇冠金鲷 节日菜','renewal'],
 ['renewal',3,'cook','夜市复兴与后院','R','招待首位客人后，按 R 开垦后院。选按单种植，收获后优先补齐备菜单的香料。配深潜鱼做招牌菜。满月夜可挂灯开席。','菜地 种田 耕地 海椒 老姜 招牌菜 小葱 香料 声望 复兴 评鉴 双节 节庆 工作台 灌溉槽 海王诞','renewal'],
 ['deep',2,'reef','深潜图鉴与鲜箱','X','港口按 X。点剪影查时段，选可追的鱼下潜。靠近后张网，指针到绿区再点收网。R 返航，进鲜箱按 F 挑货，能按鲜价、菜料或送礼来挑。','32种 捕鱼 鲜货 海沟 沉船区 珊瑚带 潮间带 暗礁带 满月 祭典 图鉴奖励 体长 鱼类 SSR','deep'],
 ['trail',2,'reef','寻鱼册与大鱼纪录','X N','在码头按 X 再按 N。点剪影补图鉴，或换找大鱼刷新尺寸。水下菱形标目标，按 F 重新追踪。每次都要亲手收网。','找新鱼 追新鱼 未发现 缺鱼种 缺的鱼 补图鉴 寻鱼册 剪影 菱形 追大鱼 找大鱼 破纪录 破记录 最大尺寸 测量','deep'],
 ['trade',2,'reef','鲜箱挑货','','在岸上按两次 X 进入鲜箱，按 F 挑货。数字 1 到 8 勾选，X 勾本页，S 改排序，C 核对。只卖确认过的鱼，备菜预留另外保管。','挑货 挑选 勾选 勾重复 重复鱼 余货 鲜货交收 鲜箱送礼 降价 将降价 鲜价 选鱼','trade'],
 ['school',2,'reef','找鱼和追踪鱼群','B','在码头菜单点鱼群图鉴。水下按 B 看当前水层与活鱼，选「追最近的」找鱼，按 F 停止跟随。','银鳞鱼 晚霞鲷 月光鱿 金灯鱼 鱼群图鉴 追鱼 定位 捕捉 水深','species'],
 ['map',2,'reef','潜点图与自动游动','M F','潜水时按 M 选地点，按 F 继续或停止。按方向键、拖摇杆或点水面可随时接管。','地图 海王 海龟 邮差 信 网扣 航向 地标 跟随 自动驾驶 导航','nav'],
 ['track',2,'reef','下潜航迹与再访','M L I','水下按 M 再按 L。点折线或拖动时间线，选旧位置再游过去。返港后按 I，每片海域分别保留航迹。','回放 复盘 路线 轨迹 重游 原位 落点 耗氧 氧气 水下航迹','trace'],
 ['clean',2,'reef','净海图与回收路线','X F','按 X 排清理路线，点编号改起点。靠近废物自动收取，按 F 前往下一处。固定点清完后不会复原。','净海 漂流物 塑料瓶 垃圾 废渔网 污染 鱼群回游 清湾 清理','clean'],
 ['rescue',2,'fight','刺豚与巨鱼救援','Q F','刺豚用鱼叉断链，巨鱼用声波炮震扣。要先躲开攻击。可在练习中打开救援光圈，点光圈或按 F 游开。','救鱼 刺豚 灯笼鮟鱇 解救 光圈 练习 精英 闪避 35米 44米','try'],
 ['lamp',2,'reef','捞旧鱼灯与开宝箱','Space 空格','在旧街潜点图选旧鱼灯或沉船宝箱。靠近后出招，回港把鱼灯挂在红棚，睡醒再去找海龟邮差。','墨汁面 图纸 找鱼灯 旧鱼灯 挂灯 奶奶的信 物证 取证','nav'],
 ['back',2,'dive','返航与保留收获','R E','水下按 R，或在旧街游到木梯按 E。氧气用完、鱼篓装满也会自动带着收获返港。','回家 回岸 回到码头 上岸 回港 船 回去 木梯 氧气 返港 出水',''],
 ['migration',2,'reef','六尾回游跟拍','V C','清完一片海域的固定点，下次带鱼篓下潜，按 V 跟游。等青色星光靠拢按 C，V 居中，Q、E 调焦。六尾完整入镜再拍。','净海后 拍鱼 鱼群回游 六尾同框 灯环 浪花 双行 追着拍 跟着游','nav'],
 ['sealens',2,'reef','拍海底照片','C G F','水下按 C 或点工具里的水下相机。轻点对焦，双指缩放，拖动构图。也可按 G 选主角，Q、E 调焦，空格拍摄。取景时不耗氧，拍完可收入相册。','海底相册 水下相机 拍摄 拍照 三星 刺豚合影 明信片','C'],
 ['budget',3,'cook','分鱼试算和修缮差额','Z','卖过第一尾后，在面摊选分鱼试算。先为订单留鱼，按 L 另留一尾或取消。潜水按 Z 估价。学菜后可带目标下海，给第一桌留鱼。确认交货前不会卖鱼。','带目标下海 留鱼开张 看留鱼方案 首桌鱼 第一桌 试算 估价 差额 修灶 凑钱 攒钱 买气瓶 备用气瓶 加宽鱼篓 买鱼篓 换鱼篓 雇用阿涛 雇伙计 雇阿涛 还差多少 还差几条 先安家 二楼安家 一楼开摊 修一楼 修二楼 两层一起攒 折饭补屋 折十顿饭 材料费 两层 分鱼试算 没钱 缺钱 钱不够 差钱 金币不够 修房子没钱','budget'],
 ['firstTable',1,'cook','开张第一桌怎么准备','','交两次鱼，向老摊主学煎鱼。到老屋用 48 枚修灶，留一尾鱼去红棚摊接第一桌，卖光可再下海。','开张 开业 开店 第一桌 第一单 鱼卖光了 没鱼 补货 开摊做饭 第一顿 剩一尾鱼','H'],
 ['saleNote',3,'cook','面摊交货单','','从分鱼试算交货后看鱼种和收入。中途关页会接着读，鱼钱已入账。收起单据后，按 Z 查当天的卖鱼收入。','鱼钱 交货单 收据 卖鱼账单 卖鱼明细 交货记录','Z'],
 ['depart',4,'port','临行前的街坊','','要下海、过夜或修屋前，可以先听街坊的故事。聊完再选是否出发、付款或留下。「下次再聊」仍保留这次机会。','听雨 明早下海 压扁的葱 老食客 搪瓷盆 临行 先留下 临走前 临行提醒 去听雨 临行对白','K'],
 ['split',3,'cook','卖鱼时为订单留鱼','B','去隔壁面摊选自选分鱼，按单留鱼会留下预约、委托和预排菜用到的鱼，只卖余货。','卖鱼 收入 赚钱 先卖两条 分鱼 老板 老头 摊主 拆单 供货 老摊主 剩下的鱼 卖剩鱼','B'],
 ['build',3,'cook','修灶还是先安家','H','给老摊主供货两次后去老屋。一楼灶台 48 枚，二楼 36 枚，另一层随时能补。','修房子 起灶 装修 开店 建造 先开店 修屋 屋顶 折工钱','H'],
 ['pan',3,'cook','单灶切鱼和火候','Space 1 2','沿亮线下划三刀。锅边上划，指针进绿框再松手。拖罐入锅调味。也能点按钮或按空格、数字 1 和 2。','下划 上划 翻面 捞面 拖罐 调味 绿框 手势 划刀 亮线 厨房 烧菜 菜烧糊 过火 烧焦 触控 切菜 口味 煎鱼 厨师 烹饪 做饭 起锅 菜谱 葱香煎鱼 练习 三星','try'],
 ['cookbook',3,'cook','食谱和试做','J 3','航海手记翻到食谱，点菜名查原料、售价和解锁方法。已会的菜可免费试做，或选「只练火候」连练三锅，看每次下手早晚。','只练火候 单练 三锅 火候单练 做菜 菜谱 墨汁面 柚子鲷鱼饭 金汤鱼羹 怪味汤 姜汁鱼饭 做姜汁鱼饭 换鱼','recipe'],
 ['hotPan',3,'cook','做菜中途关页','P','正式营业中重开，接着切菜、掌火候或调味。确认上菜前可以改味，已确认的菜只结一次。练习不存进度。','单灶续玩 做菜做到一半 做菜暂停 继续掌勺 切到一半 关火后继续 切菜关页 菜做到一半 烧菜中断 火候暂停','recipe'],
 ['two',3,'rush','双灶晚市如何配合','T A D Q E','按 T，A、D 各管一灶，Q、E 换味，绿区再按起锅。可先点试做，收摊后点火候复盘，看哪锅早了、晚了。','双锅齐出 连桌 连单 掌勺 试接两桌 两口锅 试做整单 试做 火候复盘 示范 双灶试做 菜单练习','T'],
 ['hotPans',3,'rush','接着做双灶晚市','P','点暂停或按 P，左右灶一起停。重开后先看哪锅要起、哪锅得换味。提前收摊只结已经端上的菜。','双灶续玩 双灶暂停 两锅暂停 双灶中断 双锅继续 双灶关页 继续双灶 关页收摊 续炒 继续出菜','T'],
 ['queue',3,'rush','先排菜再出海备货','T O','T 进双灶点备货排菜。按 1 至 6 排菜，再选原料，存好去备鱼。按 O 能接着做，未上桌的保留口味。','备货单 预排菜单 左灶补单 预订 双灶备货单 排桌 提前收摊','supper'],
 ['supply',3,'port','按订单补鱼','G O','岸上按 O 进备菜单，点鱼名看分鱼明细。熟客、委托和双灶一起算，阿涛的鱼等到港再用。水下按 G 看缺口。','分鱼明细 谁订了鱼 预订冲突 备菜 缺鱼 进货 备菜单 食材 采购 做菜留鱼 订单 预留 备菜升级 订单鱼','provision'],
 ['regular',3,'cook','熟客和预约','G T','首次待客后，按 G 看预约。口味对、两星以上有机会再约下一顿。两位到店可排进熟客双灶。','客人和口味 常客 订桌 再来 回头客 桌号 食客 菜牌 赏钱','G'],
 ['crew',3,'port','让阿涛按单送鱼','', '到船坞雇人出海。阿涛每趟送三尾浅海鱼，能改配比或按单补缺。派船后只改下一趟。','伙计 雇人 雇佣 阿涛配鱼 自动出海 船工 渔获 浅海 自动派船','crew'],
 ['money',3,'port','七天收支和鱼货去向','Z','按 Z 或点金币查最近七天的收支、鱼货和上菜。结算时点「看小票」或按 X，按桌号看各桌，按 0 看合计。','账本 利润 成本 余额 花钱 金币 钱 经营 统计 账单 流水 小票 试算明细 夜市加赏 街坊加赏 当班报酬','Z'],
 ['stall',3,'port','布置红棚摊位','V','首次待客后按 V 预览棚沿、挂灯和招牌。试搭时不扣钱，确认后才添置。','装扮 装饰 换灯 店面 布置摊位 改装 灯笼','V'],
 ['dawn',3,'port','明早安排','Z','老屋或夜市账本点明早安排。1 看收摊前的事，2 选起床先去哪，3 对照睡前和明早的送货。确认睡觉才换日。','明天 睡觉 休息 过夜 次日 收摊 预告 早起 天气 提前看','dawn'],
 ['prep',3,'port','招牌备菜与留鱼','Shift+R','开摊待客后开垦。按住 Shift 再按 R，选最多六份菜。鲜箱留鱼、后院留香料，缺鱼点「按单找鱼」，缺香料可买齐。撤下就释放，做好才扣料。','招牌备菜单 招牌菜 留料 只卖余货 鲜箱 预留 香料 补齐 留鱼 备料 撤单 按单找鱼 补单 追单','prep'],
 ['week',3,'port','七日潮历','Shift+Z','按住 Shift 再按 Z。按 1 至 7 看七天的天气、鱼情和安排。今天可直达，明天选好去处再确认过夜，后天起只预览。','日历 潮汐表 天气预报 七天 明天 后天 海王诞 周年宴 满月 班船 收菜 未来','week'],
 ['rodDuel',2,'port','礁岸垂钓与选饵','','从码头往左走到灯塔岬，点礁岸垂钓。米团招银鳞，虾仁招晚霞，夜光饵易遇稀有鱼。等漂下沉再提竿，冲刺松手、回游按住，线留在绿区。首次出海后每天可留一尾。','钓鱼 鱼竿 鱼饵 提竿 拉扯 摆尾 下潜 冲刺 连冲 反制 断线 脱钩 放生 米团 虾仁 夜光饵',''],
 ['dinnerMusic',1,'first','晚市音乐与音量','','在「操作设置」里点「声音设置」。双灶客满后配乐转热闹，收完菜钱换成打烊曲。音乐和音效可以分别调节。','配乐 开摊曲 客满 打烊 混音 静音 BGM 音量','prefs'],
 ['tideBusiness',3,'port','潮汐日历和主打菜','','卖出第一份菜后，在七日潮历点明天，选「安排明晚」。看鱼情和散客，选菜、价位、份数后点「确定主打」。双灶优先排主打，缺货时用别的菜补位。','明日鱼情 客流预告 备料策略 估算客流 薄利 精选 平价 主打调价 当季 鱼群预告 经营日历','week'],
 ['incident',3,'rush','开摊临时事件','','每隔三到五晚遇到一次。两种处理方式会改变散客桌数和前 3 份收费菜的钱。冲刺好评要三星且合口味。选定后不能反悔，结账可查小票。','天气突变 雨棚 外带 美食家暗访 醉汉闹事 送茶安抚 冲刺好评 随机事件','T'],
 ['houseWalk',3,'port','老屋里怎么走','','点空地或用左右键走到家具旁，按 E 或点亮起的家具。修好二楼后用右上角按钮或 U 换楼层。点「看看房间」可收起界面。','住处 移动 走动 屋里 室内 楼梯 换层 进屋 点地面',''],
 ['home',3,'port','二楼、葱花和橘猫','U','修好二楼后在码头按 U。试试种葱、照顾阿葱、换相框或拆回信。家庭剧情里点「二楼旧事」能重看已出现的片段。','宠物 猫咪 阿葱 二楼 老屋 家具 葱花 床头 家庭剧情 老屋记忆 二楼旧事','U'],
 ['visitors',3,'port','游客班船与船票','', '声望四级后每天六桌。满月挂灯后开放两班十二桌。点票号选择菜品，用空闲鱼接单。每次上桌都会留票根。','游客船 班船 游客加价 满月 翻台 船票','visitors'],
 ['friends',4,'port','人物图鉴与支线','Shift+K','按住 Shift 再按 K 打开人物图鉴。点待问候优先拜访可解锁支线的街坊。每日问候 +1、赠礼 +2，各一次。三条支线完成后在老屋二楼看纪念墙。','街坊 角色 好感 送礼 阿葱 守灯人 老罗 怀表 邮差 珊瑚扣 航海日志 合同','friends'],
 ['neighbors',4,'port','拜访今天在场的人','Y','按 Y 查看现在谁在栈桥。点名字能走过去。街坊的作息跟天色、天气和当天差事有关。','村民 人物 NPC 老罗 船工 街坊 作息 老周 阿海 木匠','Y'],
 ['meet',4,'port','今天见谁','O K','学菜后，先按 O 打开今日清单，再按 K 看见面时间。点「看时辰」查看入夜前会错过的场次，点「看水路」去旧街，靠近再聊。','见面 时间 时辰 今晚 今晚见谁 今天能见谁 谁买的姜 阿海送饭前 邻桌 海味相亲 老罗回访 守灯人回访 值班备忘 转正考核 良心账单 海底闲聊','meet'],
 ['short',4,'port','街坊小剧场与闲聊','K','码头按 K 看附近的小剧场。港口和长桌宴中断可续读。通关后还能回看两种回答。','聊天 对话 支线 错过 短剧 闲聊 红果 梗 续读 短剧续读 最后一筷 海味相亲','K'],
 ['message',4,'first','给父子捎句话','H','开张后去长凳捎话。次日选一尾鱼做姜汁鱼饭，选鱼后关页可续选，送出才扣鱼。没鱼能下海补，目送离港也能在旧街找网扣。','船工 姜汁鱼饭 饭盒 阿海 老周 捎话 送饭 父子 长凳 拍姜 出航前的饭盒 目送船离港 给阿海送饭 送饭选鱼','H'],
 ['jobs',4,'port','接委托和领酬金','L','学会煎鱼后在码头按 L。接单以后可从今日清单追踪。交付完成，次日能收到回信。','交任务 群岛 支线 差事 订单 领奖 收钱 委托簿','L'],
 ['letter',4,'after','旧回信怎么读','L','委托完成后先拆信，再从码头菜单点回信册。可重读已收的信和下载信纸。','阅读 信件 委托回信 旧信 下载 信箱 回信册','letters'],
 ['portrait',4,'port','栈桥合影和明信片','C','在码头按 C，点栈桥合影。从在场街坊中邀最多三位。A、D 换场地，F 换姿势，空格倒数拍摄。','合照 码头拍照 合影 纪念照 原片 导出照片 相册 拍人','portrait'],
 ['restore',4,'port','从床头找回底片','U','二楼添置老照片后，可在相册选照片挂到床头。原片被替换，进床头相框看大图，点找回底片。','相框 冲印 挂墙 还原 照片 画册','U'],
 ['album',4,'port','重看剧情和画册','J','码头按 J 选旧事。可以重温已经发生的场次，去港口画册看收录的画面。','故事 重播 对白 分场 旧事 插画 封面 剧情回顾','album'],
 ['clues',4,'reef','船坞需要的三件证物','J','按 J 翻到线索，点图或按 1 至 3 选证物。跟着提示捞灯、取信或救巨鱼。没送饭也能去旧街拾网扣。','线索 信件 管线图 网扣 证据 取证 奶奶 邮差 海龟邮差 旧图与管口 管口 证物带路 锈红网扣 旧街断网 海王的烦恼','evidence'],
 ['fight',2,'fight','锈潮号怎么打','Space 空格','先打机械臂，穿网口断锁，再等散热打核心。暂停看走位示范，受伤后可看受击复盘，点「自己躲一次」练闪避。','终战 boss 最终战 钱万顺 排污船 黑水 攻略 演练 锈潮号 护甲 受击复盘 闪避 重试 走位示范 重新挑战 锈潮号掉线','tactic'],
 ['feast',5,'after','重温长桌宴和归宿','J','散席后可自由选留店、海上邮路或净海船队。通关后按 J 从归宿页重选，已开的内容会保留。','三个结局 三条路线 留店 再摆一副 结尾 长桌宴 一条鱼两碗面 再摆一副碗筷 成就 分支 通关','ending'],
 ['street',5,'after','港口小事与周年宴','Shift+N','任一归宿后每天可遇一幕。按住 Shift 再按 N，或者从今日差事进入。小事簿能回想 30 则，满 30 天可赴周年宴。','日常 事件 送餐 海王外卖 杂志社 封面 喜糖 字条 海椒 剥虾 稻草人 夜市周年 生日 小事簿','street'],
 ['daily',5,'after','今日差事与晚报','N','选过归宿后按 N 接当天的班。每班当天首次达标有报酬，重跑可刷新记录。','送信 海上邮路 开办净海船队 净海巡航 邮灯快船 晚市头盘 赚钱 码头晚报 报纸 晚报 送信差事 开船 接着经营 还能玩 继续经营','N'],
 ['pilot',5,'after','海上换航道和练习','M K 1 2 3','M 看图，K 开关航道提示，1 到 3 换道，空格开盾或拉网，P 暂停。出航前或晚报可查上次航线。','跑船 邮包 邮路 净海 巡航 护盾 礁石 航线 试航 避礁 航道提示 上次航线 航线复盘','N'],
 ['watch',5,'after','船位与中途续航','P 1 2 3','航行中点暂停可看船位、保存并回标题。重开可先选航道，继续才开船。撤回码头或回老屋会放弃这班。','看船位 邮路继续 航行暂停 继续航行 海上续航 净海续航 重开船位 暂停出航 保存船位 船开到一半','N'],
 ['wreck',5,'after','触礁或漏收后怎么练','M','船体耗尽后先练最后触礁那段。安全靠岸却缺货，就从第一处漏收练起。点结算页的练习按钮单练四标。','货物不足 练习失败 海上失败 沉船 撞礁 触礁 漏收 失误 船体耗尽 救援船 分段练习 练航 失事','N'],
 ['escort',5,'after','鱼灯引路护送幼鱼','F Space','散席后在码头按 F。下水后按 F 找幼鱼，空格点灯保护鱼群，一起进回游口。','小鱼 保护 护送 回游口 领航 点灯','F'],
 ['fry',5,'after','回游图找掉队的幼鱼','M F','鱼灯引路中按 M 或点顶部小图。数字选幼鱼，0 选回游口，按 F 游向它或点灯召回。看图时不计时。','回游图 掉队 走散 找回幼鱼 找幼鱼 幼鱼落单 送回家 惊散 水母 分批 网口','F'],
 ['zones',5,'after','开放新海域','I M','进入邮路或净海船队归宿后可去邮灯站、珊瑚湾。回港按 I 选海域，看海况、收获和旧航迹。','地图 群岛海图 旧街 海域手记 珊瑚湾 邮灯站','I'],
 ['giant',5,'reef','邀巨鱼同游','K F','散席后再去旧街。按 M 选 42 米的灯笼鮟鱇，靠近后按 K 邀请，F 跟着它找漂来的杂物。','伙伴 同行 带路 巨鱼同游 净海','nav'],
 ['pickup',6,'after','上次玩到哪了','','在标题页看天数和旅程位置，点继续旅程接着玩。回码头后按 H 看刚完成的任务。','接回上文 上次做到哪 忘记刚才做到哪 接着玩 玩到一半 读档继续 继续游戏 游戏中断 之前玩到哪 上次进度 恢复进度 重新打开 中途退出 接着上次','archive'],
 ['save',6,'after','手动存档和换档','Esc','回到码头自动保存。标题页或码头暂停菜单能打开存档簿，另有三个手动位置。','保存进度 读档 回档 退档 备份恢复 换日备份 位置 继续旅程 存盘 保存游戏 save','archive'],
 ['book',6,'after','导入存档与整簿备份','Esc','换设备前打开存档簿，下载整簿。到新设备从同一入口导入 JSON，可先预览每一页再恢复空位。','导出 搬家 还原 恢复 更换浏览器 转移 备份 丢失 文件 JSON import export','archive'],
 ['twoPages',6,'after','两页同时打开','Esc','别页保存过后，本页会暂停自动保存。回码头按 Esc，先导出本页或存到空位，再核对进度。','冲突 多开 核对进度 自动保存暂停 另一窗口 失败',''],
 ['return',6,'dive','关页后找回下潜收获','R','正式版在有收获时暂存返航记录。重开点继续旅程，核对后选带着收获返港。主动离开请先按 R。','中断 意外退出 临时返航 恢复 闪退 未返港','']
];
const rows=specs.map(([id,group,page,title,keys,detail,extra,route])=>({id,group,page,title,keys,detail,extra,route}));
const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu,'');
const filler=/请问|怎么办|怎么样|怎么|如何|按键|按下|键位|键$|拿到|获得|获取|什么|在哪儿|在哪里|在哪|怎样|我想|想要|能不能|为什么|找不到|帮我|需要|才可以|可以|^要怎么|[了吗呢啊呀吧嘛]$/gu;
const index=rows.map(r=>({
 title:norm(r.title),terms:r.extra.split(' ').map(norm),keys:r.keys.toLowerCase().split(' ').filter(Boolean).map(k=>k==='?'?k:norm(k)),
 group:norm(groups[r.group]),hint:norm(r.detail)
}));
// 同一按键按所在地显示最常用的动作，同时仍列出其他场景。
const priority={
 harbor:{r:'renewal',x:'deep',v:'stall',t:'two',f:'escort',c:'portrait',q:'harbor',h:'steps',j:'notebook',m:'zones',g:'regular',l:'jobs',i:'zones',k:'short',b:'split',z:'money',n:'daily',e:'start'},
 dive:{z:'budget',v:'migration',t:'net',f:'map',c:'sealens',q:'gear',m:'map',g:'supply',b:'school',r:'back',l:'track',k:'giant',x:'clean',space:'catch','空格':'catch'},
 boss:{space:'fight','空格':'fight'},sail:{m:'pilot',k:'pilot'},guide:{f:'escort',m:'fry'}
};
function find(query='',group=0,current='first',mode=''){
 const input=String(query??'').slice(0,64).trim().normalize('NFKC').toLowerCase();
 const terms=input.split(/\s+/).map(w=>w==='?'?w:norm(w.replace(filler,''))).filter(Boolean);
 if(input&&!terms.length){const q=norm(input);if(!q)return [];terms.push(q)}
 const hotkey=terms.length===1&&priority[mode]?.[terms[0]];
 const requested=Path.chapter(input),intent=Path.intent(input);
 const pickup=/^(?:关页|关页面|关闭网页|关掉游戏|继续旅程|接着玩|上次进度|闪退|掉线|游戏中断|意外退出|关页后继续)$/u.test(norm(input));
 const scores=[];
 for(const [i,r] of rows.entries()){
  if(group&&group!==r.group)continue;
  if(r.id===intent){scores.push({i,score:215});continue}
  if(pickup&&r.id===(mode==='dive'?'return':'pickup')){scores.push({i,score:202});continue}
  if(r.id==='steps'&&requested>=0){scores.push({i,score:235});continue}
  const a=index[i];let score=r.page===current?5:0;
  if(r.id===hotkey)score+=50;
  if(!input&&group===0&&mode==='harbor'&&r.id==='steps')score+=10;
  if(/拿到|获取|获得|捞|挂/.test(input)&&r.id==='lamp')score+=10;
  let hit=true;
  for(const q of terms){
   const points=a.keys.includes(q)?145:a.title===q?140:a.title.includes(q)?125:a.terms.includes(q)?115:
     /^[a-z0-9]$/.test(q)||q==='?'?0:a.terms.some(t=>t.includes(q))?75:a.group===q?52:a.hint.includes(q)?40:
     q.length>=3&&/^[\u3400-\u9fff]+$/.test(q)&&Array.from(q).every(c=>a.title.includes(c)||a.terms.some(t=>t.includes(c)))?15:0;
   if(!points){hit=false;break}
   score+=points
  }
  if(hit)scores.push({i,score})
 }
 return scores.sort((a,b)=>b.score-a.score||a.i-b.i).map(o=>rows[o.i])
}
function budgetGoal(query){
 const t=norm(query);
 if(/气瓶/.test(t))return 'tank';
 if(/鱼篓/.test(t))return 'bag';
 if(/阿涛|伙计/.test(t))return 'crew';
 if(/折饭|十顿|材料费/.test(t))return 'roof';
 if(/两层/.test(t))return 'both';
 if(/开摊|修灶|一楼|留鱼开张|看留鱼方案|首桌鱼|第一桌|带目标下海/.test(t))return 'shop';
 if(/安家|二楼/.test(t))return 'home';
 return ''
}
function resolve(row,ctx){
 const route=Path.resolve(row,ctx);if(route)return route;
 const {mode,g,available,review,supply,inNet=false,query='',experience=g?.xp}=ctx;
 const harbor=mode==='harbor',sea=mode==='dive',title=mode==='title';
 const action=(to,label)=>({to,label,note:''});
 const locked=note=>({to:'',label:'',note});
 const key=row.route;
 if(!key)return locked('');
 if(key==='prefs')return action('prefs','操作设置');
 if(key==='try')return action('try','去练习');
 if(key==='archive'){
  if(review)return locked('分章试玩用临时进度，正式版可存档。');
  return title||harbor?action(key,'打开存档簿'):locked('先安全返港，到码头再存档。')
 }
 if(key==='tactic'&&mode==='boss')return action(key,'看走位示范');
 if(key==='tactic')return locked('在锈潮号备战页或战斗暂停时看示范。');
 if(title)return locked('启程后可从码头查找。');
 if(!sea&&!harbor)return locked('这一项回到码头再看。');
 if(key==='upgrade'){
  if(inNet)return locked('先收起手抛网再规划升级路线。');
  const want=/鱼叉|月光鱿|二级|10/.test(query)?2:/声波炮|金灯鱼|三级|30/.test(query)?3:experience<10?2:3;
  const name=P.weapons[want];
  if(experience>=(want===2?10:30))return locked(name+'已解锁。下海按 Q 切换渔具。');
  return {...action('upgrade','规划'+name+'路线'),goal:want}
 }
 if(key==='budget'){
  if(!g.sold)return locked('先向老摊主卖出第一尾鱼。');
  const goals=Money.goals(g,P),id=budgetGoal(query);
  if(!goals.length)return locked('老屋和船坞都已备齐。');
  if(id&&!goals.some(d=>d.id===id)){
   const why={crew:g.crew?'阿涛已经入伙。':'招待第一位客人后能雇阿涛。',roof:g.home?'屋顶已经补好了。':'先修一楼并待客，才有折饭的约定。',tank:'备用气瓶已装配。',bag:'鱼篓已经加宽。',shop:'一楼已修好。',home:'二楼已修好。',both:'已修过楼层，搜「凑钱」看剩余项目。'};
   return locked(why[id])
  }
  return {...action(key,sea?'水下试算':'去面摊试算'),goal:id}
 }
 if(sea){
  if(key==='trace')return action(key,'本趟航迹');
  if(key==='nav')return action(key,'打开潜点图');
  if(key==='clean')return inNet?locked('先收起手抛网，再规划净海路线。'):action(key,'打开净海图');
  if(key==='species')return action('fish','看鱼群');
  if(key==='provision')return supply?action(key,'看备菜单'):locked('接订单或先预排菜，再来查缺口。');
  if(key==='evidence')return action(key,'查线索');
  return locked('回港后可从码头查看。')
 }
 if(key==='trace'||key==='clean'||key==='nav')return available.has('I')?action('I','海域手记'):locked('首次下海按 M 查看潜点图。');
 if(key==='meet')return available.has('O')?action('meet','见面时间'):locked('学会煎鱼后可看见面时间。现在按 K 看街坊。');
 if(row.id==='message'&&g.served&&!g.heart&&!g.gift)return action('bench',g.family?'去长凳看饭盒':'去长凳捎话');
 if(row.id==='trail')return {...action('deep','打开寻鱼册'),goal:/大鱼|纪[录錄]|记录|尺寸|测量/.test(query)?'length':/新鱼|剪影|补图鉴|缺|未发现/.test(query)?'discover':'trail'};
 if(key==='trade')return g.fishBook?.box?.length?action('trade','打开挑货'):action('deep','鲜箱空，去深潜');
 if(key==='crew')return g.crew?action(key,'阿涛配鱼'):locked('首次待客后，可去船坞雇阿涛。');
 if(row.id==='research')return g.shop&&g.served?{...action('renewal','菜单研发'),goal:'research'}:locked('先在红棚招待第一位食客。');
 if(row.id==='buzz')return g.shop&&g.served?{...action('renewal','看口碑墙'),goal:'buzz'}:locked('先在红棚招待首位食客。');
 if(row.id==='workshop'||row.id==='moonFair')return {...action('renewal',row.id==='workshop'?'去工作台':'看节庆'),goal:row.id==='workshop'?'workshop':'celebrate'};
 if(key==='prep')return g.shop&&g.served?action('prep','招牌备菜'):locked('修好一楼、招待首位食客后就能开垦。');
 if(key==='supper')return available.has('T')?action(key,'双灶备货单'):locked('开摊招待第一位客人后可排菜。');
 if(key==='provision')return supply?action(key,'看备菜单'):locked('有备货或订单需求后可打开备菜单。');
 if(key==='ending'&&!g.route)return locked('散席选好归宿后可重温。');
 if(key==='street')return g.route?action(key,'去看港口小事'):locked('长桌宴后选好归宿，每天有一则港口小事。');
 if(key==='visitors')return V.open(g)?action('visitors','游客船班'):action('renewal','夜市复兴');
 const direct={friends:'人物图鉴',renewal:'打开夜市复兴',deep:'深潜图鉴',week:'七日潮历',dawn:'明早安排',dock:'码头菜单',portrait:'栈桥合影',album:'看旧事',evidence:'查线索',recipe:'查食谱',ending:'看归宿'};
 if(Object.hasOwn(direct,key))return action(key,direct[key]);
 if(available.has(key))return action(key,available.get(key).name);
 const reasons={O:'学会煎鱼后可看今日清单。',G:'首次待客后可查熟客簿。',T:'首次待客后可开双灶。',V:'首次待客后可布置摊位。',U:'先在老屋修好二楼。',L:'学会煎鱼后能接委托。',letters:'先拆一封委托回信。',N:'散席选好归宿后开放。',F:'散席选好归宿后开放。',I:'先从海里回来一趟。'};
 return locked(reasons[key]||'可在码头查看进度。')
}
const api={rows,groups,find,resolve,suggestions:Path.suggestions};
if(typeof module!=='undefined')module.exports=api;else root.TideGuideBook=api
})(globalThis);
