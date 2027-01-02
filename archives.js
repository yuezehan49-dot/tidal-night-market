/* 本地存档。正式单文件与源文件各有一组键。临时验收页永远不访问存储。 */
((root)=>{
'use strict';
const Run=typeof module!=='undefined'?require('./tideRun.js'):root.TideRun;
const P=typeof module!=='undefined'?require('./model.js'):root.Port;
const homeward=typeof module!=='undefined'?require('./homeward'):root.TideHomeward;
const passage=typeof module!=='undefined'?require('./passage.js'):root.TidePassage;
const fishBook=typeof module!=='undefined'?require('./fishBook.js'):root.TideFishBook;
const lens=typeof module!=='undefined'?require('./lens.js'):root.TideLens;
const diveLog=typeof module!=='undefined'?require('./diveLog.js'):root.TideDiveLog;
const ledger=typeof module!=='undefined'?require('./ledger.js'):root.TideLedger;
const slots=['one','two','three'],keys=['auto','last','dawn','safety','origin',...slots];
// 旧横版与后来的地图版用过同一组本机键。新横版只能预览旧记录，写入永远使用自己的键。
function edition({offline=false,demo=false,backend,temporary=false}){
 const type=demo?'demo.':offline?'offline.':'';
 const key='tide.market.strand.'+type+'save.v1',prior='tide.market.'+type+'save.v1';
 const settings=key+'.sound';
 const read=()=>({getItem:name=>backend().getItem(name)});
 const {load,pending,acceptsTrip}=create({key:prior,backend:read,parse:P.readProgress,temporary});
 const older=Object.freeze({load,pending,acceptsTrip});
 const available=()=>{
  if(temporary)return false;
  try{
   const storage=read();
   return keys.some(k=>storage.getItem(prior+(k==='auto'?'':'.'+k))!=null)
  }catch{return false}
 };
 return {key,settings,older,available}
}
function create({key,backend,parse,temporary=false}){
 const memory={},address=id=>key+(id==='auto'?'':'.'+id);
 // 只在正式游戏开始读档时订阅当前两份原文。另一窗口改写任一份时，
 // 本窗口暂停自动保存，直到玩家选择重读。手动记录、设置和导出仍独立可用。
 let seen;
 function pair(){
  const b=backend();
  return {auto:b.getItem(address('auto')),return:b.getItem(address('return'))}
 }
 function watch(){
  if(temporary)return false;
  try{seen=pair();return true}catch{seen=null;return false}
 }
 function status(){
  if(temporary||seen===undefined)return 'idle';
  try{
   const p=pair();
   if(!seen)return p.auto==null&&p.return==null?'ready':'changed';
   return p.auto===seen.auto&&p.return===seen.return?'ready':'changed'
  }catch{return 'blocked'}
 }
 function guarded(){
  const v=status();if(v==='blocked'||v==='changed')return false;
  if(seen===null)seen={auto:null,return:null};
  return true
 }
 function update(id,raw){
  if(seen&&(id==='auto'||id==='return'))seen[id]=raw
 }
 function load(id='auto'){
  if(!keys.includes(id))return {state:'invalid'};
  let raw;
  try{
   if(temporary)return {state:'temporary'};
   raw=backend().getItem(address(id))
  }catch{
   if(Object.hasOwn(memory,id))raw=memory[id];else return {state:'blocked'}
  }
  if(raw==null)return {state:'empty'};
  try{return {state:'ok',value:parse(JSON.parse(raw))}}
  catch{return {state:'corrupt'}}
 }
 function write(id,raw){
  if(temporary)return true;
  try{
   if(!slots.includes(id)&&!guarded())return false;
   backend().setItem(address(id),raw);memory[id]=raw;update(id,raw);return true
  }catch{return false}
 }
 function slot(id,g,expected){
  if(temporary||!slots.includes(id))return false;
  if(expected!==undefined&&!same(load(id),expected))return false;
  let raw;try{raw=JSON.stringify(parse(g))}catch{return false}
  return write(id,raw)
 }
 function auto(g,swap=false){
  if(temporary)return true;
  if(!guarded())return false;
  let raw;try{raw=JSON.stringify(parse(g))}catch{return false}
  const prior=load();
  if(prior.state==='ok'){
   const previous=JSON.stringify(prior.value);
   if(!swap&&previous===raw)return true;
   // 先写回退副本，再切换旅程。未成功备份时不覆盖玩家原来的旅程。
   if(swap&&!write('last',previous))return false;
   if(!swap&&prior.value.day!==g.day)write('dawn',previous);
   if(!swap)write('safety',previous)
  }
  const ok=write('auto',raw);
  if(ok&&(swap||prior.state!=='ok'))write('safety',raw);
  return ok
 }
 // 通关页独立于日常换档与换日备份。写入失败时不切换主旅程。
 function beginCycle(current,next){
  if(temporary||!guarded()||!current?.route||!next?.memory)return false;
  const old=load();
  if(old.state!=='ok'||!same(old.value,current))return false;
  let b,previous,source;
  try{
   b=backend();previous=b.getItem(address('origin'));source=JSON.stringify(old.value);
   if(!write('origin',source))return false;
   if(auto(next,true))return true;
   if(b.getItem(address('origin'))===source){
    if(previous===null)b.removeItem(address('origin'));else b.setItem(address('origin'),previous);
    delete memory.origin
   }
  }catch{}
  return false
 }
 function recover(){
  const first=load('auto');
  if(first.state==='ok')return {...first,source:'auto'};
  if(first.state==='corrupt'||first.state==='empty')for(const k of ['safety','dawn','last']){
   const result=load(k);if(result.state==='ok')return {...result,source:k}
  }
  return first
 }
 // 临时返航只匹配这趟出发前的完整岸上记录。换档、重开或另一标签的进度均不能混用。
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function legal(a,b,zone){
  if(!['D','B','C'].includes(zone)||zone!=='D'&&!a.endings.includes(zone))return false;
  if(b.route!==a.route||!same(a.memory,b.memory)||!same(a.endings,b.endings)||b.xp<a.xp||b.clean<a.clean||
     b.visits!==a.visits+1||b.day!==a.day+Number(!a.trial&&b.trial)||b.x!==49||
     b.caught.some((n,i)=>n<a.caught[i])||b.stock.some((n,i)=>n<a.stock[i]))return false;
  if(b.passage){
   if(b.passage.step!=='waterShort'||zone!=='D'||a.heart||a.passage)return false;
   const id=b.passage.side.id;
   if(a.neighbors.choices[id]||id==='4C'&&!a.elite||id==='1C'&&a.period!=='day')return false
  }
  if(a.neighbors||b.neighbors){
   if(!a.neighbors||!b.neighbors)return false;
   const {choices:before,...old}=a.neighbors,{choices:after,...now}=b.neighbors;
   if(!same(old,now)||Object.keys(before).some(k=>!same(before[k],after[k])))return false;
   const met=Object.keys(after).filter(k=>!before[k]);
   if(met.some(k=>zone!=='D'||a.heart||!['1C','4A','4B','4C'].includes(k)||after[k].day!==a.day||
    k==='1C'&&(a.day!==2||a.visits!==1||old.first!==1||a.served)||k==='4C'&&!a.elite||k!=='1C'&&!a.gift))return false
  }
  const crew=b.crewCount-a.crewCount;
  const dawn=b.day!==a.day,basket=(a.period==='day'||dawn)&&P.crewManifest(a);
  if(crew!==(basket?3:0)||a.crewAuto!==b.crewAuto||a.crewOrder!==b.crewOrder||
     b.crewLast!==(basket?a.day:a.crewLast))return false;
  // 试用潮汐之心后会换日，次晨的自动班次按真正入库后的库存重新分配。
  const dispatch=dawn&&a.crewAuto;
  const away=dispatch||a.crewAway&&!basket;
  const selected=dispatch?P.chooseCrew({...b,crewAway:false}).n:a.crewCatch;
  if(b.crewAway!==away||b.crewCatch!==selected)return false;
  const load=b.caught.map((n,i)=>n-a.caught[i]);
  if(load.some((n,i)=>n!==b.coast[zone].caught[i]-a.coast[zone].caught[i]||
    b.stock[i]-a.stock[i]!==n+(basket?basket[i]:0)))return false;
  if(!diveLog.matches(a,b,zone)||!lens.matches(a,b,zone))return false;
  const extra=Run.delta(a,b,load);
  if(extra==null||b.coins!==a.coins+extra||b.revenue!==a.revenue+extra)return false;
  if(!ledger.matchesLanding(a,b,load,crew,extra)||!fishBook.sameLanding(a,b,load))return false;
  if(b.period!==(b.day===a.day?'dusk':'day')||b.coast[zone].trips!==a.coast[zone].trips+1)return false;
  if(['B','C','D'].some(k=>k!==zone&&!same(a.coast[k],b.coast[k])))return false;
  return ['pastimes','galley','sold','served','heart','home','shop','crew','roof','bag','tank','dishes','best','stars','room','street','visitors','bonds','revival','drills','family','gift','soup','regulars','rush','interludes','paper','fittings','escort','portraits'].every(k=>same(a[k],b[k]))&&
   ['elite','king','letter','buckle','chest','lamp','rescued','trial'].every(k=>!a[k]||b[k])
 }
 function reserve(base,value,zone){
  if(temporary)return false;
  try{
   const a=parse(base),b=parse(value),live=load();
   if(live.state!=='ok'||!same(live.value,a)||!legal(a,b,zone))return false;
   return write('return',JSON.stringify({zone,base:a,next:b}))
  }catch{return false}
 }
 function pending(base){
  if(temporary||!base)return null;
  try{
   const raw=backend().getItem(address('return'));
   if(!raw)return null;
   const o=JSON.parse(raw),a=parse(o.base),b=parse(o.next);
   const current=load();
   if(current.state!=='ok'||!same(current.value,a)||!same(a,parse(base))||!legal(a,b,o.zone))return null;
   return {zone:o.zone,base:a,next:b}
  }catch{return null}
 }
 function forget(base){
  if(temporary||!base||!guarded())return;
  try{
   const raw=backend().getItem(address('return'));
   if(!raw||!same(parse(JSON.parse(raw).base),parse(base)))return;
   backend().removeItem(address('return'));update('return',null);delete memory.return
  }catch{}
 }
 // 整簿搬家只填空位。自动记录和它的安全副本必须作为一组进入新设备。
 // 比较确认页列出的原始空位，期间其他标签写了任何一个目标就中止。
 function acceptsTrip(auto,next,zone){
  try{return legal(parse(auto),parse(next),zone)}catch{return false}
 }
 function vacant(book,includeMain=false){
  if(temporary||!book?.pages)return [];
  try{
   const b=backend(),free=k=>b.getItem(address(k))===null;
   const fresh=includeMain&&book.pages.auto&&guarded()&&['auto','last','dawn','safety','return','origin'].every(free);
   const ids=slots.filter(k=>book.pages[k]&&free(k));
   if(fresh){
    for(const k of ['last','dawn','safety','origin'])if(book.pages[k])ids.push(k);
    if(book.pages.trip&&acceptsTrip(book.pages.auto,book.pages.trip,book.zone))ids.push('trip');
    ids.push('auto')
   }
   return ids
  }catch{return []}
 }
 function restore(book,expected,includeMain=false){
  const list=vacant(book,includeMain);
  if(!list.length||!Array.isArray(expected)||!same(expected,list))return false;
  const written=[];
  let b;
  try{
   b=backend();
   if(typeof b.removeItem!=='function')return false;
   const items=list.map(id=>{
    const v=parse(book.pages[id]);
    if(id==='trip')return ['return',JSON.stringify({zone:book.zone,base:parse(book.pages.auto),next:v})];
    return [id,JSON.stringify(v)]
   });
   for(const [k,raw] of items){
    const loc=address(k);
    if(b.getItem(loc)!==null)throw Error();
    b.setItem(loc,raw);written.push([loc,raw])
   }
   for(const [k,raw] of items){memory[k]=raw;update(k,raw)}
   return true
  }catch{
   // 配额不足时回收本次新增的记录。保留其他标签同时写入的进度。
   for(const [loc,raw] of written.reverse()){
    try{if(b.getItem(loc)===raw)b.removeItem(loc)}catch{}
   }
   return false
  }
 }
 return {load,slot,auto,beginCycle,recover,reserve,pending,forget,acceptsTrip,vacant,restore,watch,status}
}
// 同一天出海前后、两条归宿可能余额相同。选档时直接辨认时段、鱼数和经验。
function describe(v){
 const when={day:'白昼',dusk:'黄昏',night:'夜晚'}[v.period];
 const story=homeward.label(v.afterDive)||passage.position(v,P)||P.routes[v.route]||P.chapterNames[P.chapter(v)];
 return '第 '+v.day+' 天 '+when+' · '+story+' · '+v.coins+' 枚 · '+P.total(v.stock)+' 尾 · '+v.xp+' XP'
}
const api={create,slots,describe,edition};
if(typeof module!=='undefined')module.exports=api;else root.TideArchives=api
})(globalThis);

