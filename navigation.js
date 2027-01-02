/* 可选潜点图。深度与玩家世界坐标同源，自动游动也通过潜水物理计算。 */
((root)=>{
'use strict';
const NN=typeof module!=='undefined'?require('./neighbors.js'):root.TideNeighbors;
const V=typeof module!=='undefined'?require('./voyages.js'):root.TideVoyages;
const Friend=typeof module!=='undefined'?require('./companion'):root.TideCompanion;
const Shoals=typeof module!=='undefined'?require('./shoals.js'):root.TideShoals;
const Rescue=typeof module!=='undefined'?require('./rescue.js'):root.TideRescue;
const depth=y=>Math.round((y-60)/21);
const meters=p=>depth(p.y);
const dist=(s,p)=>Math.hypot(p.x-s.x,p.y-s.worldY);
function people(g,s){
 const a=V.targets(g,s.cargo,s.zone);
 if(!g.gift||s.zone!=='D')return a;
 if(!g.king)a.push({k:'king',x:169,y:278,label:'和海王交谈',name:'海王'});
 if(g.lit&&g.day>g.lit&&!g.letter)a.push({k:'turtle',x:458,y:376,label:'领取奶奶的信',name:'海龟邮差'});
 if(!g.buckle&&g.gift!=='sent')a.push({k:'buckle',x:161,y:610,label:'拾取锈红网扣',name:'锈红网扣'});
 return a
}
function visits(g,s){
 if(s.zone!=='D')return [];
 return NN.water.filter(k=>NN.offer(g,k,'sea')||k==='4A'&&g.king||k==='4B'&&g.letter||k==='4C'&&g.elite).map(k=>{
  const [,who,,,icon,x,y]=NN.notes[k];
  if(k==='4C'&&!NN.offer(g,k,'sea'))return {key:'side4C',side:k,pose:true,range:52,x,y,icon,name:'刺豚 · 合影',tip:'按 K 向刺豚招手。它摆好姿势后，按 C 拍照。'};
  return {key:'side'+k,side:k,range:36,x,y,icon,name:who+(NN.offer(g,k,'sea')?' · 新故事':' · 闲聊'),tip:'按 K 或点「聊聊」与'+who+'搭话。'}
 })
}
// 手记、今天见谁和下潜共用同一处会面点。拿到潮汐之心的首次试用不带访友航线。
function meeting(g,id){
 if(g.heart&&!g.trial||!NN.water.includes(id))return null;
 const point=visits(g,{zone:'D'}).find(o=>o.side===id);
 if(!point)return null;
 const [,who,,name]=NN.notes[id],fresh=NN.offer(g,id,'sea');
 return {key:point.key,who,icon:point.icon,meters:meters(point),kind:fresh?'story':point.pose?'pose':'chat',
  title:fresh?name:point.pose?'和刺豚合影':'和'+who+'闲聊'}
}
function greetPuffer(g,s,t){
 if(!Number.isFinite(t)||s.guard||s.hand||s.charging||s.winding||s.entering)return false;
 const friend=visits(g,s).find(o=>o.pose);
 if(!friend||dist(s,friend)>=66)return false;
 s.pufferPose={style:NN.picked(g,'4C')===0?2:3,until:t+9};
 return true
}
function points(g,s){
 const active=people(g,s).map(p=>({...p,key:p.job||p.k,icon:{king:'king',turtle:'turtle',buckle:'relic2'}[p.k]||'book',range:30,
  tip:(p.job?'委托 · '+V.entries[p.job].title+'。':'')+'靠近后按出招，'+p.label+'。'}));
 if(s.zone==='D'){
  if(!g.chest&&!s.chest)active.push({key:'chest',x:240,y:480,name:'沉船宝箱',range:39,icon:'book',tip:'到沉船边开箱，带回墨汁面图纸。'});
  if(!g.lamp&&!s.found)active.push({key:'lamp',x:332,y:816,name:'旧鱼灯',range:39,icon:'lamp',tip:'靠近后按出招打捞。带回红棚摊，挂起等信。'});
  for(const [key,name,x,y,rank] of [['puffer','刺豚',524,795,2],['giant','灯笼鮟鱇',308,984,3]]){
   const huge=key==='giant';
   if(huge?g.rescued||s.boss:g.elite||s.elite)continue;
   const o=s.beacons?.find(o=>o.big===huge);
   if(o&&o.hp<=0)continue;
   active.push({key,x:huge?o?.x??x:o?.homeX??x,y:huge?o?.y??y:o?.homeY??y,depth:depth(y),name,rank,icon:'weapon'+rank,range:huge?77:Rescue.pufferStop,
    tip:huge?'灯亮先闪避。锁扣变绿后用声波炮点按震扣，自动蓄力。':'留在圈外。按 Q 换鱼叉，尾链亮起后长按断链。救下它，终战会来帮忙。'})
  }
 }
 active.push(...visits(g,s));
 if(s.run)for(const o of s.run.nodes)if(!o.done)active.push(o);
 const lamp=g.route&&Friend.locate(s);if(lamp)active.push(lamp);
 return active
}
function tracking(s,P){
 if(!s.mark)return null;
 const {id,ref}=s.mark;
 if(ref.done||ref.caught)return null;
 return {key:'mark',x:ref.x,y:ref.y,range:id<0?16:32,
  name:id<0?(ref.bottle?'塑料瓶':'废渔网'):P.fish[id],
  tip:id<0?'靠近自动回收':'按出招捕捉，手动转向可取消'}
}
function school(s,id,survey){
 const n=survey.fish.filter(f=>f.id===id).length;
 const short=Math.max(0,Shoals.threshold[id]-s.xp);
 return {n,short,available:!!n&&!short}
}
function priority(g,s,a=points(g,s)){
 const find=k=>a.find(p=>p.key===k);
 if(g.heart&&!g.trial)return null;
 const job=a.find(p=>p.job);
 if(job&&(g.jobs.pin===job.key||s.zone!=='D'))return job;
 if(s.zone!=='D')return null;
 if(g.heart||!g.gift)return job||(s.rank>=2?find('chest')||find('lamp')||find('puffer'):null);
 if(!g.king)return find('king');
 if(!g.lamp&&!s.found)return find('lamp');
 if(!g.lit||g.lit>=g.day)return job||null;
 if(!g.letter)return find('turtle');
 if(!g.buckle&&g.gift!=='sent')return find('buckle');
 if(s.rank>=3&&!g.rescued&&!s.boss)return find('giant');
 return job||null
}
const heading=(s,p)=>{
 const x=p.x-s.x,y=p.y-s.worldY;
 if(dist(s,p)<=(p.range||24))return '◆';
 return ['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(y,x)*4/Math.PI)+8)%8]
};
function steering(s,p){
 if(!p||p.rank>s.rank)return null;
 const d=dist(s,p);
 const leavingLamp=p.key==='giant'&&s.lampNear;
 if(d<=p.range&&!leavingLamp)return null;
 const speed=leavingLamp?1:Math.min(1,(d-p.range+9)/24);
 const aim=p.key==='puffer'?Rescue.approach(s,p):p.key==='giant'?Rescue.giantApproach(s,p):p;
 if(!aim)return null;
 const k=speed/Math.max(1,aim===p?d:dist(s,aim));
 return {dx:(aim.x-s.x)*k,dy:(aim.y-s.worldY)*k}
}
function marker(p){return {x:40+p.x/640*242,y:17+Math.min(48,Math.max(0,(p.y-60)/21))*5.5}}
function closest(x,y,list){
 let target=null,range=15.5;
 for(const p of list){
  const mark=marker(p),d=Math.hypot(x-mark.x,y-mark.y);
  if(d<range){range=d;target=p}
 }
 return target
}
function plot(c,s,a,survey,active){
 const {round}=Math;
 const grad=c.createLinearGradient(0,0,0,300);
 grad.addColorStop(0,'#2e93a0');grad.addColorStop(.42,'#105776');grad.addColorStop(1,'#0a1939');
 c.fillStyle=grad;c.fillRect(0,0,304,300);
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(round(x),round(y),w,h)};
 c.font='12px "Fusion Pixel 12px Proportional SC",sans-serif';
 c.textBaseline='middle';c.textAlign='left';
 for(let i=0;i<=9;i++){
  const y=17+i*27.5;
  if(!(i%2)){for(let j=39;j<292;j+=8)r(j,y,5,1,'#c0fbf94a')}
  r(30,y,5,2,'#cafbeb');c.fillStyle='#d7ffef';c.fillText((i*5)+'m',3,round(y))
 }
 if(s.run)root.TideRunArt?.plot(c,s.run,marker);
 for(const f of survey.fish){
  const p=marker(f);r(p.x-2,p.y-1,5,3,['#9ef1fc','#ffae6d','#e89fc8','#fff066'][f.id]);r(p.x-4,p.y-2,1,5,'#91c8cc')
 }
 for(const it of survey.waste){
  const {x,y}=marker(it);r(x-3,y-3,6,6,'#cf9788');r(x-2,y-2,4,4,'#533958')
 }
 if(s.run)root.TideRunArt?.pins(c,s.run,marker);
 const me=marker({x:s.x,y:s.worldY});
 if(active){
  const to=marker(active);
  c.save();c.strokeStyle='#ffeb9e';c.lineWidth=2;c.setLineDash([5,4]);c.beginPath();c.moveTo(me.x,me.y);c.lineTo(to.x,to.y);c.stroke();c.restore()
 }
 for(const [i,p]of a.entries()){
  const {x,y}=marker(p);
  r(x-9,y-9,18,18,'#07243f');r(x-7,y-7,14,14,p===active?'#ffd171':p.rank>s.rank?'#9aa8ac':'#91e2ca');
  c.fillStyle='#10243a';c.textAlign='center';c.fillText(i+1,round(x),round(y)+1)
 }
 r(me.x-6,me.y-3,12,6,'#ffe9a5');r(me.x-3,me.y-6,6,12,'#ffe9a5');
 r(me.x-3,me.y-3,6,6,'#e24e30');
 c.strokeStyle='#ffe587';c.lineWidth=2;c.strokeRect(round(me.x)-9,round(me.y)-9,18,18)
}
const api={visits,meeting,greetPuffer,tracking,school,depth,dist,meters,people,points,priority,heading,steering,marker,closest,plot};
if(typeof module!=='undefined')module.exports=api;else root.TideNav=api
})(globalThis);
