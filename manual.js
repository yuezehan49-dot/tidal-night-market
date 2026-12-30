/* 游戏内随身手册。只读真实进度。所有试做、试捕都在独立的小场景内运行。 */
((host)=>{
'use strict';
const pages=[
 {id:'first',label:'起步',pic:'first',icon:'sun',title:'从老屋到第一碗面',lead:'在栈桥下海。两尾鱼可一趟捕齐，先卖一尾，再交一尾学煎鱼。',lines:[
  ['A / D','左右走。也能点地点，自动走过去。'],
  ['E','在身边互动。点左上任务也能去。'],
  ['空格','下一句。Z 调字号，选择时用方向键。'],
  ['Esc','离开菜单、略过普通对话或暂停。'],
  ['方向键','菜单里选按钮，按回车或 E 确认。'],
  ['H / J','在码头看旅程，或打开航海手记。']]},
 {id:'dive',label:'捕鱼',pic:'wreck',icon:'net',title:'第一网怎么收',lead:'鱼身发亮就能捕。鱼篓装满或氧气用尽，带着渔获安全返航。',trial:'试捕一网',lines:[
  ['移动','用方向键、WASD、摇杆或点水面。'],
  ['空格','出招。点鱼可追踪，锁定后再出招。'],
  ['Q','切换渔具。10 经验鱼叉，30 经验声波炮。'],
  ['M / F','潜点图选地标。F 前往、继续或取消。'],
  ['B / G','查鱼篓和水层。有订单时 G 看缺口。'],
  ['R','带鱼回港，也可游回木梯按 E 上岸。']]},
 {id:'net',label:'抛网',pic:'water',icon:'net',title:'网沿变金再收',lead:'学会第一道菜后可用。鱼还在游，合网的一刻才会决定带回哪几尾。',trial:'试抛一网',lines:[
  ['T','准备抛网。再按一次可收起。'],
  ['移网','拖网圈、推摇杆或用方向键瞄准。'],
  ['Q','切换不限、只补订单或指定鱼种。'],
  ['空格','向圈心抛网。绳子拉直后网会张开。'],
  ['再按','等网沿变金，再按空格或点收网。'],
  ['留意','瞄准时会耗氧。P 可暂停和继续。']]},
 {id:'cook',label:'掌勺',pic:'pan',icon:'dish0',title:'第一份葱香煎鱼',lead:'跟着老摊主学完菜，修好一楼灶台，留一尾鱼就能开张。',trial:'试做煎鱼',lines:[
  ['切三刀','沿亮线下划，也可点切菜或按空格。'],
  ['看火候','锅边上划，进绿框松手，或按空格。'],
  ['调味','拖罐入锅，点口味或按数字 1、2。'],
  ['G','首次待客后能看熟客簿，点菜牌接单。'],
  ['余鱼','自选分鱼时按单留鱼，余下的可卖。'],
  ['P','暂停。普通晚市离开前可取消下厨。']]},
 {id:'rush',label:'双灶',pic:'pots',icon:'dish1',title:'左右两锅，一起上菜',lead:'T 开双灶。两位熟客到店时，可从熟客簿排桌。先出菜的灶先接下一桌。',trial:'试接两桌',lines:[
  ['A / D','左锅和右锅分别开火，再按一次起锅。'],
  ['Q / E','分别换左锅和右锅的味道。'],
  ['看勾','口味对了会打勾。等火候条变绿起锅。'],
  ['连桌','两边好菜接连出锅可得额外赏钱。'],
  ['P / Esc','暂停，选择继续或提前收摊。'],
  ['备料','T 点备货排菜。可先排菜单，再出海备鱼。']]},
 {id:'port',label:'夜市',pic:'market',icon:'lamp',title:'想见谁，今天做什么',lead:'夜市里每个人都有自己的作息。黄昏后出海通常会先过一夜。',lines:[
  ['Q / Y / K','码头菜单、拜访居民、街坊小剧场。'],
  ['O','学菜后看今日清单，数字选择当页事项。'],
  ['I / M','I 查海况和航迹。水下按 M 再按 L 看本趟。'],
  ['L','接委托，看已经寄到的回信。'],
  ['V / U','开张后布置摊位，安家后上二楼。'],
  ['Z','查近七天收支、鱼货和上菜明细。']]},
 {id:'reef',label:'深潜',pic:'fourth',icon:'shell',title:'顺着灯光下潜',lead:'发亮的宝箱和灯要按出招才会带回。看到伙伴时，靠近就能说话。',lines:[
  ['出招','接近物件会显示用途，按空格互动。'],
  ['X','规划净海路线，接近废网和塑料瓶回收。'],
  ['F','按一次游下一段。自己转向就能接管。'],
  ['K','靠近闲聊。通关后到旧街 42 米邀巨鱼同游。'],
  ['C','取景后按 G 选主角，F 轮换，Q / E 变焦。'],
  ['空格','拍下后选收入相册。码头按 C 还能拍合影。']]},
 {id:'fight',label:'救援',trial:'试救刺豚和巨鱼',pic:'boss',icon:'anchor',title:'先躲，再看准时机',lead:'Q 换武器。练习页可开启实战光圈，遇险时点光圈或按 F 游开。',lines:[
  ['鱼叉','先游出刺豚的圈，等尾链亮再出招。'],
  ['声波炮','避开冲撞，等网扣亮，轻点出招蓄力。'],
  ['锈潮号','离开红色警示区，靠近关节长按攻击。'],
  ['过网','从发亮的网口穿过，打断网锁。'],
  ['核心','避开污流，等散热时攻击。'],
  ['重试','失利后可从本阶段继续。设置可调节奏。']]},
 {id:'after',label:'续玩',pic:'market',icon:'turtle',title:'在海港安顿下来',lead:'散席后任选归宿，仍可经营。去旧街邀巨鱼同游，按 F 跟着灯光净海。',lines:[
  ['J','通关后从归宿页重温散席，保留财产。'],
  ['N','接今日差事，完成后可读晚报。'],
  ['跑船','上下换航道，空格用技能，R 暂停。'],
  ['F','码头选鱼灯引路。靠近幼鱼按空格点灯。'],
  ['船坞','练习锈潮号单个阶段，或挑战计时连战。'],
  ['存档簿','在码头暂停，手动存档或导出再换设备。']]}
];
const lookup=id=>pages.find(page=>page.id===id)||pages[0];
function current(mode,g,s){
 if(mode==='title')return 'first';
 if(mode==='dive')return s?.hand?'net':s?.guard?'fight':s?.depth>=15?'reef':'dive';
 if(mode==='boss')return 'fight';
 if(mode==='guide'||mode==='sail')return 'after';
 if(g?.route)return 'after';
 if(g?.traced&&!g?.heart)return 'fight';
 if(g?.gift)return 'reef';
 if(g?.served)return 'port';
 return g?.sold>=2?'cook':'first'
}
function pans(P,Ledger,Rush,relaxed){
 const practice=P.newGame();practice.shop=true;practice.sold=2;practice.served=1;
 Ledger.move(practice,'sea',0);Ledger.move(practice,'sea',1);
 return Rush.create(practice,P,{dishes:[0,1],relaxed})
}

function water(id,bg,relaxed=false,steady=false,notify=()=>{}){
 const net=id==='net';
 if(!net&&id!=='dive')throw new RangeError('练习不存在');
 let result=null;
 const fresh=()=>host.createDive({xp:0,capacity:4,elite:true,rescued:true,chest:true,hasLamp:true,firstNet:true,bg,relaxed,steady,
  onReady:()=>notify('bell'),allowCastNet:net,onExit:()=>stop()});
 const d=fresh(),s=d.state;
 let played=false,ended=false,paused=false;
 if(net)d.beginNet();
 function stop(){
  if(ended)return;
  ended=true;
  result={count:s.bag.reduce((n,k)=>n+k,0),xp:s.xp,bag:s.bag.slice(),expired:s.oxygen===0}
 }
 function click(x,y){
  if(ended||paused||played||!Number.isFinite(x)||!Number.isFinite(y))return;
  if(net)return d.pointNet(x,y);
  if(!d.markAt(x,y,true)){d.unmark();target={x,y}}
 }
 let target=null;
 function step(dt,input={}){
  if(ended||paused||!Number.isFinite(dt)||dt<=0)return;
  const {dx=0,dy=0}=input;
  if(dx||dy||target)d.unmark();
  const course=s.mark&&host.TideNav.tracking(s,{fish:['银鳞鱼','晚霞鲷']});
  const steer=course?host.TideNav.steering(s,course)||{stop:true}:{dx,dy,target};
  d.update(dt,steer);target=null;
  if(!s.cooldown&&(net?s.netHauls&&!s.hand:played))stop()
 }
 function fire(){
  if(ended||paused||played||s.cooldown)return;
  if(net){
   if(!s.hand||s.hand.queued||s.hand.phase==='haul')return;
   if(s.hand.phase!=='aim')played=true
  }else{
   if(s.mark&&!s.markReady)return;
   played=true
  }
  d.cast();notify('net')
 }
 function pause(value){
  if(ended)return;
  paused=value;target=null
 }
 function hint(){
  const h=s.hand;
  if(paused)return '练习已暂停';
  if(result)return result.count?'捞到 '+result.count+' 尾，练习完成':'这一网没有鱼';
  if(played||h?.phase==='haul')return '正在收网';
  if(!net)return s.mark&&!s.markReady?'正在追鱼':s.near>=0?'鱼在发亮，可以收网':'点一尾鱼，跟着它游';
  if(h.phase==='flight')return '等网圈张开';
  if(h.phase==='aim')return '圈内可留 '+h.eligible.length+' 尾';
  return h.glow?'网沿变金，现在收网！':'圈内有 '+h.eligible.length+' 尾'
 }
 return {s,click,fire,step,stop,pause,hint,draw:c=>d.draw(c,d.elapsed),get paused(){return paused},get result(){return result}}
}
function illus(canvas,page,deep){
 if(!['pan','pots','water'].includes(page.pic))return host.TidePaint.paint(page.pic,canvas);
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 if(page.pic==='water'){
  const lesson=water('net',deep,false,true);
  lesson.fire();lesson.step(1.12);lesson.draw(c);return
 }
 c.save();
 // 与台面同一套灶台和角色，以案板、炉火为中心取景。
 c.scale(2.8,2.8);c.translate(-62,0);
 const p=host.TideKitchenArt(c);p.backdrop();
 const duo=page.pic==='pots';
 host.Art.person(c,duo?'sailor':'chef',duo?123:232,78,-1,.4,'idle',1.38);
 p.lamp(84,30);p.lamp(273,30);
 if(duo){
  host.Art.person(c,'girl',231,78,1,.6,'idle',1.32);p.boards();
  for(const [i,x] of [109,231].entries()){p.burner(x);p.wok(x,84,1.2,true,true,i,i)}
 }else{
  p.counter();p.wok(179,84,1,true,true,0,0);p.jar(258,111,'#268582','#81f8de',21);p.jar(283,111,'#b23c36','#ff9e46',23);
  host.Art.fish(c,0,84,99,-1,1);p.knife(104,83)
 }
 c.restore()
}
const api={current,lookup,pages,illus,water,pans};
if(typeof module!=='undefined')module.exports=api;else host.TideManual=api
})(globalThis);
