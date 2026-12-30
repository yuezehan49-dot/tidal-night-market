/* 码头菜单沿用原有入口与开放条件。辅助文字取自当前旅程，不缓存余额或任务数。 */
((root)=>{
'use strict';
const P=typeof module!=='undefined'?require('./model'):root.Port;
const N=typeof module!=='undefined'?require('./neighbors'):root.TideNeighbors;
const V=typeof module!=='undefined'?require('./voyages'):root.TideVoyages;
const A=typeof module!=='undefined'?require('./agenda'):root.TideAgenda;
const R=typeof module!=='undefined'?require('./regulars'):root.TideRegulars;
const C=typeof module!=='undefined'?require('./counter'):root.TideCounter;
const L=typeof module!=='undefined'?require('./living'):root.TideLiving;
const E=typeof module!=='undefined'?require('./coast'):root.TideCoast;
function headings(g,residents=0){
 const tasks=V.badges(g),open=g.sold>=2,served=g.served>0&&g.shop;
 const due=R.list(g).filter(q=>q.due),missing=C.pierPlan(g,P).guestsLeft;
 const shows=N.available(g).length,seen=Object.keys(g.neighbors.choices).length;
 const available=g.endings.filter(k=>!L.paid(g,k)).length;
 const counts=open?A.list(g,P).groups.now.length:0;
 const total=P.total(g.stock);
 const regions=E.zones.filter(z=>E.open(g,z));
 const slots=(label,empty,options)=>({label,empty,items:options.filter(Boolean)});
 const slot=(key,name,icon,note,notice=false)=>({key,name,icon,note,notice:!!notice});
 return [
  slots('今天去哪','送够两条鱼，可以查今天的委托和订单。',[
   slot('H','海港旅程','lamp',g.route?'已走过 '+g.endings.length+' 种归宿':'查看下一步'),
   open&&slot('O','今日清单','shell',counts?counts+' 件待办':'看看新委托',counts),
   slot('J','航海手记','book',g.route?'旧事与归宿':'任务和食谱'),
   slot('B','鱼篓','bag',total?'有鱼 '+total+' 尾':'还没存鱼'),
   slot('?','玩法手册','net','六项自由练习')
  ]),
  slots('开摊过日子',!g.shop?'在老屋修好灶台，留一条鱼试试开张。':!served?'招待第一位客人，开启熟客簿和双灶。':'修好老屋二楼，就能上楼看看。',[
   slot('Z','夜市账本','coin','余额 '+g.coins+' 枚'),
   served&&slot('G','熟客簿','dish1',due.length?(due.length+' 桌等候'+(missing?' · 缺 '+missing+' 尾':'')):'预约和口味',due.length),
   served&&slot('T','双灶晚市','dish5',g.rush.queue?'预排 '+g.rush.queue.length+' 桌':total?'排菜 · 两口锅':'先排菜备鱼'),
   served&&slot('V','布置摊位','lamp','棚沿、挂灯与招牌'),
   g.home&&slot('U','老屋二楼','sun','回家看看')
  ]),
  slots('街坊来往',!open?'摆摊前也可以到栈桥跟街坊闲聊。':!tasks.read?'拆过第一封回信，就能翻回信册。':'这里会显示收到的信和今天的客人。',[
   slot('Y','栈桥上的人','shell',residents?'码头 '+residents+' 位':'看看谁在'),
   slot('K','街坊小剧场','bowl',shows?shows+' 场在附近':'已看 '+seen+' / '+N.ids.length,shows),
   open&&slot('L','委托簿','book',tasks.mail?tasks.mail+' 封待拆':tasks.ready?tasks.ready+' 件可交':tasks.offer?tasks.offer+' 件可接':'查看进度',tasks.mail||tasks.ready),
   tasks.read>0&&slot('letters','回信册','heart',tasks.read+' 封已读'),
   g.route&&slot('N','今日差事','anchor',available?available+' 班可接':'今日已结算',available)
  ]),
  slots('出海看鱼',!g.visits?'下海回来后，手记里会留下每趟收获。':!open?'跟老摊主学过菜就能看群岛海图。':'出海前可查鱼群和下一趟海况。',[
   slot('species','鱼群图鉴','fish1','常用鱼 · X 深潜'),
   g.visits>0&&slot('I','海域手记','net','回收 '+g.clean+' 件'),
   open&&slot('M','群岛海图','anchor',regions.length+' 片海域'),
   slot('C','相册与合影','fish3',g.portraits?.length?'海底 '+g.photos.length+' · 栈桥 '+g.portraits.length:g.photos.length+' / 9 张'),
   g.route&&slot('F','鱼灯引路','lamp','护送幼鱼')
  ])
 ]
}
const api={headings};
if(typeof module!=='undefined')module.exports=api;else root.TidePortMenu=api
})(globalThis);
