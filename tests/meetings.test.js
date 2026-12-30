'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),A=require('../agenda'),M=require('../meetings'),G=require('../guidebook');
const N=require('../neighbors'),F=require('../bonds'),S=require('../street'),R=require('../regulars');
const H=require('./revivalFixture'),E=require('./entry'),Q=require('../navigation');
const sample=code=>H.get('#play='+code);
const scene=(g,k)=>M.list(g,P).find(t=>t.kind==='scene'&&t.id===k);
function familyDay(){
 const g=sample('C04');
 a.ok(R.serve(g,P,4,5,0,3,'spicy'));g.soup='spicy';g.neighbors.soup=g.day;
 a.ok(P.build(g,'crew'));a.ok(P.crewSchedule(g,true));
 g.family='挪碗';g.ginger=true;g.neighbors.relay=g.day;P.sleep(g);
 return H.roundTrip(g)
}
test('90 个起点各看七天、三个时段，当前和今晚的会面与实际出场条件逐项一致',()=>{
 const starts=E.list(P);let cases=0;
 for(const {code} of starts){
  const g=sample(code);
  for(let i=0;i<7;i++){
   P.sleep(g);
   for(const time of ['day','dusk','night']){
    const t=structuredClone(g);if(time!=='day')P.evening(t,time);
    const old=structuredClone(t),all=M.list(t,P);cases++;
    if(t.sold<2){a.deepEqual(all,[]);continue}
    a.equal(all.length,new Set(all.map(o=>o.kind+'/'+o.id)).size);
    const keys=(kind,f=()=>true)=>all.filter(o=>o.kind===kind&&f(o)).map(o=>o.id).sort();
    const later=o=>o.stage==='later',water=o=>o.stage==='sea';
    const now=N.available(t),soon=structuredClone(t);P.evening(soon,'night');
    a.deepEqual(keys('scene',o=>!later(o)&&!water(o)),now.sort());
    a.deepEqual(keys('scene',later),N.available(soon).filter(k=>!now.includes(k)).sort());
    a.deepEqual(keys('scene',water),N.available(t,'sea').sort());
    a.deepEqual(keys('bond'),[...new Set([...F.available(t),...F.available(soon)])].sort());
    a.deepEqual(keys('bond',o=>!later(o)),F.available(t).sort());
    const story=S.offer(t);a.equal(keys('street').length,Number(!!story&&!story.done));
    a.equal(keys('roof').length,Number(!!P.roofOrder(t)?.ready));
    for(const q of all)for(const k of ['title','badge','icon','detail','who','verb'])a.ok(q[k]&&!q[k].includes('undefined'),code+' '+k);
    a.equal(M.headline(t,all).length,4);a.deepEqual(t,old)
   }
  }
 }
 a.equal(cases,starts.length*7*3)
});
test('同日先捎话见阿海，再等到夜市遇见老罗，聊天不会自动做熟客预约',()=>{
 const g=familyDay(),pre=structuredClone(g);
 const d=A.list(g,P),front=A.page(d,'meet'),tail=A.page(d,'meet',1);
 a.deepEqual(front.rows.map(o=>o.id),['3A','2A','2B','3B']);a.equal(front.pages,2);
 a.deepEqual(tail.rows.map(o=>o.id),['3C']);
 const plan=M.preview(g,P,scene(g,'3B'));
 a.deepEqual(plan.early,['2A','3A']);a.deepEqual(plan.fish,[2,1,0,0]);a.deepEqual(g,pre);
 a.ok(N.award(g,'3A',1));a.equal(M.wait(g,P,plan),null);a.equal(g.period,'day');
 a.ok(N.award(g,'2A',0));a.equal(P.total(g.stock),8);
 const now=M.preview(g,P,scene(g,'3B'));a.equal(now.early.length,0);
 a.ok(M.wait(g,P,now).delivery);a.equal(g.period,'night');a.equal(g.day,4);a.equal(P.total(g.stock),11);
 a.equal(M.wait(g,P,now),null);a.equal(P.total(g.stock),11);
 for(const k of ['3B','2B','3C'])a.ok(N.award(g,k,1));
 a.deepEqual(M.list(g,P),[]);a.equal(g.coins,144);a.equal(R.list(g).length,1);a.ok(R.list(g)[0].due);
 a.deepEqual(H.roundTrip(g),g)
});
test('不满足条件不预演约见，旧时辰的决定不能带到明天',()=>{
 const g=familyDay(),q=scene(g,'3C'),plan=M.preview(g,P,q);
 a.equal(M.preview(g,P,scene(g,'3A')),null);
 P.sleep(g);const later=structuredClone(g);a.equal(M.wait(g,P,plan),null);a.deepEqual(g,later);
 const other=familyDay(),old=M.preview(other,P,scene(other,'3B'));other.traced=true;
 a.equal(M.wait(other,P,old),null);a.equal(other.period,'day')
});
test('水下会面连到旧街已有潜点，不读取未救的刺豚或提前划掉第二场',()=>{
 const g=sample('C06'),pending=()=>M.list(g,P).filter(i=>i.stage==='sea');
 a.deepEqual(pending().map(o=>o.id),['4A','4B']);
 for(const q of pending())a.ok(Q.visits(g,{zone:'D'}).some(k=>k.key==='side'+q.id));
 a.ok(N.award(g,'4B',1,'sea'));P.evening(g);
 a.equal(pending().length,1);a.equal(pending()[0].badge,'明早下海');
 P.sleep(g);a.equal(pending()[0].badge,'旧街下潜');
 a.ok(N.award(g,'4A',0,'sea'));a.equal(pending().length,0);
 a.equal(N.award(g,'4A',1,'sea'),false);a.equal(H.roundTrip(g).neighbors.choices['4A'].pick,0)
});
test('查见面从今日清单开放，岸上与水下原有 K 键含义保留',()=>{
 for(const key of ['谁买的姜','今天见谁','海底闲聊','老罗回访','值班备忘'])a.equal(G.find(key)[0].id,'meet');
 a.equal(G.find('K',0,'port','harbor')[0].id,'short');
 a.equal(G.find('K',0,'dive','dive')[0].id,'giant')
});

