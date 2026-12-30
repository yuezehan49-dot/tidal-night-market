/* 查找里的章节只读取海港旅程，存档位置只读取标题当前可用的那一份。 */
((host)=>{
'use strict';
const node=typeof module!=='undefined';
const Journey=node?require('./journey'):host.TideJourney;
const P=node?require('./model'):host.Port;
const Passage=node?require('./passage'):host.TidePassage;
const Home=node?require('./homeward'):host.TideHomeward;
const Budget=node?require('./pierBudget'):host.TidePierBudget;
const NL=node?require('./neighbors'):host.TideNeighbors;
const Coast=node?require('./coast'):host.TideCoast;
// 只处理明确问法，不让「第一桌」匹配到「第十一桌」或把别人的名字当作可执行目标。
const questions={
 start:['去栈桥','第一天','第一天干什么','新手第一天','第一尾怎么捕','去哪捕鱼','第一次下海','下海捕鱼','去哪里捕鱼'],
 split:['去哪里卖鱼','哪里卖鱼','卖鱼去哪里','找谁卖鱼','把鱼卖给谁','卖给谁','去面摊','卖鱼在哪里','卖鱼给谁','怎么交鱼','老摊主在哪','卖鱼','交鱼','去卖鱼','卖鱼怎么卖','鱼怎么卖'],
 apprentice:['偷师','怎么偷师','学煎鱼','去学菜','再交一尾','再卖一尾','第二次交鱼','学菜','怎么学菜','如何学会煎鱼','卖几条鱼','第二条鱼','拿鱼篓'],
 budget:['第一桌'],
 firstTable:['怎么做第一桌','做第一桌','如何做第一桌','第一道菜','做第一道菜','怎么做第一道菜','第一单','开第一桌','怎么开店','开店','开张','怎么开张','怎么才能开张','怎样开店','怎么开摊','开摊','开业','我怎么开店','如何开店','如何开摊','开摊没鱼','没鱼','手里没鱼','鱼卖完','鱼卖光','鱼全卖','没有鱼','没鱼怎么办','一条鱼都没','我没鱼','鱼都卖光','没有鱼怎么办','鱼卖光怎么办','鱼都卖了怎么办','鱼不够开店'],
 depart:['去听雨','听雨','下雨','漏雨的节拍','压扁的葱','临行','临行提醒','出发前','老食客','搪瓷盆','去找老食客','第一条鱼的故事','临行前的街坊','明早下海','先留下','下次再聊'],
 saleNote:['交货单','面摊交货','卖鱼小票','卖鱼账单','鱼钱去哪了','交货记录','卖鱼的钱','刚卖了多少','卖了几条鱼'],
 clean:['清理海域','清理污染','清理海洋','怎么净海','怎么清理垃圾','捡垃圾','回收垃圾']
};
const lookup=new Map(Object.entries(questions).flatMap(([id,words])=>words.map(w=>[w,id])));
function intent(input){
 const text=String(input??'').normalize('NFKC').replace(/[\s\p{P}]/gu,'').replace(/^(请问|请教|麻烦问下)/u,'');
 return lookup.get(text)||lookup.get(text.replace(/[呢啊呀了吗吧]+$/u,''))
}
const chapters=['一','二','三','四','五'];
function chapter(query){
 const q=String(query??'').slice(0,64).normalize('NFKC').replace(/[\s\p{P}]/gu,'');
 const hit=q.match(/(?:^|[^零一二三四五六七八九十百千0-9])第?([一二三四五1-5])章/u);
 if(hit){
  const n=Number(hit[1])||chapters.indexOf(hit[1])+1;
  return n===5?5:n-1
 }
 if(/^(?:锈潮号)?终战(进度|回顾|卡关|卡住)|^回顾终战/u.test(q))return 4;
 if(/^(自由经营进度|通关进度|散席后进度)$/u.test(q))return 6;
 return -1
}
function next(g,query){
 const data=Journey.chart(g,P),target=chapter(query),here=data.current,page=data.pages[target];
 const now=data.pages[here],locked=!!page&&!page.open;
 const prefix=now.tag+' · '+now.title;
 if(page?.open&&!page.here){
  const details=page.rows.filter(item=>item.done).map(item=>item.detail);
  // 优先还原当时的选择，剧情未走到的分支不能从查找中开启。
  const message=target===1&&g.firstBuild?'你'+details[0]+'。'+page.note:
   target===2&&details.length===2?(g.family==='skip'?details[0]:'捎话时选了「'+details[0]+'」')+'，后来'+details[1]+'。':
   target===5&&g.endings.length?'第一次散席后，你'+P.routes[g.endings[0]]+'。'+page.note:page.note;
  return {goal:target,label:'回看'+page.tag,detail:page.tag+' · '+page.title+'。'+message,note:'现在是'+prefix+'。回看不会更改决定。'}
 }
 const lead=locked?page.tag+'尚未到达。':'';
 let detail=data.goal+'。'+data.note;
 if(here===6)detail=P.routes[g.route]+'。可继续开摊、出海或按 N 接差事。去长凳可重温散席。';
 else if(here===5&&g.feast)detail='长桌宴已经散席，留店、接下海上邮路、开办净海船队都能选。';
 else if(here===4&&!g.heart)detail='从船坞进入锈潮号。'+now.rows[g.bossStage].name+'，'+now.rows[g.bossStage].detail+'。';
 return {goal:here,label:locked?'看当前进度':here===6?'海港旅程':'查看'+now.tag,detail:lead+detail,note:prefix+(here===6?'　·　已选 '+data.tally.endings+' / 3 个归宿':'　·　'+now.count+' / '+now.rows.length+' 项')}
}
// 直接带到办事地点。交货、开火和修屋交给各自的确认页，查词本身不改变旅程。
function dockAdvice(id,{g,query='',available,mode,haul=0}){
 const early=['apprentice','firstTable','start','split'];
 if(mode==='dive'&&early.includes(id)&&g.sold<2){
  const q=P.apprenticeship(g,haul);
  const detail=haul?'本趟已有 '+haul+' 尾。按 R 返港，去面摊交鱼。':'点发亮的鱼，靠近后收网。捕到一尾就能回港交鱼。';
  return {to:'nav',label:'看潜点图',note:'家里 '+q.home+' 尾 · 已交 '+q.done+' / 2',detail}
 }
 if(mode!=='harbor')return null;
 const at=(goal,label,detail,note='')=>({to:'reach',goal,label,detail,note});
 if(id==='depart'){
  const k=/听雨|漏雨|搪瓷盆|下雨/.test(query)?'1B':/老食客|第一条鱼/.test(query)?'1C':/压扁的葱/.test(query)?'1A':'';
  if(k&&NL.offer(g,k))return at(k,k==='1B'?'去听雨':'去找'+NL.notes[k][1],NL.notes[k][3]+' · '+NL.notes[k][2]+'。还可以亲自去听。');
  if(k&&available?.has('K')){
   const done=!!g.neighbors.choices[k];
   return {to:'K',label:'看街坊',detail:NL.notes[k][3]+' · '+NL.notes[k][2]+'。'+(done?'这段已听过。':g.route?'现在可以回看。':'现在不在场，通关后也能回看。'),note:'不影响主线。'}
  }
  return null
 }
 if(!early.includes(id))return null;
 const stock=P.total(g.stock),overnight=Coast.overnight(g);
 const sail=(detail,track=false)=>at(track?'saveForShop':'dive',overnight?'明早下海':'去栈桥下海',detail,overnight?'出海会先过夜，确认后才出发。':'点返港或按 R 带鱼回家。');
 const sell=detail=>at('chef','去隔壁面摊',detail,'先看价钱，选好再卖。');
 if(id==='split')return stock?sell('家里有 '+stock+' 尾。老摊主在夜市右边。'+(g.sold?'自选分鱼能给订单留鱼。':'先交一尾，就能接着学菜。')):sail('家里没鱼了。到栈桥下海，带鱼返港后选「去卖鱼」。');
 if(id==='apprentice'&&g.sold>=2)return {to:'recipe',label:'看食谱',detail:'已学会葱香煎鱼。可用任意一尾鱼。点食谱试做，不会消耗鱼货。',note:'练习用鱼免费。'};
 if(id==='start'&&g.sold>=2)return null;
 if(g.sold<2){
  const q=P.apprenticeship(g);
  return stock?sell(q.note):sail(q.note+' 靠近发亮的鱼，点「收网」。')
 }
 const target=Budget.opening(g,P);
 if(g.shop){
  if(!stock)return sail('一楼已修好。再捕一尾鱼带回红棚摊，就能做葱香煎鱼。');
  if(target&&!target.loose)return sail(target.line);
  return at('shop','去红棚摊','灶台已修好，家里有 '+stock+' 尾。看客人要清淡还是香辣，再点葱香煎鱼旁的「掌勺」。','进摊只看菜单，不会用掉鱼。')
 }
 if(g.coins>=P.cost.shop)return at('home','去老屋修缮','已有 '+g.coins+' 枚，修灶要 '+P.cost.shop+' 枚。'+target.line,'到老屋确认后才付款。');
 if(!stock)return sail(target.line,true);
 return {to:'budget',goal:'shop',label:'看留鱼方案',detail:target.line,note:'家里 '+stock+' 尾 · 一楼开摊 '+P.cost.shop+' 枚'}
}
function resolve(row,ctx){
 const {mode,g,query='',available,canContinue,rescue,review,atSea}=ctx;
 const {id}=row,chapterRow=id==='steps',point=g.passage;
 const advice=dockAdvice(id,ctx);if(advice)return advice;
 if(mode==='harbor'&&chapterRow&&available?.has('H'))return {...next(g,query),to:'H'};
 if(mode==='harbor'&&id==='pickup'&&available?.has('H'))return {...next(g,''),to:'H'};
 if(mode==='guide'&&ctx.escorting&&['escort','fry'].includes(id))return {to:'fryChart',label:'回游图',note:'时钟和水流都已暂停。'};
 if(mode==='sail'&&atSea&&['watch','pickup'].includes(id))return {to:'watch',label:'看船位',note:'船已暂停，换道后点继续才会开船。'};
 if(mode!=='title'||!canContinue||review)return null;
 const step=point?.step;
 const target=id==='saleNote'&&g.afterSale||id==='depart'&&point?.plan||id==='pickup'||chapterRow||id==='watch'&&step==='onWatch'||id==='hotPans'&&step==='doubleStove'||
  id==='hotPan'&&['singleStove','board'].includes(step)||id==='return'&&rescue;
 if(!target)return null;
 const pos=rescue?'有一趟下潜尚未返港':Home.label(g.afterDive)||Passage.position(g,P)||P.routes[g.route]||P.chapterNames[P.chapter(g)];
 const action={to:'continue',label:'继续旅程',note:'第 '+g.day+' 天 · '+pos};
 if(chapterRow&&!point&&!g.pending?.length&&!rescue&&!g.afterDive&&!g.afterSale)action.detail=next(g,query).detail;
 else if(id==='saleNote')action.detail=point||g.pending?.length?'先接着看上次的场景，随后核对交货单。鱼钱已入账。':'接着看交货单，货款和渔获只结算一次。';
 else if(id==='depart')action.detail='接着听完故事，再确认原先的计划。你仍然可以留下。';
 else if(id==='pickup'||chapterRow)action.detail=rescue?'继续后核对临时返航清单。确认带回收获，或回到下海前。':step==='onWatch'?'先看船位和前方三标，点继续航行才会开船。':
  step==='doubleStove'||step==='singleStove'||step==='board'?'继续后先看火候和口味，等你掌勺才会动。':
  step==='lunchPick'?'回到出航前的饭盒。选鱼不扣库存，送出后才用掉一尾。':
  g.pending?.length?'继续后接读'+(typeof g.pendingBrief==='boolean'?(g.pendingBrief?'精简对白':'完整短剧'):'上次的对白')+'。读完这段，再按操作设置切换。':
  g.afterSale?'接着看面摊交货单，鱼钱已经入账。':
  point||g.afterDive?'点继续旅程，接回上次的场景。':'继续后在码头按 H 看章节进度，点左上的任务前往下一处。';
 return action
}
function suggestions({mode,g,canContinue}){
 if(mode==='title')return canContinue?['上次做到哪','导入存档','鱼灯']:['新手','试抛一网','导入存档'];
 if(mode==='dive')return ['潜点图','缺鱼','返航'];
 if(mode==='boss')return ['锈潮号','走位示范','受击复盘'];
 if(mode==='sail')return ['看船位','触礁','航道提示'];
 if(mode==='guide')return ['鱼灯引路','掉队','回游图'];
 return ['下一步',g.route?'今日差事':g.served?'双灶':'捕第一尾鱼',g.sold>=2?'备货单':'学煎鱼']
}
const api={intent,chapter,resolve,next,suggestions};
if(node)module.exports=api;else host.TideGuidePath=api
})(globalThis);
