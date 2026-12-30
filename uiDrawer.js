/* 简洁模式 HUD 抽屉分组数据。只读当前旅程状态，按「背包/任务/图鉴/系统」四组收纳次要功能。 */
((root)=>{
'use strict';
const S=typeof module!=='undefined'?require('./street'):root.TideStreet;
const T=typeof module!=='undefined'?require('./visitors'):root.TideVisitors;
const F=typeof module!=='undefined'?require('./bonds'):root.TideBonds;
const B=typeof module!=='undefined'?require('./fishBook'):root.TideFishBook;
const P=typeof module!=='undefined'?require('./model'):root.Port;
const Cash=typeof module!=='undefined'?require('./pierBudget'):root.TidePierBudget;
const V=typeof module!=='undefined'?require('./voyages'):root.TideVoyages;
const N=typeof module!=='undefined'?require('./neighbors'):root.TideNeighbors;
const A=typeof module!=='undefined'?require('./agenda'):root.TideAgenda;
const R=typeof module!=='undefined'?require('./regulars'):root.TideRegulars;
const L=typeof module!=='undefined'?require('./living'):root.TideLiving;
const E=typeof module!=='undefined'?require('./coast'):root.TideCoast;

function notices(g){
 const stamps=V.badges(g);
 const mail=stamps.mail||0;
 const ready=stamps.ready||0;
 const shorts=N.available(g).length;
 const due=g.shop&&g.served?R.list(g).filter(q=>q.due).length:0;
 const shifts=g.route?g.endings.filter(k=>!L.paid(g,k)).length:0;
 const friends=F.available(g).length;
 const street=Number(!!g.route&&!S.offer(g)?.done);
 const total=mail+ready+shorts+due+shifts+friends+street;
 return {mail,ready,shorts,due,shifts,friends,street,total};
}

function harborGroups(g,opts={}){
 const open=g.sold>=2,served=!!(g.shop&&g.served);
 const stamps=V.badges(g),n=notices(g);
 const totalFish=P.total(g.stock);
 const counts=open?A.list(g,P).groups.now.length:0;
 const regions=E.zones.filter(z=>E.open(g,z)).length;
 const item=(id,label,icon,meta='',key='',badge=0)=>({id,label,icon,meta,key,badge:Number(badge)||0});
 return [
  {
   id:'bag',title:'背包与经营',icon:'bag',
   items:[
    item('bag','鱼篓背包','bag',totalFish?'存鱼 '+totalFish+' 尾 · Lv.'+P.rank(g.xp):'Lv.'+P.rank(g.xp)+' · '+g.xp+' XP','B'),
    item('ledger','夜市账本','coin','余额 '+g.coins+' 枚','Z'),
    item('week','七日潮历','moon','天气、鱼情与港口安排','Shift+Z'),
    served&&item('regulars','熟客预约','dish1',n.due?n.due+' 桌等候':'口味与预约','G',n.due),
    served&&item('rush','双灶晚市','dish5',g.rush.queue?'预排 '+g.rush.queue.length+' 桌':'两口锅连做','T'),
    served&&item('furnish','布置摊位','lamp','棚沿与挂灯','V'),
    T.open(g)&&item('visitors','游客船班','anchor',T.vacancy(g)?'今天还可接 '+T.vacancy(g)+' 桌':'查今日票根'),
    served&&item('prep','招牌备菜','dish0',g.revival?.prep?.length?'已排 '+g.revival.prep.length+' 份 · 留鱼和香料':'提前留鱼与香料','Shift+R'),
    served&&item('renewal','夜市复兴','sun',g.revival?.start?'声望 '+g.revival.level+' · 后院与招牌菜':'免费开垦后院','R')
   ].filter(Boolean)
  },
  {
   id:'quest',title:'任务与日志',icon:'book',
   items:[
    item('book','航海手记','book','任务 · 食谱 · 线索 · 日记','J'),
    item('journey','海港旅程','lamp',P.chapterNames[P.chapter(g)],'H'),
    open&&item('board','委托簿','book',n.mail?n.mail+' 封待拆':n.ready?n.ready+' 件可交':stamps.offer?stamps.offer+' 件可接':'查看委托','L',n.mail+n.ready),
    open&&item('agenda','今日清单','shell',counts?counts+' 件待办':'查看安排','O',counts),
    item('friends','人物图鉴','heart','已相识 '+F.count(g)+' 位 · 问候与支线','',n.friends),
    item('neighbors','街坊小剧场','bowl',n.shorts?n.shorts+' 场可聊':'街坊闲聊与回看','K',n.shorts),
    g.route&&item('street','港口小事','lamp',S.offer(g).done?'已记下 · 看小事簿':S.offer(g).title,'Shift+N',n.street),
    g.route&&item('daily','今日差事','anchor',n.shifts?n.shifts+' 班可接':'今日已结算','N',n.shifts)
   ].filter(Boolean)
  },
  {
   id:'atlas',title:'图鉴与探索',icon:'fish1',
   items:[
    item('deep','深潜图鉴','fish3',B.count(g)+' / 32 种 · 鲜箱 '+g.fishBook.box.length+' 尾','X'),
    item('species','鱼群图鉴','fish1','水层分布与渔具门槛'),
    open&&item('chart','群岛海图','anchor',regions+' 片已开放海域','M'),
    g.visits>0&&item('coast','海域手记','net','已净海 '+g.clean+' 件','I'),
    item('album','相册与合影','fish3',g.photos.length+' / 9 张','C'),
    item('people','栈桥上的人','shell','查看当前在场街坊','Y')
   ].filter(Boolean)
  },
  {
   id:'system',title:'回家与设置',icon:'shell',
   items:[
    item('gohome','回到老屋','lamp','安全区 · 休息/存档/任务板','U'),
    !opts.review&&item('slots','存档簿','book','手动存档与导出'),
    item('compact','界面：'+(opts.compact?'简洁模式':'展开模式'),'sun',opts.compact?'展开常用功能按钮':'将常用按钮收进菜单'),
    item('preferences','操作设置','shell','节奏 · 摇杆 · 动效 · 音效'),
    item('help','玩法手册','net','操作说明与自由练习','?'),
    item('menu','暂停菜单','anchor','音频 · 全屏 · 回标题','P')
   ].filter(Boolean)
  }
 ];
}

function diveGroups(g,s,opts={}){
 const item=(id,label,icon,meta='',key='',badge=0)=>({id,label,icon,meta,key,badge:Number(badge)||0});
 return [
  {
   id:'tools',title:'水下工具',icon:'anchor',
   items:[
    item('nav','潜点图与追踪','anchor','深度 '+Math.round(s.depth||0)+' 米 · Lv.'+s.rank,'M'),
    item('lens','水下相机','fish3','相册 '+g.photos.length+' / 9','C'),
    item('salvage','净海路线','net','本趟净海 '+s.trash+' 件','X'),
    item('log','本趟航迹','book','查看探索记录','L'),
    ...(Cash.goals(g,P).length?[item('pierCash','分鱼试算','coin',s.pierGoal?'查看差额或换目标':'选一项本趟要攒的钱','Z')]:[])
   ]
  },
  {
   id:'bag',title:'随身记录',icon:'bag',
   items:[
    item('bag','查看鱼篓','bag','本趟 '+P.total(s.bag)+' / '+s.capacity+' 尾','B'),
    item('book','航海手记','book','任务 · 线索 · 图鉴','J'),
    item('gohome','安全回家','lamp','结算本趟收获并回到老屋','Home'),
    item('compact','界面：'+(opts.compact?'简洁模式':'展开模式'),'sun',opts.compact?'展开潜点图与取景按钮':'将潜点图与取景收进工具'),
    item('menu','暂停','anchor','设置 · 音量 · 手册','P')
   ]
  }
 ];
}

// 快捷键只指向当前场景已解锁的项目。折叠只改变显示，误按组合键或输入法选字不触发。
function shortcut(groups,e){
 if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return '';
 const code=e.code||'';
 if(code==='KeyQ')return 'close';
 if(code==='KeyR'&&e.shiftKey&&groups.some(group=>group.items.some(it=>it.id==='prep')))return 'prep';
 if(code==='KeyZ'&&e.shiftKey&&groups.some(group=>group.items.some(it=>it.id==='week')))return 'week';
 if(code==='KeyN'&&e.shiftKey&&groups.some(group=>group.items.some(it=>it.id==='street')))return 'street';
 if(code==='KeyK'&&e.shiftKey&&groups.some(group=>group.items.some(it=>it.id==='friends')))return 'friends';
 const home=code==='Home'||code==='KeyH'&&e.shiftKey;
 const key=e.key==='?'||e.key==='？'||code==='Slash'&&e.shiftKey?'?':/^Key[A-Z]$/.test(code)?code.slice(3):'';
 if(!home&&!key)return '';
 for(const {items} of groups){
  const match=items.find(it=>home?it.id==='gohome':it.key===key);
  if(match)return match.id
 }
 return ''
}
const api={notices,harborGroups,diveGroups,shortcut};
if(typeof module!=='undefined')module.exports=api;else root.TideDrawer=api;
})(globalThis);
