/* 夜市复兴和后院。有自己的菜品、库存和小费记录，不改主线用鱼、首单、送饭和预约。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined';
const L=node?require('./ledger'):root.TideLedger;
const B=node?require('./fishBook'):root.TideFishBook;
const N=node?require('./neighbors'):root.TideNeighbors;
const F=node?require('./bonds'):root.TideBonds;
const S=node?require('./street'):root.TideStreet;
const M=node?require('./marketText'):root.TideMarketText;
const prep=node?require('./signature'):root.TideSignature;
const {dishes,crops}=prep;
const plans=['海边小摊','街头口碑店','海港人气地标','群岛网红神店','潮汐食神 · 夜市复兴者'];
const prizes=['第二块香料田','菜价加 5%，小费加成，解锁二阶图纸','游客船到港，可选高端定价','全菜价加 20%，二楼挂纪念锦旗'];
const tools=[
 {name:'接雨灌溉槽',desc:'添第三块田，今后播种自动浇水。',parts:2,cost:36,level:2},
 {name:'深水呼吸阀',desc:'每趟深潜多 18 秒氧气。',parts:4,cost:64,level:3},
 {name:'伸缩网柄',desc:'深潜张网距离增加 20，绿区更宽。',parts:6,cost:96,level:3}
];
const sum=a=>a.reduce((s,n)=>s+n,0),vec=n=>Array(n).fill(0);
const fresh=()=>({start:0,level:1,prep:[],plots:[null,null,null],given:vec(3),stock:vec(3),harvest:vec(3),buys:vec(3),made:vec(6),stars:vec(6),best:vec(6),last:vec(6),
 tools:[],peak:0,premium:false,parts:0,lanterns:0,perfect:0,pearls:0,firstFair:0,favor:0});
const eligible=g=>!!(g.shop&&g.served);
const started=g=>!!(eligible(g)&&g.revival?.start);
const valid=(i,list)=>Number.isInteger(i)&&i>=0&&i<list.length;
const has=(g,i)=>!!g.revival?.tools?.includes(i);
const beds=g=>!started(g)?0:has(g,0)?3:g.revival.level>=2?2:1;
const holiday=(g,n)=>[7,14].includes(n)&&g.day%n===0;
const season=g=>holiday(g,14)?'满月 · 海王诞':holiday(g,7)?'满月 · 潮汐之夜':'';
const rain=g=>N.weather(g)==='小雨';
function join(g){
 if(!eligible(g)||started(g))return false;
 g.revival.start=g.day;g.revival.peak=peak(g);return true
}
function inspect(g,i){
 if(!Number.isInteger(i)||i<0||i>=beds(g))return null;
 const q=g.revival.plots[i];if(!q)return {empty:true,i};
 const crop=crops[q.id],left=q.water?Math.max(0,q.water+crop.days-g.day):crop.days;
 const ready=!!q.water&&!left;
 return {...q,crop,i,left,ready,phase:ready?'可收获':!q.water?'等浇水':'还需 '+left+' 天',
   ratio:q.water?(crop.days-left+.28)/(crop.days+.28):.06}
}
function sow(g,i,id){
 if(!valid(id,crops)||!inspect(g,i)?.empty)return false;
 g.revival.plots[i]={id,day:g.day,water:has(g,0)||rain(g)?g.day:0};return true
}
function water(g,i){
 const q=inspect(g,i);
 if(!q||q.empty||q.water)return false;
 g.revival.plots[i].water=g.day;return true
}
function harvest(g,i){
 const q=inspect(g,i);if(!q?.ready||g.revival.stock[q.id]>999999995)return false;
 const r=g.revival;r.stock[q.id]+=3;r.harvest[q.id]++;r.plots[i]=null;
 return q.crop.name
}
function buy(g,id){
 if(!started(g)||!valid(id,crops)||g.coins<crops[id].cost||g.revival.stock[id]>=999999999)return false;
 L.cash(g,'spices',crops[id].cost);g.revival.buys[id]++;g.revival.stock[id]++;return true
}
function prepNote(g){
 if(!g.revival?.prep?.length||!started(g))return null;
 const p=prep.plan(g),candidates=p.rows.filter(o=>o.ready&&!access(g,o.i));
 const ready=candidates.length,soon=candidates.filter(o=>o.d.fest).length;
 const gap=p.gap.reduce((a,b)=>a+b,0);
 const missing=[p.fishGap?'缺鱼 '+p.fishGap+' 尾':'',gap?'缺香料 '+gap+' 份':''].filter(Boolean).join('，');
 const row=candidates.find(q=>q.d.fest)||candidates[0]||p.rows[0];
 const title='招牌备菜 · '+p.total+' 份';
 const detail=soon?'今天能做 '+soon+' 份节庆菜，过夜保留食材。':
   ready?'可掌勺 '+ready+' 份'+(missing?'，其余'+missing:ready<p.total?'，其余等开放。':'。'):
   missing||'食材已齐，等节庆或支线开放。';
 return {total:p.total,ready,soon,gap,kept:p.kept,fishGap:p.fishGap,cost:p.cost,
  title,detail,who:row.d.name,icon:'dish'+row.d.kind}
}
function restock(g,allocation){
 const r=g.revival;
 if(!started(g)||!allocation)return false;
 const {cost,gap,order}=prep.plan(g);
 if(order!==allocation.order||!cost||cost>g.coins||cost!==allocation.cost||gap.some((v,i)=>v!==allocation.gap?.[i]||
    v+r.stock[i]>999999999||v+r.buys[i]>999999999))return false;
 L.cash(g,'spices',cost);
 gap.forEach((v,i)=>{r.stock[i]+=v;r.buys[i]+=v});
 return cost
}
function availableParts(g){
 const r=g.revival;
 return Math.floor(g.clean/2)+Math.floor(g.fishBook.casts/3)+Math.floor(sum(r.harvest)/2)+r.parts+S.parts(g)-
    r.tools.reduce((s,i)=>s+tools[i].parts,0)
}
function craft(g,i){
 if(!started(g)||!valid(i,tools)||has(g,i))return false;
 const t=tools[i];if(g.revival.level<t.level||g.coins<t.cost||availableParts(g)<t.parts)return false;
 L.cash(g,'workshop',t.cost);g.revival.tools.push(i);
 if(i===0)for(let j=0;j<3;j++)water(g,j);
 return true
}
function peak(g){
 let n=g.revival?.peak||0;
 for(const row of g.ledger||[])n=Math.max(n,sum(row.plates)+(row.deepUsed||0));
 return n
}
function note(g){
 if(started(g))g.revival.peak=peak(g)
}
function score(g){
 const r=g.revival,total=sum(g.dishes)+sum(r.made),praise=S.praise(g)+(g.bonds?.case?.done?2:0)+(F.done(g)>=3?2:0);
 return {total,stars:g.stars+sum(r.stars),praise,avg:total?(g.stars+sum(r.stars)+3*praise)/(total+praise):0,peak:peak(g)}
}
function aims(g){
 const r=g.revival,b=B.count(g),q=score(g),m=r.made.slice(0,3).filter(Boolean).length,
  h=r.harvest.filter(Boolean).length,people=Object.values(g.bonds||{}).filter(p=>p?.step>0||p?.done).length;
 const goals=[
  [['开垦后院',!!r.start,'garden'],['累计上菜 15 份',q.total>=15,'cook',q.total+' / 15'],['平均 2.5 星',q.avg>=2.5,'cook',Math.floor(q.avg*100)/100+' 星'],['锈潮号落败',g.heart,'story']],
  [['收获葱、姜、椒',h>=3,'garden',h+' / 3'],['卖出三道招牌菜',m===3,'cook',m+' / 3'],['单晚上菜五桌',q.peak>=5,'rush',q.peak+' / 5']],
  [['双灶连续六桌三星合口',g.rush.chain>=6,'rush',g.rush.chain+' / 6'],['图鉴收集 16 种',b>=16,'book',b+' / 16'],['开启两条人物支线',people>=2,'people',people+' / 2']],
  [['开放沉船区',B.open(g,3),'book'],['图鉴收集 24 种',b>=24,'book',b+' / 24'],['举办一次节庆',!!r.firstFair,'festival'],['走完长桌宴并选归宿',!!g.route,'story']]
 ];
 return (goals[r.level-1]||[]).map(([name,ok,link,n])=>({name,ok:!!ok,link,n}))
}
function ready(g){return started(g)&&g.revival.level<5&&aims(g).every(x=>x.ok)}
function promote(g,level){
 if(!ready(g)||g.revival.level!==level)return false;
 g.revival.level++;return true
}
function premium(g){
 if(!started(g)||g.revival.level<4)return false;
 g.revival.premium=!g.revival.premium;return true
}
function markup(g){
 const r=g.revival;
 return (r?.level>=5?.20:r?.level>=3?.05:0)+(r?.premium?.10:0)
}
function priceParts(g,base){
 const medal=B.menuBonus(g,base),rank=Math.round(base*markup(g));
 const menu=base+medal+rank,hot=S.effects(g).hot?Math.round(menu*1.3)-menu:0;
 return {base,medal,rank,hot,total:menu+hot}
}
function price(g,base){return priceParts(g,base).total}
function eventOn(g){return !!g.revival?.lanterns&&g.revival.lanterns===g.day}
function festival(g){
 if(!started(g)||!holiday(g,7)||eventOn(g))return false;
 g.revival.lanterns=g.day;return true
}
function extraTip(g,amount){
 if(!amount)return 0;
 const base=Math.round(amount*(g.revival?.level>=3?.25:0))+(eventOn(g)?amount:0);
 const extra=base+(S.effects(g).tip?amount+base:0);
 if(extra)L.cash(g,'streetTip',extra);return extra
}
function access(g,i){
 if(!started(g)||!valid(i,dishes))return '先开张并开垦后院';
 const d=dishes[i];
 if(d.fest&&!holiday(g,d.fest))return '第 '+(Math.ceil(g.day/d.fest)*d.fest)+' 天再来';
 if(d.fest&&!eventOn(g))return '先在节庆页挂灯';
 if(i===5&&!g.bonds?.keeper?.done)return '完成守灯人的支线';
 return ''
}
function usable(g,i){
 if(!valid(i,dishes))return [];
 const p=prep.plan(g),rank=x=>p.owner(x)?.ready?0:p.owner(x)?1:2;
 return g.fishBook.box.filter(x=>prep.available(g,i,x,p))
  .sort((a,b)=>rank(a)-rank(b)||a.at-b.at||a.cm-b.cm)
}
function quote(g,i,item,quality=1,taste=''){
 if(!valid(i,dishes)||!usable(g,i).includes(item)||![1,2,3].includes(quality))return null;
 return estimate(g,i,B.price(g,item).total,quality,taste)
}
// 没有现货时可用常价试算。只有 quote 和 order 接受鲜箱里的真鱼。
function estimate(g,i,tag,quality,taste){
 if(!valid(i,dishes)||!Number.isSafeInteger(tag)||tag<=0||![1,2,3].includes(quality))return null;
 const d=dishes[i],base=price(g,d.fee+tag)*(i===3?2:1);
 const heat=(quality-1)*6,matched=d.fav===taste,flavor=matched?8:0;
 const earned=base+heat+flavor;
 return {tag,base,heat,matched,flavor,earned,quality,taste}
}
function order(g,i,item){
 const note=access(g,i);
 const booking=!note&&prep.booking(g,i,item);
 if(!booking)return null;
 return {i,item,day:g.day,used:g.fishBook.casts,number:g.revival.made[i],...booking}
}
function finish(g,P,ticket,quality,taste){
 if(!ticket||!['light','spicy'].includes(taste)||![1,2,3].includes(quality))return null;
 const {i,item,day,number,used}=ticket,r=g.revival;
 const current=order(g,i,item);
 if(!current||day!==g.day||number!==r.made[i]||used!==g.fishBook.casts||current.plan!==ticket.plan||current.slot!==ticket.slot)return null;
 const q=quote(g,i,item,quality,taste),d=dishes[i];
 const perfect=i===4&&quality===3&&q.matched&&r.perfect!==g.day;
 const reward=perfect?128:0;
 if(Math.max(g.coins,g.revenue)+q.earned+reward>999999999)return null;
 if(current.slot>=0)prep.remove(g,current.slot);
 g.fishBook.box.splice(g.fishBook.box.indexOf(item),1);
 d.need.forEach(id=>r.stock[id]--);r.made[i]++;r.stars[i]+=quality;r.best[i]=Math.max(quality,r.best[i]);r.last[i]=g.day;
 const ledger=L.open(g);ledger.deepUsed++;ledger.special[i]++;L.cash(g,'signature',q.earned);
 const delivery=!!P.evening(g,'night');
 const favor=d.fest&&r.favor!==g.day&&F.count(g)===12?2:0;
 if(favor){r.favor=g.day;r.parts+=favor}
 if(d.fest&&!r.firstFair)r.firstFair=g.day;
 if(perfect){r.perfect=g.day;r.parts+=3;r.pearls++;L.cash(g,'pearl',reward)}
 note(g);
 return {...q,reward,perfect,favor,item,i,delivery,reserved:current.slot>=0,left:g.fishBook.box.length,first:r.made[i]===1}
}
function read(v,g){
 const bad=()=>{throw TypeError('后院、复兴计划或招牌菜记录不完整')};
 const ok=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999;
 if(!v||typeof v!=='object'||Array.isArray(v))bad();
 const r=fresh(),p={...g,revival:r};
 for(const key of ['start','level','peak','parts','lanterns','perfect','pearls','firstFair']){
  if(!ok(v[key]))bad();r[key]=v[key]
 }
 if(Object.hasOwn(v,'favor')){
  if(!ok(v.favor)||v.favor%7||v.favor&&(v.favor<r.firstFair||v.favor>r.lanterns||!r.firstFair||F.count(g)!==12))bad();
  r.favor=v.favor
 }
 if(r.level<1||r.level>5||r.start>g.day||r.start&&!eligible(g)||
    typeof v.premium!=='boolean'||v.premium&&r.level<4)bad();
 r.premium=v.premium;
 if(Object.hasOwn(v,'prep'))r.prep=prep.read(v.prep);
 for(const key of ['given','stock','harvest','buys','made','stars','best','last']){
  if(key==='given'&&!Object.hasOwn(v,key))continue;
  if(!Array.isArray(v[key])||v[key].length!==r[key].length||!Array.from(v[key]).every(ok))bad();
  r[key]=v[key].slice()
 }
 if(!Array.isArray(v.tools)||new Set(v.tools).size!==v.tools.length||
    !v.tools.every(i=>valid(i,tools)&&tools[i].level<=r.level))bad();
 r.tools=v.tools.slice();
 if(!Array.isArray(v.plots)||v.plots.length!==3)bad();
 for(const [i,q] of v.plots.entries()){
  if(q===null)continue;
  if(i>=beds(p)||!q||!valid(q.id,crops)||!ok(q.day)||q.day<r.start||q.day>g.day||
      !ok(q.water)||q.water&&(q.water<q.day||q.water>g.day)||has(p,0)&&!q.water)bad();
  r.plots[i]={id:q.id,day:q.day,water:q.water}
 }
 if(!r.start&&JSON.stringify(r)!==JSON.stringify(fresh()))bad();
 if(r.start&&availableParts(p)<0)bad();
 const n=sum(r.made);
 if(n>g.fishBook.casts-g.fishBook.box.length||r.peak>n+g.served||
    g.ledger?.reduce((s,x)=>s+x.deepSold,0)>g.fishBook.casts-g.fishBook.box.length-n)bad();
 for(const [i,d] of dishes.entries()){
  const q=r.made[i],last=r.last[i],best=r.best[i];
  if(q>0&&(!best||last<r.start)||!q&&(last||best)||last>g.day||d.fest&&last%d.fest||
    best>3||r.stars[i]<q||r.stars[i]<best||r.stars[i]>q*best||
    g.ledger?.reduce((s,x)=>s+x.special[i],0)>q)bad()
 }
 for(const id of crops.keys()){
  const used=dishes.reduce((s,d,i)=>s+(d.need.includes(id)?r.made[i]:0),0);
  if(r.stock[id]+used+r.given[id]!==r.harvest[id]*3+r.buys[id])bad()
 }
 const favorCount=(r.parts-3*r.pearls)/2;
 const maxFavors=r.favor?Math.min(r.made[3]+r.made[4],Math.floor((r.favor-r.firstFair)/7)+1):0;
 if(sum(r.harvest)>(g.day-r.start)*3||r.firstFair%7||r.perfect%14||r.lanterns%7||
   [r.firstFair,r.lanterns,r.perfect].some(n=>n&&(n<r.start||n>g.day))||
   !!r.firstFair!==!!(r.made[3]||r.made[4])||r.firstFair>r.lanterns||r.perfect>r.last[4]||
   !!r.pearls!==!!r.perfect||r.pearls>r.made[4]||!Number.isInteger(favorCount)||
   favorCount<0||favorCount>maxFavors||!!r.favor!==!!favorCount||
   r.level>=2&&(!g.heart||score(p).total<15)||
   r.level>=3&&(!r.harvest.every(Boolean)||!r.made.slice(0,3).every(Boolean)||r.peak<5)||
   r.level>=4&&(g.rush.chain<6||B.count(g)<16)||
   r.level>=5&&(!g.route||B.count(g)<24||!r.firstFair))bad();
 return r
}
const api={M,crops,dishes,plans,prizes,tools,fresh,read,eligible,started,has,beds,holiday,season,rain,join,inspect,sow,water,harvest,buy,
 prepNote,restock,availableParts,craft,peak,note,score,aims,ready,promote,premium,price,priceParts,markup,festival,eventOn,extraTip,access,usable,estimate,quote,order,finish};
if(node)module.exports=api;else root.TideRevival=api
})(globalThis);
