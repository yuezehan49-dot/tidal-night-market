/* 双灶断点。只在临时账本上核对已上桌的客单，不向玩家再次发钱或扣料。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined';
const R=node?require('./rush'):root.TideRush;
const C=node?require('./counter'):root.TideCounter;
const copy=x=>JSON.parse(JSON.stringify(x));
const invalid=()=>{throw TypeError('双灶客单与本日账本不符')};
const names={auto:'双灶晚市',custom:'自己排菜',regular:'熟客双灶',scheduled:'按单开火',tour:'游客船班'};
const fields=['period','coins','revenue','served','stars','stock','dishes','best','crewAway','crewLast','crewCount','rush','regulars','visitors'];
const object=q=>!!q&&typeof q==='object'&&!Array.isArray(q);
function same(actual,expected){
 if(actual===expected)return true;
 if(!actual||!expected||typeof actual!=='object'||typeof expected!=='object'||Array.isArray(actual)!==Array.isArray(expected))return false;
 const keys=Object.keys(expected);
 return Object.keys(actual).length===keys.length&&keys.every(k=>Object.hasOwn(actual,k)&&same(actual[k],expected[k]))
}
// 只留下本场可能改变的字段。不复制整份旅程、照片、航迹、其他日的流水或文本。
function checkbook(g){
 const out={day:g.day,herb:g.neighbors.herb,herbs:g.room.herbs,peak:g.revival.peak,
  ledger:g.ledger?.[0]?.day===g.day?g.ledger[0]:null};
 for(const k of fields)out[k]=g[k];
 if(g.galley)out.galley=g.galley;
 return out
}
function opening(g,P,b){
 if(!object(b)||b.day!==g.day||!g.shop||!g.served)invalid();
 const pre={...g,passage:null,pending:[],pendingLine:0,room:{...g.room,herbs:b.herbs},neighbors:{...g.neighbors,herb:b.herb},
  revival:{...g.revival,peak:b.peak},ledger:b.ledger?[b.ledger]:null};
 for(const k of fields)pre[k]=b[k];
 if(Object.hasOwn(b,'galley'))pre.galley=b.galley;else delete pre.galley;
 // 白名单组装，不能把另一个场景或任意订单内容放进上菜流程。
 const v=P.readProgress(pre);
 // 旧账页未记新增收支时，只接受零值。原断点其余字段逐一比对。
 const expected=copy(checkbook(v));
 if(expected.ledger)for(const key of ['seaFind','chef','games'])if(!Object.hasOwn(b.ledger.money,key)&&!expected.ledger.money[key])delete expected.ledger.money[key];
 if(!same(b,expected))invalid();
 return v
}
function plan(s,all){
 const kind=s.tour?'tour':s.scheduled?'scheduled':s.regular?'regular':s.custom?'custom':'auto';
 const m={kind,slow:s.pace===1.5};
 if(s.pressure)m.pressure=true;
 if(s.tour){
  m.wave=Math.floor(s.orders[0].slot/6);m.ids=s.orders.map(o=>o.slot);
  m.swap=s.orders.filter(o=>o.requested!==o.dish).map(o=>o.slot)
 }else if(s.regular)m.seats=s.orders.map(o=>o.regular);
 else if(!s.scheduled){
  m.all=!!all;
  if(s.custom)m.dishes=s.orders.map(o=>o.dish);
  else m.count=s.orders.length
 }
 return m
}
function settings(pre,m){
 if(!object(m)||typeof m.slow!=='boolean'||typeof m.kind!=='string'||!Object.hasOwn(names,m.kind))invalid();
 const list=x=>Array.isArray(x)&&x.length<=6&&x.every(Number.isInteger);
 const p={relaxed:m.slow,pressure:m.pressure===true};
 if(m.kind==='tour'){
  if(!list(m.ids)||!list(m.swap))invalid();
  p.tour={day:pre.day,wave:m.wave,ids:m.ids,swap:m.swap}
 }else if(m.kind==='regular'){
  if(!list(m.seats))invalid();p.seats=m.seats
 }else if(m.kind==='scheduled')p.scheduled=true;
 else{
  if(typeof m.all!=='boolean')invalid();
  p.pool=m.all?pre.stock:C.pantry(pre).extra;
  if(m.kind==='custom'){
   if(!list(m.dishes))invalid();p.dishes=m.dishes
  }else p.count=m.count
 }
 return p
}
function start(g,state,all=false){
 if(!state||state.trial||state.time||state.receipts.length||state.closed)invalid();
 return {base:copy(checkbook(g)),menu:plan(state,all)}
}
function capture(start,state){
 // 只有“先派人、后同帧结账”才需要打破时间相等时的默认顺序，旧断点保持原格式。
 const work=s=>{
  if(!s.assist)return {};
  const n=s.assist.startRow;
  return {assist:s.assist.mode,...(state.receipts[n]?.at===s.opened?{before:n}:{})}
 };
 const paid=state.receipts.map(b=>({pot:b.pot,opened:b.opened,at:b.at,taste:b.taste,...work(b)}));
 const pans=state.stoves.map(s=>s?{opened:s.stage==='cold'?null:s.opened,taste:s.taste,...work(s)}:null);
 return {base:start.base,menu:start.menu,paid,pans,time:state.time}
}
// 用真实的开火和出菜顺序核对每一桌。两边同时开火时，先上桌的一边先接下一桌。
function reconstruct(raw,g,P){
 if(!object(raw)||!Array.isArray(raw.paid)||raw.paid.length>6||!Array.isArray(raw.pans)||raw.pans.length!==2||
    !Number.isFinite(raw.time)||raw.time<0||raw.time>999999999)invalid();
 const pre=opening(g,P,raw.base),opts=settings(pre,raw.menu),game=R.create(pre,P,opts);
 if(!game)invalid();
 const s=game.state,begin=start(pre,s,raw.menu.all);
 begin.base=copy(raw.base);
 if(!same(raw.menu,begin.menu))invalid();
 const time=t=>Number.isFinite(t)&&t>=0&&t<=raw.time;
 const events=[];
 function ticket(b,k,index=null){
  const paid=index!==null;
  if(!object(b)||![0,1].includes(k)||!['spicy','light'].includes(b.taste))invalid();
  if(!paid&&b.opened===null)return;
  if(!time(b.opened))invalid();
  if(Object.hasOwn(b,'before')&&(!b.assist||!Number.isInteger(b.before)||raw.paid[b.before]?.at!==b.opened))invalid();
  const seq=2*(b.before??raw.paid.length);
  events.push({k,at:b.opened,seq,taste:b.taste,action:'started',assist:b.assist});
  if(paid){
   if(!time(b.at)||b.at<=b.opened)invalid();
   events.push({k,at:b.at,seq:index*2+1,action:'served'})
  }
 }
 for(const [i,b] of raw.paid.entries())ticket(b,b?.pot,i);
 for(const [k,p] of raw.pans.entries())if(p!==null)ticket(p,k);
 for(const e of events.sort((a,b)=>a.at-b.at||a.seq-b.seq)){
  R.setTime(s,e.at);
  const stove=s.stoves[e.k];if(!stove)invalid();
  if(e.assist){
   if(!game.delegate(e.k,e.assist)||stove.taste!==e.taste)invalid()
  }else{
   if(e.action==='started'&&stove.taste!==e.taste&&!game.season(e.k))invalid();
   if(game.use(e.k)?.type!==e.action)invalid()
  }
 }
 if(s.ended&&s.time!==raw.time)invalid();
 R.setTime(s,raw.time);
 if(s.stoves.some(p=>p?.assist&&p.opened+p.assist.seconds<=raw.time))invalid();
 raw.pans.forEach((p,k)=>{
  if(p&&p.opened===null&&s.stoves[k]?.taste!==p.taste&&!game.season(k))invalid()
 });
 const record=capture(begin,s);
 if(!same(raw,record)||!same(checkbook(pre),checkbook(g)))invalid();
 return {record,state:s}
}
function read(raw,g,P){return reconstruct(raw,g,P).record}
function resume(raw,g,P){
 const {record,state}=reconstruct(raw,g,P);
 return {record,game:R.resume(g,P,state)}
}
function label(record){
 const m=record.menu;
 const total=m.kind==='tour'?m.ids.length:m.kind==='scheduled'?record.base.rush.queue.length:
  m.kind==='regular'?m.seats.length:m.kind==='custom'?m.dishes.length:m.count;
 return names[m.kind]+' · '+(record.paid.length===total?'收摊':record.paid.length+' / '+total+' 桌')
}
const api={start,capture,read,resume,label};
if(node)module.exports=api;else root.TideRushResume=api
})(globalThis);
