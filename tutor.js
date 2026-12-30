/* 借用一局独立的锈潮号战斗做演示。只有游动目标和开火输入，不改伤害、命中判定或护甲。 */
((host)=>{
'use strict';
const {createTideBattle}=typeof module==='undefined'?host:require('./boss');
const T=typeof module==='undefined'?host.TidePace:require('./pace');
const ms=t=>Math.round(t*100)*10;
function course(s){
 let x=320,y=196,tip;
 if(s.stage===0){
  x=s.targets[0].hp?230:410;
  tip=s.targets[0].hp?s.x>260?'先往左上游，离开中间的红线。':'在两道闸之间按住攻击，先打左臂。':
   s.x<382?'断臂后横穿中间，游到右侧水道。':'停在红线外，按住攻击打断右臂。'
 }else if(s.stage===1){
  if(s.trapped){x=460;y=265;tip='先向右游。金色箭头指着出口。'}
  else if(s.targets[2].hp){x=453;y=226;tip='穿出网口后向上游一点，先打右锁。'}
  else if(s.targets[1].hp){x=332;y=202;tip='向左上游到中锁旁，避开落下的废铁。'}
  else{x=226;y=171;tip='再向左上游，靠近最后一把锁。'}
 }else{
  x=s.wave%2===1?413:320;
  tip=s.open?'护板打开，按住攻击。每轮最多击穿一层。':
   s.hits>=s.wave*6?'等下一轮红线出现再横移。':
   s.alert?.startsWith('横移')?(s.wave%2===1?'向右游到两道红线之间。':'向左游到两道红线之间。'):
   '在空隙里避开黑水，等护板打开。'
 }
 if(!s.remaining)tip=['两臂已断。记住两道闸门之间的安全位置。','三把锁已开。先出网，再从右向左打。','三层都已击穿。每轮横移一次，等散热再打。'][s.stage];
 return {target:{x,y},tip}
}
function make(stage){
 if(![0,1,2].includes(stage))return null;
 const sim=createTideBattle({stage,steady:true}),s=sim.state,rec=T.begin(stage),frames=[];
 for(let i=0;i<60*25;i++){
  sim.fire();
  T.watch(rec,s);
  const {target,tip}=course(s);
  frames.push({at:ms(s.time),x:s.x,y:s.y,open:s.open,trapped:s.trapped,
   jets:s.jets.map(j=>({...j})),mines:s.mines.map(m=>({...m})),target,tip});
  if(s.status!=='active')break;
  sim.update(1/60,{target})
 }
 if(s.status!=='won'||s.hp!==s.maxHp)return null;
 const part=T.end(rec,s,ms(s.clearedAt));
 return part&&{...part,lesson:frames}
}
function at(part,time){
 const frames=part?.lesson;
 if(!frames?.length)return null;
 let lo=0,hi=frames.length;
 while(hi-lo>1){
  const mid=(lo+hi)>>1;
  if(frames[mid].at<=time)lo=mid;else hi=mid
 }
 return frames[lo]
}
const api={make,at};
if(typeof module!=='undefined')module.exports=api;else host.TideTutor=api;
})(globalThis);
