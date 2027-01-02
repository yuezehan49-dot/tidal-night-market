/* 让整本旅程随离线文件一起搬家。单页格式与旧的 JSON 完全兼容。 */
((root)=>{
'use strict';
const P=typeof module!=='undefined'?require('./model'):root.Port;
const tag='tide-night-market.book';
const labels={auto:'自动记录',trip:'临时返航',one:'手动记录一',two:'手动记录二',three:'手动记录三',dawn:'换日备份',last:'换档前的旅程',safety:'安全副本'};
const fields=['rescue','bigText','farewell','pad','brief','relaxed','steady','sound'];
const ids=Object.keys(labels),singleLimit=500000,limit=(ids.length+1)*singleLimit+4096;
labels.origin='重开前的通关旅程';
const pagesWithOrigin=[...ids,'origin'];
const sizes=new TextEncoder();
const bytes=v=>sizes.encode(JSON.stringify(v)).length;
const record=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const fail=()=>{throw new TypeError('存档簿版本或内容无法识别')};
function settings(data){
 if(!record(data)||!fields.every(k=>typeof data[k]==='boolean'))return null;
 const out=Object.fromEntries(fields.map(k=>[k,data[k]]));
 // 老簿只带音效开关。新字段缺席时保留接收端的音乐音量和界面选择。
 for(const key of ['compact','fullLaunch']){
  if(!Object.hasOwn(data,key))continue;
  if(typeof data[key]!=='boolean')return null;
  out[key]=data[key]
 }
 if(Object.hasOwn(data,'mix')){
  const m=data.mix;
  if(!record(m)||m.effects!==data.sound||!['music','ocean'].every(k=>typeof m[k]==='boolean')||
     !['musicVolume','effectsVolume'].every(k=>Number.isInteger(m[k])&&m[k]>=0&&m[k]<=100))return null;
  out.mix={music:m.music,effects:m.effects,ocean:m.ocean,musicVolume:m.musicVolume,effectsVolume:m.effectsVolume}
 }
 return out
}
function read(data,store){
 if(!record(data)||data.format!==tag||data.version!==1||!record(data.pages)||bytes(data)>limit)fail();
 if(Object.keys(data.pages).some(k=>!pagesWithOrigin.includes(k)))fail();
 const pages={},ignored=[],menu=settings(data.options);
 for(const k of pagesWithOrigin){
  if(!Object.hasOwn(data.pages,k))continue;
  try{
   const raw=data.pages[k];
   if(!record(raw)||bytes(raw)>singleLimit)fail();
   const p=P.readProgress(raw);
   if(k==='origin'&&!p.route)fail();
   if(k==='trip'&&(!pages.auto||!store.acceptsTrip(pages.auto,p,data.zone)))fail();
   pages[k]=p
  }catch{ignored.push(labels[k])}
 }
 if(!Object.keys(pages).length)fail();
 if(!menu)ignored.push('操作设置');
 return {format:tag,version:1,zone:pages.trip?data.zone:'',pages,options:menu,ignored}
}
function collect(store,active,prefs,sound){
 const pages={},ignored=[];
 const first=store.load('auto');
 if(first.state==='temporary')return null;
 const current=active||(first.state==='ok'?first.value:null);
 if(current)pages.auto=P.readProgress(current);
 else if(first.state==='corrupt')ignored.push(labels.auto);
 const trip=current&&store.pending(current);
 if(trip)pages.trip=trip.next;
 for(const k of pagesWithOrigin.slice(2)){
  const entry=store.load(k);
  if(entry.state==='ok')pages[k]=entry.value;
  else if(entry.state==='corrupt'||entry.state==='blocked')ignored.push(labels[k])
 }
 if(!Object.keys(pages).length)return null;
 const book=read({format:tag,version:1,pages,zone:trip?.zone||'',options:{...prefs,sound}},store);
 book.ignored.push(...ignored);return book
}
// 旧版的音量和画面偏好归原版本所有。这里只把可识别的旅程送到预览页。
function previous(older){
 const book=collect(older,null,{},false);
 if(!book)return null;
 book.ignored=book.ignored.filter(k=>k!=='操作设置');
 book.previous=true;
 return book
}
function encode(book){
 const {format,version,zone,pages,options}=book;
 const out={format,version,zone,pages,options};
 if(bytes(out)>limit)fail();
 return JSON.stringify(out)
}
function decode(raw,store){
 if(typeof raw!=='string'||raw.length>limit||sizes.encode(raw).length>limit)fail();
 const data=JSON.parse(raw);
 if(data&&Object.hasOwn(data,'format'))return {book:read(data,store)};
 if(sizes.encode(raw).length>singleLimit)fail();
 return {value:P.readProgress(data)}
}
const api={tag,ids,labels,fields,singleLimit,limit,settings,read,encode,decode,collect,previous};
if(typeof module!=='undefined')module.exports=api;else root.TideSaveBook=api
})(globalThis);
