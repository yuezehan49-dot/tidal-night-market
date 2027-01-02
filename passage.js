/* 港口互动的画面书签。仅允许章内已能到达的位置，字段中不包含脚本或待执行的奖励。 */
(function(root){
'use strict';
const Chef=typeof module!=='undefined'?require('./sousChef.js'):root.TideChef;
const interludes=typeof module!=='undefined'?require('./interludes.js'):root.TideInterludes;
const neighbors=typeof module!=='undefined'?require('./neighbors.js'):root.TideNeighbors;
const acts=typeof module!=='undefined'?require('./acts.js'):root.TideActs;
const coast=typeof module!=='undefined'?require('./coast.js'):root.TideCoast;
const patience=typeof module!=='undefined'?require('./patience'):root.TidePatience;
const stove=typeof module!=='undefined'?require('./stovetop.js'):root.TideStovetop;
const single=typeof module!=='undefined'?require('./singleOrder.js'):root.TideSingleOrder;
const shifts=typeof module!=='undefined'?require('./rushResume.js'):root.TideRushResume;
const voyage=typeof module!=='undefined'?require('./sailLog.js'):root.TideSailLog;
const counter=typeof module!=='undefined'?require('./counter.js'):root.TideCounter;
const departure=typeof module!=='undefined'?require('./departure.js'):root.TideDeparture;
const groups={
 departure:['departure'],
 lunch:['lunchPick'],
 sail:['onWatch'],
 rush:['doubleStove'],
 kitchen:['singleStove'],
 shore:['shoreShort'],
 surface:['waterShort'],
 interlude:['interlude'],
 trace:['traceDock','traceShip'],
 battle:['battleBefore','battleReady','battleAfter','battleHeart'],
 opening:['room','object'],
 lesson:['lesson','board','learned'],
 sponsor:['square','lamps'],
 relay:['toSon','sonLines','toDad','dadLines','answer'],
 feast:['guests','talk','sit','apron','owner','bowl','dish','noodles','invite','briefSeat','briefMeal'],
 ending:['choice','lastTalk','lastButton','caption','credits']
};
const index=new Map(Object.entries(groups).flatMap(([name,ids])=>ids.map(id=>[id,name])));
const group=key=>index.get(key);
const matches=(p,step,n=0,route='')=>p?.step===step&&p.n===n&&p.route===route;
function at(step,{n=0,route='',brief=false,origin=null,page=0}={}){
 return {step,n,route,brief,origin:origin?{period:origin.period,x:origin.x,arrival:!!origin.arrival,...(origin.zone?{zone:origin.zone}:{})}:null,page}
}
// 小剧场保留父场景。选择后的账本才是回应的来源，书签不携带第二份选择或奖励。
function sideCut(g,parent,id,part='lines',page=0,fish){
 const stage=parent?.step==='guests'?'table':parent?.step==='invite'?'invite':parent?.step==='shoreShort'?'port':parent?.step==='waterShort'?'landed':'';
 if(!stage||parent.page!==0||!Number.isSafeInteger(page)||page<0||!neighbors.ids.includes(id))return null;
 // 港口、海底和宴会各用自己的场次。临行前和手记回看的片段也不能借来发奖。
 if(stage==='port'){
  if(!/^[123][ABC]$/.test(id)||!neighbors.occurs(g,id,stage))return null
 }else if(stage==='landed'){
  if(!neighbors.occurs(g,id,stage))return null
 }else if(g.period!=='night'||!g.trial||g.feast||g.route||neighbors.notes[id][0]!==stage)return null;
 const choice=g.neighbors.choices[id],play=neighbors.plays[id];
 if(part==='reply'){
  if(!choice||choice.day!==g.day)return null
 }else if(!['lines','choose'].includes(part)||!neighbors.offer(g,id,stage))return null;
 const input=part==='lines'?play.lines:part==='reply'?play.picks[choice.pick].reply:null;
 const count=input?acts.pages(input.map(([who,line])=>[who,id==='1C'&&!fish?line:neighbors.format(g,id,line,fish)])).length:1;
 return page<count?{id,part,page}:null
}
function read(p,g,fish,P){
 if(p==null)return null;
 const fail=()=>{throw TypeError('场景书签和旅程进度不符')};
 if(Array.isArray(p)||typeof p!=='object')fail();
 const {step,n,route,brief,origin,page}=p;
 const area=group(step);
 if(!area||typeof brief!=='boolean'||!Number.isSafeInteger(page)||page<0||page>1024)fail();
 if(area==='surface'){
  // 只能接回同一趟正常结算将要播放的主线。未看完的其他对白不能夹进来。
  const after=[
   g.chest&&'4.1-宝箱',coast.crossed('D',0,g.waste.length)&&'4.1-净海',
   !brief&&g.lamp&&'4.1-鱼灯',brief&&g.elite&&'4.3-刺豚',g.rescued&&'4.3',
   !brief&&g.rescued&&g.letter&&!g.traced&&'4.3-验图'
  ];
  let last=-1;
  if(g.pendingLine)fail();
  for(const k of g.pending){
   const pos=after.indexOf(k);
   if(pos<=last||g.said.includes(k))fail();
   last=pos
  }
 }
 const max=area==='interlude'?5:area==='opening'?2:(area==='battle'||step==='talk')?3:0;
 if(!Number.isInteger(n)||n<0||n>max||area!=='surface'&&g.pending?.length)fail();
 if(area==='ending'&&step!=='choice'){
  if(!['A','B','C'].includes(route))fail()
 }else if(route!=='')fail();
 if(area==='interlude'&&(brief||!interludes.current(g,n)||!g.interludes?.[n]))fail();
 if(area==='opening'&&(brief||g.sold||g.visits||g.said.includes('1.1')))fail();
 if(area==='lesson'&&(brief||g.sold<2||g.said.includes('1.3')||g.served))fail();
 if(area==='sponsor'&&(brief||!g.served||!g.shop||g.family||g.gift||g.trial||g.route||g.said.includes('2.3')))fail();
 if(area==='relay'&&(!g.served||!g.shop||g.family||g.gift||g.trial||g.route||brief&&step!=='answer'))fail();
 if(area==='trace'){
  const leaving=step==='traceShip';
  if(!g.king||!g.lit||!g.letter||!g.buckle||!g.rescued||g.heart||g.bossStage||g.said.includes('4.4'))fail();
  if(Boolean(g.traced)!==leaving||g.said.includes('4.4-定位')!==leaving)fail()
 }
 if(area==='battle'){
  const cleared=step==='battleAfter'||step==='battleHeart';
  if(!n||!g.traced||!g.rescued||g.trial||g.feast||g.route||g.pendingLine||
    g.bossStage!==Math.min(2,cleared?n:n-1)||g.heart!==(cleared&&n===3))fail();
  if(cleared&&!g.said.includes('终'+n))fail();
  if(step==='battleHeart'&&(n!==3||page)||step==='battleReady'&&page)fail();
  // 一阶段简版在断臂前已说完，不会停在空的战后页。
  if(step==='battleAfter'&&n===1&&brief)fail()
 }
 if(area==='feast'){
  if(!g.trial||g.feast||g.route)fail();
  if(step!=='invite'&&brief!==['briefSeat','briefMeal'].includes(step))fail()
 }
 if(area==='ending'){
  if(!g.feast||!g.trial)fail();
  if(['caption','credits'].includes(step)){
   if(g.route!==route||!g.endings.includes(route))fail()
  }else if(Boolean(g.route)!==Boolean(origin))fail()
 }
 if(origin!==null){
  if(area!=='ending'||!g.route||!origin||typeof origin.arrival!=='boolean'||origin.arrival&&origin.period!=='night'||!['day','night','dusk'].includes(origin.period)||
    !Number.isFinite(origin.x)||origin.x<25||origin.x>610||
    (Object.hasOwn(origin,'zone')&&!['dock','market'].includes(origin.zone)))fail()
 }
 const mark=at(step,p);
 if(area==='sail'){
  if(g.pendingLine||page||brief||!Object.hasOwn(p,'spot'))fail();
  mark.sail=voyage.read(p.sail,g)
 }else if(Object.hasOwn(p,'sail'))fail();
 if(area==='rush'){
  if(g.pendingLine||page||!P||!Object.hasOwn(p,'spot'))fail();
  mark.shift=shifts.read(p.shift,g,P)
 }else if(Object.hasOwn(p,'shift'))fail();
 if(area==='kitchen'){
  if(g.pendingLine||page||!Object.hasOwn(p,'practice')||!Object.hasOwn(p,'order'))fail();
  mark.order=single.read(p.order,g,P)
 }else if(Object.hasOwn(p,'order'))fail();
 if(Object.hasOwn(p,'assist')){
  if(area!=='kitchen'||Object.hasOwn(p,'waitMs')||p.practice?.part!=='cut'||p.practice.chops!==0)fail();
  mark.assist=Chef.bookmark(g,mark.order,p.assist)
 }
 if(Object.hasOwn(p,'waitMs')){
  if(area!=='kitchen'||!patience.active(g,mark.order)||!Number.isInteger(p.waitMs)||p.waitMs<0||p.waitMs>patience.limit(g)*1000)fail();
  mark.waitMs=p.waitMs
 }
 if(Object.hasOwn(p,'practice')){
  if(step!=='board'&&area!=='kitchen'||page!==0)fail();
  mark.practice=stove.readPractice(p.practice)
 }
 if(Object.hasOwn(p,'side')){
  const side=p.side;
  if(!side||Array.isArray(side)||typeof side!=='object'||typeof side.part!=='string'||!Number.isSafeInteger(side.page))fail();
  mark.side=sideCut(g,mark,side.id,side.part,side.page,fish);
  if(!mark.side)fail()
 }
 if(area==='surface'&&!mark.side)fail();
 // 挑鱼只记当天的选择。带着它去聊街坊或下锅，不能脱离原场景自行发鱼和收钱。
 if(area==='lunch'||Object.hasOwn(p,'lunch')){
  const v=p.lunch;
  if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==2||
    !P||!g.served||!g.shop||!['直说','圆场','挪碗'].includes(g.family)||g.gift||g.heart||g.trial||g.route||
    g.pendingLine||v.day!==g.day||!Number.isInteger(v.choice)||v.choice< -1||v.choice>3||v.choice>=0&&!g.stock[v.choice])fail();
  if(area==='lunch'){
   if(page||brief)fail()
  }else if(area==='shore'){
   if(!['2A','3A','3C'].includes(mark.side?.id))fail()
  }else if(area==='kitchen'){
   if(mark.order.kind!=='gift'||counter.ingredient(g,4,v.choice).used!==mark.order.fish)fail()
  }else fail();
  mark.lunch={day:v.day,choice:v.choice}
 }
 if(area==='departure'||Object.hasOwn(p,'plan')){
  if(area!=='departure'&&area!=='shore'||mark.lunch||area==='departure'&&(brief||page))fail();
  mark.plan=departure.read(g,P,p.plan);
  if(area==='shore'&&!mark.plan.offers.includes(mark.side?.id))fail()
 }
 if(area==='departure'||area==='lunch'||area==='shore'||area==='sail'||area==='rush'||area==='kitchen'&&Object.hasOwn(p,'spot')){
  const loc=p.spot;
  if(!loc||(area==='shore'?!mark.side:loc.floor!==''||loc.x!==g.x)||!['dock','market'].includes(loc.zone)||!Number.isFinite(loc.x)||loc.x<25||loc.x>610||
     !['','up','down'].includes(loc.floor)||loc.floor==='up'&&!g.home)fail();
  mark.spot={zone:loc.zone,x:loc.x,floor:loc.floor}
 }else if(Object.hasOwn(p,'spot'))fail();
 if(Object.hasOwn(p,'elapsedMs')){
  if(step!=='caption'||!Number.isSafeInteger(p.elapsedMs)||p.elapsedMs<0||p.elapsedMs>60000)fail();
  mark.elapsedMs=p.elapsedMs
 }
 return mark
}
// 标题和存档预览共用资料里的短名，不暴露尚未选择的答复。
function shortName(mark){
 if(group(mark?.step)==='battle'){
  const stage=['','机械臂','拖网','核心'][mark.n];
  return '锈潮号 · '+(mark.step==='battleHeart'?'潮汐之心':stage+({battleBefore:'开场',battleAfter:'战后',battleReady:'备战'})[mark.step])
 }
 if(mark?.step==='departure')return '临行 · '+departure.name(mark.plan);
 if(mark?.step==='lunchPick')return '船工饭盒 · '+(mark.lunch.choice===-1?'选鱼':'已选鱼');
 if(mark?.step==='onWatch')return voyage.label(mark.sail);
 if(mark?.step==='doubleStove')return shifts.label(mark.shift);
 if(mark?.step==='singleStove')return single.name(mark.order)+' · '+(mark.assist?(mark.assist.mode==='hire'?'厨师掌勺':'自动做'):stove.practiceName(mark.practice));
 if(mark?.step==='board')return mark.practice?'偷师 · '+stove.practiceName(mark.practice):'偷师 · 跟着划三刀';
 if(mark?.step==='lesson'||mark?.step==='learned')return '老摊主教煎鱼';
 const id=mark?.side?.id;
 return neighbors.ids.includes(id)?neighbors.notes[id][3]:''
}
// 继续位置只用已经看到的场面和已选的物品。尚未答复时，不能写出任何一条回答。
const stopNames={
 square:'街心亮灯',lamps:'街心亮灯',toSon:'去听阿海说',sonLines:'听阿海说',toDad:'去找老周',dadLines:'老周的铜板',answer:'捎句话 · 选捎法',
 traceDock:'船坞核对线索',traceShip:'锈潮号外海',
 guests:'长桌宴 · 见街坊',talk:'席间谈话',sit:'请他坐下',apron:'长桌宴 · 解围裙',owner:'请他坐下',bowl:'长桌宴 · 取碗',dish:'长桌宴 · 端面',
 noodles:'一条鱼，两碗面',invite:'三份邀请',briefSeat:'请他坐下',briefMeal:'席间谈话',choice:'散席 · 选归宿'
};
const scenes=new Map(acts.chapters.slice(0,5).flatMap(ch=>ch[1]));
const reading=(label,page)=>page>0?label+' · 第 '+(page+1)+' 页':label;
function position(g,P){
 const p=g.passage;
 if(p){
  const id=p.step;
  if(id==='lunchPick'&&p.lunch.choice>=0)return '船工饭盒 · '+P.fish[p.lunch.choice];
  const short=shortName(p);
  if(short)return short;
  if(group(id)==='opening')return reading('老屋 · '+['搪瓷盆','灶台','蓝边碗'][p.n],p.page);
  if(id==='interlude')return reading('幕间 · '+P.chapterNames[p.n-1],p.page);
  if(Object.hasOwn(stopNames,id))return reading(stopNames[id],p.page);
  if(group(id)==='ending'&&Object.hasOwn(P.routes,p.route)){
   const name=P.routes[p.route];
   return id==='lastTalk'?reading(name,p.page):name+(id==='lastButton'?' · 最后一按':' · 片尾')
  }
  return ''
 }
 // 合并段采用整组页码，不从后续章节的任务倒推已读内容。
 const ids=g.pending;
 if(!ids?.length&&g.afterSale)return '面摊交货 · '+g.afterSale.qty.reduce((s,n,i)=>s+n*P.price[i],0)+' 枚';
 if(!ids?.length||!ids.every(id=>scenes.has(id)))return '';
 const head=ids[0];
 const title=ids.length===1?scenes.get(head):
   ids.includes('2.2')?'第一位客人':ids.includes('3.2')?'捎句话':ids.includes('4.2')?'海龟邮差':
   ids.some(k=>k.startsWith('4.'))?'旧街返航':'码头对白';
 return reading(title,g.pendingLine)
}
const api={group,matches,at,read,sideCut,shortName,position};
if(typeof module!=='undefined')module.exports=api;else root.TidePassage=api
})(globalThis);
