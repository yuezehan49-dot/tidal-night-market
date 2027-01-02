/* 收摊回看和次日安排都留在原来的旅程里。起床后才打开选中的去处。 */
window.TideMorningPlanUI=(()=>{
'use strict';
const Q=TideMorningPlan,P=Port;
function open(g,{back,business,action,panel,icon,overlay,go,rest,week,steady,refresh},state={tab:0,index:0,target:''}){
 const data=Q.preview(g),again=()=>refresh(state);
 const selected=data.early.find(o=>o.id===state.target);
 if(!selected)state.target='';
 const {tab,index}=state,early=tab===1,stock=tab===2;
 const sheet=early?data.next:g;
 const choose=(n,i=0,id='')=>{
  state.tab=n;state.index=i;again();
  const focus=id==='row'?'.dawn-card.chosen':id==='page'?'.dawn-page button:not(:disabled)':'.dawn-mode .picked';
  overlay.querySelector(focus)?.focus({preventScroll:true})
 };
 const when={day:'白天',dusk:'黄昏',night:'夜市'};
 const summary=early?[
  ['到店熟客',data.orders+' 位'],['未拆回信',data.mail+' 封'],['家里存鱼',P.total(data.next.stock)+' 尾']
 ]:stock?[
  ['睡前送到',data.before+' 尾'],['明早出发',data.tomorrow+' 尾'],['两趟送完还缺',data.left+' 尾']
 ]:[
  ['账上净变动',Q.plus(data.today.net)+' 枚'],['卖给隔壁',data.today.quantities.sold+' 尾'],['收费上菜',data.today.sold+' 份']
 ];
 const scenery='<aside class="dawn-side"><div class="dawn-picture"><div class="dawn-sky '+sheet.period+'"></div><canvas width="640" height="360" aria-hidden="true"></canvas></div>'+
  '<div class="dawn-date">'+icon(early||sheet.period==='day'?'sun':'moon')+' 第 '+sheet.day+' 天 · '+(early?'清晨':when[sheet.period])+' · '+(early?data.dawn:data.weather)+'</div>'+
  summary.map(([label,n])=>'<div class="dawn-line">'+label+'<b>'+n+'</b></div>').join('')+'</aside>';
 const nav='<div class="dawn-mode">'+Q.tabs.map((title,k)=>action((k+1)+' '+title,()=>choose(k),k===tab?'teal picked':'blue')).join('')+action('4 七日潮历',()=>week(again),'blue')+'</div>';
 const {rows,index:i,pages}=Q.page(data,tab,index);
 const cards=rows.map(o=>{
  const active=early&&o===selected;
  const onclick=early?()=>{state.target=active?'':o.id;choose(1,i,'row')}:()=>go(o.id,again);
  const label=active?'✓ 已选':o.label;
  return action(icon(o.icon)+'<span><strong>'+o.title+'</strong><small>'+o.detail+'</small></span><em>'+label+'</em>',
    onclick,'dawn-card'+(active?' chosen':'')+(o.urgent?' important':''))
 }).join('');
 const change=(step)=>{if(i+step>=0&&i+step<pages)choose(tab,i+step,'page')};
 const pager=pages===1?'':'<div class="dawn-page">'+action('‹ 上页',()=>change(-1),'blue',i===0)+
   '<span>'+ (i+1)+' / '+pages+'</span>'+action('下页 ›',()=>change(1),'blue',i+1===pages)+'</div>';
 function ledger(){
  const cols=['鱼货','现有','睡前到','起床有','再送','要留','还缺'];
  const v=n=>n||'·';
  return '<table class="dawn-table"><thead><tr>'+cols.map(k=>'<th scope="col">'+k+'</th>').join('')+'</tr></thead><tbody>'+
   data.tally.map(r=>'<tr><th scope="row">'+icon('fish'+r.id)+P.fish[r.id]+'</th>'+
    ['home','before','at','tomorrow','need','left'].map(k=>'<td class="'+k+'">'+v(r[k])+'</td>').join('')+'</tr>').join('')+
   '</tbody></table><div class="dawn-opts">'+(data.need?action('看备菜单',()=>go('stock',again),'teal'):'')+
   (g.crew?action('阿涛配鱼',()=>go('crew',again),'blue'):'')+'</div>'
 }
 const tip=selected?'起床后 · '+selected.title+'。在「明早先做」可改选或取消。':stock?g.crew?(g.crewAuto?'再送是明早出发的鱼，返港、开火或睡前到家。':'手动派遣。明早不自动出发，已经出发的会照送。'):'没请伙计。现有鱼留到明早，按订单计算还缺几尾。':
  early?'选一件事，再点下方按钮。起床后先听消息，再去办。':
  data.leaving.length?'标红的故事过夜会错过，通关后可以回看。':'点卡片现在去办，或选「明早先做」安排起床后的事。';
 const outlook=business&&TideMarketCycle.active(g)?TideMarketCycle.forecast(g,g.day+1):null;
 const plan=outlook?action('安排明晚',()=>business(again,1),'teal tc-open'):'';
 const note=outlook&&!selected&&!early&&!stock?'明日 '+P.fish[outlook.fish]+' +3 · 预计 '+outlook.seats+' 桌':tip;
 const footer='<div class="dawn-foot"><span>'+note+'</span>'+plan+action('返回',back,'blue')+
  action(selected?'睡醒'+selected.label:'睡到明早',()=>rest(selected?.id||'',again),'gold')+'</div>';
 panel('老屋 · 明早安排','moon','<div class="dawn-grid">'+scenery+'<section>'+nav+(stock?ledger():'<div class="dawn-list">'+cards+'</div>'+pager)+'</section></div>'+footer,back,true);
 overlay.querySelectorAll('.dawn-mode button:nth-child(-n+3)').forEach((b,n)=>b.setAttribute('aria-pressed',String(n===tab)));
 overlay.querySelectorAll('.dawn-card').forEach((b,n)=>{
  const row=rows[n];
  b.setAttribute('aria-label',[row.title,row.detail,row.label].join(' '));
  if(early)b.setAttribute('aria-pressed',String(row===selected))
 });
 const tile=overlay.querySelector('.dawn-picture canvas'),ctx=tile.getContext('2d'),art=TideArt.ctx(ctx);
 ctx.imageSmoothingEnabled=false;
 let t=1.8,wait=0;
 function paint(){
  art.port(sheet,t,false,1,null,false,false,false,null,'',true);
  TideNeighborsArt.weather(ctx,art,TideNeighbors.weather(sheet),t,steady)
 }
 paint();
 return {
  tick(dt){if(!steady){t+=dt;wait+=dt;if(wait>.1){paint();wait=0}}},
  pause(){},
  keydown(e){
   const code=e.code;
   if(code==='Digit4'){if(!e.repeat)week(again);return true}
   if(code.startsWith('Digit')){if(!e.repeat&&/^Digit[123]$/.test(code))choose(Number(code[5])-1);return true}
   if(['PageUp','PageDown'].includes(code)){if(!stock&&!e.repeat)change(code==='PageUp'?-1:1);return true}
   if(['Enter','Space','KeyE'].includes(code)&&!overlay.contains(document.activeElement?.closest('button'))){
    if(!e.repeat)overlay.querySelector('.dawn-card,.dawn-opts button,.dawn-mode .picked')?.focus();
    return true
   }
   return false
  }
 }
}
return {open}
})();
