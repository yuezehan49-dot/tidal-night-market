/* 游客班船与满月加班。只用空闲库存，临时选座不占住鱼，交付后才在票上盖章。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined',Y=node?require('./revival'):root.TideRevival;
const L=node?require('./ledger'):root.TideLedger,C=node?require('./counter'):root.TideCounter;
const S=node?require('./street'):root.TideStreet;
const people=[
 ['girl','旅拍客'],['neighbor','背包客'],['father','老船长'],['aunt','观星客'],['sailor','航海员'],['carpenter','手艺人'],
 ['youth','学生'],['chef','食评人'],['crew','冲浪客'],['granny','织网人'],['neighbor','看灯客'],['sailor','掌舵人']
];
const piers=['白帆岛','月牙湾','灯笼屿'],fee=[12,18,30,42,18,22];
const sum=v=>v.reduce((s,n)=>s+n,0);
const fresh=()=>({today:[],count:0,bonus:0,waves:0,perfect:0});
const open=g=>!!(g.shop&&g.served&&Y.started(g)&&(g.revival.level>=4||Y.eventOn(g)||S.effects(g).sign));
const capacity=g=>open(g)?Y.eventOn(g)||S.effects(g).sign?12:6:0;
const dock=(g,w)=>piers[(g.day+2*w)%piers.length];
const today=(g,w)=>g.visitors.today.filter(o=>w===undefined||Math.floor(o.slot/6)===w);
const vacancy=g=>capacity(g)-g.visitors.today.length;
const valid=(i,n)=>Number.isInteger(i)&&i>=0&&i<n;
function guest(g,slot){
 if(!valid(slot,capacity(g)))return null;
 const wave=Math.floor(slot/6),n=slot%6;
 const [role,client]=people[(slot+g.day*5)%people.length];
 const requested=[3,0,1,5,2,4][(g.day+3*wave+n)%6];
 const fav=(g.day+wave+n+n%3)%2?'spicy':'light';
 return {day:g.day,wave,slot,role,client,requested,fav}
}
const wants=(g,P,dish)=>P.recipes(g)[dish]&&(dish!==5||g.soup);
const rate=(request,dish)=>request===dish?fee[dish]:6;
const payment=(o,q,match)=>!match||q===1?0:q===2?o.fee/2:o.fee;
function plan(g,P,wave=0,ids=null,swap=[]){
 const total=capacity(g);
 if(!valid(wave,total/6)||!Array.isArray(swap)||new Set(swap).size!==swap.length)return null;
 const cards=[],stubs=today(g,wave);
 for(let j=0;j<6;j++){
  const o=guest(g,j+wave*6),last=stubs.find(s=>s.slot===o.slot),available=!!wants(g,P,o.requested);
  const dish=last?last.dish:swap.includes(o.slot)||!available?0:o.requested;
  cards.push({...o,dish,available,last,changed:dish!==o.requested,fee:rate(o.requested,dish),fish:null,take:false})
 }
 const pending=cards.filter(c=>!c.last).map(c=>c.slot);
 if(ids===null)ids=pending;
 if(!Array.isArray(ids)||new Set(ids).size!==ids.length||!ids.every(i=>pending.includes(i))||!swap.every(i=>pending.includes(i)))return null;
 const {held,extra}=C.pantry(g),left=extra.slice(),orders=[],needed=[0,0,0,0];
 const chosen=ids.map(id=>cards.find(c=>c.slot===id));
 // 固定配方先分配，家常菜按鱼价从低到高占用空闲鱼。
 for(const c of chosen){
  c.take=true;
  if(c.dish<1||c.dish>3)continue;
  c.fish=c.dish;
  if(left[c.fish])left[c.fish]--;else{needed[c.fish]++;c.lack=true}
 }
 let any=0;
 for(const c of chosen){
  if(c.fish===null){
   const fish=left.findIndex(n=>n>0);
   if(fish===-1){c.lack=true;any++}else{c.fish=fish;left[fish]--}
  }
  const {day,slot,client,role,dish,fish,requested,fav,fee}=c;
  orders.push({id:orders.length+1,day,slot,client,role,dish,fish,requested,fav,fee})
 }
 const ready=!!orders.length&&!any&&!sum(needed);
 return {wave,total,ready,cards,held,extra,orders,left,needed,any,pending,stubs,offer:sum(orders.map(o=>o.fee)),
  price:sum(orders.map((o,i)=>P.menuPrice(g,o.dish,orders.slice(0,i).filter(b=>b.dish===o.dish).length,i))),ticket:{day:g.day,wave,ids:ids.slice(),swap:swap.slice()}}
}
function recommend(g,P,wave=0){
 const base=plan(g,P,wave);if(!base)return null;
 const ids=[],swap=[],queue=base.cards.filter(c=>!c.last).sort((a,b)=>b.fee-a.fee||a.slot-b.slot);
 for(const q of queue)if(plan(g,P,wave,[...ids,q.slot],swap).ready)ids.push(q.slot);
 for(const q of queue)if(!ids.includes(q.slot)&&plan(g,P,wave,[...ids,q.slot],[...swap,q.slot]).ready){
  ids.push(q.slot);swap.push(q.slot)
 }
 return plan(g,P,wave,ids.sort((a,b)=>a-b),swap)
}
function tickets(g,P,t){
 if(!t||t.day!==g.day||!Array.isArray(t.ids)||!Array.isArray(t.swap))return null;
 const list=plan(g,P,t.wave,t.ids,t.swap);
 return list?.ready?list.orders:null
}
function active(g,o){
 if(!o||o.day!==g.day||!valid(o.fish,4)||C.pantry(g).extra[o.fish]<1)return false;
 const x=guest(g,o.slot);if(!x||g.visitors.today.some(r=>r.slot===o.slot))return false;
 return o.requested===x.requested&&o.fav===x.fav&&(o.dish===x.requested||o.dish===0)&&o.fee===rate(x.requested,o.dish)&&
  (o.dish<1||o.dish>3||o.dish===o.fish)
}
// 此处只入账游客为指定口味支付的加价，菜价、街坊加赏和连桌小费已由出菜系统记账。
function mark(g,receipt){
 const {order:o,quality,matched,tip}=receipt;
 const v=g.visitors,bonus=payment(o,quality,matched);
 if(bonus)L.cash(g,'tourist',bonus);
 const earned=receipt.earned+bonus+tip;
 v.today.push({day:g.day,slot:o.slot,dish:o.dish,fish:o.fish,quality,matched,bonus,tip,earned});
 v.bonus+=bonus;v.count++;if(quality===3&&matched)v.perfect++;
 if(today(g,Math.floor(o.slot/6)).length===6)v.waves++;
 return bonus
}
function read(v,g,P){
 const bad=()=>{throw TypeError('游客船班的票号与当日结账不符')};
 const ok=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999;
 if(!v||Array.isArray(v)||!Array.isArray(v.today)||v.today.length>capacity(g))bad();
 const r=fresh(),used=new Set();
 for(const k of ['count','waves','perfect','bonus']){
  if(!ok(v[k]))bad();r[k]=v[k]
 }
 if(r.count>g.rush.served||r.count>12*g.day||r.count<v.today.length||r.perfect>r.count||6*r.waves>r.count||r.bonus>42*r.count||r.count&&!Y.started(g))bad();
 for(const o of v.today){
  if(!o||o.day!==g.day||used.has(o.slot))bad();
  const a=guest(g,o.slot);
  if(!a||!valid(o.dish,6)||!wants(g,P,o.dish)||!valid(o.fish,4)||o.dish!==a.requested&&o.dish!==0||
     o.dish>=1&&o.dish<=3&&o.dish!==o.fish||typeof o.matched!=='boolean'||![1,2,3].includes(o.quality)||
     !ok(o.bonus)||o.bonus!==payment({fee:rate(a.requested,o.dish)},o.quality,o.matched)||
     !ok(o.tip)||o.tip>(S.effects(g).tip?72:64)||o.tip&&(o.quality!==3||!o.matched)||!ok(o.earned)||o.earned<=o.bonus+o.tip)bad();
  used.add(o.slot);
  const {day,slot,dish,fish,quality,matched,bonus,tip,earned}=o;
  r.today.push({day,slot,dish,fish,quality,matched,bonus,tip,earned})
 }
 const pages=g.ledger||[],money=sum(r.today.map(o=>o.bonus)),page=pages.find(p=>p.day===g.day);
 const waves=[0,1].filter(w=>r.today.filter(o=>Math.floor(o.slot/6)===w).length===6).length;
 if(r.today.filter(o=>o.quality===3&&o.matched).length>r.perfect||r.waves<waves||6*(r.waves-waves)>r.count-r.today.length||
    money>r.bonus||money!==(page?.money.tourist||0)||sum(pages.map(p=>p.money.tourist))>r.bonus||
    r.today.length&&(!page||sum(page.plates)<r.today.length||sum(r.today.map(o=>o.earned))>sum(Object.values(page.money))))bad();
 for(const i of g.dishes.keys())if(r.today.filter(o=>o.dish===i).length>(page?.plates[i]||0))bad();
 return r
}
const api={people,piers,fresh,open,capacity,dock,today,vacancy,guest,plan,recommend,tickets,active,mark,read};
if(node)module.exports=api;else root.TideVisitors=api
})(globalThis);
