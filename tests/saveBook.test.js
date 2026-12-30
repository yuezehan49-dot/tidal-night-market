'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),B=require('../saveBook'),Store=require('../archives'),L=require('../landing');
global.window={};require('../dive');require('../story');require('./checkpoints');
const stage=i=>P.readProgress(TideReview.make(i,P));
const settings=Object.fromEntries(B.fields.map((k,i)=>[k,!(i%2)]));
function db(){
 const data=new Map(),deny=new Set();
 const storage={getItem:k=>data.get(k)??null,setItem(k,v){if(deny.has(k))throw Error('quota');data.set(k,v)},removeItem:k=>data.delete(k)};
 const store=Store.create({key:'local',backend:()=>storage,parse:P.readProgress});
 return {data,store,deny}
}
function setup(){
 const orig=db(),a=orig.store,base=stage(5);
 a.auto(stage(1));a.auto(stage(3));a.auto(base,true);
 Store.slots.forEach((id,i)=>assert.ok(a.slot(id,stage([6,9,15][i]))));
 const s=window.createDive({xp:base.xp,zone:'D',hasLamp:true,chest:true}).state;
 s.bag[0]++;s.xp+=2;s.cargo=[];
 const {next}=L.prepare(base,s,true,window.TideStory);
 assert.ok(a.reserve(base,next,'D'));
 const book=B.collect(a,base,settings,false);
 return {orig,book,base,next}
}
test('八条记录、临时返航和设置完整往返，确认后在空设备上恢复，导入后返航只结算一次',()=>{
 const {orig,book,base,next}=setup(),b=db().store;
 const loaded=B.decode(B.encode(book),b).book;
 assert.deepEqual(loaded,book);assert.deepEqual(loaded.options,{...settings,sound:false});assert.deepEqual(Object.keys(loaded.pages),B.ids);
 const ids=b.vacant(loaded,true);assert.equal(ids.length,8);assert.equal(b.load().state,'empty');
 assert.ok(b.restore(loaded,ids,true));assert.equal(b.vacant(loaded,true).length,0);
 for(const k of B.ids.filter(x=>x!=='trip'))assert.deepEqual(b.load(k),orig.store.load(k));
 assert.deepEqual(b.pending(base),{zone:'D',base,next});assert.ok(b.auto(next));assert.ok(!b.pending(next));assert.ok(!b.pending(base));
 assert.equal(b.load().value.stock[0],base.stock[0]+1);assert.equal(b.restore(loaded,ids,true),false)
});
test('已有旅程仅补空白手动记录。确认过程中其他页面占了空位就不落笔',()=>{
 const {book}=setup(),b=db().store;
 b.auto(stage(14));b.slot('two',stage(13));const plan=b.vacant(book,true);
 assert.deepEqual(plan,['one','three']);b.slot('one',stage(0));
 assert.equal(b.restore(book,plan,true),false);assert.equal(b.load('three').state,'empty');
 assert.ok(b.restore(book,['three'],true));assert.deepEqual(b.load('three').value,book.pages.three);
 assert.deepEqual(b.load().value,stage(14));assert.deepEqual(b.load('one').value,stage(0));assert.deepEqual(b.load('two').value,stage(13));
 assert.deepEqual(b.load('dawn'),{state:'empty'});assert.equal(b.pending(stage(14)),null)
});
test('任何一步空间不足都撤回新增记录，原文件和其他本地内容不变',()=>{
 const {book}=setup();
 for(const key of ['local.one','local.two','local.three','local.dawn','local.safety','local.last','local.return','local']){
  const {store,data,deny}=db();data.set('foreign','keep');deny.add(key);
  const ids=store.vacant(book,true);
  assert.equal(store.restore(book,ids,true),false);assert.deepEqual([...data],[['foreign','keep']]);
  assert.equal(store.load().state,'empty');assert.deepEqual(store.vacant(book,true),ids)
 }
});
test('损坏的页面、返航与非布尔设置不进入导入清单。单页旧格式继续可用',()=>{
 const {book,base}=setup(),{store}=db();
 book.pages.trip.coins++;book.pages.one={day:-1};book.options.sound='false';
 const copied=B.decode(B.encode(book),store).book;
 assert.ok(!copied.options);assert.deepEqual(copied.ignored,['临时返航','手动记录一','操作设置']);
 assert.equal(copied.pages.trip,undefined);assert.equal(copied.pages.one,undefined);
 assert.deepEqual(B.decode(JSON.stringify(base),store),{value:base});
 assert.throws(()=>B.decode(' '.repeat(B.singleLimit)+JSON.stringify(base),store));
 assert.throws(()=>B.decode(' '.repeat(B.limit+1),store));
 for(const extra of [{version:2},{format:'other'},{pages:{}},{pages:{one:null}},{pages:{...book.pages,unexpected:base}}]){
  assert.throws(()=>B.decode(JSON.stringify({...book,...extra}),store))
 }
});
test('临时分章不访问正式存储，旧的回退记录不会被批量恢复冲掉，拒写时能导出本页当前旅程',()=>{
 const {book,base}=setup();let calls=0;
 const blocked=temporary=>Store.create({key:'x',backend:()=>{calls++;throw Error()},parse:P.readProgress,temporary});
 const t=blocked(true);assert.equal(B.collect(t,base,settings,true),null);
 assert.deepEqual(t.vacant(book,true),[]);assert.ok(!t.restore(book,['auto'],true));assert.equal(calls,0);
 const {store,data}=db();data.set('local.last',JSON.stringify(stage(2)));assert.deepEqual(store.vacant(book,true),Store.slots);
 const v=B.collect(blocked(false),base,settings,true);
 assert.deepEqual(v.pages,{auto:base});assert.ok(v.ignored.includes('手动记录一'));assert.equal(B.collect(db().store,null,settings,true),null)
});

test('另一窗口改了返航副本时，旧窗口无法覆盖货物、结算或丢弃它',()=>{
 const {book,base,next}=setup(),data=new Map();
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const open=()=>Store.create({key:'local',backend:()=>storage,parse:P.readProgress}),a=open(),b=open();
 assert.ok(a.auto(base));a.watch();b.watch();
 assert.ok(a.reserve(base,next,'D'));assert.equal(a.status(),'ready');assert.equal(b.status(),'changed');
 const before=new Map(data);assert.ok(!b.reserve(base,next,'D'));assert.ok(!b.auto(next));b.forget(base);
 assert.deepEqual(data,before);assert.deepEqual(b.pending(base).next,book.pages.trip);
 assert.ok(b.watch());assert.ok(b.auto(next));b.forget(base);
 assert.equal(b.status(),'ready');assert.equal(a.status(),'changed');assert.equal(a.pending(base),null)
});
test('整簿恢复只更新本窗口读过的记录。另一窗口的回退副本和手动记录保持独立',()=>{
 const {book}=setup(),s=db().store;
 assert.ok(s.watch());assert.ok(s.restore(book,s.vacant(book,true),true));assert.equal(s.status(),'ready');
 assert.ok(s.auto(book.pages.trip));s.forget(book.pages.auto);assert.equal(s.status(),'ready');
 assert.deepEqual(s.load('two').value,book.pages.two)
});
