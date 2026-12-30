'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),G=require('../guidebook'),M=require('../manual'),D=require('../portMenu'),C=require('../counter');
require('./checkpoints');
const runs=require('./runs');
const get=id=>G.rows.find(r=>r.id===id);
const where=(g,mode='harbor',review=false)=>({g,mode,review,available:new Map(D.headings(g).flatMap(s=>s.items.map(q=>[q.key,q]))),supply:C.demand(g).some(Boolean)});
test('随身查找的所有条目都能用自己的标题搜到，分组六类，练习和手册页有对应内容',()=>{
 assert.equal(G.rows.length,new Set(G.rows.map(r=>r.id)).size);
 assert.equal(G.find().length,G.rows.length);assert.equal(G.groups.length,7);
 assert.equal(G.groups.slice(1).flatMap((_,i)=>G.find('',i+1)).length,G.rows.length);
 for(const r of G.rows){
  assert.equal(G.find(r.title)[0],r);assert.ok(r.detail&&G.groups[r.group]);
  assert.equal(M.lookup(r.page).id,r.page);
  if(r.route==='try')assert.ok(M.lookup(r.page).trial);
  for(const key of r.keys.split(' ').filter(Boolean))assert.ok(G.find(key).includes(r),r.id+' '+key)
 }
});
test('搜索中文问题、空格多词、全角按键，标点和页面标记不误作入口',()=>{
 for(const [q,id] of [['如何捕金灯鱼','school'],['/读档','save'],['旧街 鱼灯','lamp'],['阿涛配什么鱼','crew'],['怎么做姜汁鱼饭','cookbook'],['字太小','story'],['双灶预排','queue'],['要怎么回家啊','back'],['怎么拿到鱼灯','lamp'],['整簿','book'],['怎么找回照片','restore']]){
  assert.equal(G.find(q)[0]?.id,id,q)
 }
 for(const q of ['！！！','<em>abc</em>','absent','未收录的词','toString','__proto__'])assert.deepEqual(G.find(q),[]);
 for(const [a,b] of [['Ｔ','T'],['Ｆ键','f'],['ＳＰＡＣＥ','Space'],['？','?']])assert.deepEqual(G.find(a),G.find(b))
});
test('同一个按键先解释当前位置的动作，仍可翻到其他场景，不替玩家执行',()=>{
 for(const [key,port,sea] of [['Z','money','budget'],['V','stall','migration'],['T','two','net'],['F','escort','map'],['C','portrait','sealens'],['Q','harbor','gear'],['G','regular','supply'],['M','zones','map']]){
  const a=G.find(key,0,'after','harbor'),b=G.find(key,0,'first','dive');
  assert.equal(a[0].id,port);assert.equal(b[0].id,sea);
  assert.deepEqual(new Set(a),new Set(b))
 }
});
test('36 个存档的查找入口遵循真实开放条件，标题、选关、临时战斗不能越过限制',()=>{
 const saves=[...TideReview.list.map((_,i)=>P.readProgress(TideReview.make(i,P))),...runs.list.map((_,i)=>runs.load(i,P)),...runs.after.list.map((_,i)=>runs.after.load(i,P))];
 assert.equal(saves.length,36);
 const direct=new Set(['reach','bench','upgrade','meet','budget','trade','street','visitors','friends','renewal','deep','dawn','week','prep','prefs','try','archive','tactic','dock','supper','crew','provision','evidence','recipe','ending','album','portrait','fish','trace','nav','clean']);
 for(const g of saves){
  const original=structuredClone(g);
  for(const mode of ['title','harbor','dive','boss','guide','sail']){
   const ctx=where(g,mode);
   for(const r of G.rows){
    const m=G.resolve(r,ctx);
    if(m.to==='upgrade')assert.ok(['dive','harbor'].includes(mode)&&g.xp<30);
    if(m.to==='reach'){
     assert.equal(mode,'harbor');
     assert.ok(['dive','chef','shop','home','saveForShop','1A','1B','1C'].includes(m.goal));
     if(m.goal==='home')assert.ok(g.coins>=P.cost.shop&&!g.shop&&g.sold>=2);
     if(m.goal==='shop')assert.ok(g.shop&&P.total(g.stock));
     if(m.goal==='chef')assert.ok(P.total(g.stock))
    }
    if(m.to==='bench')assert.ok(mode==='harbor'&&g.served&&!g.heart&&!g.gift&&r.id==='message');
    if(m.to==='meet')assert.ok(mode==='harbor'&&ctx.available.has('O'));
    if(m.to==='budget')assert.ok(['dive','harbor'].includes(mode)&&require('../pierBudget').goals(g,P).length);
    if(m.to==='trade')assert.ok(g.fishBook?.box?.length);
    if(['renewal','deep','trade'].includes(m.to))assert.equal(mode,'harbor');
    if(m.to&&!direct.has(m.to))assert.ok(mode==='harbor'&&ctx.available.has(m.to));
    if(m.to==='supper'||m.to==='prep')assert.ok(g.shop&&g.served);
    if(m.to==='crew')assert.ok(g.crew);
    if(m.to==='dawn'||m.to==='week')assert.equal(mode,'harbor');
    if(m.to==='ending')assert.ok(g.route);
    if(['trace','nav','clean','fish'].includes(m.to))assert.equal(mode,'dive');
    if(m.to==='tactic')assert.equal(mode,'boss');
    if(m.to==='provision')assert.ok(ctx.supply)
   }
   assert.equal(G.resolve(get('book'),ctx).to,['title','harbor'].includes(mode)?'archive':'');
   assert.equal(G.resolve(get('save'),{...ctx,review:true}).to,'')
  }
  assert.deepEqual(g,original)
 }
});