test('长凳只在亲自等候后变更时辰，旧预览、夜市重开不再发一趟鱼',()=>{
 const g=sample('T02');P.sleep(g);
 a.ok(P.build(g,'crew'));P.crewSchedule(g,true);
 const snapshot=structuredClone(g),plan=M.bench(g,P);
 a.deepEqual(plan,{day:4,period:'day',phase:'wait',now:['2A','2C'],tonight:['2B','3C'],fish:[2,1,0,0]});
 a.deepEqual(g,snapshot);
 a.ok(N.award(g,'2C',0));a.equal(M.waitBench(g,P,plan),null);
 a.equal(g.period,'day');a.deepEqual(g.stock,[4,2,0,0]);
 const next=M.bench(g,P);a.deepEqual(next.now,['2A']);
 a.ok(M.waitBench(g,P,next).delivery);a.equal(g.day,4);a.equal(g.period,'night');a.deepEqual(g.stock,[6,3,0,0]);
 a.equal(M.waitBench(g,P,next),null);a.equal(M.waitBench(g,P,M.bench(g,P)),null);
 a.deepEqual(M.bench(g,P).now,['3C','2B']);a.equal(g.crewCount,3);a.deepEqual(H.roundTrip(g),g);
 a.ok(N.award(g,'2B',1));a.deepEqual(M.bench(g,P).now,['3C']);
 a.ok(N.award(g,'3C',0));a.equal(g.coins,32);a.deepEqual(M.bench(g,P).now,[]);
 a.equal(N.award(g,'3C',0),false);a.equal(g.coins,32);a.deepEqual(H.roundTrip(g),g)
});
test('饭盒页按白天与晚市保留最后一次见面，过夜或离港后原选择不能再用',()=>{
 const g=familyDay(),info=M.bench(g,P);
 a.equal(info.phase,'lunch');a.deepEqual(info.now,['3A','2A']);
 a.deepEqual(M.bench(g,P,false).now,['3A']);a.equal(M.waitBench(g,P,info),null);
 a.ok(N.award(g,'3A',0));a.deepEqual(M.bench(g,P).now,['2A']);
 P.evening(g);a.deepEqual(M.bench(g,P).now,['3C']);
 a.deepEqual(M.bench(g,P,false).now,[]);
 g.gift='skipped';a.equal(M.bench(g,P),null);a.equal(N.award(g,'3C',1),false);
 const h=sample('C04');P.sleep(h);const old=M.bench(h,P);P.sleep(h);a.equal(M.waitBench(h,P,old),null);
 h.family='圆场';a.equal(M.waitBench(h,P,old),null);a.equal(h.period,'day')
});
test('关闭临行提醒不改变船工时辰或派船规则，未开张及散席后不弹长凳约见',()=>{
 const h=sample('T02');P.sleep(h);
 const q=M.bench(h,P,false);
 a.deepEqual(q.now,[]);a.deepEqual(q.tonight,[]);a.equal(q.fish,null);
 a.deepEqual(M.waitBench(h,P,q,false),{delivery:false});
 a.equal(h.period,'night');a.equal(h.day,4);a.deepEqual(M.bench(h,P,false).now,[]);
 for(const {code} of E.list(P)){
  const g=sample(code),snapshot=structuredClone(g);
  const plan=M.bench(g,P);
  if(!g.served||g.gift||g.heart)a.equal(plan,null);
  else for(const id of plan.now)a.ok(N.offer(g,id),code+' '+id);
  a.deepEqual(g,snapshot)
 }
});
