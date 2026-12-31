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
  i:v.i,name:v.name,icon:'dish'+v.i,amount:v.top.earned,sale:v.raw,cost:0,margin:v.margin,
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
   amount:q.earned,sale:q.tag,margin:q.earned-q.tag-cost,
   note:note?(!Y.started(g)?'待开垦':i===5?'待结缘':note.includes('挂灯')?'待挂灯':'等节庆'):!x?'缺鱼':ready?'可上桌':'缺香料'}
 })
}
const signed=n=>(n>0?'+':'')+n;
function open(g,ops,tab=0){
 const {action:a,actLine,icon,panel,back,fish,recipe,save}=ops;
 const again=()=>open(g,ops,tab),v=wall(g);
 const nav='<nav>'+['家常菜','招牌菜','街坊口碑'].map((title,i)=>a(title,()=>open(g,ops,i),tab===i?'gold':'blue')).join('')+'</nav>';
 const quote=(who,text)=>'<div class="buzz-quote"><b>'+who+'</b><span>'+text+'</span></div>';
 let body='';
 if(tab===2){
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
  body='<div class="buzz-head"><span>菜名 · 最高火候</span><span>用鱼</span><span>菜钱</span><span>卖鱼</span><span>香料</span><span>多赚</span></div>'+
   rows.map(r=>a(icon(r.icon)+'<span>'+r.name+'<small>'+(r.best?'★'.repeat(r.best)+'　':'')+r.made+' 份 · '+r.note+'</small></span>'+
    '<span>'+r.ingredient+(r.estimated?' · 估':'')+'</span><span>'+r.amount+'</span><span>'+r.sale+'</span><span>'+r.cost+'</span><b>'+signed(r.margin)+' ›</b>',
    ()=>recipe(tab,r,again),'buzz-dish'+(r.ready?' ready':''))).join('')+
   '<div class="buzz-tip">三星合口菜钱减去鱼价和香料补货价，不计小费与奖品。「估」按缺货鱼常价计算。</div>'
 }
 panel('红棚口碑墙','dish0','<div class="buzz">'+nav+body+'</div>',back,true)
}
const api={review,wall,board,open};
if(node)module.exports=api;else root.TideBuzz=api
})(globalThis);
