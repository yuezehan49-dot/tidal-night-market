'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../model.js');
const {createTideBattle}=require('../boss.js');
global.window={};require('../dive.js');require('../story.js');require('./checkpoints.js');
const dive=window.createDive;
const stage=n=>TideReview.make(n,P);
const sample=(g)=>P.readProgress(JSON.parse(JSON.stringify(g)));

test('第一网有鱼，氧气耗尽后只结算一次，返港保留鱼和经验',()=>{
 let exits=[];const d=dive({onExit:r=>exits.push(r)});
 assert.equal(d.state.weapon,1);d.cast();d.update(90);d.update(30);
 assert.deepEqual(exits,['oxygen']);assert.equal(d.state.oxygen,0);
 const g=P.newGame();P.settle(g,d.state);
 assert.ok(P.total(g.stock)>0&&g.xp>0);assert.equal(P.objective(g)[0],'chef');
 assert.equal(P.sell(g,0,true),12);assert.equal(g.sold,1)
});
test('装满鱼篓立即安全返航，备用气瓶延长至 112 秒',()=>{
 let ends=[];let d=dive({capacity:1,onExit:k=>ends.push(k)});d.cast();d.update(2);
 assert.equal(P.total(d.state.bag),1);assert.deepEqual(ends,['full']);
 d=dive({level:1,onExit:k=>ends.push(k)});d.update(91);assert.ok(d.state.oxygen>0);d.update(21);
 assert.deepEqual(ends,['full','oxygen'])
});
test('首次供货只卖一条，第二次学菜，钱不够不能修楼',()=>{
 let g=P.newGame();g.stock=[5,0,0,0];
 assert.equal(P.build(g,'shop'),false);P.sell(g,0,true);assert.equal(g.stock[0],4);
 assert.equal(P.recipes(g)[0],false);P.sell(g,0);assert.equal(P.recipes(g)[0],true);
 assert.equal(P.build(g,'home'),false);assert.equal(P.sell(g,1),0);P.sell(g,0,true);
 assert.equal(g.coins,60);assert.equal(P.build(g,'shop'),true);assert.equal(P.build(g,'shop'),false);
 assert.equal(P.objective(g)[0],'dive')
});
test('同一笔积蓄可先开摊，也可以先安家再靠供货补灶',()=>{
 for(const first of ['shop','home']){
  const g=stage(1);assert.ok(P.build(g,first));assert.equal(g.firstBuild,first);
  const next=first==='shop'?'home':'shop';assert.equal(P.build(g,next),false);
  P.sell(g,0,true);assert.ok(P.build(g,next));assert.equal(g.shop&&g.home,true);assert.equal(g.firstBuild,first);
  assert.equal(P.objective(g)[0],'shop')
 }
});
test('六道料理按食材和口味结算，缺料、低等级配方和多扣食材均受保护',()=>{
 const g=stage(2);
 for(let i=0;i<6;i++){
  const f=P.fishFor(g,i),n=P.total(g.stock),coins=g.coins;
  if(i>0&&i<4)assert.equal(P.serve(g,i,0,3,'light','light'),null);
  assert.equal(P.serve(g,i,f,4,'light','light'),null);
  const out=P.serve(g,i,f,3,'spicy','spicy');
  assert.equal(out.earned,P.mealPrice[i]+20);assert.equal(g.coins,coins+out.earned);
  assert.equal(P.total(g.stock),n-1);assert.equal(g.best[i],3)
 }
 const h=stage(1);P.build(h,'shop');assert.equal(P.serve(h,1,1,3,'light','light'),null);
 assert.equal(P.serve(h,0,0,1,'spicy','light').earned,29);
 h.stock[0]=0;assert.equal(P.serve(h,0,0,1,'spicy','light'),null);
});
test('雇工只在派出后收一次鱼，送饭不收钱，次晨返还网扣，怪味汤回访一次',()=>{
 const g=stage(3);g.family='挪碗';g.soup='spicy';assert.ok(P.build(g,'crew'));
 const coins=g.coins;assert.equal(P.serve(g,4,0,2,'light','light',true).earned,0);
 g.gift='sent';assert.equal(g.coins,coins);const count=P.total(g.stock);
 assert.equal(P.sleep(g).length,3);assert.equal(P.total(g.stock),count+3);assert.ok(g.buckle&&g.reunion&&g.soupVisit);
 assert.equal(P.sleep(g).length,0);assert.equal(P.total(g.stock),count+3)
});
test('见海王、鱼灯、睡醒、收信、网扣、巨鱼、外海的先后提示正确',()=>{
 let g=stage(4);
 const goal=s=>assert.ok(P.objective(g)[1].includes(s),P.objective(g)[1]);
 goal('海王');g.king=true;goal('捞起');g.lamp=true;goal('挂在');g.lit=g.day;goal('休息');
 P.sleep(g);goal('取信');g.letter=true;goal('旧街');g.buckle=true;goal('解救');g.rescued=true;goal('核对');
 g.traced=true;goal('锈潮号');assert.equal(P.chapter(g),4);
 g.heart=true;goal('试用');assert.equal(P.chapter(g),4);g.trial=true;assert.equal(P.chapter(g),5);goal('长桌宴')
});
test('渔具等级、切换顺序、蓝金潮波回收和续玩武器',()=>{
 assert.deepEqual([0,9,10,29,30,80].map(P.rank),[1,1,2,2,3,3]);
 const d=dive({xp:35,ultimate:true,rescued:true,capacity:16});
 assert.equal(d.state.weapon,4);assert.deepEqual([1,2,3,4].map(()=>d.switchWeapon()),[1,2,3,4]);
 d.cast();assert.equal(d.state.pulses,1);assert.ok(d.state.trash>=3);assert.ok(P.total(d.state.bag)>=2);
 let g=stage(7);P.settle(g,d.state);assert.equal(g.trial,true);
 const q=dive({xp:g.xp,waste:g.waste,ultimate:true,rescued:true});assert.equal(q.state.weapon,4);
});
test('海底宝箱可打开，旧鱼灯能打捞，净海物件跨潜次每件只记一次',()=>{
 const d=dive({xp:32});const s=d.state;
 d.update(2.65,{dy:1});assert.equal(s.chestNear,true);d.cast();assert.ok(s.chest);
 d.update(2.5,{dy:1});assert.equal(s.lampNear,true);d.cast();assert.equal(s.found,true);assert.ok(s.trash);
 const g=P.newGame();P.settle(g,s);assert.equal(P.recipes(g)[2],true);
 const again=dive({xp:g.xp,chest:g.chest,waste:g.waste,hasLamp:g.lamp});again.update(2.65,{dy:1});
 again.cast();assert.equal(again.state.chestNear,false);again.update(2.5,{dy:1});again.cast();assert.equal(again.state.lampNear,false);
 assert.equal(new Set(again.state.waste).size,again.state.waste.length)
});
test('救援解锁不把刺豚和巨鱼变成渔获，先救鱼后收信仍保留管口',()=>{
 const d=dive({xp:35});const s=d.state;
 d.update(5.35,{dx:.363,dy:1});assert.ok(s.rescue.includes('刺豚'));
 // 尖刺收拢后挑尾链，声波炮不能代替鱼叉。
 for(let i=0;i<150&&!s.guard?.opened;i++)d.update(.025);
 assert.equal(s.guard.opened,true);assert.equal(d.cast(),false);
 d.switchWeapon();assert.equal(d.switchWeapon(),2);
 for(let k=0;k<3;k++){assert.equal(d.cast(),true);d.update(.43)}
 assert.equal(d.switchWeapon(),3);
 assert.equal(s.elite,1);d.update(1.83,{dx:-.881,dy:1});
 for(let i=0;i<400&&!s.boss;i++){if(s.rescue)d.cast();d.update(.05)}
 assert.equal(s.beacons.find(m=>m.big).round,3);
 assert.equal(s.boss,1);assert.equal(P.total(s.bag),0);
 const g=stage(4);P.settle(g,s);assert.equal(g.rescued,true);assert.equal(g.letter,false);
 const again=dive({xp:g.xp,elite:g.elite,rescued:g.rescued});again.update(6.5,{dy:1});assert.equal(again.state.rescue,'')
});
test('未解锁声波炮不能误把巨鱼击杀或收进鱼篓',()=>{
 const d=dive({xp:0});d.update(6.4,{dy:1});
 assert.equal(d.state.weapon,1);assert.equal(d.state.rescue,'');d.cast();assert.equal(d.state.boss,0)
});
test('三个阶段都可独自通过，结算只回调一次，护板关闭时攻击无效',()=>{
 for(const stage of [0,1,2]){
  const won=[],lost=[];
  const b=createTideBattle({stage,onClear:n=>won.push(n),onFail:n=>lost.push(n)}),s=b.state;
  if(stage===2){assert.equal(b.fire(),false);assert.equal(s.remaining,18)}
  for(let i=0;i<60*60&&s.status!=='done';i++){
   let a=s.targets.find(x=>x.hp),dx=a&&Math.abs(a.x-s.x)>25?Math.sign(a.x-s.x):0;
   if(s.trapped)dx=1;
   if(stage===2){
    const x=s.open?320:s.jets.find(j=>j.w===62)?.x??320;
    const safe=s.open?320:x+(x<=320?95:-95);
    dx=Math.abs(safe-s.x)>16?Math.sign(safe-s.x):0
   }
   b.fire();b.update(1/60,{dx,dy:s.y>218?-1:0})
  }
  b.update(21);assert.deepEqual(won,[stage]);assert.equal(s.remaining,0);assert.deepEqual(lost,[])
 }
});
test('失利重试当前阶段，血量补满，不误判胜利',()=>{
 const counters=[];const b=createTideBattle({stage:1,onFail:n=>counters.push(n),onClear:()=>assert.fail('意外通关')});
 b.update(50);b.update(10);assert.deepEqual(counters,[1]);
 const next=createTideBattle({stage:counters[0]});assert.equal(next.state.hp,next.state.maxHp);assert.equal(next.state.stage,1)
});
test('所有归宿共享终战与长桌宴，不按好感、房屋、雇人、净海或送饭分配',()=>{
 for(const n of [0,3,4,5,6,7,8])for(const r of ['A','B','C'])assert.equal(P.finish(stage(n),r),false);
 let paths=0;
 for(const family of ['skip','直说','圆场','挪碗'])for(const soup of ['','light','spicy'])for(const home of [true,false])for(const crew of [true,false])for(const clean of [0,25])for(const gift of ['sent','skipped']){
  if(gift==='sent'&&family==='skip')continue;
  const g=Object.assign(stage(9),{family,soup,home,crew,clean,gift,coins:0});
  for(const r of ['A','B','C']){
   const fork=sample(g);assert.equal(P.finish(fork,r),true);assert.equal(fork.route,r);
   assert.equal(P.chapter(fork),6);assert.equal(P.objective(fork)[0],'shop');
   assert.ok(fork.heart);assert.equal(P.finish(fork,r),true);assert.deepEqual(fork.endings,[r]);paths++;
  }
 }
 assert.equal(paths,504);
});
test('散席重选不复制收益，三条路线的问价对白互斥',()=>{
 const g=stage(9),w=window.TideStory;
 for(const r of ['C','B','A','C'])P.finish(g,r);
 assert.equal(P.finish(g,'unknown'),false);assert.deepEqual(g.endings,['C','B','A']);
 assert.equal(g.coins,140);assert.equal(g.route,'C');assert.equal(g.heart,true);
 assert.ok(w.A.some(l=>l[1]==='老板，就一条鱼，你收吗？'));
 for(const k of ['B','B-落幕','C','C-落幕'])assert.doesNotMatch(JSON.stringify(w[k]),/一条鱼，你收吗|再摆一副碗筷/);
 const f1=P.feastDetails(g),f2=P.feastDetails({...g,family:'挪碗',crew:true,soup:'spicy'});assert.ok(f1.every((line,k)=>line!==f2[k]));
});
test('全部分章入口使用独立进度，正常存档往返一致，损坏档不通过校验',()=>{
 for(let i=0;i<TideReview.list.length;i++){
  const g=stage(i);assert.deepEqual(sample(g),g);g.stock[0]=123;assert.notEqual(stage(i).stock[0],123)
 }
 const g=stage(6);g.x=38.89159;assert.equal(sample(g).x,g.x);
 for(const delta of [{version:88},{day:0},{family:'???'},{bossStage:3},{stock:['1',0,0,0]},{x:9999},{best:[0,0,9,0,0,0]},{journal:['<div>']},{endings:['D']},{route:'A'},{waste:[111]}])
  assert.throws(()=>sample({...g,...delta}),TypeError)
});