test('查送礼、卖鱼优先进入街坊与面摊，鲜箱挑货和按单找鱼保持独立',()=>{
 for(const where of ['first','cook','port','reef']){
  for(const [term,id] of Object.entries({'送礼':'friends','卖鱼':'split','鲜箱送礼':'trade','鲜箱 送礼':'trade','鲜箱挑货':'trade','挑货':'trade','将降价':'trade','按单找鱼':'prep'})){
   assert.equal(G.find(term,0,where,'harbor')[0]?.id,id,term)
  }
 }
 const g=require('./revivalFixture').get('#play=D05');
 assert.equal(G.resolve(get('trade'),where(g)).to,'trade');
 assert.equal(G.resolve(get('trade'),where(g,'dive')).to,'');
 assert.equal(G.resolve(get('trade'),where(P.newGame())).to,'deep')
});

test('凑钱、两层、气瓶都可查到同一份试算，卖首尾前和所有购置完成后不给空入口',()=>{
 const row=get('budget'),g=P.newGame();
 for(const q of ['凑钱','两层','买气瓶','还差多少','分鱼试算'])assert.equal(G.find(q)[0],row,q);
 assert.match(G.resolve(row,where(g)).note,/第一尾/);
 P.settle(g,{bag:[1,0,0,0],xp:2,trash:0});P.sell(g,0);
 assert.equal(G.resolve(row,where(g)).label,'去面摊试算');
 assert.equal(G.resolve(row,where(g,'dive')).label,'水下试算');
 Object.assign(g,{tank:true,home:true,shop:true,crew:true,bag:true});
 assert.match(G.resolve(row,where(g,'dive')).note,/备齐/)
})

test('查找明确的采购目标先选对应项，已经装好的不引导玩家另买一项',()=>{
 const g=require('./revivalFixture').get('#play=T09'),row=get('budget');
 const searches=[['买气瓶','tank'],['加宽鱼篓','bag'],['雇阿涛','crew'],['折饭补屋','roof'],['二楼安家','home'],['凑钱','']];
 for(const [query,goal] of searches){
  aRow(query);for(const mode of ['harbor','dive'])assert.equal(G.resolve(row,{...where(g,mode),query}).goal,goal)
 }
 function aRow(query){assert.equal(G.find(query)[0],row,query)}
 assert.match(G.resolve(row,{...where(g),query:'两层'}).note,/已修/);
 assert.ok(P.build(g,'tank'));
 assert.match(G.resolve(row,{...where(g),query:'买气瓶'}).note,/已装配/);
 const first=P.newGame();P.settle(first,{bag:[1,0,0,0],xp:2,trash:0});P.sell(first,0);
 assert.equal(G.resolve(row,{...where(first),query:'两层一起攒'}).goal,'both');
 assert.equal(G.resolve(row,{...where(first),query:'修一楼'}).goal,'shop');
 assert.match(G.resolve(row,{...where(first),query:'折饭'}).note,/待客/);
 assert.match(G.resolve(row,{...where(first),query:'雇伙计'}).note,/第一位客人/)
})

test('升级查找读本趟经验，已解锁时不再安排练级，手抛网落水时不改路线',()=>{
 const g=P.newGame(),ctx=where(g,'dive'),row=get('upgrade');
 for(const query of ['升级路线','解锁声波炮','解锁鱼叉','经验不够','30 XP','攒经验']){
  assert.equal(G.find(query)[0],row,query)
 }
 assert.equal(G.resolve(row,ctx).goal,2);
 assert.equal(G.resolve(row,{...ctx,query:'声波炮'}).goal,3);
 assert.equal(G.resolve(row,{...ctx,experience:10}).goal,3);
 assert.match(G.resolve(row,{...ctx,query:'解锁鱼叉',experience:10}).note,/鱼叉已/);
 assert.match(G.resolve(row,{...ctx,experience:30}).note,/声波炮已/);
 assert.match(G.resolve(row,{...ctx,inNet:true}).note,/收起/);
 assert.equal(g.xp,0)
});
