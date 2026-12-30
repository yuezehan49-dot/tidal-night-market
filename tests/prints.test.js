'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const P=require('../model.js'),M=require('../prints.js'),H=require('../loft.js'),r=require('./runs.js');
require('./checkpoints.js');
const make=i=>TideReview.make(i,P);
const book=g=>M.collection(g,P).flat();
const copy=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
test('分章十八处与实玩十八处，画册三栏各六幅，未收录的图没有剧透标题',()=>{
 const characters=['hero','chef','owner','family','keeper','friends'];
 const pages=[...TideReview.list.map((_,i)=>make(i)),...r.list.map((_,i)=>r.load(i,P)),...r.after.list.map((_,i)=>r.after.load(i,P))];
 assert.equal(pages.length,36);
 for(const g of pages){
  const before=JSON.stringify(g);
  const sets=M.collection(g,P),all=sets.flat();
  assert.deepEqual(sets.map(s=>s.length),[6,6,6]);
  assert.equal(new Set(all.map(x=>x.id)).size,18);
  assert.deepEqual(sets[2].map(x=>x.id),characters);
  assert.equal(sets[0].filter(r=>r.open).length,Math.min(P.chapter(g)+1,6));
  for(const {id,title,open} of all)if(!open){
   assert.equal(title,'尚未收录');
   assert.equal(M.find(g,P,id),undefined)
  }
  assert.equal(!!M.find(g,P,'counter'),g.endings.includes('A'));
  assert.equal(JSON.stringify(g),before)
 }
});
test('从卖鱼到邮路，沿途图片逐渐开放。重温散席看过留店之后可保留柜台图',()=>{
 assert.deepEqual(r.list.map((_,i)=>book(r.load(i,P)).filter(x=>x.open).length),[7,10,12,15,16,17,17,18,18]);
 for(const seq of [['B'],['C'],['B','C'],['C','B'],['A'],['A','C'],['B','A','C']]){
  const g=make(9);
  for(const id of seq){
   P.finish(g,id);
   const rendered=M.find(copy(g),P,'counter');
   assert.equal(!!rendered,g.endings.includes('A'));
   assert.equal(g.route,id)
  }
 }
});
test('在仅有一张、还有锁图或全收录时，向前向后翻页都只看已走过的图',()=>{
 for(let bits=0;bits<64;bits++){
  const list=Array.from({length:6},(_,i)=>({open:!!(bits&(1<<i))}));
  for(const dir of [-1,1])for(let i=0;i<6;i++){
   const target=M.step(list,i,dir);
   if(!bits){assert.equal(target,-1);continue}
   assert.ok(list[target].open);
   if(list[i].open)assert.equal(M.step(list,target,-dir),i)
  }
 }
});
test('床头只接受已开放的图。旧档默认保留三人合影，依次更换十八次后复原同档',()=>{
 const g=make(15);
 assert.equal(M.hang(g,P,'hero'),false);assert.ok(H.buy(g,'frame'));
 const old=structuredClone(g);delete old.room.picture;
 assert.deepEqual(copy(old),g);
 const start=copy(g);
 for(const {id} of book(g)){
  assert.equal(M.hang(g,P,id),true);assert.equal(M.hang(g,P,id),false);
  assert.equal(copy(g).room.picture,id)
 }
 assert.ok(M.hang(g,P,''));
 assert.deepEqual(g,start)
});
test('没有相框、没有见过的场景、无效图名都不能导入或上墙',()=>{
 const g=make(1);P.build(g,'home');assert.equal(M.hang(g,P,'first'),false);
 g.room.picture='hero';assert.throws(()=>copy(g));g.room.picture='';
 assert.ok(H.buy(g,'frame'));
 for(const id of [null,5,{},['hero'],'counter','banquet','friends','third','owner','__proto__','trick.png','toString']){
  assert.equal(M.hang(g,P,id),false);
  const bad=structuredClone(g);bad.room.picture=id;assert.throws(()=>copy(bad))
 }
 assert.ok(M.hang(g,P,'first'));assert.deepEqual(copy(g),g)
});
const L=require('../lens.js');
test('海底相片独立冲印，满九格换片后仍可读回，挂上画册里的图和放回合影都能清掉冲印件',()=>{
 const g=r.after.load(8,P);
 assert.equal(M.framePhoto(g,L,0),false);
 assert.ok(H.buy(g,'frame'));
 assert.equal(M.hang(g,P,'banquet'),true);
 for(const bad of [-1,9,3.5,'2',null])assert.equal(M.framePhoto(g,L,bad),false);
 while(g.photos.length<L.limit)g.photos.push({...structuredClone(g.photos[0]),t:15000+g.photos.length});
 const original=structuredClone(g.photos[0]);
 assert.ok(M.framePhoto(g,L,0));assert.equal(g.room.picture,'');
 assert.equal(M.onlyCopy(g),false);assert.equal(M.framePhoto(g,L,0),false);
 assert.notEqual(g.room.photo.life,g.photos[0].life);
 assert.equal(L.keep(g,{zone:'D'},{...g.photos[0],day:g.day,t:9001},0),true);
 assert.ok(M.onlyCopy(g));assert.deepEqual(g.room.photo,original);
 const loaded=copy(g);
 assert.ok(M.onlyCopy(loaded));assert.deepEqual(loaded.room.photo,original);assert.equal(loaded.photos.length,9);
 assert.ok(M.hang(loaded,P,'market'));assert.equal(loaded.room.photo,null);
 assert.ok(M.framePhoto(loaded,L,3));assert.ok(M.hang(loaded,P,''));
 assert.deepEqual(loaded.photos,g.photos);assert.equal(loaded.room.photo,null)
});
test('床头照与海底相册校验规则一致，不能伪造跨海域照片或在同一只相框放两张',()=>{
 const g=r.after.load(8,P),p=g.photos[0];
 g.room.photo=p;assert.throws(()=>copy(g));assert.ok(H.buy(g,'frame'));
 assert.deepEqual(copy(g).room.photo,p);
 for(const a of [{zone:'X'},{life:[]},{life:[[-1,0,0,1,1,0]]},{day:g.day+1},{z:9}]){
  g.room.photo={...p,...a};assert.throws(()=>copy(g))
 }
 g.room.photo=p;g.room.picture='hero';assert.throws(()=>copy(g));
 delete g.room.photo;assert.equal(copy(g).room.photo,null)
});
