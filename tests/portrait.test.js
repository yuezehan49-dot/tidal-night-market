'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),T=require('../portrait'),Wharf=require('../wharf'),H=require('../loft');
require('./checkpoints');const r=require('./runs');
test('合影名单取自当日栈桥，每一位在场的人都能入镜，预览与重拍不写入旅程',()=>{
 const list=[...TideReview.list.map((_,i)=>TideReview.make(i,P)),...[r,r.after].flatMap(a=>a.list.map((_,i)=>a.load(i,P)))];
 for(const g of list){
  const before=JSON.stringify(g),actors=Wharf.cast(g,0),names=T.company(g);
  assert.deepEqual(names.map(k=>T.actors[k][0]),actors.map(p=>p.name));
  assert.equal(new Set(names).size,names.length);
  for(const id of names){
   const a=T.start(g);assert.ok(T.select(g,a,id));const p=T.shoot(g,a,1.68);assert.ok(p);
   assert.deepEqual(p.people,[id]);assert.ok(T.names(p).includes(T.actors[id][0]));
   assert.deepEqual(T.read([p],g),[p]);assert.ok(T.select(g,a,id));assert.equal(a.people.length,0);
   assert.deepEqual(p.people,[id])
  }
  assert.equal(JSON.stringify(g),before)
 }
});
test('不请出海的人，不复制街坊，最多三位。拍照后换天不改变当时的服装、灯光和店面',()=>{
 const g=r.after.load(8,P),base=T.company(g);
 assert.equal(g.crewAway,true);assert.ok(!base.includes('crew'));
 const a=T.start(g);for(const k of base.slice(0,3))assert.ok(T.select(g,a,k));
 assert.ok(!T.select(g,a,'crew'));assert.ok(!T.select(g,a,base[3]));
 assert.ok(!T.shoot(g,{...a,people:['crew']},2));assert.ok(!T.shoot(g,{...a,people:[base[0],base[0]]},2));
 const p=T.shoot(g,a,86399.999);assert.ok(T.keep(g,p));const raw=JSON.stringify(g.portraits[0]);
 P.sleep(g);g.fittings.arranged=[0,0,0,0];
 const b=P.readProgress(g);assert.equal(JSON.stringify(b.portraits[0]),raw);assert.equal(T.weather(p),'小雨');assert.equal(T.stage(p).day,14)
});
test('六个地点和四档焦距，四人内三种姿势共 720 个站位完整入镜',()=>{
 let n=0;
 const g=TideReview.make(15,P);H.buy(g,'cat');
 for(let spot=0;spot<T.spots.length;spot++)for(let zoom=0;zoom<T.zooms.length;zoom++)
 for(let pose=0;pose<T.poses.length;pose++)for(let count=0;count<=3;count++){
  const d={...T.start(g),spot,pose,zoom,people:['cat','chef','sailor'].slice(0,count)},f=T.frame(d);
  const actors=T.arrange(d);assert.equal(actors.length,count+1);
  assert.equal(actors.map(a=>T.actors[a.id][0]).join('、'),T.names(d));
  for(const a of actors){
   n++;assert.ok(a.x-f.x>=29&&a.x+29<=f.x+f.w);assert.ok(a.y+6<=f.y+f.h&&a.y-58>=f.y)
  }
 }
 assert.equal(n,720)
});
test('九格独立存放，换片只动所选一格，拒绝重复和无效底片，旧档保留空相册',()=>{
 const g=P.newGame();delete g.portraits;const target=P.readProgress(g);
 assert.deepEqual(target.portraits,[]);const snap=i=>T.shoot(target,T.start(target),i);
 for(let i=0;i<T.limit;i++)assert.ok(T.keep(target,snap(i)));
 const before=target.portraits.slice();
 assert.ok(!T.keep(target,snap(0),2));assert.ok(!T.keep(target,snap(10)));
 assert.ok(!T.keep(target,snap(1),-1));assert.ok(!T.keep(target,snap(1),.5));
 assert.deepEqual(target.portraits,before);assert.ok(T.keep(target,snap(11),4));
 assert.deepEqual(target.portraits.map((p,i)=>p===before[i]?null:i).filter(i=>i!==null),[4]);
 assert.deepEqual(P.readProgress(target),target);
 for(const bad of [{day:2},{period:['day']},{t:1.2},{style:[1,0,0,0]},{returned:true},{people:['cat']},{people:['father']},{people:['hero']},
  {people:['__proto__']},{spot:99},{zoom:-2},{pose:4},{waste:[1]},{trails:['D']},{people:[['walker']]},{paid:1}]){
  assert.throws(()=>P.readProgress({...target,portraits:[{...snap(1),...bad}]}))
 }
 assert.throws(()=>P.readProgress({...target,portraits:Array(10).fill(snap(0))}));
 assert.deepEqual(target.photos,[])
});

