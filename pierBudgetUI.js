/* 一张比较几种开销的报价单。只有玩家在原有的「自选分鱼」确认时才交货。 */
((root)=>{
'use strict';
const M=root.TidePierBudget;
function open(g,P,{a,bar,icon,panel,player,go,back,sell,selected,saveOne,sea=null}){
 const goals=M.goals(g,P);
 if(!goals.length){back();return}
 let id=goals.some(o=>o.id===selected)?selected:goals.find(o=>o.cost>g.coins)?.id||goals[0].id;
 let keep=saveOne??!g.served;
 const change=i=>{if(goals[i]){id=goals[i].id;show()}};
 const toggle=()=>{keep=!keep;show()};
 function show(){
  const options=goals.map(o=>M.option(g,P,o.id,keep)),p=options.find(q=>q.goal.id===id),d=p.goal;
  const pick=options.map((q,i)=>{
   const cost=q.goal.cost,off=q.goal.id!==id;
   const line=q.lesson?'尚需供货':!q.need?'钱已够':q.short?'还差 '+q.short+' 枚':'卖 '+q.bill.units+' 尾够';
   return a(icon(q.goal.icon)+'<span><b>'+q.goal.title+'</b><small>'+cost+' 枚　·　'+line+'</small></span>',()=>change(i),'pc-goal '+(off?'blue':'teal'))
  }).join('');
  const head='<div class="pc-header"><span>余鱼 '+p.loose+' 尾　·　订单已留 '+p.held+' 尾</span>'+
    a(keep?'✓ 另留一尾':'不另留鱼',toggle,keep?'teal':'blue')+'</div>';
  const fish=p.qty.flatMap((n,i)=>n?['<span>'+icon('fish'+i)+P.fish[i]+' × '+n+'</span>']:[]);
  const other=keep&&M.option(g,P,id,false).enough;
  const opening=M.shopTip(g,P,p,keep);
  const note=opening?opening.note+(other&&!p.enough?'不留鱼也可先修灶。':''):p.enough?M.effect(d,p.left):'只补银鳞鱼，再捕 '+p.more+' 尾够用。'+(other?'取消另留也能凑够。':p.lesson?'还需再供一次鱼学菜。':keep?'已算进另留的一尾。':'');
  const rest=p.short?'还差 '+p.short+' 枚':p.lesson?'还需学菜':'办完余 '+p.surplus+' 枚';
  const body='<div class="pc-card"><b>'+d.title+'　'+d.cost+' 枚</b><div class="pc-wages">现有 '+g.coins+'　＋　鱼钱 '+p.bill.income+'　＝　'+p.after+' 枚</div>'+
   '<div class="pc-fish">'+(fish.join('')||'<span>'+(p.enough?'不用卖鱼':'没有可卖的余鱼')+'</span>')+'</div>'+
   '<div class="pc-count">卖 '+p.bill.units+' 尾　·　余鱼 '+p.left+' 尾　·　'+rest+'</div><p>'+note+'</p></div>';
  const more=()=>go(null,{id,keep});
  const foot=sea?'按现在返港试算，含刚捕的 '+sea.fish+' 尾'+(sea.crew?'和阿涛的三尾':'')+'。不卖鱼、不扣款。':p.bill.units?'先少卖几尾，再少超额。点「去分鱼」可改数量，确认后才交货。':'预订不动。修缮和采购都要到现场自己决定。';
  const next=sea?a('跟着这个目标',()=>sea.apply({id,keep})):p.bill.units?a('去分鱼 · '+p.bill.units+' 尾',()=>sell(p.qty,{id,keep})):
   p.enough?a(d.place==='house'?'去老屋':'去船坞',()=>go(d)):a('下海补鱼',more);
  panel(sea?'水下试算　·　暂停潜水':'面摊试算　·　'+(g.sold<2?'再供一次就能学菜':'按需要分鱼'),'coin',head+
   '<div class="pc-board"><div class="pc-goals">'+pick+'</div>'+body+'</div><div class="pc-tip">'+foot+'</div>'+
   (sea?bar(a('返回',back,'blue'),...(sea.tracked?[a('收起目标',()=>sea.apply(null),'teal')]:[]),next):
    bar(a('回面摊',back,'blue'),...(p.bill.units||p.enough?[a('再下海',more,'teal')]:[]),next)),back,true);
  document.querySelectorAll('.pc-goal').forEach((el,i)=>el.setAttribute('aria-pressed',String(goals[i].id===id)));
  player({pause(){},tick(){},keydown(e){
   if(e.code==='KeyL'){if(!e.repeat)toggle();return true}
   if(/^Digit[0-9]$/.test(e.code)){if(!e.repeat)change(+e.code.at(-1)-1);return true}
   return false
  }})
 }
 show()
}
root.TidePierBudgetUI={open}
})(globalThis);
