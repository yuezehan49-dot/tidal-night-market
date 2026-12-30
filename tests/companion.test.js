'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../companion'),P=require('../model'),N=require('../navigation'),L=require('../lens');
const E=require('../coast'),T=require('../landing'),runs=require('./runs');
global.window={};require('../dive');require('./checkpoints');require('../story');
function trip(g=runs.after.load(8,P),zone='D',fps=60,steady=false){
 const other=zone!=='D';
 const d=window.createDive({zone,coast:E.survey(g,zone),xp:g.xp,level:g.tank?1:0,capacity:P.capacity(g),hasLamp:other||g.lamp,elite:other||g.elite,
  chest:other||g.chest,rescued:other||g.rescued,ultimate:g.heart,companion:!!g.route,clean:g.clean,waste:g.waste,allowCastNet:true,steady});
 const s=d.state;s.cargo=[];
 const dt=1/fps;
 const step=(input={stop:true})=>{
  const m=s.partner?.body,x=m?.x,y=m?.y,rest=s.partner?.mode==='rest';
  d.update(dt,input);
  if(!m)return;
  assert.ok(m.x>=48&&m.x<=592&&m.y>=93&&m.y<=1027);
  if(!rest&&s.partner.mode!=='rest')assert.ok(Math.hypot(m.x-x,m.y-y)<214*dt+.00001);
  assert.equal(m.phase,'free');assert.equal(m.hp,0);
  assert.ok(s.partner.wake.length<=10)
 };
 const coast=(t=1)=>{for(let i=0;i<fps*t;i++)step()};
 const to=key=>{
  for(let i=0;i<fps*14;i++){
   const dest=key==='mark'?N.tracking(s,P):N.points(g,s).find(p=>p.key===key);
   if(!dest&&key==='mark')return;
   assert.ok(dest,key);
   const input=N.steering(s,dest);
   if(!input)return;
   step(input)
  }
  assert.fail(key+' 未能抵达')
 };
 const photo=()=>L.scene(g,s,d.survey(),d.elapsed,N.people(g,s),N.visits(g,s),steady);
 return {g,d,s,step,coast,to,photo}
}
test('巨鱼只在通关后接受同行。未解救仍是原来的战斗，外海不会出现它',()=>{
 for(const i of [4,6,7,9]){
  const {d,s,g}=trip(P.readProgress(TideReview.make(i,P)));
  assert.equal(s.partner,null);assert.equal(d.invite(),'');
  assert.equal(N.points(g,s).some(x=>x.key==='buddy'),false);
  const m=s.beacons.find(b=>b.big);
  assert.equal(m.hp>0,!g.rescued);
  assert.equal(N.points(g,s).some(x=>x.key==='giant'),!g.rescued)
 }
 for(const region of ['B','C']){
  const {s,d}=trip(undefined,region);
  assert.equal(s.partner,null);assert.equal(d.invite(),'');
  assert.equal(s.beacons.some(b=>b.big),false)
 }
 for(const route of ['A','B','C']){
  const g=runs.after.load(8,P);g.route=route;
  const {s,d,to}=trip(P.readProgress(g));
  assert.equal(D.locate(s).depth,42);assert.equal(d.invite(),'');
  to('buddy');assert.equal(d.invite(),'along')
 }
});
test('旧街 12、30、60、144 帧从海底游到海龟邮差，跟随、三人合影和独自游回都使用同一尾鱼',()=>{
 for(const fps of [12,30,60,144])for(const steady of [true,false]){
  const {d,s,g,to,coast,photo}=trip(undefined,'D',fps,steady),p=s.partner,m=p.body,base=structuredClone(g);
  assert.equal(m,s.beacons.find(b=>b.big));
  to('buddy');const mark=T.stamp(g,s);assert.equal(d.invite(),'along');
  assert.equal(T.stamp(g,s),mark);
  to('side4B');coast(1.3);
  assert.ok(N.dist(s,m)<135);assert.equal(s.xp,g.xp);
  const snap=photo(),objects=L.find(snap).visible;
  for(const id of [4,5,7])assert.equal(objects.filter(o=>o.id===id).length,1);
  assert.equal(objects.find(o=>o.id===7).a[1],Math.round(m.x));
  assert.equal(L.keep(g,s,snap),true);
  const result=T.prepare(g,s,false,window.TideStory);
  assert.deepEqual(result.next.photos.at(-1),g.photos.at(-1));
  assert.equal(result.next.photos.length,base.photos.length+1);
  assert.equal(result.next.xp,g.xp);assert.equal('partner' in result.next,false);
  assert.ok(!result.rewards.includes('解救巨鱼'));
  assert.equal(d.invite(),'back');
  if(D.within(s))assert.equal(D.locate(s).x,m.x);
  coast(1);assert.equal(D.locate(s).depth,42);coast(6);assert.equal(p.mode,'rest');assert.equal(p.focus,null);
  assert.equal(m.x,266);assert.ok(Math.abs(m.y-934)<=5);assert.equal(p.wake.length,0);
  assert.equal(d.invite(),'');assert.deepEqual({...g,photos:base.photos},base)
 }
});
test('巨鱼照亮实际杂物，指定的目标优先。只靠灯光不加钱或重复回收，清完后还能同行',()=>{
 for(const fps of [12,60,144]){
  const {d,s,g,to,step,coast}=trip(undefined,'D',fps);
  to('buddy');const a=d.survey().waste;
  assert.equal(a.length+s.trash,3);assert.equal(d.invite(),'along');
  const p=s.partner,first=p.focus;
  assert.ok(a.includes(first));
  const picked=a.find(o=>o!==first);
  assert.equal(d.mark(-1,picked),true);step();assert.equal(p.focus,picked);to('mark');coast(.2);
  assert.equal(picked.done,true);
  for(let i=0;i<3&&p.focus;i++){
   assert.ok(!p.focus.done);assert.equal(d.mark(-1,p.focus),true);to('mark');coast(.2)
  }
  assert.equal(s.trash,3);assert.equal(d.survey().waste.length,0);
  assert.equal(s.xp,g.xp);assert.equal(p.focus,null);assert.equal(P.total(s.bag),0);
  coast(2);assert.equal(s.trash,3);assert.equal(p.mode,'along');
  const {next}=T.prepare(g,s,false,window.TideStory);
  assert.equal(next.xp,g.xp);assert.equal(next.clean,g.clean+3);assert.equal(next.coins,g.coins);
  assert.equal(trip(next).s.partner.mode,'rest')
 }
});
test('抛网、蓄力和战斗期间不能误触告别，取消后可再次邀请，灯光保持同一目标',()=>{
 const {d,s,to,coast}=trip();
 to('buddy');assert.equal(d.invite(),'along');const p=s.partner;coast(.7);
 const ref=p.focus;assert.equal(d.beginNet([0,0,0,0]),true);assert.equal(d.invite(),'');
 assert.equal(d.abortNet(),true);
 for(const flag of ['guard','charging','winding']){
  const keep=s[flag];s[flag]=true;assert.equal(d.invite(),'');s[flag]=keep
 }
 assert.equal(p.focus,ref);assert.equal(p.mode,'along');assert.equal(d.invite(),'back');
 assert.equal(p.focus,null);assert.equal(d.invite(),'along');assert.equal(p.focus,ref)
});

