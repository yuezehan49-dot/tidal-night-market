/* 海港旅程。只读已有的进度和主线提示，不维护第二套任务状态。 */
((root)=>{
'use strict';
const icons=['net','sun','dish4','king','anchor','bowl','lamp'];
function chart(g,P){
 const current=P.chapter(g),[place,goal,note]=P.objective(g);
 const entry=(name,flag,yes,no)=>({name,done:Boolean(flag),detail:flag?yes:no});
 const kept=Object.keys(g.neighbors.choices).length;
 const choice=g.family==='skip'?'让父子自己说':g.family;
 const food=g.gift==='sent'?'送了姜汁鱼饭':'目送船工离港';
 const parts=[
  [
   entry('第一次下海',g.sold||P.total(g.caught),'捕到第一条鱼','点鱼跟随，靠近后按空格'),
   entry('第一笔鱼钱',g.sold,'老摊主收了鱼','把鱼交给黄棚下的老摊主'),
   entry('再卖一条',g.sold>=2,'学会葱香煎鱼','交满两条，向老摊主学菜')
  ],
  [
   entry('第一笔修缮',g.firstBuild||g.home||g.shop,g.firstBuild==='home'?'先安家':g.firstBuild==='shop'?'先开摊':'已修缮','去老屋，先选一层'),
   entry('修灶开摊',g.shop,'红棚下升起炊烟','攒够 48 枚修一楼'),
   entry('招待首客',g.served,'上了第一道菜','留一尾鱼，回自家摊位')
  ],
  [
   entry('长凳旁捎话',g.family,choice,'去长凳听船工说话'),
   entry('送船出港',g.gift,food,'可以送饭，也可以道别')
  ],
  [
   entry('拜访海王',g.king,'学会金汤鱼羹','浅海左侧，约 10 米'),
   entry('点灯等船',g.lit,'第 '+g.lit+' 天挂起鱼灯',g.lamp?'拿回红棚挂起来':'旧鱼灯沉在约 36 米处'),
   entry('收信取图',g.letter,'收到了旧码头管线图',g.lit&&g.day<=g.lit?'去老屋睡到明天':'灯亮后次日，约 15 米'),
   entry('寻找网扣',g.buckle,g.gift==='sent'?'饭盒夹层':'沉船旧街',g.gift==='sent'?'等船工明早交还饭盒':'旧街左侧，约 26 米'),
   entry('救出巨鱼',g.rescued,'锁扣已破，管口露出',g.xp>=30?'约 44 米，使用声波炮':'先攒 30 XP 解锁声波炮'),
   entry('追踪源头',g.traced,'已在船坞核对证物','带齐三条线索回船坞')
  ],
  [
   entry('两侧机械臂',g.bossStage>=1||g.heart,'已打断','躲过红线，靠近关节开火'),
   entry('拖网三把锁',g.bossStage>=2||g.heart,'已击碎','向右穿过金色网口'),
   entry('排污核心',g.heart,'已得到潮汐之心','黑水停止时打破一层'),
   entry('返航试用',g.trial,'潮汐之心已试用',g.heart?'再潜一次，按空格释放潮波':'停船后再下海')
  ],
  [
   entry('码头共宴',g.feast,'长桌已散席','去长凳赴宴，取碗端面'),
   entry('自己选归宿',g.endings.length,P.routes[g.route],'三条路都可以直接选')
  ],
  []
 ];
 const options=[
  '一趟带几条鱼都行。旧铁桶能装 4 条。',
  g.home?'二楼已修好，每趟多带 3 尾鱼。':'暂时不修二楼，也能休息和做菜。',
  ['伙计'+(g.crew?'已招募':'可选'),'怪味汤'+(g.soup?'已上桌':'可选')].join('　·　'),
  '刺豚'+(g.elite?'已获救':'可以救助')+'　·　'+(g.chest?'已拿到墨汁面图纸':'可在 20 米找宝箱'),
  '失利从本阶段重新开始。'+(g.elite?'刺豚会帮你挡污流。':'独自出战也可以过关。'),
  g.feast?'三条路都能继续开摊，随时重温。':'先走过长桌，再自己决定明天去哪。',
  '三种归宿都能经营，重温散席可换一条路。'
 ];
 const pages=P.labels.map((tag,i)=>{
  const open=i<=current,rows=open?parts[i]:[];
  return {tag,open,here:i===current,title:open?P.chapterNames[i]:'',icon:open?icons[i]:'',rows,
    note:open?options[i]:'',count:rows.filter(o=>o.done).length}
 });
 const tally={endings:g.endings.length,kept,mail:Object.values(g.jobs.events).filter(it=>it.stage==='read').length,
  routes:Object.values(g.paper).reduce((n,a)=>n+a.count,0),menu:g.dishes.filter(Boolean).length,photos:g.photos.length};
 return {current,pages,tally,place,goal,note}
}
const api={chart};
if(typeof module!=='undefined')module.exports=api;else root.TideJourney=api
})(globalThis);
