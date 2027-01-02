'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),E=require('./entry'),M=require('../platform'),F=require('../bonds'),B=require('../fishBook');
const K=require('../saveBook'),Store=require('../archives'),D=require('../drills');
const source=()=>E.at('#play=H10',P).record;
const settings=Object.fromEntries(K.fields.map((k,i)=>[k,i%2===0]));
function local(enabled=true){
 const data=new Map(),calls=[];
 const backend=()=>({getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v),removeItem:key=>data.delete(key)});
 const store=Store.create({key:'test',backend,parse:P.readProgress,temporary:!enabled});
 store.watch();
 const bridge=M.create({store,enabled:()=>enabled,context:()=>({active:null,prefs:settings,sound:settings.sound}),review:book=>calls.push(book)});
 return {data,store,bridge,calls}
}
function expected(g){
 const out=new Set(),add=(id,value)=>{if(value)out.add(id)};
 for(const [i,m] of B.milestones(g).entries())add('FISH_'+8*(i+1),m.unlocked);
 for(const [i,m] of F.medals(g).entries())add(['PEOPLE_6','PEOPLE_12','WALL'][i],m.open);
 for(const k of ['king','keeper','case','cat','turtle'])add('BOND_'+k.toUpperCase(),g.bonds[k].done);
 for(const r of g.endings)add('END_'+r,true);
 const all={END_ALL:g.endings.length===3,BONDS_ALL:F.done(g)===5,SALE:g.sold>0,SHOP:g.shop,SERVE:g.served>0,
 GIFT:g.gift,RESCUE:g.rescued,HEART:g.heart,TRIAL:g.trial,FEAST:g.feast,
 DRILLS:[0,1,2,3].every(i=>g.drills.standard[i]||g.drills.relaxed[i]),GARDEN:g.revival.harvest.every(n=>n>0),
 RUSH:g.rush.chain>=6,FAME:g.revival.level===5,ANNIVERSARY:g.street.tally[11].some(n=>n>0)};
 for(const [key,value] of Object.entries(all))add(key,value);
 return out
}
test('逐份比对里程碑，30 个事件全部可达、无重复，演练四关允许分两档拿到',()=>{
 const {bridge:b}=local(),g=source();
 const list=[P.newGame(),...E.list(P).map(e=>E.at(e.hash,P).record)];
 for(const i of D.titles.keys()){
  g.drills[i%2?'standard':'relaxed'][i]={ms:20000,count:1,harm:0,clean:20000};list.push(P.readProgress(g))
 }
 const seen=new Set();
 for(const item of list){
  const before=structuredClone(item),rows=M.rows(item),want=expected(item);
  a.equal(rows.length,30);a.deepEqual(new Set(rows.filter(r=>r.open).map(r=>r.id)),want);
  a.deepEqual(new Set(b.saved(item)),new Set([...want].filter(id=>!seen.has(id))));
  a.deepEqual(b.saved(item),[]);a.deepEqual(before,item);for(const id of want)seen.add(id)
 }
 a.equal(seen.size,30);a.deepEqual(new Set(b.events()),seen);
 for(const id of seen){a.ok(b.ack(id));a.ok(!b.ack(id))}
 a.deepEqual(b.events(),[]);a.deepEqual(b.saved(g),[])
});
test('6 张收藏卡只引用真实鱼种和人物的现成资源，不引入接口密钥或下载',()=>{
 a.equal(M.cards.length,6);a.equal(new Set(M.cards.map(c=>c.source)).size,6);
 for(const c of M.cards)a.equal(c.name,(c.kind==='portrait'?F.people:B.list)[c.index].name);
 a.doesNotMatch(require('node:fs').readFileSync(require.resolve('../platform'),'utf8'),/fetch\(|XMLHttpRequest|https?:|steamworks|app[_-]?id/i)
});
test('整簿 JSON 无损，首次只预览、相同不动、冲突交给核对页，双开优先且不写本地',()=>{
 const x=local(),y=local(),g=source();a.equal(x.bridge.localJSON(),null);
 a.ok(x.store.auto(g));a.ok(x.store.slot('one',P.newGame()));
 const raw=x.bridge.localJSON();a.deepEqual(K.decode(raw,x.store).book.pages.one,P.readProgress(P.newGame()));
 a.equal(x.bridge.receive(raw),'same');a.equal(x.calls.length,0);
 a.equal(y.bridge.receive(raw),'preview');a.equal(y.data.size,0);
 a.ok(y.store.auto(P.newGame()));const before=new Map(y.data);
 a.equal(y.bridge.receive(raw),'compare');a.deepEqual(y.calls[1].pages.auto,g);a.deepEqual(y.data,before);
 const bad=JSON.parse(raw);bad.pages.one={};a.throws(()=>y.bridge.receive(JSON.stringify(bad)));a.throws(()=>y.bridge.receive(JSON.stringify(g)));
 y.data.set('test',JSON.stringify(g));a.equal(y.bridge.localJSON(),null);a.equal(y.bridge.receive(raw),'changed');a.equal(y.calls.at(-1),null)
});
test('分章验收或只读会话不记成就，也不接收和导出整簿',()=>{
 const {bridge:b,calls,data}=local(false);a.deepEqual(b.saved(source()),[]);a.deepEqual(b.events(),[]);
 a.equal(b.localJSON(),null);a.equal(b.receive('bad'),'disabled');a.equal(calls.length+data.size,0)
});
test('整簿可选备份分轨音量和简洁界面，旧簿仍兼容，错误设置与可读进度隔离',()=>{
 const {store,bridge}=local();a.ok(store.auto(source()));
 const legacy=JSON.parse(bridge.localJSON());
 const mix={music:false,effects:legacy.options.sound,ocean:true,musicVolume:39,effectsVolume:81};
 const copy=K.collect(store,null,{...legacy.options,mix,compact:false},mix.effects);
 const packed=K.encode(copy);a.deepEqual(K.decode(packed,store).book.options,{...legacy.options,mix,compact:false});
 a.ok(!Object.hasOwn(K.decode(JSON.stringify(legacy),store).book.options,'mix'));
 for(const patch of [{musicVolume:-2},{effectsVolume:101},{ocean:'1'},{effects:!mix.effects},{musicVolume:1.5}]){
  const data=JSON.parse(packed);Object.assign(data.options.mix,patch);
  const q=K.decode(JSON.stringify(data),store).book;
  a.deepEqual(q.ignored,['操作设置']);a.deepEqual(q.pages.auto,source());a.equal(q.options,null);
  a.throws(()=>bridge.receive(JSON.stringify(data)))
 }
});
test('钱币与鱼货相同的两份进度仍标明章节差异、独有页面和设置，不显示未经核验的存档正文',()=>{
 const {store,bridge}=local();store.auto(source());
 const a1=JSON.parse(bridge.localJSON()),a2=structuredClone(a1);
 a.deepEqual(M.differences(a1,a2),[]);
 a2.pages.auto.chapterShown--;a2.pages.auto.said.push('<textarea>');
 a2.pages.one=P.newGame();a2.options.sound=!a1.options.sound;
 a.deepEqual(M.differences(a1,a2),['自动记录（章节与对白）','手动记录一（仅候选）','操作设置']);
 a.deepEqual(M.differences(a2,a1),['自动记录（章节与对白）','手动记录一（仅本机）','操作设置']);
 a.deepEqual(M.differences(null,a2),['此设备还没有旅程'])
});