test('留一尾备菜先预览再收款，多种库存均不会多扣或重复结算',()=>{
 for(const stock of [[4,2,0,0],[0,0,1,2],[0,0,0,2],[1,0,0,0],[0,0,0,0]]){
  const g=stage(1);g.stock=[...stock];const before=sample(g);
  const preview=P.splitSale(g);assert.deepEqual(g,before);const sale=P.splitSale(g,true);
  assert.deepEqual(sale,preview);
  if(P.total(stock)<2){assert.equal(sale,null);assert.deepEqual(g,before);continue}
  assert.equal(P.total(g.stock),1);assert.equal(g.stock[stock.findIndex(n=>n>0)],1);
  assert.equal(g.sold-before.sold,P.total(stock)-1);
  assert.equal(g.coins-before.coins,stock.reduce((v,q,i)=>v+q*P.price[i],0)-P.price[sale.id]);
  assert.equal(P.splitSale(g,true),null)
 }
});
test('读档保留终战第三阶段，过夜不重复结算委托，错过捎话可在通关后补学',()=>{
 const g=stage(6);g.bossStage=2;assert.equal(sample(g).bossStage,2);
 const h=stage(9);assert.ok(P.finish(h,'B'));assert.equal(P.recipes(h)[4],false);
 h.ginger=true;assert.equal(P.recipes(sample(h))[4],true);
 const old=sample(h);delete old.ginger;delete old.chapterShown;delete old.bossStage;
 assert.equal(P.readProgress(old).route,'B');
});

