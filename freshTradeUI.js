/* 挑货不移动鲜箱原位，跨页和筛选时保留玩家刚勾过的鱼。 */
((root)=>{
'use strict';
function open(g,{action:a,actLine:bar,form,display,hint,leave,save,sfx,notify,kind:initial=0}){
 const T=TideFreshTrade,B=TideFishBook;
 let page=0,kind=[3,4].includes(initial)?initial:0,order=0,picks=new Set();
 // 数字只在有对应鱼卡时勾选。短页和收款页不能落到通用的数字选项上。
 const numbers=Object.fromEntries(Array.from({length:10},(_,i)=>['Digit'+i,()=>{}]));
 function pages(list,num,show){
  const max=Math.max(1,Math.ceil(list.length/8));
  const current=Math.max(0,Math.min(num,max-1));
  const prev=()=>show(current-1),next=()=>show(current+1);
  const keys={...numbers,PageUp:prev,PageDown:next};
  const arrows=max>1?[a('‹',prev,'blue dp-box-dir',!current),a('›',next,'blue dp-box-dir',current===max-1)]:[];
  return {current,max,keys,arrows,rows:list.slice(current*8,current*8+8)}
 }
 function reset(){picks.clear();page=0;kind=0;list()}
 function markDuplicates(){
  const v=T.view(g);
  if(!v.extra.length){list();return}
  const sum=v.extra.reduce((n,x)=>n+B.price(g,x).total,0);
  const apply=()=>{picks=new Set(v.extra);kind=5;page=0;list()};
  display('勾重复　·　每种余货留一尾','bag','<p>可勾 '+v.extra.length+' 尾，共 '+sum+' 枚。每种余货留下最新的一尾，同时入箱时留个头大的。备菜的 '+v.held+' 尾原样保留。</p>'+
   hint('替换当前勾选后，可以再挑。点「核对」并确认才会卖出。')+
   bar(a('先不换',list,'blue'),a('勾这 '+v.extra.length+' 尾',apply)),list,numbers)
 }
 function list(){
  const v=T.view(g,picks,kind,order);
  picks=new Set(v.picked.map(r=>r.item));
  const setKind=i=>{kind=i;page=0;list()};
  const sort=()=>{order=(order+1)%T.sorts.length;page=0;list()};
  const pager=pages(v.list,page,n=>{page=n;list()});page=pager.current;
  const filters=T.filters.map((name,i)=>a(name+' '+v.counts[i],()=>setKind(i),i===kind?'teal':'blue')).join('');
  const tabs='<div class="ft-pick">'+filters+'</div>';
  const tips=['只列余货，勾选跨页保留。','余货中不能做招牌菜的鱼。','能做招牌菜，开灶仍看配料和条件。','今天还能送给已相识的街坊。','再过一到三个时段就回到原价。','点选中的鱼可取消。'];
  const cards=pager.rows.map((r,i)=>{
   const x=r.item,fish=B.list[x.id];
   const toggle=()=>{if(picks.has(x))picks.delete(x);else picks.add(x);list()};
   pager.keys['Digit'+(i+1)]=toggle;
   const notes=[r.left?'鲜 +'+r.bonus+' 余 '+r.left+' 段':'原价',r.recipes.length?'菜 '+r.recipes.length:'',r.forWhom.length?'礼 '+r.forWhom.length:''].filter(Boolean);
   return a('<i>'+(r.picked?'✓':i+1)+'</i>'+form(x.id)+'<span><b>'+fish.name+'　'+x.cm+' cm</b><small>'+notes.join(' · ')+'</small></span><em>'+r.total+' 枚</em>',toggle,'ft-fish '+(r.picked?'teal':'blue'))
  }).join('');
  const allPicked=pager.rows.every(r=>r.picked);
  const flip=()=>{for(const r of pager.rows)if(allPicked)picks.delete(r.item);else picks.add(r.item);list()};
  const head='<div class="ft-top"><span>'+tips[kind]+'</span><b>勾 '+picks.size+' 尾　·　共 '+v.amount+' 枚</b>'+a(T.sorts[order]+' ↻',sort,'blue')+'</div>';
  const body=cards?'<div class="ft-grid">'+cards+'</div>':'<div class="ft-none">'+(kind===5?'尚未勾选。点可卖或菜料选几尾。':!v.counts[0]?'没有余货。备菜预留的鱼不能卖。':'这一栏没有鱼，试试其他分类。')+'</div>';
  const keys={...pager.keys,KeyF:()=>setKind((kind+1)%T.filters.length),KeyS:sort,KeyX:flip,KeyC:()=>{if(picks.size)confirm()}};
  const actions=bar(a('回鲜箱',leave,'blue'),...pager.arrows,a(allPicked&&cards?'撤本页':'勾本页',flip,'teal',!cards),
   a('勾重复',markDuplicates,'blue',!v.extra.length),a('清勾选',reset,'blue',!picks.size),a('核对 '+picks.size+' 尾',confirm,'gold',!picks.size));
  display('鲜箱挑货　·　已留 '+v.held+' 尾　'+(page+1)+' / '+pager.max,'bag',tabs+head+body+actions,leave,keys);
  document.querySelectorAll('.ft-fish,.ft-pick button').forEach(el=>el.setAttribute('aria-pressed',String(el.classList.contains('teal'))))
 }
 function confirm(){
  const offer=T.ticket(g,[...picks]);
  if(!offer){list();notify('可卖的鱼有变化，请重新勾选。');return}
  const finish=()=>{
   const cash=T.settle(g,offer);if(!cash){list();notify('鱼货或价格有变化，请重新核对余额。');return}
   Port.log(g,'鲜箱挑货 · '+offer.lines.length+' 尾 +'+cash+' 枚');save();sfx('coin');picks.clear();leave();notify('卖出 '+offer.lines.length+' 尾，收入 '+cash+' 枚')
  };
  function check(index=0){
   const pager=pages(offer.lines,index,check);
   const items=pager.rows.map(r=>'<div class="ft-invoice">'+form(r.id)+'<span><b>'+B.list[r.id].name+'　'+r.cm+' cm</b><small>鲜箱第 '+(r.order+1)+' 格 · '+(r.bonus?'鲜价 +'+r.bonus:'原价')+'</small></span><em>'+r.total+' 枚</em></div>').join('');
   const title='<div class="dp-state"><b>卖 '+offer.lines.length+' 尾　'+offer.amount+' 枚（含鲜价 '+offer.bonus+'）</b><span>留菜 '+offer.held+' 尾　·　卖后余 '+(offer.size-offer.lines.length)+' 尾</span></div>';
   const tips='有 '+offer.meal+' 尾能当菜料，'+offer.gifts+' 尾今天能送礼。核对全部 '+offer.lines.length+' 尾后再卖。';
   display('核对交货　'+(pager.current+1)+' / '+pager.max,'coin',title+'<div class="ft-grid">'+items+'</div>'+hint(tips)+
    bar(a('再挑一下',list,'blue'),...pager.arrows,a('确认卖出 '+offer.amount+' 枚',finish)),list,pager.keys)
  }
  check()
 }
 list()
}
root.TideFreshTradeUI={open}
})(globalThis);
