/* 四大独立分屏场景路由：家(home) / 码头(dock) / 夜市(market) / 海底(sea)。
   每个场景只呈现该场景的元素与人物，不修改存档结构。 */
((root)=>{
'use strict';

const SPOT_ZONE={
 house:'home',
 dive:'dock',
 ship:'dock',
 guest:'market',
 shop:'market',
 chef:'market'
};

const ZONE_SPOTS={
 dock:{
  dive:{x:142,y:156,label:'下海',icon:'net'},
  ship:{x:502,y:156,label:'船坞',icon:'anchor'}
 },
 market:{
  guest:{x:138,y:152,label:'长凳',icon:'bowl'},
  shop:{x:320,y:96,label:'自家摊位',icon:'dish0'},
  chef:{x:502,y:126,label:'老摊主',icon:'fish0'}
 }
};

const META={
 home:{id:'home',label:'家',title:'奶奶的老屋',sub:'安全区 · 休息 / 存档 / 任务板',icon:'lamp',theme:'warm'},
 dock:{id:'dock',label:'码头',title:'港湾码头',sub:'栈桥下海 · 船坞与出航',icon:'anchor',theme:'sea'},
 market:{id:'market',label:'夜市',title:'潮汐夜市',sub:'红棚摊位 · 街坊与晚市',icon:'bowl',theme:'night'},
 sea:{id:'sea',label:'海底',title:'潮汐海底',sub:'深海捕鱼 · 净海与探索',icon:'net',theme:'deep'}
};

const DOCK_ACTOR_IDS=new Set(['crew','walker','king']);

function zoneOf(spot){
 return SPOT_ZONE[spot]||'market';
}

function spotsIn(zone){
 return ZONE_SPOTS[zone]||{};
}

function defaultX(zone,spot){
 const list=ZONE_SPOTS[zone];
 if(spot&&list?.[spot])return list[spot].x;
 return zone==='dock'?220:320;
}

// 普通读档靠近当前主线。接受临时返航时和主动上岸一样，走栈桥落点。
function arrival(goal,landed=false,journey=null){
 // 续读交鱼和学厨时留在老摊主面前，避免把下一次互动指到还没修的灶台。
 if(!landed&&journey&&(
   goal==='chef'&&journey.sold<2||journey.pending?.some(k=>k==='1.2'||k==='1.3')||
   ['lesson','board','learned'].includes(journey.passage?.step)
 ))return {zone:'market',x:defaultX('market','chef'),tired:false};
 const zone=landed||zoneOf(goal)==='dock'?'dock':'market';
 return {zone,x:defaultX(zone,landed?'dive':''),tired:landed}
}

// 每项依次是角色脚下的位置和主角停步的位置。父子之间留出一个空位，摊前为主角留空。
const DOCK_SEATS={king:[353,320],crew:[466,502],walker:[285,250]};
const MARKET_SEATS={
 sailor:[106,138],father:[170,138],customer:[234,202],neighbor:[288,320],
 keeper:[370,402],cat:[434,466],chef:[534,502]
};
function actorsIn(zone,allActors){
 if(!Array.isArray(allActors)||!['dock','market'].includes(zone))return [];
 const isDock=zone==='dock',seats=isDock?DOCK_SEATS:MARKET_SEATS;
 const list=allActors.filter(a=>isDock===DOCK_ACTOR_IDS.has(a.id));
 return list.map(a=>{
  const [x,stand]=seats[a.id]||[a.x,Math.max(25,a.x-34)];
  const y=zone==='market'?(a.id==='chef'?206:224):a.y;
  return {...a,x,y,stand}
 })
}
// 没开摊时遇见的老食客在码头，其他食客和父子在夜市长凳附近。
function talkSpot(index,fallback){return index===6?'dive':fallback}

function tabs(activeScene,goalSpot){
 const goalZone=zoneOf(goalSpot);
 return ['home','dock','market','sea'].map(id=>({
  ...META[id],
  active:id===activeScene,
  hasGoal:id===goalZone||(goalSpot==='dive'&&id==='sea')
 }));
}

function transitionMeta(id){
 return META[id]||META.market;
}

// 返航脚下是木梯。交鱼、挂灯和登船都不该被梯子的“明早下海”抢掉。
function primary(g,near,goal){
 if(near==='chef'&&goal==='chef'&&g.sold<2)return {id:'chef',label:g.sold?'再交一尾学菜':'卖第一条鱼'};
 const first=!g.visits&&!g.sold&&near==='shop';
 const justLanded=near==='dive'&&goal!=='dive'&&!g.route;
 if(!near||first||justLanded){
  const label={chef:g.sold===1?'再交一次鱼':'去卖鱼',guest:g.heart?'去长桌宴':'去长凳',
   dive:g.visits?'':'去栈桥',ship:g.traced?'迎战锈潮号':'去船坞',
   shop:g.lamp&&!g.lit?'去挂鱼灯':'去开摊',house:'回老屋'}[goal];
  return {id:goal,label:label||''}
 }
 return {id:near,label:''}
}
// 切屏遮罩尚未落下时只接受第一次操作。结束或换档后，旧的延时回调失效。
function crossing(schedule=setTimeout){
 let token=0,busy=false,covered=false;
 function run(apply,clear){
  if(busy)return false;
  const n=++token;busy=covered=true;
  schedule(()=>{if(n!==token)return;busy=false;apply()},175);
  // 175 毫秒时更新场景，但玩家此时还看不见新按钮。
  schedule(()=>{if(n!==token)return;covered=false;clear()},470);
  return true
 }
 return {run,cancel(){token++;busy=covered=false},get pending(){return busy},get covered(){return covered}}
}
const api={zoneOf,spotsIn,defaultX,arrival,actorsIn,tabs,transitionMeta,primary,talkSpot,crossing,META};
if(typeof module!=='undefined')module.exports=api;else root.TideSplit=api;
})(globalThis);
