/* 只有本地事件与整簿序列化。无联网、SDK、应用标识或发布通道。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined';
const P=node?require('./model'):root.Port,B=node?require('./fishBook'):root.TideFishBook;
const F=node?require('./bonds'):root.TideBonds,S=node?require('./street'):root.TideStreet;
const K=node?require('./saveBook'):root.TideSaveBook,D=node?require('./drills'):root.TideDrills;
const cards=[
 ...[8,9,10].map(i=>({kind:'portrait',index:i,name:F.people[i].name,source:F.portraits[i]})),
 ...[14,23,31].map(i=>({kind:'fish',index:i,name:B.list[i].name,source:'fish/'+i}))
];
function rows(g){
 const out=[],add=(id,title,value,need=1)=>out.push({id,title,value:Math.min(need,Number(value)||0),need,open:value>=need});
 const species=B.count(g);
 for(const m of B.milestones(g))add('FISH_'+m.need,m.title,species,m.need);
 F.medals(g).forEach((m,i)=>add(['PEOPLE_6','PEOPLE_12','WALL'][i],m.title,m.prog,m.need));
 for(const key of F.keys)add('BOND_'+key.toUpperCase(),F.jobs[key].name+' · 支线三幕',g.bonds[key].step,3);
 add('BONDS_ALL','集齐五份信物',F.done(g),5);
 for(const [id,name] of Object.entries(P.routes))add('END_'+id,name,g.endings.includes(id));
 add('END_ALL','三种归宿',g.endings.length,3);
 add('SALE','首次交鱼',g.sold);
 add('SHOP','修好灶台',g.shop);
 add('SERVE','第一桌',g.served);
 add('GIFT','送别父子',!!g.gift);
 add('RESCUE','救下巨鱼',g.rescued);
 add('HEART','击败锈潮号',g.heart);
 add('TRIAL','完成潮汐之心试炼',g.trial);
 add('FEAST','共赴长桌宴',g.feast);
 add('DRILLS','船坞演练全关',D.titles.filter((_,i)=>g.drills.standard[i]||g.drills.relaxed[i]).length,D.titles.length);
 add('GARDEN','三种香料都收获',g.revival.harvest.filter(Boolean).length,3);
 add('RUSH','双灶六连中',g.rush.chain,6);
 add('FAME','声望满级',g.revival.level,5);
 add('ANNIVERSARY','赴周年宴',S.count(g,11,0)+S.count(g,11,1));
 return out
}
// 只比较已校验的整簿。用固定标签说明差异，不把存档里可编辑的文字当作 HTML。
function differences(local,other){
 if(!local)return ['此设备还没有旅程'];
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),changed=[];
 for(const [id,title] of Object.entries(K.labels)){
  const a=local.pages[id],b=other.pages[id];
  if(same(a,b))continue;
  if(!a||!b){changed.push(title+'（仅'+(a?'本机':'候选')+'）');continue}
  if(id!=='auto'){changed.push(title);continue}
  const categories=[
   ['章节与对白',['chapterShown','interludes','pending','pendingLine','said','passage','afterSale','afterDive']],
   ['归宿',['route','endings','feast','heart','trial','memory']],
   ['时段',['day','period']],['经营',['coins','stock','served','sold','rush','revival','ledger']],
   ['收藏与街坊',['bonds','fishBook','photos','portraits','street','neighbors']]
  ];
  const tags=categories.filter(([,keys])=>keys.some(k=>!same(a[k],b[k]))).map(([label])=>label);
  changed.push(title+(tags.length?'（'+tags.join('、')+'）':''))
 }
 if(!same(local.options,other.options))changed.push('操作设置');
 if(local.zone!==other.zone&&local.pages.trip&&other.pages.trip)changed.push('返航海域');
 return changed
}
function create({store,enabled=()=>true,context,review}){
 const pending=new Set(),seen=new Set();
 // 只在正式旅程落盘后扫描。事件以稳定 ID 去重，不写进旅程，不影响存档版本。
 function saved(g){
  if(!enabled())return [];
  const delta=[];
  for(const r of rows(g))if(r.open&&!seen.has(r.id)){
   seen.add(r.id);pending.add(r.id);delta.push(r.id)
  }
  return delta
 }
 function localJSON(){
  if(!enabled()||['changed','blocked'].includes(store.status()))return null;
  const {active,prefs,sound}=context();
  const book=K.collect(store,active,prefs,sound);
  if(!book)return null;
  if(book.ignored.length)throw TypeError('本地存档簿存在无法读取的记录');
  return K.encode(book)
 }
 // 只提供候选整簿与本地整簿的比较，不静默覆盖。冲突时仍由核对进度页选择。
 function receive(raw){
  if(!enabled())return 'disabled';
  const status=store.status();
  if(status==='blocked')return 'blocked';
  if(status==='changed'){review(null);return 'changed'}
  const {book}=K.decode(raw,store);
  if(!book||book.ignored.length)throw TypeError('只接受完整的整簿 JSON');
  const local=localJSON();
  if(local===K.encode(book))return 'same';
  review(book,differences(local?JSON.parse(local):null,book));
  return local?'compare':'preview'
 }
 return {saved,localJSON,receive,events:()=>enabled()?[...pending]:[],ack:id=>enabled()&&pending.delete(id)}
}
const api={rows,cards,differences,create};
if(node)module.exports=api;else root.TidePlatform=api
})(globalThis);
