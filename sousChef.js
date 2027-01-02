/* 同一道菜上桌三次后才可托管。鲜箱招牌菜与家常菜分开计数，厨师在两种厨房共用。 */
((root)=>{
'use strict';
const L=typeof module!=='undefined'?require('./ledger'):root.TideLedger;
const threshold=3,levels=[
 {from:0,name:'帮厨',seconds:1.8,quality:2,fee:8},
 {from:3,name:'熟手',seconds:1.3,quality:3,fee:7},
 {from:8,name:'主厨',seconds:.9,quality:3,fee:5}
];
const auto={name:'自动做',seconds:4.2,quality:2,fee:0};
const kinds=['auto','hire'];
const fresh=()=>({auto:Array(12).fill(0),hire:Array(12).fill(0)});
const valid=i=>Number.isInteger(i)&&i>=0&&i<12;
const count=(g,i)=>valid(i)?i<6?g.dishes[i]:g.revival.made[i-6]:0;
const qualified=(g,i)=>!!(g.shop&&g.served&&count(g,i)>=threshold);
const sum=v=>v.reduce((n,x)=>n+x,0);
function chef(g){
 const n=g.galley?sum(g.galley.hire):0;
 const k=n>=8?2:n>=3?1:0;
 return {...levels[k],level:k+1,n,next:levels[k+1]?.from??0}
}
function read(raw,g){
 const fail=()=>{throw new TypeError('灶台分工记录不完整')};
 if(!g.shop||!g.served||!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==2)fail();
 const clean=fresh();
 for(const k of kinds){
  if(!Array.isArray(raw[k])||raw[k].length!==12||Array.from(raw[k]).some(n=>!Number.isSafeInteger(n)||n<0||n>999999999))fail();
  clean[k]=raw[k].slice()
 }
 for(let i=0;i<12;i++)if(clean.auto[i]+clean.hire[i]>Math.max(0,count(g,i)-threshold))fail();
 const paid=sum(clean.hire);
 let fees=0;
 for(const [i,l] of levels.entries())fees+=l.fee*Math.max(0,Math.min(levels[i+1]?.from??paid,paid)-l.from);
 if((g.ledger||[]).reduce((n,page)=>n+(page.money.chef||0),0)>fees)fail();
 return clean
}
function quote(g,i,mode){
 if(!kinds.includes(mode)||!qualified(g,i))return null;
 const spec=mode==='hire'?chef(g):auto;
 return {i,mode,name:spec.name,fee:spec.fee,quality:spec.quality,seconds:spec.seconds,
   affordable:g.coins>=spec.fee,number:count(g,i)}
}
// 只报价，沿用客单本身的计价方式。小费、委托与节庆奖励不计入菜钱。
function compare(g,i,price){
 const a=quote(g,i,'auto'),b=quote(g,i,'hire');
 if(!a||!b||typeof price!=='function')return null;
 const options=[a,b].map(work=>{
  const earned=price(work.quality)?.earned;
  return Number.isSafeInteger(earned)&&earned>=0?{work,earned,net:earned-work.fee}:null
 });
 if(options.some(v=>!v))return null;
 const rank=chef(g),next=levels[rank.level];
 return {options,rank,next:next||null,remaining:next?next.from-rank.n:0,
  faster:Math.round(10*(a.seconds-b.seconds))/10}
}
function start(g,i,mode){
 const work=quote(g,i,mode);
 return work?.affordable?work:null
}
function possible(g,work,batch=false){
 const v=work&&start(g,work.i,work.mode);
 return !!v&&(batch?v.number>=work.number:v.number===work.number)&&v.fee===work.fee&&v.seconds===work.seconds&&v.quality===work.quality
}
// 先核对原客单与材料，再从厨房的唯一出菜函数收款。未上桌的客单不会发生雇工支出。
function finish(g,work,cook,batch=false){
 if(!work)return cook();
 if(!possible(g,work,batch))return null;
 const bill=cook();if(!bill)return null;
 if(work.fee)L.cash(g,'chef',work.fee);
 const stats=g.galley??=fresh();stats[work.mode][work.i]++;
 const level=chef(g);
 bill.assist={mode:work.mode,name:work.name,fee:work.fee,seconds:work.seconds,
  ...(work.mode==='hire'&&level.name!==work.name?{promoted:level.name}:{})};
 return bill
}
function bookmark(g,order,raw){
 const m=raw&&start(g,order.dish,raw.mode);
 if(!m||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==2||
   !['regular','stall','job','daily'].includes(order.kind)||order.dish===5&&!g.soup&&order.kind==='stall'||
   !Number.isSafeInteger(raw.ms)||raw.ms<0||raw.ms>=Math.round(m.seconds*1000))throw TypeError('待出菜的灶台分工无效');
 return {mode:m.mode,ms:raw.ms}
}
function caption(assist){
 return assist?assist.name+' · '+assist.seconds+' 秒'+(assist.fee?' · 工钱 −'+assist.fee+' 枚':' · 免工钱')+
  (assist.promoted?' · 升为'+assist.promoted:''):''
}
const cost=b=>b.assist?.fee||0;
const net=b=>b.earned-cost(b);
const shiftNet=state=>state.earned-(state.fees||0);
function shiftNote(state){
 const n=mode=>state.receipts.filter(m=>m.assist?.mode===mode).length;
 const a=n('auto'),b=n('hire'),up=state.receipts.filter(m=>m.assist?.promoted).at(-1);
 return [a?'自动 '+a+' 份':'',b?'雇厨 '+b+' 份':'',up?'升为'+up.assist.promoted:''].filter(Boolean).join('　')
}
const api={compare,shiftNote,shiftNet,threshold,levels,auto,count,qualified,chef,read,quote,start,possible,finish,bookmark,caption,cost,net};
if(typeof module!=='undefined')module.exports=api;else root.TideChef=api
})(globalThis);