test('首趟小铁桶四尾只够修一层，第二次供货后鱼篓扩到八尾；满级加宽和安家叠加',()=>{
 for(let bream=0;bream<=4;bream++){
  const g=P.newGame();assert.equal(P.capacity(g),4);g.stock=[4-bream,bream,0,0];
  P.sell(g,bream===4?1:0);assert.equal(g.sold,1);assert.equal(P.capacity(g),4);
  for(let i=0;i<4;i++)P.sell(g,i,true);
  assert.equal(P.capacity(g),8);assert.ok(g.coins>=48&&g.coins<84);
  for(const [a,b] of [['home','shop'],['shop','home']]){
   const copy=sample(g);assert.ok(P.build(copy,a));assert.equal(P.build(copy,b),false);
   copy.stock[0]=4;P.sell(copy,0,true);assert.ok(P.build(copy,b));assert.equal(P.capacity(copy),11);
   copy.stock[0]=4;P.sell(copy,0,true);assert.ok(P.build(copy,'bag'));assert.equal(P.capacity(copy),16)
  }
 }
});
test('有 36 枚且无鱼时可以优先修屋顶，下潜补货和主线不互相阻挡',()=>{
 const g=P.newGame();g.stock[0]=3;P.sell(g,0);P.sell(g,0,true);assert.equal(P.objective(g)[0],'house');
 assert.ok(P.build(g,'home'));assert.equal(P.objective(g)[0],'dive');
});


test('已有二楼修缮费时不因手上仍有鱼隐藏安家选择',()=>{
 for(let coins=P.cost.home;coins<P.cost.shop;coins++){
  const g=P.newGame();g.coins=coins;g.sold=3;g.stock[0]=1;g.caught[0]=4;
  const [spot,task,hint]=P.objective(g);
  assert.equal(spot,'house');assert.match(task,/安家/);assert.match(task,new RegExp((48-coins)+' 枚修灶'));assert.match(hint,/卖鱼/);
  const a=structuredClone(g);assert.ok(P.build(a,'home'));assert.equal(a.firstBuild,'home');assert.equal(a.stock[0],1);
  const b=structuredClone(g);P.sell(b,0);assert.ok(P.build(b,'shop'));assert.equal(b.firstBuild,'shop')
 }
});
