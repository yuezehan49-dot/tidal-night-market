/* 按这一刻真的去睡来预览老屋和账本。不会把试算中的库存、收信、排班写回旅程。 */
((root)=>{
'use strict';
const P=typeof module!=='undefined'?require('./model'):root.Port;
const N=typeof module!=='undefined'?require('./neighbors'):root.TideNeighbors;
const C=typeof module!=='undefined'?require('./counter'):root.TideCounter;
const X=typeof module!=='undefined'?require('./ledger'):root.TideLedger;
const A=typeof module!=='undefined'?require('./agenda'):root.TideAgenda;
const L=typeof module!=='undefined'?require('./living'):root.TideLiving;
const H=typeof module!=='undefined'?require('./loft'):root.TideLoft;
const W=typeof module!=='undefined'?require('./harborWeek'):root.TideWeek;
const fish=()=>P.fish.map(()=>0);
const tabs=['收摊前','明早先做','两趟鱼货'];
const total=P.total;
const countFish=amount=>amount.map((n,i)=>n?P.fish[i]+' '+n:'').filter(Boolean).join('、');
const plus=n=>n>0?'+'+n:String(n);
function preview(g){
 const next=JSON.parse(JSON.stringify(g));
 const before=P.crewManifest(g)||fish();
 const notices=P.sleep(next);
 const candy=notices.find(s=>s.includes('喜糖'));
 const tomorrow=P.crewManifest(next)||fish();
 const demand=C.demand(next);
 const tally=next.stock.map((at,i)=>{
  const gap=Math.max(0,demand[i]-at);
  return {id:i,home:g.stock[i],before:before[i],at,tomorrow:tomorrow[i],need:demand[i],gap,left:Math.max(0,gap-tomorrow[i])}
 });
 const today=X.report(g)[0],now=A.list(g,P),then=A.list(next,P);
 const leaving=N.farewell(g,'rest');
 const open=[],early=[];
 const row=(list,id,icon,title,detail,label,urgent=false)=>list.push({id,icon,title,detail,label,urgent});
 const already=now.groups.guests.filter(q=>q.stage==='due').length;
 const orders=then.groups.guests.length;
 const fresh=orders-already;
 const left=total(tally.map(s=>s.left)),gap=total(tally.map(s=>s.gap));
 const visits=(list,ids,urgent=false)=>ids.forEach(k=>{
  const [,person,,title,icon]=N.notes[k];
  row(list,'scene'+k,icon,title+' · '+person,urgent?'过夜就错过这场，通关后可回看。':'明早在码头可以碰到。','去听听',urgent)
 });
 // 只列有事可办的地点。船客的空位按当日实际班次算，挂灯后的加班船单独提示。
 const harbor=(list,s,wake)=>{
  const v=W.watch(s),q=v.story,h=v.garden;
  if(q&&!q.done)row(list,'street','lamp',q.title,q.site+' · '+(q.ready?(wake?'明早可遇':'现在可遇'):'入夜再遇')+(wake?'':'，过夜换一幕'),'看小事',!wake);
  if(!wake&&q?.candy&&candy)row(list,'street','coin','阿涛的喜糖',candy.replace('阿涛送来','明早送来'),'看小事');
  if(!wake&&(q?.tip||q?.hot))row(list,'street','coin',q.tip?'今日小费翻倍':'今日菜价加三成','加赏到今晚收摊为止。','看小事',true);
  if(h.beds&&v.season)row(list,'celebrate','moon',v.season,v.lights?'鱼灯已挂，可做节庆限定菜。':
    '挂灯后小费有加赏，全天共十二桌。','看节庆',!wake&&!v.lights);
  if(v.prep)row(list,'prep',v.prep.icon,v.prep.title,v.prep.detail,'看备菜',!wake&&v.prep.soon>0);
  if(v.atRisk)row(list,'box','bag',v.atRisk+' 尾鱼的鲜价将到期','到次日清晨恢复原价，鱼仍留在鲜箱。','看鲜箱',!wake);
  if(v.free)row(list,'visitors','anchor','游客船班 · 还可接 '+v.free+' 桌',
    v.seats.join('、')+' · '+(wake?'起床可选座':'未接的船客过夜离港'),'看船班',!wake);
  if(h.ready||h.dry||wake&&h.beds&&h.empty)row(list,'garden','sun',h.title,h.detail,'去后院')
 };
 visits(open,leaving,true);
 harbor(open,g,false);
 const shifts=now.groups.shifts.filter(q=>q.stage==='open');
 if(shifts.length)row(open,'shift','shell','还有 '+shifts.length+' 班没有领钱',shifts.map(q=>L.descriptions[q.id].name).join('、'),'看差事');
 const roof=P.roofOrder(g);
 if(roof?.ready)row(open,'roof','dish0','折饭补屋 · 第 '+(roof.n+1)+' 顿','食客自带鱼，明天仍可接着做。','看约定');
 if(already)row(open,'guests','bowl','到店熟客 '+already+' 位',fresh?'明早再来 '+fresh+' 位，已经到店的会等。':'没招待完的客人会等到明天。','看熟客');
 if(g.rush.queue)row(open,'supper','dish'+g.rush.queue[0].dish,'双灶待上 '+g.rush.queue.length+' 桌','预排菜保留到明天，上桌才扣鱼。','看菜单');
 if(g.crew)row(open,'crew','net',total(before)?'睡前送到 · '+countFish(before):'今晚没有在途鱼货',
   g.crewAuto?'明早出发 · '+countFish(tomorrow):'手动排班，明早需要再派遣。','配下趟');
 if(now.mail)row(open,'letters','book','已有 '+now.mail+' 封未读回信','过夜后还可以拆信。','看信箱');
 const room=(list,d)=>{
  if(!d.home)return;
  const jobs=[];
  if(H.owned(d,'green')&&d.room.cut<d.day&&d.room.herbs<3)jobs.push('剪葱');
  if(H.owned(d,'cat')&&d.room.petDay<d.day)jobs.push('摸摸阿葱');
  if(jobs.length)row(list,'loft','sun','二楼 · '+jobs.join('、'),'厨房还有葱花 '+d.room.herbs+' / 3 份。','上二楼')
 };
 room(open,g);
 if(open.length<2&&!g.route){
  const [,goal,tip]=P.objective(g);
  row(open,'goal','lamp',goal,tip,'看任务')
 }
 const basket=(list,s)=>{
  const stock=total(s.stock),tool=s.sold<2?'小铁桶':'鱼篓';
  row(list,'basket','bag',tool+'每趟可装 '+P.capacity(s)+' 尾',
   stock?'家里有 '+stock+' 尾，出海时另带空'+tool+'。':'家里还没鱼，返港时记得留点鱼。','看鱼篓')
 };
 if(!open.some(o=>o.urgent)&&open.length<2)basket(open,g);
 row(open,'cash','coin','今日收支 · 净变动 '+plus(today.net)+' 枚',
  '收入 '+today.gain+' 枚，支出 '+today.cost+' 枚。','查账');
 if(!g.route){
  const [,goal]=P.objective(next);
  const reminder=g.lit&&g.lit===g.day?'鱼灯亮了一晚，邮差明早到。':
   !g.reunion&&next.reunion?'送过饭的船工会来还饭盒。':
   !g.soupVisit&&next.soupVisit?'守灯人会再来。':'先翻一翻旅程，自己决定去哪儿。';
  row(early,'goal','lamp',goal,reminder,'看任务')
 }
 harbor(early,next,true);
 visits(early,N.available(next));
 if(then.mail)row(early,'letters','book','明早信箱 · '+then.mail+' 封未读',
   '新到 '+now.waiting+' 封，保留未拆 '+now.mail+' 封。','看信箱');
 if(orders)row(early,'guests','bowl','明早约饭 · '+orders+' 位',
   !fresh?'今天到店的熟客明天还会等。':!already?'都是新到店的熟客。':'已有 '+already+' 位在等，另有 '+fresh+' 位赴约。','看熟客');
 if(total(demand))row(early,'stock','bag','订单共留 '+total(demand)+' 尾',
   !gap?'明早家中够用。':'起床缺 '+gap+' 尾，等送货后还缺 '+left+' 尾。','看缺口');
 if(g.rush.queue)row(early,'supper','dish'+g.rush.queue[0].dish,'双灶预排 · '+g.rush.queue.length+' 桌',
   '第一桌 · '+P.food[g.rush.queue[0].dish]+'，可继续调整。','看菜单');
 if(then.groups.shifts.length){
  const title=then.groups.shifts.length+' 班差事可领报酬';
  const detail=L.isOpen(next,'A')?'头盘 · '+L.menu(next,P).plate+'，'+(L.menu(next,P).fav==='light'?'清淡':'香辣')+'。':'达标可领奖，每班每天结算一次。';
  row(early,'shift','shell',title,detail,'看差事')
 }
 if(roof&&!roof.complete)row(early,'roof','dish0','折饭补屋 · 第 '+(roof.n+1)+' 顿',
  '食客自带鱼，想吃'+(roof.fav==='light'?'清淡':'香辣')+'的。','看约定');
 room(early,next);
 if(g.route)row(early,'goal','lamp',P.routes[g.route]+' · 红棚照常开张','可继续经营、出海或重温散席。','看旅程');
 if(early.length===1)basket(early,next);
 return {next,open,early,weather:N.weather(g)||'晴',dawn:N.weather(next)||'晴',today,leaving,orders,fresh,already,
  mail:then.mail,unread:now.mail,newMail:now.waiting,shifts:shifts.length,
  tally,need:total(demand),before:total(before),tomorrow:total(tomorrow),gap,left}
}
const pageSize=3;
function page(data,tab,part=0){
 const list=tab===1?data.early:data.open;
 const pages=Math.ceil(list.length/pageSize);
 const index=Math.max(0,Math.min(Number.isInteger(part)?part:0,pages-1));
 return {pages,index,rows:list.slice(index*pageSize,(index+1)*pageSize)}
}
const api={tabs,preview,page,plus};
if(typeof module!=='undefined')module.exports=api;else root.TideMorningPlan=api
})(globalThis);
