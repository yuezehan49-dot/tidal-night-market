'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model.js'),L=require('../lens.js'),A=require('../archives.js'),E=require('../coast.js');
const T=require('../landing.js'),N=require('../navigation.js');
global.window={};require('../dive.js');require('../story.js');require('./checkpoints.js');
const stage=(n=4)=>P.readProgress(TideReview.make(n,P));
function take(g,zone='D'){
 const other=zone!=='D';
 const d=window.createDive({zone,coast:E.survey(g,zone),xp:g.xp,capacity:P.capacity(g),
  chest:other||g.chest,hasLamp:other||g.lamp,elite:other||g.elite,rescued:other||g.rescued,clean:g.clean,waste:g.waste,ultimate:g.heart});
 const s=d.state;s.cargo=[];
 const shot=()=>L.scene(g,s,d.survey(),d.elapsed,N.people(g,s),N.visits(g,s));
 return {s,d,shot}
}
const dbFor=base=>{
 const table=new Map(),db=A.create({key:'test',backend:()=>({setItem:(k,v)=>table.set(k,v),getItem:k=>table.get(k)??null,removeItem:k=>table.delete(k)}),parse:P.readProgress});
 assert.equal(db.auto(base),true);return db
};
test('旧版存档默认空相册。取景和切换焦点不会收网、换武器、消耗氧气或推进剧情',()=>{
 const g=stage(),old=structuredClone(g);delete old.photos;assert.deepEqual(P.readProgress(old),g);
 const {d,s,shot}=take(g);
 const start=structuredClone(s),saved=structuredClone(g),p=shot();
 const king=L.tap(p,169/640,278/360),q=L.find(king);
 assert.equal(q.subject.id,4);assert.equal(q.subject.depth,10);assert.equal(q.stars,3);
 assert.equal(L.frame(king).mag,3);assert.equal(L.find(p).names.includes('海王'),true);
 assert.deepEqual(s,start);assert.deepEqual(g,saved);assert.equal(d.elapsed,0);
 assert.equal(L.keep(g,s,king),true);assert.equal(L.keep(g,s,king),false);
 assert.deepEqual({...g,photos:[]},saved);assert.equal(g.photos.length,1);
 delete s.photoSlots;delete s.photoChanges;assert.deepEqual(s,start);assert.deepEqual(P.readProgress(g),g)
});
test('9 格填满后必须指定替换位置，重复换同一格按最终保留张数结算，变化仍触发暂存',()=>{
 const g=stage(),base=structuredClone(g),{s,shot}=take(g),p=shot();
 const photo=t=>({...p,t});
 for(let i=0;i<L.limit;i++)assert.equal(L.keep(g,s,photo(i)),true);
 const first=structuredClone(g.photos);
 assert.equal(L.keep(g,s,photo(10)),false);assert.equal(L.keep(g,s,photo(10),-1),false);
 assert.deepEqual(g.photos,first);
 const old=T.stamp(g,s);
 assert.equal(L.keep(g,s,photo(10),6),true);assert.notEqual(old,T.stamp(g,s));
 assert.equal(L.keep(g,s,photo(11),6),true);
 assert.equal(L.delta(base,g),L.limit);assert.equal(L.delta({photos:first},g),1);
 assert.equal(g.photos[6].t,11);assert.equal(g.photos[7].t,7);
 const next=T.prepare(g,s,true,window.TideStory);
 assert(next.rewards.includes('海底相册 · 本趟留存 9 张'));assert.equal(next.next.photos.length,9);
 assert(JSON.stringify(g.photos).length<22000)
});
test('空水域不可保存。已捕获、离开镜头的鱼、离场刺豚不入镜，锁定时不穿过水线和图边',()=>{
 const g=stage(),s={zone:'D',camera:0,trash:0,beacons:[{x:4,y:4,hp:0,timer:4}]};
 const p=L.scene(g,s,{fish:[{x:320,y:130,caught:true},{x:400,y:382},{x:-1,y:100}]},1);
 assert.equal(p.life.length,0);assert.equal(L.keep(g,s,p),false);
 for(let z=-1;z<6;z++)for(const x of [-300,0,100,320,640,900])for(const y of [-50,20,180,360,480]){
  const q=L.frame(L.aim(p,x,y,z));
  assert(q.x>=0&&q.y>=0&&q.x+q.w<=640&&q.y+q.h<=360)
 }
});
test('三处海域全深度拍摄。海王、海龟、刺豚和巨鱼使用实地坐标，裁切后中心生物与星级不变',()=>{
 for(const zone of ['D','B','C']){
  const g=stage(10),{s,shot}=take(g,zone),seen=new Set();
  for(let cam=0;cam<=760;cam+=40){
   s.camera=cam;
   const p=shot();
   for(let i=0;i<p.life.length;i++){
    const id=p.life[i][0];seen.add(id);
    const q=L.lock(p,i),f=L.find(q);
    if(!f.subject)continue;
    const [saved]=L.read([q],g),re=L.find(saved);
    assert.equal(f.stars,re.stars);assert.deepEqual(f.subject,re.subject);
    assert.deepEqual(L.read([saved],g),[saved]);
   }
  }
  for(let i=0;i<4;i++)assert(seen.has(i));
  if(zone==='D'){for(const id of [4,5,6,7])assert(seen.has(id))}
  else assert.equal(seen.size,4)
 }
});
test('只拍照片也会触发回港副本。保留后不能再收一次，放弃后仍是出海前相册',()=>{
 for(const zone of ['D','B','C']){
  const g=stage(10),base=structuredClone(g),db=dbFor(base),{s,shot}=take(g,zone);
  assert.equal(!!T.gains(base,g,s),false);
  assert.equal(L.keep(g,s,shot()),true);assert(T.gains(base,g,s));
  const {next}=T.prepare(g,s,false,window.TideStory);
  const stats=T.describe(base,next);assert(stats.items.includes('海底相册 · 1 张'));
  assert.equal(stats.fish+stats.trash+stats.xp,0);
  assert.equal(db.reserve(base,next,zone),true);
  assert.deepEqual(db.pending(base).next.photos,g.photos);
  db.forget(base);assert.equal(db.pending(base),null);assert.deepEqual(db.load().value.photos,[]);
  assert.equal(db.reserve(base,next,zone),true);
  assert.equal(db.auto(next),true);assert.equal(db.pending(next),null);assert.deepEqual(db.load().value.photos,g.photos)
 }
});
test('返航不能减少照片、篡改原片，不能加入过去拍摄或其他海域的底片',()=>{
 const g=stage(10),{s,shot}=take(g,'B');L.keep(g,s,shot());
 const base=structuredClone(g);L.keep(g,s,{...shot(),t:12});
 assert(L.matches(base,g,'B'));assert(!L.matches(base,g,'D'));assert(!L.matches(g,base,'B'));
 g.photos[1].day--;assert(!L.matches(base,g,'B'));
 g.photos[1].day++;g.photos[0].day--;assert(!L.matches(base,g,'B'))
});
test('非法相册数据在存档入口拦截，注入的文字和外部资源字段不会带入游戏',()=>{
 const g=stage(),p=take(g).shot();
 for(const change of [{day:0},{day:10000},{t:NaN},{z:6},{cam:-8},{life:null},{life:[]},{life:[[3,320,180,1,1,'1']]},
   {life:[[3,320,180,1,900,0]]},{life:Array(80).fill(p.life[0])},{zone:'C'},{zone:'__proto__'},{x:220,z:0},{clarity:3}]){
  assert.throws(()=>P.readProgress({...g,photos:[{...p,...change}]}))
 }
 assert.throws(()=>P.readProgress({...g,photos:Array(10).fill(p)}));
 const ready=P.readProgress({...g,photos:[{...p,caption:'<div>',url:'example'}]});
 assert.deepEqual(ready.photos,[p])
});