const Prints=require('../prints'),L=require('../lens');
test('相框可换栈桥、画册、海底与老合影，床头冲印独立于相册原格，禁止同框存两张',()=>{
 const g=r.after.load(8,P),shot=T.shoot(g,T.start(g),2.4);
 assert.ok(T.keep(g,shot));assert.equal(Prints.framePortrait(g,T,0),false);
 assert.throws(()=>P.readProgress({...g,room:{...g.room,portrait:shot}}));
 assert.ok(H.buy(g,'frame'));assert.ok(Prints.framePortrait(g,T,0));
 assert.notEqual(g.portraits[0].people,g.room.portrait.people);assert.ok(Prints.samePortrait(g,shot));
 assert.ok(!Prints.onlyCopy(g));assert.ok(!Prints.framePortrait(g,T,0));
 assert.ok(T.keep(g,T.shoot(g,T.start(g),3.4),0));assert.ok(Prints.onlyCopy(g));
 const b=P.readProgress(g);assert.deepEqual(b.room.portrait,shot);
 for(const x of [{picture:'market'},{photo:b.photos[0]},{portrait:{...shot,day:100}}]){
  assert.throws(()=>P.readProgress({...b,room:{...b.room,...x}}))
 }
 assert.ok(Prints.framePhoto(b,L,0));assert.equal(b.room.portrait,null);
 assert.ok(Prints.framePortrait(b,T,0));assert.equal(b.room.photo,null);
 assert.ok(Prints.hang(b,P,'market'));assert.equal(b.room.portrait,null);
 assert.ok(Prints.framePortrait(b,T,0));assert.equal(b.room.picture,'');
 assert.ok(Prints.hang(b,P,''));assert.equal(b.room.portrait,null);assert.deepEqual(P.readProgress(b),b)
});

test('冲印照可找回，满册没有明确格号时不替换，换天后仍用原来的照片',()=>{
 const g=r.after.load(8,P);assert.ok(H.buy(g,'frame'));
 const p=T.shoot(g,T.start(g),3.2);T.keep(g,p);Prints.framePortrait(g,T,0);
 assert.equal(Prints.recover(g,T,L),false);
 T.keep(g,T.shoot(g,T.start(g),3.9),0);
 assert.equal(Prints.recover(g,T,L,0),false);assert.ok(Prints.recover(g,T,L));
 assert.deepEqual(g.portraits[1],p);assert.notEqual(g.portraits[1],g.room.portrait);
 for(let i=2;i<T.limit;i++)assert.ok(T.keep(g,T.shoot(g,T.start(g),5+i)));
 assert.ok(T.keep(g,T.shoot(g,T.start(g),18.2),1));P.sleep(g);
 const old=g.portraits.slice();assert.equal(Prints.recover(g,T,L),false);assert.equal(Prints.recover(g,T,L,9),false);
 assert.ok(Prints.recover(g,T,L,6));old[6]=p;assert.deepEqual(g.portraits,old);assert.ok(!Prints.onlyCopy(g));assert.deepEqual(P.readProgress(g),g);
 assert.ok(Prints.framePhoto(g,L,0));
 const sea=g.room.photo;g.photos.splice(0,1);assert.ok(Prints.onlyCopy(g));assert.ok(Prints.recover(g,T,L));
 assert.deepEqual(g.photos.at(-1),sea);assert.notEqual(g.photos.at(-1).life,sea.life);
 assert.deepEqual(P.readProgress(g),g)
});
test('换照片前能看出只有这一格才有的地点和街坊',()=>{
 const g=r.after.load(8,P),a=T.start(g);a.spot=2;T.select(g,a,'chef');
 const p=T.shoot(g,a,2);a.spot=0;T.select(g,a,'chef');const q=T.shoot(g,a,2.2);
 assert.match(T.leaving([p,q],0,q),/老摊主.*红棚/);
 assert.equal(T.leaving([p,q],0,p),'');assert.equal(T.leaving([p,q,p],0,q),'');
 assert.equal(T.leaving([],0,p),'')
});
