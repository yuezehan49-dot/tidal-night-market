/* 红棚的报价随现存鱼货变化。小票只读上桌结果，不能重新结账。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined';
const notes=node?require('./stallLines'):root.TideStallLines;
const P=node?require('./model'):root.Port,C=node?require('./cookbook'):root.TideCookbook;
const Y=node?require('./revival'):root.TideRevival,B=node?require('./fishBook'):root.TideFishBook;
function review(name,heat,matched){
 if(!Object.hasOwn(notes.dishes,name)||![1,2,3].includes(heat))return '';
 if(heat===3&&!matched)return '火候刚好，连最后一口都舍不得留。就是这味儿跟我点的差了点。';
 return notes.dishes[name][heat-1]
}
function wall(g){
 const {level,premium}=g.revival,stats=Y.score(g);
 const mode=premium?2:level>=3?1:0;
 return {...stats,level,title:Y.plans[level-1],quote:notes.wall[level-1],pricing:notes.prices[mode],
  mode:['平价亲民','口碑微涨','高端匠心'][mode],percent:Math.round(Y.markup(g)*100)}
}
// 家常按摊位选中的鱼报价。招牌按菜谱打开时的第一尾，扣除卖鱼所得和买回香料的费用。
function board(g,special=false,fish=-1){
 if(!special)return C.board(g,fish).dishes.map(v=>({
  i:v.i,name:v.name,icon:'dish'+v.i,base:Y.price(g,P.mealPrice[v.i],v.i),amount:v.top.earned,sale:v.raw,cost:0,margin:v.margin,
  ingredient:P.fish[v.fish],made:g.dishes[v.i],best:g.best[v.i],fish:v.fish,
  estimated:!v.available,note:!v.known?'待学':!v.available?'缺鱼':v.held?'已预留':'可上桌',ready:v.ready&&!v.held
 }));
 return Y.dishes.map((d,i)=>{
  const x=Y.usable(g,i)[0],sample=B.list[d.ids[0]];
  const q=x?Y.quote(g,i,x,3,d.fav):Y.estimate(g,i,sample.price,3,d.fav);
  const cost=d.need.reduce((s,k)=>s+Y.crops[k].cost,0);
  const note=Y.access(g,i),ready=!!Y.order(g,i,x);
  return {i,name:d.name,icon:'dish'+d.kind,ingredient:x?B.list[x.id].name:sample.name,estimated:!x,
   made:g.revival.made[i],best:g.revival.best[i],ready,cost,
   base:q.base,amount:q.earned,sale:q.tag,margin:q.earned-q.tag-cost,
   note:note?(!Y.started(g)?'待开垦':i===5?'待结缘':note.includes('挂灯')?'待挂灯':'等节庆'):!x?'缺鱼':ready?'可上桌':'缺香料'}
 })
}
const signed=n=>(n>0?'+':'')+n;
// 同一页提供当天能做的事。只在打开或更改选择时分配库存。
function researchPanel(g,ops,tab){
 const {action:a,actLine,icon,save,confirm}=ops,again=()=>open(g,ops,tab),special=tab===4;
 const allocation=(node?require('./signature'):root.TideSignature).plan(g);
 const have=Y.crops.map((c,i)=>c.short+' '+allocation.free[i]).join('　');
 const time={day:'白天',dusk:'黄昏',night:'夜市'}[g.period];
 const head='<div class="rd-stock">第 '+g.day+' 天 · '+time+'<span>可用　'+have+'</span></div>';
 const list=P.food.map((food,i)=>{
  const id=i+(special?6:0),q=Y.research(g,id,allocation);
  const title=special?Y.dishes[i].name:food,fee=q.needs.map(t=>t.short+' × '+t.qty).join('、');
  const detail=()=>{
   if(q.stage===2){ops.recipe(special,{i,fish:ops.fish},again);return}
   const requirement='累计 '+q.target+' 份、最高火候 '+q.heat+' 星。已有 '+q.made+' 份，最高 '+q.best+' 星。';
   const text='<p>'+requirement+'</p><p>消耗 '+fee+'，以后每份菜价固定加 '+(q.bonus+4)+' 枚。只用未预留的香料。</p>';
   const commit=()=>{
    if(Y.improve(g,q))save(title+'研发至 '+(q.stage+1)+' 阶');
    again()
   };
   ops.panel('研发 · '+title,'dish'+(special?Y.dishes[i].kind:i),text+
    actLine(a('返回',again,'blue'),a('去后院',()=>ops.garden(again),'teal'),
    a(q.reason||'确认研发',commit,'gold',!q.ready)),again)
  };
  return a(icon('dish'+(special?Y.dishes[i].kind:i))+'<span>'+title+'　+'+q.bonus+
    '<small>'+(q.stage===2?'两阶完成 · 看食谱':q.ready?'可研发 · '+fee:q.reason)+'</small></span>',detail,'rd-item '+(q.ready?'gold':q.stage===2?'teal':'blue'))
 }).join('');
 const next=g.period==='day'?a('黄昏开摊',()=>confirm('黄昏开摊','结束白天，转到晚市。出海的伙计将一并交货。','确认开摊',ops.dusk,again)):
  g.period==='dusk'?a('去开摊',ops.stall):a('收摊休息',()=>ops.nap(again));
 return head+'<div class="rd-grid">'+list+'</div><div class="buzz-tip">每道菜可改良两次，每次加 4 枚。入夜后只能查看，次日再研发。</div>'+
   actLine(a(special?'看家常':'看招牌',()=>open(g,ops,special?3:4),'blue'),a('下海备料',ops.dive,'blue'),a('后院',()=>ops.garden(again),'teal'),next)
}
function pricingPanel(g,ops,tab){
 const {action:a,actLine,icon,save}=ops,day=g.day,special=tab===6;
 const again=()=>open(g,ops,tab),locked=!Y.started(g)||g.period==='night';
 const list=board(g,special,ops.fish).map(r=>{
  const id=r.i+(special?6:0),fixed=Y.fixed(g,id),base=r.base-(fixed?6:0);
  const label=fixed?'固定 '+(base+6):'按星 '+base+'–'+(base+12);
  const detail=()=>{
   const commit=()=>{
    if(Y.setFixed(g,id,!fixed,day))save(r.name+(fixed?'改为按星定价':'改为固定价'));
    again()
   };
   const msg='<p>按星定价　★ '+base+'　★★ '+(base+6)+'　★★★ '+(base+12)+' 枚</p>'+
    '<p>固定定价　每份 '+(base+6)+' 枚，仍按实际火候记录口碑。</p>'+
    '<p>'+(special?'按'+r.ingredient+(r.estimated?'常价估算':'当前鲜价计算')+'，':'')+'合口味另加 8 枚。定价保留到下次调整。'+(!special&&g.tide?'当晚主打和事件另算。':'')+'</p>';
   ops.panel('定价 · '+r.name,r.icon,msg+actLine(a('返回',again,'blue'),
    a(!Y.started(g)?'先开垦后院':locked?'明早调价':fixed?'改为按星定价':'改为固定价',commit,'gold',locked)),again)
  };
  return a(icon(r.icon)+'<span>'+r.name+'<small>'+label+' 枚'+(special&&r.estimated?' · 估':'')+'</small></span>',detail,'rd-item '+(fixed?'gold':'blue'))
 }).join('');
 return '<div class="rd-stock">逐道定价 · '+(special?'招牌菜':'家常菜')+'<span>'+(!Y.started(g)?'开垦后院后可用':locked?'明早可调价':'点菜名比较两种价格')+'</span></div>'+
  '<div class="rd-grid">'+list+'</div><div class="buzz-tip">按星价随火候浮动，固定价按两星收款。口味、葱花、小费另算。</div>'+
  actLine(a('返回',ops.back,'blue'),a(special?'看家常':'看招牌',()=>open(g,ops,special?5:6),'teal'),
   Y.started(g)?a('看菜谱',()=>open(g,ops,special?1:0)):a('去后院',()=>ops.garden(again)))
}
function open(g,ops,tab=0,expanded=false){
 const {action:a,actLine,icon,panel,back,fish,recipe,save}=ops;
 const again=()=>open(g,ops,tab,expanded),v=wall(g);
 const nav='<nav>'+['家常菜','招牌菜','街坊口碑','菜单研发','定价'].map((title,i)=>{
  const target=i===4?5:i,selected=tab===4?3:tab===6?5:tab;
  return a(title,()=>open(g,ops,target),selected===target?'gold':'blue')
 }).join('')+'</nav>';
 const quote=(who,text)=>'<div class="buzz-quote"><b>'+who+'</b><span>'+text+'</span></div>';
 let body='';
 if(tab===5||tab===6)body=pricingPanel(g,ops,tab);
 else if(tab===3||tab===4)body=researchPanel(g,ops,tab);
 else if(tab===2){
  const toggle=()=>{
   if(Y.premium(g)){save(g.revival.premium?'启用高端定价':'恢复常价');again()}
  };
  const meters=[['累计出餐',v.total+' 份'],['口碑均分',v.avg?v.avg.toFixed(2)+' ★':'—'],['单日最多',v.peak+' 份']];
  body='<div class="buzz-sign">'+icon('lamp')+'<strong>Lv.'+v.level+'　'+v.title+'</strong><span>'+v.mode+'　+'+v.percent+'%</span></div>'+
   '<div class="buzz-stats">'+meters.map(([label,value])=>'<span>'+label+'<b>'+value+'</b></span>').join('')+'</div>'+
   quote('街坊留言',v.quote)+quote('今日菜价',v.pricing)+
   '<div class="buzz-tip">'+(v.level<4?'声望 3 级起自动加价，4 级可选高端定价，再加 10%。':notes.prices[3])+'</div>'+
   actLine(a('返回',back,'blue'),a('看复兴计划',ops.plan,'teal'),a(g.revival.premium?'恢复常价':'高端定价',toggle,'gold',v.level<4))
 }else{
  const rows=board(g,tab===1,fish);
  body='<div class="'+(expanded?'buzz-full':'buzz-simple')+'"><div class="buzz-head"><span>菜名 · 最高火候</span><span>用鱼</span><span>菜钱</span>'+(expanded?'<span>卖鱼</span><span>香料</span><span>多赚</span>':'')+'</div>'+
   rows.map(r=>a(icon(r.icon)+'<span>'+r.name+'<small>'+(r.best?'★'.repeat(r.best)+'　':'')+r.made+' 份 · '+r.note+'</small></span>'+
    '<span>'+r.ingredient+(r.estimated?' · 估':'')+'</span><span>'+r.amount+'</span>'+(expanded?'<span>'+r.sale+'</span><span>'+r.cost+'</span><b>'+signed(r.margin)+' ›</b>':''),
    ()=>recipe(tab,r,again),'buzz-dish'+(r.ready?' ready':''))).join('')+
   '</div><div class="buzz-bottom"><div class="buzz-tip">'+(expanded?'多赚已扣鱼价和香料价，不计小费与奖品。':'菜钱按三星合口计算。')+'「估」为参考价。</div>'+
   a(expanded?'收起明细':'展开明细',()=>open(g,ops,tab,!expanded),'teal')+'</div>'
 }
 panel('红棚口碑墙','dish0','<div class="buzz">'+nav+body+'</div>',back,true)
}
const api={review,wall,board,open};
if(node)module.exports=api;else root.TideBuzz=api
})(globalThis);
