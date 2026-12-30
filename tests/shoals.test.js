'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model.js'),F=require('../shoals.js'),E=require('../coast.js'),N=require('../navigation.js'),L=require('../landing.js');
global.window={};require('../dive.js');require('./checkpoints.js');
const stage=i=>TideReview.make(i,P);
function water(g,zone='D'){
 const d=window.createDive({zone,coast:E.survey(g,zone),xp:g.xp,chest:zone!=='D'||g.chest,hasLamp:zone!=='D'||g.lamp,
  elite:g.elite,rescued:g.rescued,clean:g.clean,waste:g.waste,ultimate:g.heart,capacity:P.capacity(g)});
 d.state.cargo=[];return d
}
test('三片海域的图鉴与实景共用鱼群，回游、漂浮物和压力状态不会生成虚假目标',()=>{
 for(const zone of E.zones){
  const g=stage(10);
  for(let i=0;i<=E.sites[zone].length;i++){
   const held=zone==='D'?g.waste:g.coast[zone].fixed;
   if(i)held.push(i-1);
   const fish=F.stock(zone,E.survey(g,zone)),actual=water(g,zone).survey().fish;
   assert.deepEqual(actual.map(f=>f.id),fish.map(f=>f.id));
   assert.equal(actual.length,41+i+(i===E.sites[zone].length?6:0))
  }
 }
 const g=stage(4);g.lampsAt=3;
 assert.ok(E.pressure(g));
 const count=F.stock('D',E.survey(g,'D')).length;
 assert.ok(count<41);assert.equal(water(g).survey().fish.length,count)
});
test('潜点图、图鉴和追踪的经验门槛一致，选择的水层只追本层最近的个体',()=>{
 for(const z of E.zones)for(const xp of [0,9,10,29,30,42]){
  const g=stage(10);g.xp=xp;
  const d=water(g,z),s=d.state,survey=d.survey();
  const closest=F.unlockPath(survey.fish,s);assert.ok(closest.id<=s.rank);
  for(let i=0;i<4;i++){
   const a=F.inspect(survey.fish,i,s),menu=N.school(s,i,survey);
   assert.equal(a.n,menu.n);assert.equal(a.short,menu.short);assert.equal(a.xp,[2,3,6,10][i]);
   assert.equal(a.rows.reduce((n,r)=>n+r.n,0),a.n);
   assert.equal(menu.available,s.rank>=a.rank);
   for(const [index,row] of a.rows.entries())if(row.n){
    const choices=survey.fish.filter(f=>f.id===i&&Math.min(3,Math.floor(F.depth(f.y)/12))===index).sort((a,b)=>N.dist(s,a)-N.dist(s,b));
    assert.equal(row.ref,choices[0]);
    assert.equal(d.mark(i,row.ref),menu.available);
    if(menu.available)assert.equal(s.mark.ref,row.ref);
    d.unmark()
   }
  }
 }
});
test('图鉴不计已捞到的鱼，误传其他海域、其他鱼种和过期个体不会锁定',()=>{
 const g=stage(10),d=water(g,'C'),s=d.state,a=d.survey().fish;
 const gold=F.inspect(a,3,s);assert.equal(gold.n,12);
 const ref=gold.near;
 assert.equal(d.mark(3,{...ref}),false);assert.equal(d.mark(1,ref),false);
 ref.caught=true;assert.equal(d.mark(3,ref),false);
 assert.equal(F.inspect(a,3,s).n,11);
 assert.equal(F.inspect(a,5,s),null);assert.equal(F.unlockPath([],s),null);
 assert.equal(F.depth(-20),0);assert.equal(F.depth(1080),48);
 assert.deepEqual(F.stock('A',null),[])
});
test('水下手记及时显示经验、物证、救援和交付目标，未返港时不提前改库存',()=>{
 const g=stage(0),s=water(g).state;
 assert.match(L.goal(g,s)[1],/捕第一条鱼/);
 s.bag[1]=2;s.xp=6;s.trash=1;
 const next=L.readout(g,s);
 assert.equal(next.stock[1],2);assert.equal(next.caught[1],2);
 assert.equal(next.clean,1);assert.equal(next.xp,6);assert.match(L.goal(g,s)[1],/返港后.*老摊主/);
 assert.deepEqual(g,stage(0));
 const h=stage(5),old=water(h).state;old.boss=1;old.elite=1;
 assert.equal(L.readout(h,old).rescued,true);assert.equal(L.readout(h,old).elite,true);
 assert.match(L.goal(h,old)[1],/核对管线图/);assert.equal(h.rescued,false);
 const outer=stage(10);outer.chest=false;
 const b=water(outer,'B').state;assert.equal(b.chest,true);assert.equal(L.readout(outer,b).chest,false);
 b.cargo=['B1'];assert.match(L.goal(outer,b)[1],/返港交付/);
 const trial=stage(7),heart=water(trial).state;heart.pulses=1;
 assert.match(L.goal(trial,heart)[1],/长桌宴/);assert.equal(trial.trial,false)
});

