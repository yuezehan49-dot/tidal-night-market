/* 每份菜只把实际上桌那一刻的报价带进小票。任何页面都不能改钱、动鱼或再给小费。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined',P=node?require('./model'):root.Port,L=node?require('./ledger'):root.TideLedger;
const cycle=node?require('./marketCycle'):root.TideMarketCycle;
const menu={base:'原菜价',memory:'潮汐记忆',study:'菜谱研发',flat:'固定定价',medal:'图鉴加价',rank:'声望与定价',tide:'主打调价',event:'夜市事件',hot:'当日涨价',heat:'火候',flavor:'合口味',herbs:'葱花'};
const awards={street:'街坊加赏',loyal:'熟客赏钱',loyalExtra:'熟客加成',chain:'连桌小费',pair:'双锅齐出',rushExtra:'双灶加成',tourist:'游客加价',daily:'当班报酬'};
const categories=['meal','loyal','rush','streetTip','tourist','daily'];
const add=obj=>Object.values(obj).reduce((s,n)=>s+n,0);
const sum=(parts,keys)=>Object.fromEntries(keys.map(k=>[k,parts.reduce((n,row)=>n+row[k],0)]));
const natural=n=>Number.isSafeInteger(n)&&n>=0;
function plate(item){
 const {quote:q,fish,dish,quality,matched,client='',seat=1,loyal=0,loyalBase=0,tip=0,baseTip=0,pair=false,tourist=0,daily=0,amount}=item;
 if(!q?.pricing||!Number.isInteger(dish)||!P.food[dish]||!Number.isInteger(fish)||!P.fish[fish]||
    ![1,2,3].includes(quality)||typeof matched!=='boolean'||!natural(amount))return null;
 const {base,rank,medal,hot}=q.pricing;
 const money={base,tide:q.pricing.tide??0,event:q.pricing.event??0,memory:q.pricing.memory||0,study:q.pricing.study||0,flat:q.pricing.flat||0,medal,rank,hot,heat:q.heat,flavor:q.flavor,herbs:q.herbs,street:q.street||0,
  loyal:loyalBase,loyalExtra:loyal-loyalBase,chain:baseTip-(pair?6:0),pair:pair?6:0,rushExtra:tip-baseTip,tourist,daily};
 const ledger={meal:q.earned-money.street,loyal:loyalBase,rush:baseTip,
  streetTip:money.street+money.loyalExtra+money.rushExtra,tourist,daily};
 if(!Object.entries(money).every(([k,v])=>k==='tide'?Number.isInteger(v)&&v>=-4&&v<=18:k==='event'?Number.isInteger(v)&&v>=-5&&v<=12:natural(v))||!Object.values(ledger).every(natural)||add(money)!==amount||add(ledger)!==amount)return null;
 const sale=P.price[fish];
 const fee=item.assist?.fee||0;
 return {...(item.assist?{assist:item.assist,fee,net:amount-fee}:{}),...(item.wait?{wait:item.wait}:{}),dish,client,seat,fish,quality,matched,money,ledger,amount,sale,margin:amount-sale-fee}
}
function batch(items,total,preview=false){
 if(!items?.length||items.length>6||items.some(m=>!m))return null;
 const amount=items.reduce((v,m)=>v+m.amount,0),sale=items.reduce((v,m)=>v+m.sale,0);
 if(total!==amount)return null;
 const money=sum(items.map(m=>m.money),[...Object.keys(menu),...Object.keys(awards)]);
 const ledger=sum(items.map(m=>m.ledger),categories);
 const fee=items.reduce((a,b)=>a+(b.fee||0),0);
 return {items,summary:{money,ledger,amount,sale,margin:amount-sale-fee,...(fee?{fee,net:amount-fee}:{})},preview}
}
function single(meal,order){
 if(!meal?.quote||!order)return null;
 const {quote,matched,quality,earned,tip=0,loyalBase=0}=meal;
 const {dish,fish,client,daily=0,preview=false}=order;
 const amount=earned+daily;
 return batch([plate({assist:meal.assist,wait:meal.wait,quote,dish,fish,client,quality,matched,loyal:tip,loyalBase,daily,amount})],amount,preview)
}
function practice(result,bill,order){
 if(!bill?.pricing||!result||!order)return null;
 return single({quote:bill,matched:!!bill.flavor,quality:result.quality,earned:bill.earned},{...order,preview:true})
}
function shift(state){
 if(!state?.receipts?.length||state.trial)return null;
 const rows=state.receipts.map(m=>{
  const {order:o,quality,matched,quote,loyal,loyalBase,tip,baseTip,pair,bonus,earned}=m;
  return plate({assist:m.assist,wait:m.wait,quote,dish:o.dish,fish:o.fish,client:o.client,seat:o.slot==null?o.id:o.slot%6+1,
   quality:m.wait?.quality??quality,matched,loyal,loyalBase,tip,baseTip,pair,tourist:bonus,amount:earned+tip})
 });
 if(rows.some(m=>!m))return null;
 // 出锅顺序可以与桌号顺序不同。钱和星数始终跟着自己的菜。
 return batch(rows.sort((a,b)=>a.seat-b.seat),state.earned)
}
function margin(row){
 const n=row.margin;
 return '直接卖鱼 '+row.sale+' 枚　·　'+(n?'上菜'+(n>0?'多':'少')+'收 '+Math.abs(n)+' 枚':'两边收入相同')
}
function explain(q){
 return '菜价 '+q.base+(q.pricing?.tide?'（含主打 '+cycle.signed(q.pricing.tide)+'）':'')+(q.pricing?.event?'（含事件 '+cycle.signed(q.pricing.event)+'）':'')+(q.pricing?.flat?'　固定价':'　火候 +'+q.heat)+'　口味 +'+q.flavor+(q.herbs?'　葱花 +'+q.herbs:'')+(q.street?'　街坊加赏 +'+q.street:'')
}
function includes(q){
 const bits=[q.herbs?'葱花 '+q.herbs+' 枚':'',q.street?'街坊加赏 '+q.street+' 枚':''].filter(Boolean);
 return bits.length?'（含'+bits.join('、')+'）':''
}
function show(data,ops,back,index=0,grouped=false){
 const {icon,action,panel,esc}=ops;
 if(!data)return back();
 const {items,summary,preview}=data,many=items.length>1;
 if(!many)index=1;
 const m=items[index-1]||summary;
 const page=(i,group=grouped)=>show(data,ops,back,i,group);
 const tab=(label,n)=>action(label,()=>page(n),'sl-tab '+(index===n?'gold picked':'teal'));
 const tabs=many?'<nav>'+tab('合计',0)+items.map((r,i)=>tab(r.seat+' 桌',i+1)).join('')+'</nav>':'';
 const title=index?[esc(m.client),P.food[m.dish],P.fish[m.fish]].filter(Boolean).join(' · '):'已上桌 '+items.length+' 份　·　用鱼 '+items.length+' 尾';
 const stars=index?'★'.repeat(m.quality)+(m.matched?' 合口':' 口味不同'):'按桌号看每份菜';
 const list=(fields,names)=>Object.entries(fields).filter(([k,n])=>n&&names[k])
  .map(([k,v])=>'<div><span>'+names[k]+'</span><b>'+v+'</b></div>').join('');
 const costs=grouped?list(m.ledger,L.labels):list(m.money,menu);
 const extras=grouped?'':list(m.money,awards);
 const guide=grouped?(m.ledger.streetTip?'夜市加赏包括街坊加赏和小费加成。':'只列这张小票有收入的账目。'):'这份菜没有额外赏钱。';
 const body='<div id="meal-slip">'+tabs+'<div class="sl-paper">'+
  '<div class="sl-heading">'+icon(index?'dish'+m.dish:'coin')+'<strong>'+title+'</strong><small>'+stars+'</small></div>'+
  (m.wait?'<div class="sl-wait">'+root.TidePatience.note(m.wait)+'</div>':!index&&items.some(i=>i.wait)?'<div class="sl-wait">耐心超时 '+items.filter(i=>i.wait?.reason==='late').length+' 桌 · 糊锅 '+items.filter(i=>i.wait?.reason==='burnt').length+' 桌 · 点桌号查影响</div>':'')+
  '<section><div>'+costs+'</div><div>'+(extras||'<em>'+guide+'</em>')+'</div></section>'+
  (m.assist||m.fee?'<div class="cf-cost">'+(m.assist?root.TideChef.caption(m.assist):'厨师工钱 −'+m.fee+' 枚')+'　·　菜钱与加赏 '+m.amount+' 枚</div>':'')+
  '<footer><span>'+margin(m)+'</span><strong>'+(preview?'预计':m.fee?'净收':'实收')+' '+(m.net??m.amount)+' 枚</strong></footer></div>'+
  (index&&!preview&&many?'<div class="sl-buzz">'+root.TideBuzz.review(P.food[m.dish],m.quality,m.matched)+'</div>':'')+
  '<div class="actions">'+action(grouped?'按菜钱看':'按账本看',()=>page(index,!grouped),'teal')+action(preview?'回试做结果':'返回结算',back,'blue')+'</div></div>';
 panel(preview?'掌勺试算 · 未入账':'掌勺小票 · '+(grouped?'账本分类':'收入明细'),'coin',body,back,true);
 document.querySelectorAll('#meal-slip .sl-tab').forEach((b,i)=>{
  b.setAttribute('aria-pressed',String(i===index));b.setAttribute('aria-keyshortcuts',String(i?items[i-1].seat:0));
  b.dataset.seat=String(i?items[i-1].seat:0)
 })
}
const api={single,shift,practice,margin,explain,includes,show};
if(node)module.exports=api;else root.TideMealReceipt=api
})(globalThis);
