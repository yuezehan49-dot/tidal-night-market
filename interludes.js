/* 章间只记已经看见的版本，不改时间、账目、战斗数值或归宿。 */
(function(root){
'use strict';
const text=typeof module!=='undefined'?require('./interludeText.js'):root.TideInterludeText;
const ids=[1,2,3,4,5];
const options=[[],['early','earlyOne','two','twoOne'],['same','later'],['echo','net','cat','netEcho','catEcho'],['soup'],['neighbors','crew']];
const sound={1:{0:'coin',1:'wave',4:'knock'},2:{0:'wave',3:'tap'},3:{0:'tin',1:'knock',2:'reply'},4:{0:'bowl',2:'wave'},5:{0:'knock',1:'bell',2:'wave',3:'cook'}};
function reached(g,n){
 switch(n){
  case 1:return g.sold>=2&&g.said.includes('1.3');
  case 2:return !!g.served&&g.shop&&g.said.includes('2.3');
  case 3:return !!g.family&&(g.gift==='skipped'||g.gift==='sent'&&g.reunion&&g.buckle&&g.said.includes('3.3-送饭'));
  case 4:return g.traced&&g.rescued&&(g.said.includes('4.4')||g.said.includes('4.4-定位'));
  case 5:return g.trial&&g.heart&&g.said.includes('终4')
 }
 return false
}
function current(g,n){
 if(!reached(g,n)||g.route||g.feast)return false;
 switch(n){
  case 1:return !g.served&&!g.firstBuild&&!g.shop&&!g.home;
  case 2:return !g.family&&!g.gift&&!g.traced;
  case 3:return !g.traced&&(g.gift==='sent'||!g.king);
  case 4:return !g.heart&&!g.bossStage;
  case 5:return true
 }
 return false
}
function variant(g,n,prices){
 if(n===1){
  const one=g.coins>=Math.min(prices.home,prices.shop)&&g.coins<prices.home+prices.shop;
  return (g.day===2?'two':'early')+(one?'One':'')
 }
 if(n===2)return g.lampsAt&&g.day===g.lampsAt+1?'later':'same';
 if(n===3){
  if(g.gift!=='sent')return 'echo';
  return (g.home&&g.room.owned.includes('cat')?'cat':'net')+(g.king?'':'Echo')
 }
 if(n===4)return 'soup';
 if(n===5)return g.crew?'crew':'neighbors'
}
// 预览已通关旧档时无法推断第一天的存款、猫入住或雇佣时间，只取有依据的句子。
function record(g,n,prices){
 if(!current(g,n)||g.interludes[n])return false;
 g.interludes[n]=variant(g,n,prices);
 return true
}
function read(data,g){
 const fail=()=>{throw TypeError('章间小剧场与旅程不符')},out={};
 if(!data||typeof data!=='object'||Array.isArray(data))fail();
 for(const [key,v] of Object.entries(data)){
  const n=Number(key);
  if(!ids.includes(n)||String(n)!==key||!options[n].includes(v)||!reached(g,n))fail();
  if(n===1&&v.startsWith('two')&&g.day<2)fail();
  if(n===2&&v==='later'&&(!g.lampsAt||g.day<=g.lampsAt))fail();
  if(n===3){
   if((g.gift==='skipped')!==(v==='echo'))fail();
   if(v.startsWith('cat')&&!(g.home&&g.room.owned.includes('cat')))fail();
   if((v==='net'||v==='cat')&&!g.king)fail()
  }
  if(n===5&&v==='crew'&&!g.crew)fail();
  out[n]=v
 }
 return out
}
function version(g,n){
 if(g.interludes?.[n])return g.interludes[n];
 if(!reached(g,n))return '';
 return ['','early','same',g.gift==='sent'?'net':'echo','soup',g.said.includes('52hired')?'crew':'neighbors'][n]
}
function scene(g,n){
 const v=version(g,n);
 if(!v)return null;
 const src=text[n-1],lines=[];
 src.lines.forEach(([who,line],i)=>{
  if(n===1){
   if(!v.startsWith('two'))line=line.replace('开局两天','');
   if(i===1)line=line.replace('大晚上的','');
   if(i===4){
    line=line.replace('巧了，明儿一早我就扛梯子上门！','');
    if(!v.endsWith('One'))line=line.replace('提前给你剧透个残酷事实——你兜里这点钱，撑死只够修一层楼！','')
   }
  }else if(n===2){
   if(v==='same')line=line.replace('第二天，','，');
   line=line.replace('明晚要是','要是')
  }else if(n===3){
   if(i<2&&v==='echo'||i===1&&!v.startsWith('cat')||i>1&&['net','cat'].includes(v))return;
   line=line.replace('阿海的螺旋桨','阿海的货船螺旋桨').replace('明天这趟','这趟')
  }else if(n===5){
   // 最后拼桌留给入席时的玩家操作。
   if(i===0)line=line.replace('晒干拼好了','晒干了');
   if(i===2&&v!=='crew')return
  }
  lines.push([who,line,'转场'+n,i,v])
 });
 const title=n===3?(v==='echo'?'海里的回声':src.title.replace('的午夜','')):src.title;
 return {title,lines}
}
const api={ids,sound,reached,current,variant,record,read,version,scene};
if(typeof module!=='undefined')module.exports=api;else root.TideInterludes=api
})(globalThis);
