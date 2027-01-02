/* 今日卡只读真实业务记录。简洁界面分批展示，经典全览、玩法手册始终可达。 */
((root)=>{
'use strict';
const sum=a=>a.reduce((s,v)=>s+v,0);
const row=(title,done,target)=>({title,done:!!done,target});
function today(g){
 const now=g.ledger?.[0]?.day===g.day?g.ledger[0]:null;
 const caught=now&&(sum(now.fish.sea)||now.deepIn),meal=now&&(sum(now.plates)||sum(now.special)||now.barter);
 if(g.sold<2||g.day===1&&!g.served&&!g.shop&&!g.said.includes('1.3')){
  return [row('捕一尾',g.sold||sum(g.stock)||caught,'dive'),row('交第一尾',g.sold,'chef'),row(g.sold===1&&!sum(g.stock)?'再捕一尾':'学煎鱼',g.sold>=2,g.sold===1&&!sum(g.stock)?'dive':'chef')]
 }
 if(!g.served)return [row('学煎鱼',g.sold>=2,'chef'),row('修好灶台',g.shop,'house'),row('开第一桌',g.served,'shop')];
 if(!g.gift)return [row('开第一桌',g.served,'shop'),row('见船工',g.family,'guest'),row('送别父子',g.gift,'guest')];
 if(!g.route){
  if(g.trial)return [row('试用潮汐之心',true,'dive'),row('长桌宴',g.feast,'guest'),row('选择归宿',g.route,'guest')];
  if(g.traced)return [row('查清排污',true,'ship'),row('击退锈潮号',g.heart,'ship'),row('试用潮汐之心',g.trial,'dive')];
  if(!g.lit)return [row('见海王',g.king,'dive'),row('找鱼灯',g.lamp,'dive'),row('挂鱼灯',g.lit,'shop')];
  if(!g.letter||!g.buckle)return [row('等到明早',g.day>g.lit,'house'),row('取信',g.letter,'dive'),row('拿网扣',g.buckle,g.gift==='sent'?'house':'dive')];
  return [row('解锁声波炮',g.xp>=30,'dive'),row('救巨鱼',g.rescued,'dive'),row('查清排污',g.traced,'ship')]
 }
 const met=g.bonds.people.some(p=>p.gave===g.day||p.seen===g.day);
 return [row('出海带鱼',caught,'dive'),row('问候街坊',met,'friends'),row('上菜一份',meal,'shop')]
}
function level(g){
 if(g.route||g.heart)return 4;
 return Math.min(4,g.day)
}
function keys(g){
 const stage=level(g),set=new Set(['Q','P','U','?','/']);
 if(stage>=2||g.sold>=2)for(const k of ['J','B','Z','H'])set.add(k);
 if(g.sold>=2)for(const k of ['O','L','M'])set.add(k);
 if(g.shop&&g.served)for(const k of ['T','G','V','R','Shift+R'])set.add(k);
 if(stage>=3)for(const k of ['Y','K','Shift+K','X','C','Shift+Z','F','I'])set.add(k);
 if(g.route){set.add('N');set.add('Shift+N')}
 return set
}
function groups(g,all,more=false){
 const stage=level(g);
 if(more||stage>=4)return all;
 const visible=new Set(['bag','gohome','slots','help','menu','preferences','compact','forecast']);
 if(stage>=2||g.sold>=2)for(const k of ['book','ledger','journey'])visible.add(k);
 if(g.sold>=2)for(const k of ['board','agenda','chart'])visible.add(k);
 if(g.shop&&g.served)for(const k of ['regulars','rush','renewal','furnish','prep','visitors','festival'])visible.add(k);
 if(stage>=3)for(const k of ['week','deep','species','coast','album','people','friends','neighbors','collection'])visible.add(k);
 const shortcuts=keys(g);
 return all.map(group=>({...group,items:group.items.filter(i=>visible.has(i.id)).map(i=>shortcuts.has(i.key)?i:{...i,key:''})})).filter(gr=>gr.items.length)
}
function quick(g,goal){
 // 开张前让两个主按钮跟着进度变，空篓时仍能去老摊主看鱼价。
 if(g.sold<2)return [['dive','下海'],['chef',g.sold?'再交一尾':'交鱼']];
 const name={house:'修老屋',shop:'去开摊',guest:'去长凳',dive:'下海',chef:'交鱼',ship:'去船坞'};
 return goal==='dive'?[['dive','下海'],['chef','交鱼']]:[[sum(g.stock)?'chef':'dive',sum(g.stock)?'交鱼':'下海'],[goal,name[goal]]].map((v,i)=>i===0&&v[0]===goal?['dive','下海']:v)
}
function tasks(g){
 const list=today(g),next=list.findIndex(q=>!q.done);
 return list.map((q,i)=>({...q,disabled:q.done||level(g)===1&&i!==next}))
}
function checklist(g){
 return today(g).map(q=>'<span class="'+(q.done?'checked':'')+'">'+(q.done?'✓ ':'○ ')+q.title+'</span>').join('')
}
const api={today,tasks,level,keys,groups,quick,checklist};
if(typeof module!=='undefined')module.exports=api;else root.TideFirstHour=api
})(globalThis);
