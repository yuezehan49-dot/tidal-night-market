/* 锈潮号战斗小结。只持有这次出海已通过的阶段，不写入存档或演练成绩。 */
((root)=>{
'use strict';
const damage=typeof module!=='undefined'?require('./dodgeCoach.js'):root.TideDodgeCoach;
const drills=typeof module!=='undefined'?require('./drills.js'):root.TideDrills;
const clock=t=>drills.clock(Math.round(t*100)*10);
function cleared(b){
 const s=b?.state;
 if(!s||s.clearedAt==null||s.remaining!==0||s.hp<=0)return null;
 const clips=b.impacts||[],groups=[];
 for(const [index,c] of clips.entries()){
  const {name,loss}=damage.describe(c),prior=groups.find(q=>q.name===name);
  if(prior){prior.loss+=loss;prior.count++}
  else groups.push({name,loss,count:1,index})
 }
 const {stage,firstHitAt,escapedAt,openings,saves,clearedAt,hits,blocked,outOfRange,hp,maxHp}=s;
 // 一发只归一类。未到射程就止步，已到射程再查护板，冷却与困网时没有发射。
 const closed=blocked-outOfRange,total=hits+blocked;
 const tips=[
  '绕开三道闸门，贴近水道之间的空隙，也能打到机械臂。',
  '游过金色网口后向上绕，从右锁沿着三把锁的高度移动。',
  '红灯记住了你原来的位置。先横移，等水柱退去再靠近核心。'
 ];
 const advice=closed>0&&closed>=outOfRange?'散热时才打得穿。每打穿一层，护板就会关上，等下一轮再开火。':
  outOfRange>0?'靠近发亮的目标，等下方出现「已瞄准」再开火，能少打空几发。':tips[stage];
 const detail=stage===0?'刺豚拦下 '+saves+' 次中闸黑水':stage===1?'钻出网口 '+clock(escapedAt):'散热 '+openings+' 次 · 击穿 3 层';
 const extra=!stage&&!saves?'两侧关节已击破':detail;
 return {stage,first:clock(firstHitAt),elapsed:clock(clearedAt),extra,hits,total,hp,maxHp,
  outOfRange,closed,advice,groups,
  review:clips.length?{state:{stage},impacts:clips.slice(),watch:b.watch,dodge:b.dodge}:null}
}
function open(rows,{panel,action,actLine,back,close,player,tactic}){
 if(!rows.length)return;
 function render(i){
  const q=rows[i],here=()=>render(i);
  const tab=rows.map((r,j)=>action((r.stage+1)+'　'+drills.titles[r.stage+1],()=>render(j),j===i?'gold':'blue')).join('');
  const stat=(title,val,cls='')=>'<div class="'+cls+'"><span>'+title+'</span><b>'+val+'</b></div>';
  const stats=stat('命中 / 发射',q.hits+' / '+q.total,'bb-main')+stat('射程外',q.outOfRange)+
   stat('护板挡下',q.closed)+stat('剩余护甲',q.hp+' / '+q.maxHp,q.hp<q.maxHp?'bb-hit':'');
  const clips=q.groups.map(g=>action(g.name.replace('下沉的','')+'　−'+g.loss+(g.count>1?' · '+g.count+' 次':''),
   ()=>player(TideDodgeUI.open(q.review,{index:g.index,panel,back:here,close:'返回小结'})),'teal')).join('');
  const harm=q.maxHp-q.hp;
  panel('战斗小结　·　锈潮号','anchor',
   '<div class="battle-brief"><div class="bb-tabs">'+tab+'</div>'+
   '<div class="bb-when"><b>'+q.elapsed+'</b><span>首击 '+q.first+'</span><span>'+q.extra+'</span></div>'+
   '<div class="bb-stats">'+stats+'</div>'+
   (harm?'<div class="bb-cost">损失 '+harm+' 格护甲　·　点来源看第一次受击，再自己躲一次</div><div class="bb-clips">'+clips+'</div>':
    '<div class="bb-clean">无伤通过　·　所有护甲保留</div>')+
   '<div class="bb-tip">'+q.advice+'</div>'+
   actLine(action(close,back),action('走位示范',()=>tactic(q.stage,here,'返回小结'),'blue'))+'</div>',back,true);
  const tabs=document.querySelectorAll('.battle-brief .bb-tabs button');
  tabs.forEach((t,j)=>{
   t.setAttribute('aria-pressed',String(j===i));t.setAttribute('aria-keyshortcuts',String(rows[j].stage+1))
  });
  player({pause(){},tick(){},keydown({code,repeat}){
   const step=['ArrowLeft','KeyA'].includes(code)?-1:['ArrowRight','KeyD'].includes(code)?1:0;
   const j=step?(i+rows.length+step)%rows.length:rows.findIndex(r=>'Digit'+(r.stage+1)===code||'Numpad'+(r.stage+1)===code);
   if(j<0)return false;
   if(!repeat&&i!==j)render(j);
   return true
  }})
 }
 render(rows.length-1)
}
const api={cleared,open};
if(typeof module!=='undefined')module.exports=api;else root.TideBattleBrief=api
})(globalThis);
