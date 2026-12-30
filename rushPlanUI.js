/* 双灶备货单。排菜时先算明白缺哪尾鱼，再由玩家决定何时写进正式备菜单。 */
((root)=>{
'use strict';
function open(g,{panel,icon,action,actLine,notify,confirm,back,buy,start,save,coach}){
 const P=root.Port,R=root.TideRush,C=root.TideCounter;
 const foods=P.food,stock=g.stock,recipes=P.recipes(g);
 let draft=(g.rush.queue||[]).slice(),choosing=-1;
 const same=()=>JSON.stringify(draft)===JSON.stringify(g.rush.queue||[]);
 const held=C.demand(g,'rush');
 const format=(f,n)=>f+(n>1?' × '+n:'');
 const names=ns=>ns.map((n,i)=>n?format(P.fish[i],n):'').filter(Boolean).join('、');
 function persist(){
  if(!same()&&R.reserve(g,P,draft)){draft=(g.rush.queue||[]).slice();save()}
 }
 function quit(){
  if(choosing!==-1){choosing=-1;draw();return}
  if(same()){back();return}
  confirm('新菜序尚未保存','离开会放弃这次改动。之前已存的备货单会保留。','放弃改动',back,draw)
 }
 function place(dish,fish){
  if(draft.length===6||!R.allowed(g,P,dish,fish))return;
  draft.push({dish,fish});choosing=-1;draw()
 }
 function choose(i){
  if(choosing!==-1){if(i>=0&&i<4)place(choosing,i);return}
  if(i<0||i>=6||!recipes[i]||i===5&&!g.soup||draft.length===6)return;
  if(i>0&&i<4){place(i,i);return}
  choosing=i;draw()
 }
 function commit(){
  if(same())return;
  const saved=()=>{persist();draw();notify(draft.length?'已留 '+draft.length+' 桌 · 上菜才扣鱼':'双灶预留已取消')};
  if(!draft.length)confirm('清空备货单','这份菜单不再留鱼。家中库存、熟客单和委托仍保留。','确认清空',saved,draw);
  else saved()
 }
 function draw(){
  const plan=R.schedule(g,P,draft);
  if(!plan)return back();
  const n=draft.length,pick=choosing!==-1;
  const {orders,price,used,sale,missing,ready}=plan;
  const margin=price-sale,loss=margin<0;
  const locked=missing.some((n,i)=>n>0&&root.TideShoals.threshold[i]>g.xp);
  const conflict=C.spent(g,orders,'rush');
  const other=P.total(conflict);
  const vacant=i=>Math.max(0,stock[i]-held[i]-used[i]);
  const area=Array.from({length:6},(_,i)=>{
   const o=orders[i];
   if(!o)return '<div class="sq-free">'+(i+1)+'　空位</div>';
   const remove=()=>{draft.splice(i,1);choosing=-1;draw()};
   return action('<span>'+o.id+'　'+foods[o.dish]+'</span><small>'+o.client+' · '+P.fish[o.fish]+' · '+(o.fav==='light'?'清淡':'香辣')+'</small><b>×</b>',remove,'sq-ticket '+o.fav)
  }).join('');
  const line=P.fish.map((name,i)=>{
   const lost=Math.max(0,used[i]-Math.max(0,stock[i]-held[i]));
   const gap=root.TideShoals.threshold[i]-g.xp;
   const status=pick&&gap>0&&!vacant(i)?'差 '+gap+' XP':lost?'待补 '+lost:'余 '+vacant(i);
   const cell=icon('fish'+i)+'<span>'+(pick?(i+1)+'　':'')+name+'<small>用 '+used[i]+' · '+status+'</small></span>';
   return pick?action(cell,()=>choose(i),'sq-choose '+(lost?'blue':'teal')):'<div class="'+(lost?'sq-lost':'')+'">'+cell+'</div>'
  }).join('');
  const options=foods.map((dish,i)=>{
   const fixed=i>0&&i<4;
   const allowed=recipes[i]&&(i!==5||g.soup);
   const req=['先学菜','先开张','找沉船宝箱','去见海王','学姜汁鱼饭','先用单灶'][i];
   const tip=allowed?(fixed?P.fish[i]:'任选鱼')+' · '+P.menuPrice(g,i)+' 枚':req;
   return action(icon('dish'+i)+'<span>'+(i+1)+'　'+dish+'<small>'+tip+'</small></span>',()=>choose(i),'sq-opt gold',!allowed||n===6)
  }).join('');
  const quote=n?'菜价 '+price+' 枚起　·　比卖鱼'+(loss?'少 ':'多 ')+Math.abs(margin)+' 枚':'可先排菜再下海　·　上桌才扣料';
  const head='<div class="sq-head"><b>预排 '+n+' / 6 桌</b><span class="'+(loss?'sq-loss':'')+'">'+quote+'</span>'+(n&&!pick&&coach?action('试做',()=>coach(orders,draw),'blue'):'')+'</div>';
  const reserved=held.some(Boolean)?'已扣除其他订单的预留。':'';
  const tip=pick?'给「'+foods[choosing]+'」选一尾，按 1 至 4 或点鱼名，缺货也能先排。':
   !n?'按 1 至 6 排菜。煎鱼、姜汁鱼饭和怪味汤可指定鱼种。':
   !ready?'本单还缺'+names(missing)+(locked?'。存好后可从备菜单看升级路线。':'。保存后可用备菜单追鱼。'):
   other?'开火会占用其他单的'+names(conflict)+'，也可先补货。':
   '点菜签可撤桌。保存后，客人和口味跟单保留，上桌才扣料。';
  const desc=pick?'<div class="sq-prompt">'+tip+'</div>':'<div class="sq-tickets">'+options+'</div>';
  const warning=pick?reserved+'想改菜可先取消选鱼。':tip;
  const cook=()=>{
   const begin=()=>{persist();start()};
   if(other)confirm('其他单也要用这批鱼','会用到预留的'+names(conflict)+'。其他订单仍保留，之后需要补货。','仍然开火',begin,draw);
   else begin()
  };
  const controls=pick?actLine(action('取消选鱼',quit,'blue')):actLine(
   action(n?n===1?'左灶补单':'按单开火 · '+n+' 桌':'先排菜',cook,'gold',!ready),
   action(n?'保存菜单':'取消预留',commit,'teal',same()),
   action(same()?'去备菜单':'存好去备鱼',()=>{persist();buy()},'blue',!n),
   action('清空',()=>{draft=[];draw()},'blue',!n),action('返回',quit,'blue'));
  panel('双灶备货单','dish0','<section id="supper-list">'+head+'<div class="sq-tickets">'+area+'</div>'+
   '<div class="sq-fish">'+line+'</div>'+desc+'<div class="sq-note">'+warning+'</div>'+controls+'</section>',quit,true);
  const el=document.querySelector('#supper-list');
  for(const [i,b] of [...el.querySelectorAll('.sq-ticket')].entries()){
   const o=orders[i];b.setAttribute('aria-label','撤下第 '+(i+1)+' 桌　'+foods[o.dish]+' · '+P.fish[o.fish]+' · '+o.client+' · '+(o.fav==='light'?'清淡':'香辣'))
  }
  el.closest('[role="dialog"]').addEventListener('keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey||!/^Digit[1-6]$/.test(e.code)&&e.code!=='Backspace')return;
   e.stopPropagation();e.preventDefault();if(e.repeat)return;
   if(e.code==='Backspace'){if(pick)choosing=-1;else draft.pop();draw();return}
   choose(Number(e.code.at(-1))-1)
  })
 }
 draw()
}
root.TideRushPlanUI={open}
})(globalThis);

