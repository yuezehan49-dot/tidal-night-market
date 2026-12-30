'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),G=require('../escort'),C=require('../escortChart'),Book=require('../guidebook'),runs=require('./runs');
const full=()=>runs.after.load(8,P);
const paths=['D','B','C'];
function sail(r,to,n=1500){
 for(let i=0;i<n&&!to(r.state);i++)r.update(1/60);
 a.ok(to(r.state))
}
test('回游图与三条路线对齐，首次开图和预选时水流、幼鱼、灯光、时钟都不动',()=>{
 const g=full(),origin=structuredClone(g);
 for(const z of paths)for(const relaxed of [true,false]){
  const r=G.create(g,z,{relaxed}),s=r.state;
  r.update(.27);const before=structuredClone(s);
  const at=C.snapshot(r);
  a.equal(at.seats.length,G.tracks[z].shoal.length);a.equal(at.id,1);
  a.equal(at.lost,0);a.equal(at.home,0);a.equal(at.ms,0);
  for(const {id,x,y,species} of at.seats){
   const image=C.snapshot(r,id),fish=s.fish[id-1];
   a.equal(image.id,id);a.equal(fish.id,species);
   a.equal(C.hit(at,x/C.width,y/C.height),id);
   a.equal(C.hit(at,x/C.width,(y-15)/C.height),id);
   a.equal(image.gates,s.gates.filter(q=>q.x<fish.x).length);
   a.equal(image.trail.length,image.gates+2);
   a.equal(image.canCall,r.reaches(fish))
  }
  const door=C.snapshot(r,0);a.equal(C.hit(at,at.arch.x/C.width,at.arch.y/C.height),0);
  a.equal(door.gates,s.gates.length);a.equal(door.jellies,s.jellies.length);
  for(const i of [-1,'2',.5,s.fish.length+1,null,NaN])a.equal(C.choose(r,i),false);
  a.equal(C.choose(r,s.fish.length,true),false);a.equal(C.choose(r,0,true),false);
  a.equal(C.hit(at,NaN,0),null);a.equal(C.hit(at,0,0),null);
  a.deepEqual(s,before)
 }
 a.deepEqual(g,origin)
});
test('从最远端折返，虚线逆序穿过每道网门，点灯收的是当时光圈内的鱼',()=>{
 for(const z of paths){
  const g=full(),r=G.create(g,z),s=r.state;
  a.ok(C.choose(r,0));sail(r,s=>!s.course);a.equal(r.report().home,0);
  const p=C.snapshot(r,1);a.equal(p.gates,s.gates.length);
  a.ok(p.trail.slice(1).every((m,i)=>m.x<p.trail[i].x));a.match(p.route,/左/);
  a.ok(C.choose(r,1));a.equal(r.report().gate,s.gates.at(-1));sail(r,s=>!s.course);
  const v=C.snapshot(r,1);a.ok(v.canCall);
  const before=structuredClone(s),near=r.report().near;
  a.ok(C.choose(r,1,true));a.equal(s.calls,before.calls+1);
  a.equal(r.report().following,near);a.ok(s.fish[0].follow);
  a.equal(C.choose(r,1),false);a.equal(C.choose(r,1,true),false);a.equal(C.snapshot(r,1).seats[0].state,'with');
  a.equal(G.record(g,r),null)
 }
});
test('已经送达的幼鱼不能再选，跑出画面的幼鱼仍能从地图标记，手动游动可接管',()=>{
 for(const z of paths){
  const g=full(),r=G.create(g,z,{relaxed:true}),s=r.state;
  const n=s.fish.length;
  a.ok(C.choose(r,n));sail(r,s=>!s.course);a.ok(C.choose(r,n,true));a.ok(C.choose(r,0));
  sail(r,s=>s.fish[n-1].home);
  const v=C.snapshot(r,n),f=v.seats[n-1];a.equal(f.state,'home');a.equal(f.selectable,false);
  a.equal(v.home,1);a.equal(C.choose(r,n),false);a.equal(C.choose(r,n,true),false);
  a.ok(C.choose(r,1));a.equal(s.course,s.fish[0]);r.update(.01,{dy:1});a.equal(s.course,null);
  a.equal(r.report().home,1);a.equal(G.record(g,r),null)
 }
});
test('受惊、靠近、回亮、重新跟随沿用同一编号，保留掉队次数',()=>{
 const g=full(),r=G.create(g,'C'),s=r.state;
 // 真实水母碰撞。按常规路线先护送最远的一尾。
 a.ok(C.choose(r,7));sail(r,s=>!s.course);
 a.ok(C.choose(r,7,true));a.ok(C.choose(r,0));sail(r,s=>!!s.drops||s.fish[6].home);
 a.ok(s.drops);
 const q=C.snapshot(r);a.equal(q.id,7);a.equal(q.seats[6].state,'lost');a.ok(q.lost);
 a.equal(q.canCall,false);a.ok(!C.choose(r,7,true));
 a.ok(C.choose(r,7));sail(r,()=>C.snapshot(r,7).canCall);
 a.ok(C.choose(r,7,true));a.ok(s.fish[6].follow);
 a.equal(C.snapshot(r).lost,0);a.equal(s.drops,1)
});
test('从查玩法按 M 找回游图，只有护送中能从原处开图',()=>{
 const g=full(),item=Book.find('掉队')[0];
 a.equal(item.id,'fry');a.equal(Book.find('m',0,'after','guide')[0].id,item.id);
 a.equal(Book.resolve(item,{mode:'guide',g,escorting:true}).to,'fryChart');
 a.equal(Book.resolve(item,{mode:'guide',g,escorting:false}).to,'');
 a.equal(Book.resolve(item,{mode:'harbor',g,available:new Map([['F',{name:'鱼灯引路'}]])}).to,'F')
});
test('三条水道两种节奏，按回游图指引完成 240 次护送，整群只登记一次，不改变日期和收入',()=>{
 const g=full(),before=structuredClone(g);let n=0,drops=0;
 for(const z of paths)for(const relaxed of [true,false])for(const fps of [20,30,60,90])for(let skip=1;skip<=10;skip++){
  const r=G.create(g,z,{relaxed}),s=r.state;
  for(let i=0;i<fps*77&&!s.done;i++){
   if(i%skip===0){
    const m=C.snapshot(r);
    if(m.canCall)a.ok(C.choose(r,m.id,true));
    else if(!s.course&&!r.report().near)a.ok(C.choose(r,m.id))
   }
   r.update(1/fps)
  }
  a.ok(s.done,[z,relaxed,fps,skip].join(' '));a.equal(C.snapshot(r),null);
  a.equal(C.choose(r,0),false);a.equal(G.record(g,r).total,s.fish.length);a.equal(G.record(g,r),null);
  n++;drops+=s.drops
 }
 a.equal(n,240);a.ok(drops>0);
 for(const z of paths)a.equal(g.escort[z].count,before.escort[z].count+80);
 a.deepEqual(P.readProgress(g).escort,g.escort);a.deepEqual({...g,escort:before.escort},before)
});
