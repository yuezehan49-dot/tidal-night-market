/* 给面摊分鱼时的试算。先留预订，再按玩家选择多留一尾。金额够时优先少卖，尾数相同时少超额。 */
((root)=>{
'use strict';
const C=typeof module!=='undefined'?require('./counter'):root.TideCounter;
function goals(g,P){
 if(!g.sold)return [];
 const result=[];
 function add(id,title,icon,effect,place='house',cost=P.cost[id]){
  result.push({id,title,icon,effect,place,cost})
 }
 if(!g.shop)add('shop','一楼开摊','dish0','修好灶台就能开张，第一单用任意一尾鱼。');
 if(!g.home)add('home','二楼安家','sun','补好屋顶，单趟多带三尾。');
 if(!g.home&&!g.shop)add('both','两层一起攒','lamp','两层都够，去老屋自己选先修哪层。','house',P.cost.shop+P.cost.home);
 if(P.canBarter(g))add('roof','折饭补屋','bowl','先付材料钱，再做十顿葱香煎鱼抵工钱。','house',P.roofTerms.materials);
 if(!g.tank)add('tank','备用气瓶','shell','每次潜水多 22 秒。','ship');
 if(!g.bag)add('bag','加宽鱼篓','bag','单趟多带五尾，深潜可装六尾。','ship');
 if(!g.crew&&g.served)add('crew','雇用阿涛','net','伙计每天带回三尾鱼，可另行排班。','ship');
 return result
}
function option(g,P,id,saveOne=true){
 const goal=goals(g,P).find(q=>q.id===id);
 if(!goal)return null;
 const {held,extra,need:reserved}=C.pantry(g),loose=P.total(extra),keep=Number(!!saveOne&&loose>0);
 const minimum=Number(g.sold===1),need=Math.max(0,goal.cost-g.coins);
 // 目标最高 84 枚，多于七尾即使全是银鳞鱼也足够。无需逐尾枚举长期存货。
 const n=Math.min(loose-keep,Math.max(minimum,Math.ceil(need/Math.min(...P.price))));
 const counts=extra.map(()=>0);
 let best=null;
 function consider(i,left,value){
  if(i<counts.length){
   for(let k=0;k<=Math.min(left,extra[i]);k++){
    counts[i]=k;consider(i+1,left-k,value+k*P.price[i])
   }
   return
  }
  const units=n-left,short=Math.max(0,need-value),lesson=units<minimum;
  const score=[Number(lesson),short,units,value];
  const j=best?score.findIndex((v,i)=>v!==best.score[i]):-1;
  if(!best||j>=0&&score[j]<best.score[j])best={score,qty:counts.slice(),short,lesson}
 }
 consider(0,n,0);
 const bill=C.quote(g,P,best.qty),after=g.coins+bill.income;
 // 按只补银鳞鱼试算。它可以替换之前留下的贵鱼。未交付的银鳞鱼预约也要先补满。
 const silver=P.price[0],cash=extra.reduce((n,m,i)=>n+m*P.price[i],0),leave=Number(!!saveOne);
 const already=!best.lesson&&!best.short;
 const more=already?0:Math.max(0,reserved[0]-held[0])+Math.max(1,minimum+leave-loose,Math.ceil((need-cash+silver*leave)/silver));
 return {goal,need,keep,more,held:P.total(held),loose,qty:best.qty,bill,after,left:loose-bill.units,
  enough:!best.lesson&&!best.short,short:best.short,lesson:best.lesson,surplus:after-goal.cost}
}
// 刚学会煎鱼，还没修第一层。把安家与开摊放在同一笔余额上比较，能留鱼就留。
function firstRepairs(g,P){
 if(g.sold<2||g.shop||g.home||g.coins>=P.cost.shop)return [];
 return ['home','shop'].map(id=>{
  const safe=option(g,P,id,true),saveOne=safe.enough;
  const p=saveOne?safe:option(g,P,id,false);
  const n=p.bill.units;
  const line=p.enough?n?'卖 '+n+' 尾，修完余 '+p.surplus+' 枚':'不用卖鱼，余 '+p.surplus+' 枚':
   (n?'卖 '+n+' 尾还':'还')+'差 '+p.short+' 枚';
  return {id,plan:p,saveOne,line}
 })
}
// 修好灶台只花钱，真正接第一桌还需一尾。预估只用没被预订的鱼，不替玩家锁单。
function opening(g,P){
 if(g.sold<2||g.served)return null;
 const {extra,need,held}=C.pantry(g),loose=P.total(extra);
 const working=g.shop||g.coins>=P.cost.shop;
 if(working){
  const more=loose?0:Math.max(0,need[0]-held[0])+1;
  const line=loose?(g.shop?'鱼已备好，任意一尾都能做煎鱼。':'不用再卖鱼。修好灶台就能接第一桌。'):
   (g.shop?'灶台已修好。':'修灶钱已够。')+(more>1?'先补预订，再留一尾给第一桌。':'第一桌还差一尾鱼。');
  return {ready:!!loose,canBuild:true,loose,units:0,left:loose,more,short:0,line,
   next:!loose?'fish':g.shop?'cook':'build'}
 }
 const safe=option(g,P,'shop',true);
 if(safe.enough){
  const {units,income}=safe.bill;
  const dish=safe.left===1?'一尾'+P.fish[extra.findIndex((n,i)=>n>safe.qty[i])]:' '+safe.left+' 尾鱼';
  return {ready:true,canBuild:true,loose,units,left:safe.left,more:0,short:0,next:'sell',
   line:'卖 '+units+' 尾得 '+income+' 枚，够修灶，留'+dish+'做菜。'}
 }
 const now=option(g,P,'shop',false),more=safe.more;
 const line=(now.enough?'全卖够修灶，第一桌就没鱼了。':loose?'卖完还差 '+now.short+' 枚。':'修灶还差 '+now.short+' 枚。')+
  '再捕 '+more+' 尾银鳞鱼，够修灶并留一尾。';
 return {ready:false,canBuild:now.enough,loose,units:now.bill.units,left:now.left,more,short:now.short,line,next:'fish'}
}
function effect(d,loose){
 if(!loose&&(d.id==='shop'||d.id==='both'))return '修灶钱已够，开张还需再捕一尾鱼。';
 return d.effect
}
function shopTip(g,P,p,keep){
 if(!keep||!p||p.goal.id!=='shop'||g.sold<2||g.served)return null;
 if(p.enough&&p.left)return {ready:true,receipt:p.bill.units?'卖 '+p.bill.units+' 尾得 '+p.bill.income+' 枚，修好灶台余 '+p.surplus+' 枚、'+p.left+' 尾鱼。':'钱已够，另有 '+p.left+' 尾鱼可开第一桌。',label:p.bill.units?'卖 '+p.bill.units+' 留 '+p.left+' · 可开张':'钱鱼齐了 · 可开张',
  note:'修好灶台，还能留 '+p.left+' 尾做菜。'};
 const more=Math.max(1,p.more);
 return {ready:false,label:p.enough?'钱已够 · 首桌缺鱼':'留鱼开张 · 补 '+more+' 尾银鳞',
  note:p.enough?'钱已够修灶。第一桌还得留一尾鱼。':'再捕 '+more+' 尾银鳞鱼就能修灶，并留一尾给第一桌。'}
}
// 交货后才写这一张单。金额、赠葱和卸货只读已发生的流水，重开不再执行交易。
const saleText=money=>'给面摊送鱼，收入 '+money+' 枚';
const herbText='老摊主塞了把葱花 · 下一份收费菜加 5 枚';
function receipt(g,P,q=g.afterSale){
 if(!q)return null;
 const fail=()=>{throw TypeError('面摊交货单与当日流水不符')};
 if(typeof q!=='object'||Array.isArray(q)||Object.keys(q).length!==6||
    q.day!==g.day||g.period==='day'||q.coins!==g.coins||q.sold!==g.sold||typeof q.keep!=='boolean'||
    !Array.isArray(q.qty)||q.qty.length!==4||g.afterDive)fail();
 const goal=goals(g,P).find(d=>d.id===q.id),row=g.ledger?.[0];
 if(!goal||row?.day!==g.day||!q.qty.every((n,i)=>Number.isSafeInteger(n)&&n>=0&&n<=row.fish.sold[i]))fail();
 const units=P.total(q.qty),old=q.sold-units,money=q.qty.reduce((s,n,i)=>s+n*P.price[i],0);
 if(!units||old<1||money>row.money.sale||money>g.coins||money>g.revenue)fail();
 const prefix='第 '+q.day+' 天 · ';
 const giftHerb=g.journal[0]===prefix+herbText;
 const delivered=!!g.journal[Number(giftHerb)]?.startsWith(prefix+'阿涛卸货 · ');
 if(giftHerb&&(g.neighbors.herb!==1||g.neighbors.first+1!==g.day)||
    delivered&&(!g.crew||g.crewLast!==g.day||P.total(row.fish.crew)!==3)||
    g.journal[Number(giftHerb)+Number(delivered)]!==prefix+saleText(money))fail();
 // 只有第二次供货的教学、紧接着的幕间或开摊后的卖鱼对白可以盖在交货单前面。
 const p=g.passage,lesson=old===1;
 if(p&&(!lesson||!(['lesson','board','learned'].includes(p.step)||p.step==='interlude'&&p.n===1)))fail();
 if(g.pending.length){
  const k=g.pending[0],all=P.total(g.stock)===(delivered?3:0);
  if(g.pending.length!==1||g.said.includes(k)||(lesson?k!=='1.3':!g.shop||k!==(all?'2.2-全卖':'2.2-留鱼')))fail()
 }
 const item={id:q.id,keep:q.keep,day:g.day,coins:g.coins,sold:g.sold,qty:q.qty.slice()};
 return {item,goal,units,old,money,delivered,giftHerb}
}
function remember(g,P,plan,qty){
 const item={id:plan.id,keep:plan.keep,day:g.day,coins:g.coins,sold:g.sold,qty};
 return receipt(g,P,item).item
}
const api={saleText,herbText,receipt,remember,goals,option,firstRepairs,opening,shopTip,effect};
if(typeof module!=='undefined')module.exports=api;else root.TidePierBudget=api
})(globalThis);