test('拍摄手记区分同框、主角与最佳星级。同种鱼出现多次只算一张，不读取裁切外的鱼',()=>{
 const g=stage(),p=take(g).shot(),life=[[0,320,180,1,0,0],[0,338,177,1,0,0],[1,353,187,1,0,0],[2,571,180,1,0,0]];
 const wide={...p,life},a=L.lock(wide,0),b=L.lock(wide,2);
 const all=[wide,a,b,{...b,zone:'C'}],copy=structuredClone(all),info=L.catalog(all);
 assert.equal(info.total,3);assert.equal(info.leads,2);assert.equal(info.triple,2);
 assert.deepEqual(info.areas,{D:3,B:0,C:1});assert.equal(info.zones,2);
 assert.deepEqual(info.species[0].lead,[0,1]);assert.deepEqual(info.species[0].slots,[0,1,2,3]);
 assert.equal(info.species[0].best,1);assert.equal(info.species[1].best,2);
 assert.deepEqual(info.species[2].slots,[0]);assert.equal(info.species[2].stars,0);
 assert.equal(info.species[2].best,0);assert.equal(info.species[5].best,-1);
 assert.deepEqual(all,copy);assert.equal(L.catalog([]).total,0)
});
test('取景只点名当前画面的真实个体。同种可轮换，重叠、角落无法成为主角的鱼不会抢占',()=>{
 const g=stage(),p=take(g).shot(),life=[[0,218,117,1,0,0],[0,191,130,-1,50,0],[1,218,117,1,10,0],[7,355,240,1,10,0]];
 const start={...p,life},copy=structuredClone(start),rows=L.targets(start);
 const first=L.choose(rows,0),next=L.choose(rows,0,first.i);
 assert.notEqual(first.i,next.i);assert.equal(L.choose(rows,0,next.i),first);
 assert.equal(rows[1].count,1);assert.equal(L.choose(rows,1),null);
 assert.equal(L.choose(rows,4),null);assert.equal(L.choose(rows,100),null);
 assert.equal(L.choose(rows,7).q.z,2);
 for(const row of rows)for(const f of row.frames){
  const q=L.find(f.q);
  assert.equal(q.subject.a,life[f.i]);assert.equal(q.subject.id,row.id);
  assert.equal(q.stars,f.stars);assert.equal(f.q.life,life)
 }
 const edge=L.targets({...p,life:[[0,0,0,1,0,0],[1,77,45,1,0,0]]});
 assert.equal(edge[0].frames.length,0);assert.equal(edge[0].count,1);
 assert.deepEqual(start,copy)
});
test('换片前可预览消失的唯一海域、同框、主角与三星，保留原照不会覆盖任何数据',()=>{
 const g=stage(),p=take(g).shot();
 const old={...p,zone:'C',life:[[0,320,180,1,0,0],[1,344,170,1,0,0]],z:3};
 const wide={...old,z:0,zone:'D'},different={...wide,life:[[2,333,200,1,0,0]]};
 const input=[old],copy=structuredClone(input);
 const change=(q,x=input)=>L.leaving(x,0,q);
 assert.deepEqual(change(different),{lost:['银鳞鱼','晚霞鲷'],lead:[],triple:[],area:'C'});
 assert.deepEqual(change(wide),{lost:[],lead:[],triple:['银鳞鱼'],area:'C'});
 assert.deepEqual(change(L.lock(old,1)),{lost:[],lead:['银鳞鱼'],triple:[],area:''});
 assert.deepEqual(change(different,[old,{...old,t:1}]),{lost:[],lead:[],triple:[],area:''});
 assert.deepEqual(input,copy)
});
test('贴边半像素入镜时零坐标和 JSON 返港记录一致，画幅以外的鱼仍会排除',()=>{
 const g=stage(),{s}=take(g);s.camera=228;s.beacons=[];
 const fish=[[320,408],[113,227.68],[-.1,260],[-.5,227.5],[-.51,228],[318,227.49]].map(([x,y])=>({id:0,x,y,phase:0,dir:1}));
 const shot=L.scene(g,s,{fish},10.83);
 assert.deepEqual(shot.life.map(a=>a.slice(1,3)),[[320,180],[113,0],[0,32],[0,0]]);
 const old=structuredClone(shot);old.life[1][2]=-0;old.life[2][1]=-0;old.z=-0;
 assert.deepEqual(L.read([old],g),[shot]);
 assert.equal(L.keep(g,s,shot),true);
 const next=T.prepare(g,s,false,window.TideStory).next;
 assert.deepEqual(next.photos,g.photos);
 assert.deepEqual(JSON.parse(JSON.stringify(next.photos)),g.photos)
});