test('刺豚重逢以短剧优先。不必表演也能返港，已过期或已演的场次可以招手合影',()=>{
 const early=P.readProgress(TideReview.make(5,P));early.elite=true;
 const a=trip(early);a.to('side4C');
 assert.equal(N.visits(early,a.s).find(o=>o.side==='4C').pose,undefined);
 assert.equal(N.greetPuffer(early,a.s,a.d.elapsed),false);
 for(const zone of ['B','C']){
  const b=trip(undefined,zone);
  assert.equal(N.greetPuffer(b.g,b.s,0),false);assert.equal(N.visits(b.g,b.s).length,0)
 }
 for(const pick of [null,0,1]){
  const g=runs.after.load(8,P);if(pick===null)delete g.neighbors.choices['4C'];else g.neighbors.choices['4C'].pick=pick;
  const {s,d,to,coast,photo}=trip(g);
  assert.equal(N.greetPuffer(g,s,d.elapsed),false);
  to('side4C');coast(.3);const stamp=T.stamp(g,s);
  assert.equal(N.visits(g,s).filter(o=>o.pose).length,1);
  const index=q=>q.life.findIndex(v=>v[0]===6);
  const prior=photo();assert.equal(prior.life[index(prior)][5],0);
  assert.equal(N.greetPuffer(g,s,d.elapsed),true);
  assert.equal(T.stamp(g,s),stamp);
  const snap=photo(),i=index(snap);
  assert.equal(snap.life[i][5],pick===0?2:3);
  const p=L.lock(snap,i);
  assert.equal(L.find(p).subject.id,6);assert.equal(L.find(p).stars,3);
  assert.ok(L.keep(g,s,p));const save=P.readProgress(g);
  assert.deepEqual(save.photos.at(-1),L.cut(p));
  coast(9.3);const end=photo();assert.equal(end.life[index(end)][5],0);
  assert.equal(N.greetPuffer(g,s,d.elapsed),true);
  const {next}=T.prepare(g,s,false,window.TideStory);
  assert.equal(next.xp,g.xp);assert.deepEqual(next.neighbors,save.neighbors);
  assert.equal(trip(next).s.pufferPose,undefined);
  assert.deepEqual(next.photos,save.photos)
 }
});
test('仅已解救刺豚的旧街合影接受心形与圆形姿势，不改变旧照片中有链与无链的含义',()=>{
 const g=runs.after.load(8,P),p={...g.photos[0],x:320,y:180,z:0};
 const shot=(id,style)=>[{...p,life:[[id,320,180,-1,83,style]]}];
 for(const style of [0,1,2,3]){
  const q=shot(6,style);assert.deepEqual(L.read(q,g),q)
 }
 for(const id of [0,1,2,3,4,5,7])assert.throws(()=>L.read(shot(id,2),g));
 assert.throws(()=>L.read(shot(6,3),{...g,elite:false}));
 assert.throws(()=>L.read(shot(6,4),g))
});
