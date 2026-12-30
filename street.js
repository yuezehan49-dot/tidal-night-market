/* 结局后的港口小事。事件按游戏日固定，旧存档首次进来才补发。先显示后果，点下或交付成功时结一次。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined';
const M=node?require('./marketText'):root.TideMarketText;
const N=node?require('./neighbors'):root.TideNeighbors;
const F=node?require('./bonds'):root.TideBonds;
const L=node?require('./ledger'):root.TideLedger;
const limit=999999999,keep=30;
const cast=[0,1,2,3,4,5,6,8,9,10];
const leads=[[10,0],[8,9],[2,3],[0],[4],[9],[1],[],[0,10],[3],[5],cast];
const acts=[
 [{cash:36,note:'嘴硬红包 · 36 枚'},{group:true,note:'所有已相识的可送礼街坊好感各 +1'}],
 [{parts:4,job:'dive',note:'送两份面到 15 米礁石 · 珍珠零件 +4'},{love:[[9,2]],note:'收下售后差评 · 海龟好感 +2'}],
 [{tip:true,note:'今日双灶和熟客小费翻倍，含节庆加赏'},{love:[[2,4],[3,4]],note:'阿海、老周好感各 +4'}],
 [{cash:28,note:'私房铜板 · 28 枚'},{love:[[0,2]],note:'“还是鱼面香” · 老摊主好感 +2'}],
 [{cash:48,note:'辣哭了的红包 · 48 枚'},{hot:true,note:'今日普通菜和招牌菜的现价再加 30%'}],
 [{wax:true,love:[[9,2]],note:'看海龟加速 · 海龟好感 +2'},{parts:2,note:'珍稀海贝 · 零件 +2'}],
 [{love:[[1,2]],note:'后院留下稻草人 · 老陈好感 +2'},{sign:true,note:'今日游客两班共十二桌，可直接接单'}],
 [{cash:88,praise:2,note:'失主谢礼 · 88 枚、满星口碑 +2'},{puffer:true,note:'刺豚好感满格，以后深潜有小跟班'}],
 [{photo:true,love:[[0,1],[10,1]],note:'猫咪封面 · 老摊主和阿葱好感各 +1'},{photo:true,love:[[0,2]],note:'掌勺封面 · 老摊主好感 +2'}],
 [{praise:4,job:'rice',note:'试做姜汁鱼饭 · 纪念字条和满星口碑 +4'}],
 [{candy:true,job:'fry',note:'明早收到喜糖分红 52 枚'},{love:[[5,3]],note:'“老板情感大师” · 阿涛好感 +3'}],
 [{group:true,parts:10,note:'围桌听祝词 · 材料包 10 件零件、到场街坊好感各 +1'}]
];
const days=M.days.map((v,i)=>({...v,id:i,night:i===1||i===9,people:leads[i],
 options:acts[i].map((o,p)=>({...o,label:v.options[p]||(i===9?'为老船长下厨':'赴周年宴'),pick:p}))}));
const fresh=()=>({covers:[0,0],last:days.map(()=>0),tally:days.map(()=>[0,0]),allies:F.people.map(()=>0),history:[]});
const sum=a=>a.reduce((s,n)=>s+n,0);
const allowed=n=>Number.isSafeInteger(n)&&n>=0&&n<=limit;
const bit=i=>1<<i;
const inMask=(mask,i)=>(mask&bit(i))!==0;
const roster=(g)=>cast.reduce((a,i)=>a+(F.met(g,i)?bit(i):0),0);
const guests=mask=>cast.filter(i=>inMask(mask,i));
const weather=(g,day=g.day)=>N.weather({...g,period:'night',day});
function eligible(g,i,day=g.day,start=g.revival?.start){
 if(!g.route||!Number.isInteger(i)||i<0||i>=12||day<=0)return false;
 if(day%30===0||i===11)return i===11&&day%30===0;
 switch(i){
  case 0:case 8:return F.met(g,10);
  case 1:return !!(g.king&&g.letter);
  case 2:return !!(g.family&&g.family!=='skip');
  case 3:return true;
  case 4:return !!(start&&start<day&&g.soup&&weather(g,day-1)==='小雨');
  case 5:return !!g.letter;
  case 6:return !!(start&&start<=day);
  case 7:return !!g.elite;
  case 9:return weather(g,day)==='海雾';
  case 10:return !!g.crew
 }
 return false
}
// 先给还没遇过的角色，其后让最近出过的歇几天。天气限定优先轮到，读档和换归宿不重抽。
function choose(g){
 if(!g.route)return -1;
 const day=g.day,r=g.street||fresh(),fixed=r.last.indexOf(day);
 if(fixed!==-1)return fixed;
 if(day%30===0)return 11;
 let pool=days.filter(q=>eligible(g,q.id)).map(q=>q.id);
 if(pool.length>1)pool=pool.filter(i=>r.last[i]!==day-1);
 const unseen=pool.filter(i=>!r.last[i]),wait=Math.max(3,pool.length);
 let turn=unseen.length?unseen:pool.filter(i=>day-r.last[i]>=wait);
 if(!turn.length)turn=pool.filter(i=>r.last[i]===Math.min(...pool.map(k=>r.last[k])));
 const limited=turn.filter(i=>i===4||i===9);
 if(limited.length)turn=limited;
 let x=(day*11939+(g.lit||0)*617+(g.endings?.[0]||'A').charCodeAt(0)*619)>>>0;
 x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);
 return turn[((x^(x>>>16))>>>0)%turn.length]
}
function schedule(g){
 if(!g.route)return null;
 const s=g.street??=fresh(),id=choose(g);
 s.last[id]=g.day;return offer(g)
}
function paid(g,day=g.day){
 const item=g.street?.history[0];
 return item&&item.day===day?item:null
}
function offer(g){
 const id=choose(g);if(id===-1)return null;
 const q=days[id];
 return {...q,day:g.day,done:paid(g),ready:!q.night||g.period==='night'}
}
function available(g,id,day=g.day){
 const q=offer(g);return !!(q&&q.id===id&&q.day===day&&!q.done&&q.ready)
}
const count=(g,id,p)=>g.street?.tally[id]?.[p]||0;
const active=(g,id,p)=>{const q=paid(g);return !!(q&&q.id===id&&q.pick===p)};
const parts=g=>count(g,1,0)*4+count(g,5,1)*2+count(g,11,0)*10;
const praise=g=>count(g,7,0)*2+count(g,9,0)*4;
const all=g=>sum((g.street?.tally||[]).map(sum));
const seen=g=>(g.street?.tally||[]).filter(a=>sum(a)>0).length;
const effects=g=>({hot:active(g,4,1),sign:active(g,6,1),tip:active(g,2,0),scare:!!count(g,6,0),puffer:!!count(g,7,1),wax:!!count(g,5,0)});
function complete(g,id,p,day,proof=''){
 if(day!==g.day||!Number.isInteger(p)||!available(g,id,day))return null;
 const a=acts[id][p];
 if(!a||proof!==(a.job||'')||Math.max(g.coins,g.revenue)+(a.cash||0)>limit)return null;
 const mask=a.group?roster(g):0,changes=[...(a.love||[]),...guests(mask).map(i=>[i,1])];
 if(a.group&&!mask||changes.some(([i,v])=>g.bonds.people[i].extras+v>limit))return null;
 schedule(g);
 const s=g.street,row={id,pick:p,day,mask,route:g.route};
 if(id===8)s.covers[p]=day;
 if(id===1&&p===1)row.fast=effects(g).wax;
 if(a.cash)L.cash(g,'streetGift',a.cash);
 for(const [i,v]of changes)g.bonds.people[i].extras+=v;
 for(const i of guests(mask))s.allies[i]++;
 s.tally[id][p]++;s.history.unshift(row);s.history.length=Math.min(keep,s.history.length);
 return row
}
function morning(g){
 if(!g.route||g.street?.last.includes(g.day))return '';
 const prev=paid(g,g.day-1);
 schedule(g);
 if(prev?.id!==10||prev.pick!==0)return '';
 const cash=Math.min(52,limit-Math.max(g.coins,g.revenue));
 if(cash>0)L.cash(g,'streetGift',cash);
 return '阿涛送来喜糖，分红 '+Math.max(0,cash)+' 枚。'
}
function party(g,row){
 if(row?.id!==11||!row.mask)return [];
 const idx=[row.route==='C'?11:9,3,g.family==='挪碗'?3:g.gift==='sent'?4:6,5,6,3,0,0,row.route==='C'?4:1,row.route==='B'?3:0,4];
 return guests(row.mask).map(i=>({id:i,name:F.people[i].name,words:N.chatter[i].lines[idx[i]][1]}))
}
function verify(v,g,start){
 const bad=()=>{throw TypeError('港口小事的日期、选择或纪念品记录不完整')};
 if(!v||!Array.isArray(v.history)||v.history.length>keep)bad();
 const s=fresh(),ctx={...g,street:s};
 const validDate=n=>allowed(n)&&n<=g.day;
 for(const key of ['last','allies']){
  if(!Array.isArray(v[key])||v[key].length!==12||!Array.from(v[key]).every(validDate))bad();
  s[key]=v[key].slice()
 }
 if(!Array.isArray(v.tally)||v.tally.length!==12)bad();
 if(!Array.isArray(v.covers)||v.covers.length!==2||!Array.from(v.covers).every(validDate))bad();
 s.covers=v.covers.slice();
 const dates=new Set();
 for(const [i,h]of v.tally.entries()){
  const last=s.last[i];
  if(!Array.isArray(h)||h.length!==2||!Array.from(h).every(validDate)||sum(h)>last||h[1]&&acts[i].length<2)bad();
  if(last&&(!eligible(g,i,last,start)||dates.has(last)))bad();
  if(last)dates.add(last);s.tally[i]=h.slice()
 }
 const total=all(ctx),n=count(ctx,0,1)+count(ctx,11,0);
 if(total>g.day||v.history.length!==Math.min(keep,total)||count(ctx,11,0)>Math.floor(g.day/30))bad();
 const groups=roster(g);
 const shown=fresh().tally,attend=F.people.map(()=>0);
 let before=g.day+1,parties=0;
 for(const item of v.history){
  if(!item)bad();
  const {id,pick,day,mask,route}=item;
  if(!g.endings.includes(route)||!Number.isInteger(id)||!Number.isInteger(pick)||!allowed(mask)||mask>4095||!validDate(day)||day>=before||
   !eligible(g,id,day,start)||day>s.last[id]||!acts[id]?.[pick]||day===g.day&&days[id].night&&g.period!=='night'||
   dates.has(day)&&day!==s.last[id]||++shown[id][pick]>s.tally[id][pick])bad();
  if(acts[id][pick].group){if(mask&~groups||!mask)bad();parties++;for(const i of guests(mask))attend[i]++}
  else if(mask)bad();
  const saved={id,pick,day,mask,route};
  if(id===1&&pick===1){
   const expected=s.tally[5][0]>shown[5][0];
   if(typeof item.fast!=='boolean'||item.fast!==expected)bad();
   saved.fast=item.fast
  }
  s.history.push(saved);before=day
 }
 for(const [i,a]of s.allies.entries()){
  if(a>n||a<attend[i]||a-attend[i]>n-parties||a&&!inMask(groups,i))bad()
 }
 if(total>keep&&total-keep>=before)bad();
 for(const [p,d]of s.covers.entries()){
  if(!!d!==!!s.tally[8][p]||d>s.last[8]||d&&(!eligible(g,8,d,start)||d===s.covers[1-p]))bad();
  const recent=s.history.find(row=>row.id===8&&row.pick===p);
  if(recent?d!==recent.day:d&&d>=before)bad()
 }
 for(const row of g.ledger||[]){
  const q=s.history.find(o=>o.day===row.day),y=s.history.find(o=>o.day===row.day-1);
  const base=q?acts[q.id][q.pick].cash||0:0;
  const bonus=y?.id===10&&y.pick===0?52:0;
  if(row.money.streetGift!==base+bonus&&(row.money.streetGift<base||row.money.streetGift>base+bonus||Math.max(g.revenue,g.coins)<limit))bad()
 }
 return s
}
function match(g){
 const extras=g.street.allies.slice();
 for(const [i,h]of g.street.tally.entries())for(const [p,a]of acts[i].entries())for(const [j,w]of a.love||[])extras[j]+=h[p]*w;
 if(extras.some((n,i)=>g.bonds.people[i].extras!==n))throw TypeError('港口小事的好感记录不匹配')
}
const api={days,acts,cast,fresh,eligible,choose,schedule,offer,available,complete,morning,count,parts,praise,all,seen,effects,party,verify,match,guests};
if(node)module.exports=api;else root.TideStreet=api
})(globalThis);
