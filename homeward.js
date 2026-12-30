/* 返航后的目的地。只描述要打开的界面，所有渔获、报酬和日期都由原本的系统结算。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined';
const V=node?require('./voyages'):root.TideVoyages;
const counter=node?require('./counter'):root.TideCounter;
const budget=node?require('./pierBudget'):root.TidePierBudget;
const captions={market:'去卖鱼',cook:'去开摊',regular:'看熟客单',orders:'看备菜单',plan:'看留鱼方案',
 repair:'看修缮',lunch:'看饭盒',evidence:'看证物',budget:'回面摊试算',gear:'看升级路线'};
const landingLines=['4.1-宝箱','4.1-净海','4.1-鱼灯','4.3-刺豚','4.3','4.3-验图','终4'];
function read(raw,g,P){
 const fail=()=>{throw TypeError('返航目的地与旅程不符')};
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==6)fail();
 const {day,trip,home,job,trial,to}=raw;
 if(day!==g.day||trip!==g.visits||!trip||typeof home!=='boolean'||typeof trial!=='boolean'||
    typeof job!=='string'||g.period!==(trial?'day':'dusk'))fail();
 if(g.pending.some(k=>!landingLines.includes(k))||
    g.passage&&(!trial||g.passage.step!=='interlude'||g.passage.n!==5))fail();
 if(trial&&(!g.heart||!g.trial||g.feast||g.route))fail();
 if(job&&(!V.ids.includes(job)||!V.entries[job].target||V.status(g,job)!=='ready'||g.sold<2))fail();
 const base={day,trip,home,job,trial,to:null};
 if(trial||job||home){
  if(to!==null)fail();
  return base
 }
 if(!to||typeof to!=='object'||Array.isArray(to)||typeof to.id!=='string'||!Object.hasOwn(captions,to.id))fail();
 const {id}=to,target={id},units=P.total(g.stock);
 switch(id){
  case 'market':if(!units)fail();break;
  case 'cook':if(!g.shop||!units)fail();break;
  case 'regular':if(!counter.onLanding(g,P)?.ready.length)fail();break;
  case 'orders':if(!counter.onLanding(g,P))fail();break;
  case 'repair':if(budget.opening(g,P)?.next!=='build')fail();break;
  case 'plan':if(budget.opening(g,P)?.next!=='sell')fail();break;
  case 'lunch':if(!(node?require('./meetings'):root.TideMeetings).lunchBox(g,P))fail();break;
  case 'evidence':
   if(!g.gift||g.traced||!['all','letter','buckle','rescued'].includes(to.focus))fail();
   if((to.focus==='all')!==(node?require('./casebook'):root.TideCasebook).ready(g))fail();
   target.focus=to.focus;break;
  case 'budget':
   if(typeof to.keep!=='boolean'||!budget.goals(g,P).some(x=>x.id===to.goal))fail();
   Object.assign(target,{goal:to.goal,keep:to.keep});break;
  case 'gear':{
   const {tool,zone,rescue,order}=to;
   if(![2,3].includes(tool)||P.rank(g.xp)>=tool||typeof order!=='boolean'||
      !['',tool===2?'puffer':'giant'].includes(rescue)||rescue&&order||
      !['D','B','C'].includes(zone)||zone!=='D'&&!g.endings.includes(zone))fail();
   Object.assign(target,{tool,zone,rescue,order});break
  }
 }
 if(Object.keys(to).length!==Object.keys(target).length)fail();
 base.to=target;return base
}
// 只有返港对白会延迟玩家的选择。直接进入的面板无需另外存一次。
function remember(g,P,{home=false,trial=false,job='',to=null}={}){
 if(!home&&!trial&&!job&&!to)return null;
 return read({day:g.day,trip:g.visits,home,trial,job,to},g,P)
}
function label(mark){
 if(!mark)return '';
 return '返航 · '+(mark.trial?'潮汐之心':mark.job?'交委托':mark.home?'回老屋':captions[mark.to.id])
}
const api={read,remember,label};
if(node)module.exports=api;else root.TideHomeward=api
})(globalThis);
