/* 船票只展示游客期望。所有正式动作仍在两口灶中完成。 */
((root)=>{
'use strict';
function open(g,ops,initial=-1){
 const {action:a,actLine:bar,icon,hint,panel,back,player,dismiss,steady,visit,run,coach,tell}=ops;
 const V=TideVisitors,Y=TideRevival,P=Port,v=g.visitors;
 const face=o=>'<canvas width="47" height="46" data-port-face="'+o.role+'" data-checked="'+Number(!!o.last)+'" aria-hidden="true"></canvas>';
 const taste=o=>o.fav==='light'?'清淡':'香辣';
 const total=V.capacity(g);
 const start=initial>=0&&initial*6<total?initial:total===12&&V.today(g,0).length===6?1:0;
 let wave=start,sel=null,swap=[];
 const report=()=>V.plan(g,P,wave,sel,swap);
 const set=(list)=>{sel=list.ticket.ids.slice();swap=list.ticket.swap.slice();board()};
 const reset=(w=wave)=>{wave=w;sel=null;swap=[];board()};
 function show(title,ic,body,exit,keys={}){
  panel(title,ic,'<div class="rv-panel vo-panel">'+body+'</div>',exit,true);
  const u=document.querySelector('.vo-panel'),banner=u.querySelector('.vo-banner')?.getContext('2d');
  const faces=Array.from(u.querySelectorAll('[data-port-face]'),el=>[el.getContext('2d'),el.dataset.portFace,el.dataset.checked==='1']);
  let clock=0,last=-1;
  const tick=dt=>{
   clock+=dt;if(last>=0&&(steady||clock-last<.09))return;last=clock;
   if(banner)TideVisitorArt.banner(banner,g,wave,clock);
   for(const [c,role,paid] of faces)TideVisitorArt.face(c,role,clock,paid)
  };
  tick(0);player({tick,pause(){},keydown(e){
   if(!Object.hasOwn(keys,e.code))return false;
   if(!e.repeat)keys[e.code]();return true
  }})
 }
 function board(){
  const d=report();
  if(!d){back();return}
  const {cards,held,stubs,any,needed,orders,pending,ready,price,offer,ticket}=d;
  const toWave=()=>reset(wave?0:1),number=orders.length,free=P.total(d.extra),kept=P.total(held);
  const first='<canvas width="202" height="64" class="vo-banner" aria-hidden="true"></canvas>';
  const stats='<section><b>'+V.dock(g,wave)+'　·　第 '+(wave+1)+' 班　'+stubs.length+' / 6</b><small>第 '+g.day+' 天　·　空闲鱼 '+free+' 尾　留单 '+kept+' 尾</small></section>';
  const nav=total===12?a(wave?'上一班':'下一班',toWave,'blue'):'';
  const top='<div class="vo-head">'+first+stats+nav+a('票根',book,'blue')+'</div>';
  const seats=cards.map((o,j)=>{
   const loaded=o.last;
   const label=loaded?'已上桌　+'+loaded.earned:o.take?taste(o)+(o.changed?' · 改单 +':' · +')+o.fee:'本轮跳过';
   const state=loaded?'teal':o.lack?'red':o.take?'gold':'blue';
   return a(face(o)+'<span><b>'+(j+1)+' '+P.food[o.dish]+'</b><small>'+o.client+' · '+(loaded?'★'.repeat(loaded.quality):o.lack?'缺原料':o.take?P.fish[o.fish]:'待选')+'</small><small>'+label+'</small></span>',()=>detail(j),'vo-card '+state)
  }).join('');
  const menu='<div class="vo-grid">'+seats+'</div>';
  const msg=!pending.length?'本班已上齐。'+(total===12&&V.today(g,wave?0:1).length<6?'可切换到另一班。':'明天再来看看。'):
   !number?'先点一张票选桌，或选「按现货配」。':ready?'已选 '+number+' 桌　·　菜价 '+price+' 枚起　·　三星合口加价共 '+offer+' 枚':
   '还缺 '+[...needed.map((n,i)=>n?P.fish[i]+' × '+n:'').filter(Boolean),...(any?['任意鱼 × '+any]:[])].join('、')+'　·　点票可换菜';
  const controls=bar(a('返回',back,'blue'),a('下海备鱼',()=>visit('supply',()=>reset()),'blue'),
   ...(pending.length?[a('按现货配',()=>set(V.recommend(g,P,wave)),'teal',!free),a('全选',()=>reset(),'teal'),
    a(number?'开火 · '+number+' 桌':'先选桌',()=>run(ticket),'gold',!ready)]:[a('夜市账本',()=>visit('ledger',board),'teal')]));
  const keys={...Object.fromEntries(cards.map((_,j)=>['Digit'+(j+1),()=>detail(j)])),KeyL:book};
  if(total===12)keys.KeyQ=toWave;
  if(ready)keys.KeyT=()=>run(ticket);
  show('游客船班　·　'+(total===12?TideRevival.eventOn(g)?'满月双班':'招牌双班':'岛屿晚市'),'anchor',top+menu+'<div class="vo-msg">'+msg+'</div>'+controls,back,keys)
 }
 function detail(j){
  const d=report(),o=d.cards[j],slot=o.slot,m=o.last;
  const arr=(a,id)=>a.includes(id)?a.filter(i=>i!==id):[...a,id].sort((x,y)=>x-y);
  const toggle=()=>{sel=arr(d.ticket.ids,slot);board()};
  const alter=()=>{swap=arr(swap,slot);if(!o.take)sel=arr(d.ticket.ids,slot);board()};
  const request=P.food[o.requested]+'　·　'+taste(o);
  const raw=o.fish==null?o.dish>=1&&o.dish<=3?P.fish[o.dish]:'任意鱼':P.fish[o.fish];
  const title='<div class="vo-order">'+face(o)+'<div><h3>'+o.client+'点了'+request+'</h3><p>'+
    (m?P.food[m.dish]+'　'+P.fish[m.fish]+'　·　'+'★'.repeat(m.quality)+(m.matched?'　合口':'　偏味'):
      '备菜　'+P.food[o.dish]+'　·　'+raw+'一尾'+(o.lack?'，还需补货':''))+'</p></div></div>';
  const msg=m?'这桌共收 '+m.earned+' 枚，含游客加价 '+m.bonus+' 枚、连桌小费 '+m.tip+' 枚。':
   (o.available?'可按原单做，也可和客人商量改煎鱼。':'原菜还未学会，客人同意改吃煎鱼。')+
   '口味对，三星另付 '+o.fee+' 枚，二星减半。一星或口味偏了只付菜钱。';
  const stock='现在可用　'+d.extra.map((n,i)=>P.fish[i]+' '+n).join('　');
  const controls=bar(a('回船票',board,'blue'),...(m?[a('看全部票根',book,'teal')]:[
   a(o.take?'先不接这桌':'加上这桌',toggle,'teal'),
   ...(o.available&&o.requested?[a(o.changed?'照原单':'换煎鱼',alter,'teal')]:[]),
   a('只接这桌',()=>{sel=[slot];board()})]));
  show('第 '+(wave+1)+' 班　·　'+(j+1)+' 号船票','book',title+'<p>'+msg+'</p>'+hint(stock)+controls,board)
 }
 function book(){
  const rows=V.today(g,wave).map(m=>{
   const q=V.guest(g,m.slot);
   return '<section class="vo-stub"><b>'+(m.slot%6+1)+'　'+q.client+'</b><span>'+P.food[m.dish]+'</span><span>'+'★'.repeat(m.quality)+(m.matched?' ✓':' ×')+'</span><span>加价 '+m.bonus+'</span><b>实收 '+m.earned+'</b></section>'
  }).join('');
  const paid=v.today.reduce((s,m)=>s+m.earned,0);
  const summary='<h3>今天 '+v.today.length+' / '+total+' 桌　·　收到 '+paid+' 枚</h3>';
  show('班船票根　·　第 '+(wave+1)+' 班','book',summary+(rows||'<p>本班还没有上菜。每上一桌菜，留一张票根。</p>')+
   hint('历次共 '+v.count+' 桌，三星合口 '+v.perfect+' 桌，接满 '+v.waves+' 班，游客加价 '+v.bonus+' 枚。')+
   bar(a('回船票',board,'blue'),...(total===12?[a('另一班',()=>{wave=wave?0:1;sel=null;swap=[];book()},'teal')]:[]),a('夜市账本',()=>visit('ledger',book))),board)
 }
 function settle(state){
  const total=state.earned,extra=state.receipts.reduce((s,m)=>s+m.bonus,0),table=state.receipts.reduce((s,m)=>s+(m.street||0),0);
  const lines=state.receipts.map(m=>'<div>'+icon('dish'+m.order.dish)+'<span>'+(m.order.slot%6+1)+'　'+m.order.client+'</span><small>'+
   '★'.repeat(m.quality)+(m.matched?' ✓':' ×')+'　+'+(TideChef.net(m)+m.tip)+'</small></div>').join('');
  const done=state.ended,remaining=6-V.today(g,wave).length,more=V.vacancy(g);
  const slip=TideMealReceipt.shift(state);
  const mark=()=>ops.receiptHeading('实收 '+TideChef.shiftNet(state)+' 枚　·　上桌 '+state.receipts.length+' / '+state.orders.length+' 份',slip,draw);
  const detail='<p>菜钱 '+(total-extra-table-state.tips)+'　·　游客加价 '+extra+'　·　连桌小费 '+state.tips+(table?'　·　街坊加赏 '+table:'')+(state.fees?'　·　厨师工钱 −'+state.fees:'')+'</p>';
  const desc=remaining?'这班还剩 '+remaining+' 位。未上桌的鱼留在家中，今天还可接着做。':more?'本班已齐，另一班还有 '+more+' 位在等。':'今天的客人都吃饱了。换日后再来接新客。';
  const next=()=>{if(!remaining&&more)wave=wave?0:1;sel=null;swap=[];board()};
  const draw=()=>show('游客船班　·　'+(done?'本轮上齐':'提前收摊'),'coin',mark()+'<div class="double-row">'+lines+'</div>'+detail+hint(desc)+
   bar(a('回到码头',dismiss,'blue'),a('火候复盘',()=>coach(state.orders,draw,state),'blue'),a('看票根',book,'teal'),
    a(remaining?'接着做':more?'接另一班':'回船票',next)),next);
  sel=null;swap=[];draw()
 }
 if(ops.paid){settle(ops.paid);return}
 if(!total){tell('声望四级开放每日班船，满月可先挂灯接待两班。');back();return}
 if(ops.tickets)book();else board()
}
root.TideVisitorUI={open}
})(globalThis);
