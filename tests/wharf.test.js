'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),D=require('../wharf'),NN=require('../neighbors.js'),H=require('../loft');
require('./checkpoints');
const runs=require('./runs');
test('所有分章及实测节点，角色位置与鼠标、手指热区共用同一份数据',()=>{
 const all=[...TideReview.list.map((_,i)=>TideReview.make(i,P)),...runs.list.map((_,i)=>runs.load(i,P)),...runs.after.list.map((_,i)=>runs.after.load(i,P))];
 for(const g of all){
  const before=JSON.stringify(g);
  for(const t of [0,1.5,4.8,8,11.4]){
   const crowd=D.cast(g,t);
   assert.equal(D.pick(crowd,48,219),null);
   assert.equal(D.pick(crowd,NaN,185),null);
   assert.equal(!!crowd.find(o=>o.id==='crew'),!g.crewAway);
   for(const a of crowd){
    const y=a.y-(a.id==='cat'?12:24);
    assert.equal(D.pick(crowd,a.x,y),a);
    assert.equal(D.pick(crowd,a.x,y,true),a);
    assert(D.landing(a)>=25&&D.landing(a)<=610);
    const near=D.nearby(crowd,D.landing(a));
    assert(near.includes(a));
    if(a.scene){
     const b=D.bubble(a);
     assert(NN.offer(g,a.scene));assert.equal(D.pick(crowd,b.x,b.y),a)
    }
   }
  }
  assert.equal(JSON.stringify(g),before)
 }
});
test('饭盒随船离开，父亲留在码头。归还前不显示船工，返港后不重复送饭',()=>{
 const g=runs.load(2,P),crowd=D.cast(g,0);
 assert.equal(g.gift,'sent');assert(!g.reunion);
 assert(!crowd.some(a=>a.id==='sailor'));assert.equal(D.pick(crowd,120,190),null);
 assert.equal(D.pick(crowd,191,185)?.name,'老周');
 P.sleep(g);
 assert.equal(D.pick(D.cast(g,0),120,185)?.name,'阿海');
 assert(g.reunion&&g.buckle);assert.equal(g.dishes[4],2);
 assert(!P.serve(g,4,0,3,'light','light',true));
 const alt=TideReview.make(4,P);assert.equal(alt.gift,'skipped');
 assert(!D.cast(alt,0).some(a=>a.id==='sailor'));assert(D.cast(runs.load(7,P),0).some(a=>a.id==='sailor'))
});
test('聊完老食客暂留原处，气泡收起，不能重复拿奖励',()=>{
 const g=runs.load(0,P);P.sleep(g);
 const first=D.cast(g,4).find(a=>a.scene==='1C');assert.equal(first.name,'老食客');
 const point=D.bubble(first);assert.equal(D.pick(D.cast(g,4),point.x,point.y).id,first.id);
 assert(NN.award(g,'1C',1));assert(!NN.award(g,'1C',1));
 const current=D.cast(g,4).find(a=>a.id===first.id);
 assert.equal(current.name,first.name);assert.equal(current.role,first.role);assert(!current.scene);
 g.visits++;assert(!D.cast(g,4).some(a=>a.name==='老食客'))
});
test('阿涛每日出海与回港、领养阿葱都体现在栈桥上',()=>{
 const g=runs.load(5,P);
 assert(g.crewAway);assert(!D.cast(g,0).some(a=>a.id==='crew'));
 P.evening(g);assert(D.cast(g,0).some(a=>a.id==='crew'));
 assert(!D.cast(g,0).some(a=>a.id==='cat'));
 for(const key of H.ids)H.buy(g,key);
 const cat=D.pick(D.cast(g,0),352,189,true);
 assert.equal(cat.name,'阿葱');assert(NN.sayings(g,cat.talk).length)
});

const R=require('../regulars');
function party(){
 const g=TideReview.make(16,P);
 for(const [id,dish,used] of [[0,0,0],[1,0,1],[2,2,2],[3,3,3],[4,5,0]])
  assert(R.serve(g,P,id,dish,used,3,R.patrons[id].fav));
 assert(H.buy(g,'cat'));return g
}
test('五位熟客只在到期时亮菜牌，手指点菜牌的边缘与点本人一致',()=>{
 const g=party();assert.equal(R.list(g).length,5);assert(D.cast(g,0).every(a=>!D.ticket(a)));
 P.sleep(g);const before=JSON.stringify(g);
 const list=D.cast(g,1),tickets=list.filter(a=>a.order);
 assert.equal(list.length,8);assert.equal(tickets.length,5);
 for(const a of tickets){
  const order=R.get(g,a.order.id),p=D.ticket(a);
  assert.equal(order.client.role,a.role);assert.deepEqual(order,a.order);
  assert(D.nearby(list,D.landing(a)).includes(a));
  assert.equal(D.pick(list,a.x,a.y-22,true),a);
  for(const dx of [-21,0,21])for(const dy of [-17,0,17])assert.equal(D.pick(list,p.x+dx,p.y+dy,true),a);
  assert.equal(D.pick(list,p.x,p.y),a)
 }
 assert.equal(JSON.stringify(g),before);assert.deepEqual(R.demand(g),[2,1,1,1]);
});
test('同鱼两单各消耗一尾，原菜牌交付后失效，明日预约不提早出现',()=>{
 const g=party();P.sleep(g);
 assert(D.cast(g,0).filter(a=>a.order?.fish===0).every(a=>!a.order.stocked));
 g.stock[0]=2;
 for(const [id,n,earned] of [[1,1,69],[4,0,72]]){
  const q=D.cast(g,0).find(a=>a.order?.id===id).order;
  const serve=()=>R.serve(g,P,id,q.dish,q.fish,3,q.client.fav,q.day);
  assert(q.stocked);assert.equal(serve().earned,earned);
  assert.equal(g.stock[0],n);const before=JSON.stringify(g);
  assert.equal(serve(),null);assert.equal(JSON.stringify(g),before);
  assert.equal(R.get(g,id).day,g.day+1);assert(!D.cast(g,0).some(a=>a.order?.id===id))
 }
 assert.equal(g.coins,625);assert.equal(D.cast(g,0).filter(a=>a.order).length,3);
 P.sleep(g);assert.equal(D.cast(g,0).filter(a=>a.order).length,5)
});
test('船工离开后不增替身，预约保留，栈桥故事和订单可以同时出现',()=>{
 const g=party();P.sleep(g);g.heart=false;g.gift='sent';
 assert(!D.cast(g,0).some(a=>a.id==='sailor'));assert(R.get(g,1)?.due);
 g.gift='';g.route='';g.period='night';delete g.neighbors.choices['3C'];
 const list=D.cast(g,0),a=list.find(a=>a.id==='customer');
 assert(a.order);assert.equal(a.scene,'3C');
 for(const spot of [D.ticket(a),D.bubble(a)])assert.equal(D.pick(list,spot.x,spot.y,true),a)
});
