/* 工坊只负责列出路线和校验报价。采购、打造和账本仍由原系统写入。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined',P=node?require('./model'):root.Port;
const Y=node?require('./revival'):root.TideRevival,B=node?require('./fishBook'):root.TideFishBook;
const lines=node?require('./stallLines'):root.TideStallLines;
const titles=['潜水服','气瓶与阀','渔具','鱼篓与菜地'];
function routes(g){
 const rank=g.revival.level,parts=Y.availableParts(g),gate=g.sold<2?'先卖两尾':'';
 function row(id,name,desc,icon,own,cost=0,lock='',need=0){
  const reason=own?'已装好':lock||(parts<need?'差 '+(need-parts)+' 零件':g.coins<cost?'差 '+(cost-g.coins)+' 枚':'');
  return {id,name,desc,icon,own,cost,need,reason,can:!!id&&!reason}
 }
 function tool(i,icon){
  const d=Y.tools[i],lock=!Y.started(g)?'先开垦':rank<d.level?'声望 '+d.level+' 级':g.xp<(d.xp||0)?'还差 '+(d.xp-g.xp)+' XP':'';
  return row('part'+i,d.name,d.desc,icon,Y.has(g,i),d.cost,lock,d.parts)
 }
 const next=g.fishBook.suit;
 const suits=B.suits.map(([name,cost,desc],i)=>row('suit'+(i+1),name,
   desc+' · 游速 +10'+(next<=i&&B.open(g,i+1)?'（已能抵达）':''),['net','shell','anchor'][i],next>i,cost,gate||(next<i?'先购'+B.suits[i-1][0]:'')));
 const gear=g.heart?'潮汐之心':P.weapons[P.rank(g.xp)];
 return [
  {note:'已开放至'+B.layers.filter((_,i)=>B.open(g,i)).at(-1).name,items:suits},
  {note:'深潜氧气加时 '+((g.tank?22:0)+(Y.has(g,1)?18:0))+' 秒',items:[
   row('tank','备用气瓶','每趟下潜多 22 秒氧气。','shell',g.tank,P.cost.tank,gate),tool(1,'shell')]},
  {note:gear+' · '+g.xp+' XP',items:[
   row(null,'渔网 → 鱼叉 → 声波炮 → 潮汐之心','10 / 30 XP 解锁，终战后获得潮汐之心。','net',g.xp>=30,0,g.xp>=10?'差 '+(30-g.xp)+' XP':'差 '+(10-g.xp)+' XP'),
   tool(3,'net'),tool(2,'net')]},
  {note:'普通 '+P.capacity(g)+' 尾 · 深潜 '+(g.bag?6:4)+' 尾 · '+Y.beds(g)+' 块田',items:[
   row('bag','加宽鱼篓','普通下海 +5 尾，深潜 +2 尾，二楼另加普通容量 3 尾。','bag',g.bag,P.cost.bag,gate),tool(0,'sun')]}
 ]
}
function purchase(g,id){
 const item=routes(g).flatMap(r=>r.items).find(r=>r.id===id&&r.can);
 if(!item)return false;
 if(id.startsWith('suit'))return B.upgrade(g,Number(id.slice(4)));
 if(id.startsWith('part'))return Y.craft(g,Number(id.slice(4)));
 return P.build(g,id)
}
function open(g,ops,tab=0){
 const {action:a,actLine,icon,panel,back,save,confirm}=ops;
 const again=()=>open(g,ops,tab),route=routes(g)[tab];
 const select=t=>open(g,ops,t);
 function buy(q){
  confirm('装配 · '+q.name,q.desc+'<br>花费 '+q.cost+' 枚'+(q.need?'和 '+q.need+' 个零件':'')+'，还剩 '+(g.coins-q.cost)+' 枚。','确认装配',()=>{
   if(purchase(g,q.id))save('装上'+q.name,'stamp');
   again()
  },again)
 }
 const nav='<nav>'+titles.map((t,i)=>a(t,()=>select(i),i===tab?'gold':'blue')).join('')+'</nav>';
 const balance='<div class="wb-summary">'+icon(route.items[0].icon)+route.note+'<span>声望 Lv.'+g.revival.level+'　零件 '+Y.availableParts(g)+'</span></div>';
 const rows=route.items.map(item=>{
  const cost=item.cost&&!item.own?'<small>'+item.cost+' 枚'+(item.need?' · '+item.need+' 零件':'')+'</small>':'';
  return '<div class="wb-row">'+icon(item.icon)+'<div><b>'+item.name+'</b>'+cost+'<span>'+item.desc+'</span></div>'+
    a(item.reason||'装配 '+item.name,()=>buy(item),item.own?'teal':'gold',!item.can)+'</div>'
 }).join('');
 const [who,msg]=lines.craft[tab];
 const tip='<div class="buzz-quote"><b>'+who+'</b><span>'+msg+'</span></div>';
 panel('后院工作台 · 装备成长','anchor','<div class="buzz wb">'+nav+balance+rows+tip+
  actLine(a('返回工作台',back,'blue'),a('深潜图鉴',()=>ops.visit('book',again),'teal'),a('看复兴计划',ops.plan,'teal'))+'</div>',back,true)
}
const api={routes,purchase,open};
if(node)module.exports=api;else root.TideWorkbench=api
})(globalThis);
