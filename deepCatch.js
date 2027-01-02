/* 深潜渔场的一趟航程。一次命中只入箱一尾，换层、暂停与收网都不触碰主线。 */
(function(root){
'use strict';
const Hunt=typeof module!=='undefined'?require('./fishHunt.js'):root.TideHunt;
const Run=typeof module!=='undefined'?require('./tideRun.js'):root.TideRun;
const B=typeof module!=='undefined'?require('./fishBook.js'):root.TideFishBook;
const S=typeof module!=='undefined'?require('./street.js'):root.TideStreet;
const Y=typeof module!=='undefined'?require('./revival.js'):root.TideRevival;
const ledger=typeof module!=='undefined'?require('./ledger.js'):root.TideLedger;
const Duel=typeof module!=='undefined'?require('./rodDuel'):root.TideDuel;
const {sin,cos,PI,hypot,min,max,abs,floor}=Math;
const clamp=(n,a,b)=>min(b,max(a,n));
const rank=id=>['N','R','SR','SSR'].indexOf(B.list[id].rank);
const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const depth=(k,y)=>{const l=B.layers[k];return Math.round(l.from+(l.to-l.from)*clamp((y-50)/240,0,1))};
const validTime=g=>g?.fishBook&&g.fishBook.box.length<B.maxBox;
function random(seed){
 let value=(seed>>>0)||3;
 return ()=>{value=(Math.imul(1664525,value)+1013904223)>>>0;return value/4294967296}
}
function chance(g,id){
 const r=rank(id);let p=[1,.82,.52,.26][r];
 if(r>1){
  if(B.count(g)>=16)p+=.1;
  if(g.bonds?.king?.done)p+=.15;
  if(g.day%14===0&&g.period==='day')p*=2
 }
 return min(1,p)
}
// 同一次出航，图鉴的「可追」和水里实际出现的鱼完全一致。三趟至少遇上一次，节日来客必到。
function shoal(g,k){
 const seed=B.now(g)*7919+g.fishBook.trips*1277+k*9973+31;
 const rand=random(seed),eligible=B.route(g,k),chosen=[];
 for(const f of eligible){
  const festival=[14,23,29].includes(f.id)||f.id===15&&g.day%14===0;
  if(festival||((g.fishBook.trips+f.id)%3===0)||rand()<chance(g,f.id))chosen.push(f.id)
 }
 if(!chosen.length&&eligible.length)chosen.push(eligible[0].id);
 if(!chosen.length)return [];
 const ids=chosen.slice();
 const common=chosen.filter(id=>rank(id)<=1);
 while(ids.length<8){
  const pool=common.length?common:chosen;
  ids.push(pool[floor(rand()*pool.length)])
 }
 for(let i=ids.length-1;i>0;i--){
  const j=floor(rand()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]
 }
 const group=ids.map((id,i)=>{
  const f=B.list[id],r=rank(id),low=[2,3,9,12,19,25,26,29].includes(id);
  const x=91+i%4*146+(rand()-.5)*52;
  const y=low?241+(i%2)*22:91+floor(i/4)*105+(rand()-.5)*46;
  return {id,slot:i,cm:f.lo+floor(rand()*(f.hi-f.lo+1)),x,y,home:y,
   dir:rand()<.5?1:-1,speed:([2,9,25,29].includes(id)?9:17+rand()*10)+r*5,
   phase:rand()*PI*2,run:0,caught:false}
 });
 Hunt.init({seed,pool:true},group,false);
 return group
}
function preview(g,k){
 const group=shoal(g,k);
 return {group,here:[...new Set(group.map(o=>o.id))],available:B.route(g,k).map(o=>o.id)}
}
const capacity=g=>min(B.maxBox-g.fishBook.box.length,g.bag?6:4);
const air=(g,relaxed=false)=>(relaxed?105:69)+(g.tank?22:0)+(Y.has(g,1)?18:0);
function begin(g,k,{focus=-1,relaxed=false,steady=false,change=()=>{}}={}){
 if(!B.open(g,k)||!validTime(g)||g.fishBook.trips>=999999998)return null;
 const fish=shoal(g,k);
 if(!fish.length)return null;
 const spread=(typeof module!=='undefined'?require('./shoals'):root.TideShoals).lanes(fish,58,284,true);
 const run=Run.layout({pool:true,layer:k,relaxed,progress:g,seed:B.now(g)*7919+g.fishBook.trips*1277+k*9973+31});
 const p={x:203,y:162,dir:1},cap=capacity(g),maxAir=air(g,relaxed);
 const s={run,layer:k,puffer:S.effects(g).puffer?{x:p.x-47,y:p.y+24,dir:1}:null,t:0,relaxed,steady,mirror:!!g.bonds?.keeper?.done,phase:'swim',air:maxAir,maxAir,cap,fish,p,catch:[],aim:null,
   target:null,follow:false,point:null,depth:depth(k,p.y),note:'',noteFor:0,effect:null,
   time:B.now(g),trip:++g.fishBook.trips,done:'',chain:0,perfect:0,paused:false};
 const active=()=>!s.done&&!s.paused&&s.time===B.now(g)&&g.fishBook.trips===s.trip;
 const distanceTo=f=>distance(p,f);
 const closest=arr=>arr.filter(f=>!f.caught).sort((a,b)=>distanceTo(a)-distanceTo(b))[0]||null;
 s.weapon=1;s.rank=g.xp>=30?3:g.xp>=10?2:1;
 const reach=()=>(relaxed?94:74+(g.tank?8:0))+(Y.has(g,2)?20:0)+[0,0,67,29][s.weapon];
 function equip(tool=s.weapon%s.rank+1){
  if(!active()||s.phase!=='swim'||!Number.isInteger(tool)||tool<1||tool>s.rank)return false;
  s.weapon=tool;note(['','渔网 · 群游时绿区更宽','鱼叉 · 远距直刺，折返时最准','声波炮 · 耗 2 秒氧气，震停附近鱼群'][tool],1.68);return true
 }
 const ready=()=>!!s.target&&!s.target.caught&&distanceTo(s.target)<=reach();
 const note=(msg,seconds=1.3)=>{s.note=msg;s.noteFor=seconds};
 const alive=()=>fish.filter(f=>!f.caught);
 const stop=reason=>{
  if(s.done)return false;
  s.done=reason||'返航';s.phase='closed';s.point=null;s.follow=false;s.aim=null;s.paused=false;return true
 };
 function pick(f,chase=true){
  if(!active()||s.phase!=='swim'||!f||f.caught||!fish.includes(f))return false;
  s.target=f;s.point=null;s.follow=chase;s.noteFor=0;return true
 }
 function cycle(dir=1){
  const v=alive();if(!v.length)return false;
  return pick(v[(v.indexOf(s.target)+dir+v.length)%v.length])
 }
 function point(x,y){
  if(!active()||s.phase!=='swim'||![x,y].every(Number.isFinite))return false;
  const f=alive().sort((a,b)=>distance({x,y},a)-distance({x,y},b))[0];
  if(f&&distance({x,y},f)<=26)return pick(f);
  s.follow=false;s.point={x:clamp(x,34,605),y:clamp(y,55,286)};return true
 }
 function prime(){
  if(!active()||s.phase!=='swim')return false;
  if(!s.target||s.target.caught)s.target=closest(fish);
  if(!ready()){s.follow=true;s.point=null;note('追上鱼群后再张网');return false}
  const r=rank(s.target.id),w=([.34,.29,.235,.19][r]+(relaxed?.16:0)+(Y.has(g,2)?.05:0))*.5;
  const center=.48+.22*sin(s.target.phase+s.catch.length*2.1);
  const style=Duel.deepStyle[s.target.id];
  const opening=Hunt.isOpen(s.target);
  const type=s.target.ai.type,tool=s.weapon;
  const fit=tool===1?type==='school':tool===2?type==='patrol':type==='ambush'||type==='flight';
  if(tool===3){
   if(s.air<=2){note('氧气不足 · 换渔网或鱼叉');return false}
   s.air-=2;
   for(const f of fish)if(!f.caught&&distance(f,s.target)<=109){f.stun=2.3;f.window=true}
  }
  const width=w*(opening?1.18:1)*(fit?1.22:1)*[0,1,.76,1][tool];
  s.aim={f:s.target,age:0,w:width,opening,fit,tool,center:clamp(center,width+.025,.975-width),cursor:0,origin:center,distance:0,style,
   swing:steady||tool!==1?0:(relaxed?.018:.036)+r*.005,speed:([.72,.78,.84,.89][r])*(relaxed?.69:1)};
  s.phase='aim';s.noteFor=0;s.point=null;s.follow=false;return true
 }
 function release(){
  if(!active()||s.phase!=='aim'||!s.aim)return false;
  const {f,center,cursor,w}=s.aim,d=abs(cursor-center);
  s.aim=null;s.phase='swim';
  if(f.caught||!B.visible(g,f.id)||g.fishBook.box.length>=B.maxBox||s.catch.length>=cap){stop('鲜箱已满');return false}
  if(d>w){
   f.dir=f.x>310?-1:1;f.run=s.weapon===3?0:1.03;s.chain=0;s.follow=true;
   note(s.weapon===3?'错过波峰 · 试试换网补捕':s.weapon===2?'刺空了 · 等鱼折返再刺':'脱网了，等指针进绿区再收网',1.54);change('miss',s);return false
  }
  const perfect=d<=w*.43,prior=B.record(g,f.id),isNew=!prior.n;
  const item={id:f.id,cm:f.cm,at:s.time};
  f.caught=true;g.fishBook.casts++;
  const entry=g.fishBook.records[f.id]??={n:0,best:0};
  entry.n++;entry.best=max(entry.best,f.cm);g.fishBook.box.push(item);ledger.open(g).deepIn++;
  const gain=perfect?min(s.maxAir-s.air,3):0;
  s.chain++;if(perfect){s.perfect++;s.air+=gain}
  s.catch.push({...item,isNew,firstSize:!isNew&&!prior.best,was:prior.best,record:prior.best>0&&f.cm>prior.best,perfect});
  s.effect={x:f.x,y:f.y,start:s.t,id:f.id,perfect};
  note((isNew?'新发现 · ':!prior.best?'初次测量 · ':f.cm>prior.best?'新纪录 · ':'')+B.list[f.id].name+'　'+f.cm+' cm'+(perfect?gain>=3?' · 氧气 +3 秒':' · 氧气回满':''),2.05);
  s.target=closest(fish);s.follow=false;
  if(!s.target||s.catch.length>=cap)stop(g.fishBook.box.length>=B.maxBox?'鲜箱已满':'本趟装满');
  change('catch',s);return true
 }
 function toggle(){return s.phase==='aim'?release():prime()}
 function pause(flag=true){
  if(s.done)return false;
  s.paused=!!flag;return s.paused
 }
 function step(dt,input={}){
  if(!active()||!Number.isFinite(dt)||dt<=0)return;
  dt=min(.1,dt);s.t+=dt;s.noteFor=max(0,s.noteFor-dt);
  const old=run.spent;
  Run.advance(run,p,dt,(o,label)=>{if(!s.aim)note(label)});
  s.air=clamp(s.air-(run.spent-old)+run.air*s.maxAir/100,0,s.maxAir);run.air=0;if(s.air<=0){stop('氧气用完');return}
  if(s.aim){
   const a=s.aim;
   if(a.tool===1)Duel.aim(a,dt);
   else {
    a.age+=dt;
    if(a.tool===2)a.cursor=1-abs(1-(a.age*(relaxed?.85:1.21))%2);
    else a.cursor=(1-cos(a.age*(relaxed?3.1:4.16)))/2
   }
  }
  for(const f of fish){
   if(f.caught||f===s.aim?.f)continue;
   f.run=max(0,f.run-dt);
   Hunt.swim(f,p,run,s.t,dt,!!s.aim)
  }
  if(!steady)spread(dt,s.aim?.f);
  for(const f of fish)if(!f.caught&&f!==s.aim?.f){
   const x=Run.project(run,f.x,f.y,26);
   if(x!==f.x){f.dir=x>f.x?1:-1;f.x=x}
  }
  // 小跟班沿玩家身后的小弧线追游，不进可捕鱼群。转身、上下穿梭时限制跟随速度。
  if(s.puffer){
   const pet=s.puffer;
   const x=clamp(p.x-p.dir*46,24,616),y=clamp(p.y+(p.y>210?-26:26),58,284);
   const dx=x-pet.x,dy=y-pet.y,n=hypot(dx,dy),a=min(1-Math.exp(-dt*5.6),dt*248/max(n,.001));
   pet.x+=dx*a;pet.y+=dy*a;
   if(abs(p.x-pet.x)>4)pet.dir=pet.x<p.x?1:-1
  }
  if(s.aim)return;
  let dx=input.x||0,dy=input.y||0;
  if(dx||dy){s.follow=false;s.point=null}
  const goal=s.follow?s.target:s.point;
  if(goal){
   const dist=distanceTo(goal),margin=s.follow?min(reach()-19,s.weapon===2?113:s.weapon===3?82:54):3;
   if(dist>margin){dx=goal.x-p.x;dy=goal.y-p.y}
   else if(!s.follow)s.point=null
  }
  const norm=max(1,hypot(dx,dy)),speed=(160+g.fishBook.suit*10)*Run.pace(run,p.x,p.y,dx);
  p.x=clamp(p.x+dx*speed*dt/norm,33,607);p.y=clamp(p.y+dy*speed*dt/norm,51,289);
  if(abs(dx)>.1)p.dir=dx<0?-1:1;else if(s.target)p.dir=s.target.x<p.x?-1:1;
  p.x=Run.project(run,p.x,p.y);
  s.depth=depth(k,p.y);
  if(!s.follow&&(dx||dy))s.target=closest(fish)
 }
 s.target=closest(fish.filter(f=>f.id===focus))||closest(fish);
 s.follow=true;
 return {s,ready,equip,pick,point,cycle,prime,release,toggle,step,pause,stop,reach,alive}
}
const api={rank,depth,chance,shoal,preview,capacity,air,begin};
if(typeof module!=='undefined')module.exports=api;else root.TideDeepCatch=api
})(globalThis);