test('升级路线按解锁先后逐尾核算，最少尾数和满篓最高经验与逐项枚举相同',()=>{
 const solve=(list,x,goal,n)=>{
  if(x>=goal||!n)return [0,x];
  let few=Infinity,most=x;
  for(let i=0;i<3;i++)if(list[i]&&x>=F.threshold[i]){
   list[i]--;const [k,v]=solve(list,x+F.xp[i],goal,n-1);list[i]++;
   if(v>=goal)few=Math.min(few,k+1);
   most=Math.max(most,v)
  }
  return [most>=goal?few:Infinity,most]
 };
 let cases=0;
 for(let c=0;c<64;c++){
  const counts=[c%4,(c>>2)%4,c>>4],fish=counts.flatMap((n,id)=>Array.from({length:n},(_,j)=>({id,x:id*38,y:j*29})));
  fish.push({id:3,x:80,y:80},{id:1,x:1,y:2,caught:true});
  const copy=structuredClone(fish);
  for(const id of [2,3])for(const xp of [0,1,4,6,8,9,10,11,14,18,23,24,26,27,28,29,30]){
   const target=F.threshold[id],[k,max]=solve(counts,xp,target,9);
   for(const room of [0,1,2,3,4,7,10]){
    const p=F.upgrade(fish,{xp,x:1,worldY:2},id,room);cases++;
    const [,got]=solve(counts,xp,target,room);
    assert.equal(p.ready,got>=target);assert.equal(p.needed,max>=target?k:null);
    if(p.ready)assert.equal(p.steps.length,k);else assert.equal(p.after,got);
    assert.equal(p.spare,room-p.steps.length);
    let v=xp;const seen=new Set();
    for(const step of p.steps){
     assert.ok(fish.includes(step.ref)&&!step.ref.caught&&!seen.has(step.ref));seen.add(step.ref);
     assert.equal(step.ref.id,step.id);assert.ok(F.threshold[step.id]<=v);v+=F.xp[step.id];
     assert.equal(step.after,v)
    }
    assert.equal(p.after,v);assert.equal(P.total(p.tally),seen.size);
    assert.equal(!!p.target,p.ready&&p.spare>0&&p.remaining>0)
   }
  }
  assert.deepEqual(fish,copy)
 }
 assert.equal(cases,15232)
});
test('装备升级先找近鱼，遇到没鱼、装满和未开放水层不追踪虚构目标',()=>{
 const s={xp:8,x:9,worldY:10},f=[{id:1,x:100,y:100},{id:0,x:20,y:10},{id:2,x:150,y:500}];
 const p=F.upgrade(f,s,2,2);
 assert.equal(p.next,f[1]);assert.equal(p.target,f[2]);assert.equal(p.after,10);
 assert.equal(F.upgrade(f,s,2,1).target,null);
 assert.equal(F.upgrade(f,s,2,0).next,null);
 assert.equal(F.upgrade(f.slice(2),s,3,10).next,null);
 assert.equal(F.upgrade([],s,3,2).needed,null);
 for(const id of [0,1,4,'2',null])assert.equal(F.upgrade(f,s,id,2),null);
 assert.equal(F.upgrade(f,s,2,-1),null)
});
