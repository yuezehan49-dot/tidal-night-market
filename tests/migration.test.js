'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../coast'),P=require('../model'),L=require('../lens'),A=require('../archives'),T=require('../landing'),H=require('../loft');
const M=require('../migration'),F=require('../shoals'),Prints=require('../prints');
global.window={};require('../dive');require('../story');require('./checkpoints');
function full(){
 const g=TideReview.make(15,P);
 for(const z of E.zones){
  const s=g.coast[z];
  s.trips=1;s.tide=s.first=g.day-1;s.maxDepth=47;g.clean+=E.sites[z].length;
  E.done(g,z).push(...E.sites[z].map((_,i)=>i))
 }
 return P.readProgress(g)
}
function water(g,zone='D',opts={}){
 const d=window.createDive({zone,coast:E.survey(g,zone),xp:g.xp,capacity:P.capacity(g),
  chest:true,hasLamp:true,elite:true,rescued:true,clean:g.clean,waste:g.waste,ultimate:true,allowCastNet:true,...opts});
 const s=d.state;s.cargo=[];
 const shot=(z=4)=>L.centerShoal(L.scene(g,s,d.survey(),d.elapsed),z);
 function follow(dt=1/30){d.update(dt,M.follow(s.migration,s)||{})}
 function close(){
  for(let i=0;i<600&&!s.migration.tight;i++)follow();
  assert.ok(s.migration.tight);return shot()
 }
 return {s,d,follow,shot,close}
}
test('只调整固定点清完后的六尾回游鱼。不同海域种类不混用，木梯第一网和银鱼指路仍优先',()=>{
 const g=full();
 for(const z of E.zones){
  const q=water(g,z).d.survey().fish;
  assert.equal(q.length,41+E.sites[z].length+6);
  assert.deepEqual(q.map(o=>o.id),F.stock(z,E.survey(g,z)).map(o=>o.id));
  assert.deepEqual(q.filter(f=>f.migrant!=null).map(f=>f.id),[...M.routes[z].kinds,...M.routes[z].kinds]);
  E.done(g,z).pop();assert.equal(water(g,z).s.migration,null);E.done(g,z).push(E.sites[z].length-1)
 }
 assert.equal(water(g,'D',{firstNet:true}).s.migration,null);
 const pilots=water(g,'D',{post:{x:458,y:376}}).d.survey().fish.filter(f=>f.lampIndex!=null);
 assert.equal(pilots.length,8);assert.ok(pilots.every(f=>f.migrant==null))
});
test('三片海 15、30、60 帧，两档速度，每次提示靠拢时四倍都能拍齐。散开后仍需自己调焦',()=>{
 const g=full();
 for(const z of E.zones)for(const fps of [15,30,60])for(const relaxed of [false,true]){
  const {s,d,shot,follow}=water(g,z,{relaxed});
  let grouped=0,apart=0;
  for(let i=0;i<fps*27;i++){
   follow(1/fps);
   const a=s.migration;
   assert.ok(a.pack.every(f=>f.x>=24&&f.x<=616&&f.y>=60&&f.y<=1084));
   if(a.tight){
    const info=L.shoal(shot());
    assert.equal(info?.count,6,z+' '+fps+' fps '+d.elapsed+' s');
    assert.equal(info.mag,4);grouped++
   }else if(a.scale>2&&d.elapsed>6&&!L.shoal(shot())?.full)apart++
  }
  assert.ok(grouped>=fps*2&&apart>=fps*2);
  assert.equal(P.total(s.bag),0);assert.ok(s.oxygen>30)
 }
});
test('鱼叉拿走其中一尾后，同一趟不能再拍齐；其它鱼照常按种类和经验结算',()=>{
 const g=full();
 for(const z of E.zones){
  const {s,d,close,shot,follow}=water(g,z);
  const p=close();assert.equal(L.shoal(p).count,6);
  const a=s.migration,dist=f=>Math.hypot(s.x-f.x,s.worldY-f.y);
  const animal=a.pack.slice().sort((a,b)=>dist(a)-dist(b))[0];
  d.switchWeapon();d.switchWeapon();assert.equal(s.weapon,2);
  assert.ok(d.mark(animal.id,animal));assert.ok(d.cast(),z+' 目标距离 '+dist(animal));assert.ok(animal.caught);
  assert.equal(s.bag[animal.id],1);assert.equal(s.xp,g.xp+F.xp[animal.id]);
  assert.equal(a.n,5);
  for(let i=0;i<300;i++)follow();
  assert.equal(L.shoal(shot(0)).count,5);
  assert.equal(L.shoal(p).count,6);
  assert.equal(d.survey().fish.includes(animal),false);
  assert.equal(water(g,z).s.migration.n,6)
 }
});
test('只有整尾都在镜头内才算，普通鱼不能冒充队员，原有星级单独计算',()=>{
 const g=full();
 for(const z of E.zones){
  const p=water(g,z).close();
  const frame=L.shoal(p);assert.equal(frame.full,true);
  const q=L.aim(p,p.x-21,p.y+21,p.z);
  assert.ok(L.shoal(q).count<6);
  assert.equal(L.shoal(L.centerShoal(q,4)).count,6);
  const fake=structuredClone(p);
  fake.life.find(M.member)[5]=0;
  assert.equal(L.shoal(fake).count,5);
  assert.deepEqual(L.find(fake).names,L.find(p).names);
  assert.equal(L.find(fake).stars,L.find(p).stars);
  assert.equal(L.collection([fake])[z],null);
  assert.deepEqual(L.collection([q,L.centerShoal(p,3),p])[z],{i:2,mag:4});
  const short=L.cut(q),load=L.read([short],g)[0];
  assert.deepEqual(L.shoal(load),L.shoal(short))
 }
});
test('三海域回游照片在临时返航、正常存档、床头冲印中都保留队形与倍率',()=>{
 const g=full();
 assert.ok(H.buy(g,'frame'));
 for(const zone of E.zones){
  const base=structuredClone(g),store=new Map(),db=A.create({key:'r',backend:()=>({setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)??null,removeItem:k=>store.delete(k)}),parse:P.readProgress});
  const {s,close}=water(g,zone);
  const p=close();
  assert.ok(db.auto(base));assert.ok(L.keep(g,s,p));
  assert.equal(L.keep(g,s,p),false);
  const {next}=T.prepare(g,s,false,window.TideStory);
  assert.ok(db.reserve(base,next,zone));assert.deepEqual(db.pending(base).next.photos,g.photos);
  assert.ok(Prints.framePhoto(g,L,g.photos.length-1));
  const restored=P.readProgress(JSON.parse(JSON.stringify(g)));
  assert.deepEqual(restored.photos,g.photos);
  assert.equal(L.shoal(restored.room.photo).mag,4);
  assert.ok(L.shoal(restored.room.photo).full)
 }
 assert.deepEqual(L.collection(g.photos),{D:{i:0,mag:4},B:{i:1,mag:4},C:{i:2,mag:4}})
});
test('缺少清理记录、队形重复、物种不符或虚构照片编号时拒绝导入',()=>{
 for(const z of E.zones){
  const g=full(),p=water(g,z).close();
  const wrong=structuredClone(p);
  const line=wrong.life.find(M.member);
  line[0]=z==='C'?0:3;
  assert.throws(()=>L.read([wrong],g));
  const duplicate=structuredClone(p);
  duplicate.life.push(duplicate.life.find(M.member).slice());
  assert.throws(()=>L.read([duplicate],g));
  for(const code of [2,3,5]){
   const invalid=structuredClone(p);invalid.life.find(M.member)[5]=code;
   assert.throws(()=>L.read([invalid],g))
  }
  assert.throws(()=>L.read([p],TideReview.make(15,P)));
  const legacy=structuredClone(p);legacy.life.forEach(a=>{if(M.member(a))a[5]=1});
  assert.equal(L.shoal(L.read([legacy],TideReview.make(15,P))[0]),null)
 }
});
