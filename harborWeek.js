/* 按当前安排连续过六晚，只推进副本。每日街坊、船客、食材、图鉴都走游戏本身的规则。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined';
const cycle=node?require('./marketCycle'):root.TideMarketCycle;
const P=node?require('./model'):root.Port;
const Y=node?require('./revival'):root.TideRevival;
const V=node?require('./visitors'):root.TideVisitors;
const S=node?require('./street'):root.TideStreet;
const B=node?require('./fishBook'):root.TideFishBook;
const N=node?require('./neighbors'):root.TideNeighbors;
const days=7;
const dates=['今天','明天','后天','三天后','四天后','五天后','六天后'];
const rank={SSR:5,SR:3,R:1};
const special=[29,23,14,15];
function garden(g){
 const beds=Y.beds(g),plots=Array.from({length:beds},(_,i)=>Y.inspect(g,i));
 const growing=plots.filter(q=>!q.empty&&q.water&&!q.ready);
 const ready=plots.filter(q=>q.ready);
 const dry=plots.filter(q=>!q.empty&&!q.water).length;
 const empty=plots.filter(q=>q.empty).length;
 const newly=ready.filter(q=>q.water+q.crop.days===g.day).length;
 const left=growing.length?Math.min(...growing.map(q=>q.left)):0;
 const names=ready.map(q=>q.crop.short);
 const work=[dry&&dry+' 块等浇水',empty&&empty+' 块空田',left&&'再过 '+left+' 天可收'].filter(Boolean);
 const title=ready.length?names.join('、')+'可收':dry?'有 '+dry+' 块田等浇水':left?'距收成还有 '+left+' 天':beds?'可播种 '+empty+' 块田':'后院尚未开垦';
 const detail=ready.length?'共 '+ready.length*3+' 份'+(dry?'，另有 '+dry+' 块等浇水':'，摘下才入库'):
  !beds?(Y.eligible(g)?'开垦后能种葱、姜和海椒':'开摊并招待首位客人后开放'):
  work.length>1?work.join(' · '):dry?'浇水后才开始生长':left?'浇过水的田能自己长大':Y.has(g,0)?'水渠已通，播种即可生长':Y.rain(g)?'现在播种可借雨水浇田':'种子免费，播种后记得浇水';
 return {beds,ready:ready.length,dry,empty,newly,left,names,title,detail}
}
function watch(g){
 const q=S.offer(g),mark=q?.done;
 const today=mark&&q.options[mark.pick];
 const story=q?{id:q.id,title:q.title,site:q.site,night:q.night,ready:q.ready,done:!!mark,
  candy:!!today?.candy,tip:!!today?.tip,sign:!!today?.sign,hot:!!today?.hot}:null;
 const capacity=V.capacity(g),free=V.vacancy(g),season=Y.season(g),lights=Y.eventOn(g);
 const seats=capacity?[0,1].filter(w=>w*6<capacity&&V.today(g,w).length<6).map(w=>V.dock(g,w)):[];
 const box=g.fishBook.box.map(o=>B.price(g,o).left);
 const atRisk=box.filter(n=>n>0&&n<=B.mark(g.day+1,'day')-B.now(g)).length;
 const crew=P.crewManifest(g);
 return {story,capacity,free,seats,season,lights,prep:Y.prepNote(g),garden:garden(g),crew:crew?P.total(crew):0,
  fresh:box.filter(n=>n>0).length,atRisk}
}
function fishing(g){
 const from=B.periods.indexOf(g.period);
 const waters=B.periods.map(period=>({...g,period}));
 return B.list.flatMap(f=>{
  const slots=waters.flatMap((s,i)=>i>=from&&B.visible(s,f.id)?[i]:[]);
  if(!slots.length)return [];
  const rare=special.includes(f.id)&&(f.id!==15||Y.holiday(g,14));
  const missing=!B.record(g,f.id).n;
  const score=(rare?120-10*special.indexOf(f.id):0)+(missing?180:0)+(rank[f.rank]||0)+(slots[0]===from?2:0);
  return [{id:f.id,title:missing?f.code+'　？？？':f.code+'　'+f.name,missing,rare,slots,score}]
 }).sort((a,b)=>b.score-a.score||a.id-b.id)
}
function forecast(g){
 const copy=JSON.parse(JSON.stringify(g));
 return dates.map((date,i)=>{
  const messages=i?P.sleep(copy):[];
  const weather=B.periods.map(period=>N.weather({...copy,period})||'晴');
  return {...watch(copy),date,day:copy.day,period:copy.period,weather,market:cycle.active(copy)?cycle.forecast(copy):null,
   fish:fishing(copy),coins:copy.coins,stock:P.total(copy.stock),candy:messages.find(s=>s.includes('喜糖'))||'',
   goal:P.objective(copy)[1],farewells:N.farewell(copy,'rest').length,eligible:Y.eligible(copy),
   box:copy.fishBook.box.length,basket:P.capacity(copy),bag:copy.sold<2?'小铁桶':'鱼篓'}
 })
}
function places(d){
 const rows=[];
 const row=(id,icon,title,detail,label)=>rows.push({id,icon,title,detail,label});
 const q=d.story,h=d.garden;
 if(q)row('street','lamp',q.title,q.site+' · '+(q.done?'已记下，可回想':q.ready?'当天可遇':'入夜后可遇'),q.done?'小事簿':'看小事');
 else row('goal','lamp',d.goal,d.farewells?'有 '+d.farewells+' 场街坊故事，过夜会错过':'可随时翻旅程看下一步','看旅程');
 if(d.season&&h.beds)row('celebrate','moon',d.season,d.lights?'已挂灯，能做节庆限定菜':'挂灯后两班共十二桌，小费有加赏','看节庆');
 else if(d.prep)row('prep',d.prep.icon,d.prep.title,d.prep.detail,'看备菜');
 else row('box','bag','深潜鲜箱 · '+d.box+' 尾',d.atRisk?d.atRisk+' 尾过夜后恢复原价，鱼还在':d.fresh?'仍有 '+d.fresh+' 尾能卖鲜价':d.box?'目前按原价卖出':'深潜带回的鱼单独存放','看鲜箱');
 if(h.beds)row('garden','sun',h.title,h.detail,'去后院');
 else if(d.eligible)row('plan','sun',h.title,h.detail,'去开垦');
 else row('deep','sun',d.season||'近岸鱼情',d.fish.length+' 种符合水层和时段条件','看图鉴');
 if(d.capacity)row('visitors','anchor','游客船班 · '+(d.free?'还可接 '+d.free+' 桌':'全部上齐'),
    d.seats.length?d.seats.join('、')+' · 全天 '+d.capacity+' 桌':'当日船票可回看','看船班');
 else row('basket','net','家中存鱼 '+d.stock+' 尾',d.crew?'阿涛这趟再送 '+d.crew+' 尾':'出海另带空'+d.bag+'，可装 '+d.basket+' 尾','看鱼篓');
 return rows
}
const api={days,dates,garden,watch,fishing,forecast,places};
if(node)module.exports=api;else root.TideWeek=api
})(globalThis);
