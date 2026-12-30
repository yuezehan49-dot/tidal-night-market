/* 可选事件。与主线条件、结局可见性和章号分开，旧档默认从空白手记开始。 */
((root)=>{
'use strict';
const ledger=typeof module!=='undefined'?require('./ledger.js'):root.TideLedger;
const stories=(typeof module!=='undefined'?require('./episodes.js'):root.TideEpisodes).entries;
const ocean=(name,x,depth,skin,verb)=>({name,x,depth,skin,verb,y:60+depth*21});
const entries={
 D1:{group:'D',icon:'fish0',client:'木匠',fish:0,n:1,fee:28},
 D2:{group:'D',icon:'dish0',client:'守灯人',dish:0,fee:17},
 D3:{group:'D',icon:'king',client:'海王',target:ocean('玻璃浮子',336,12,'glass','拾取'),fee:36},
 A1:{group:'A',icon:'dish0',client:'老摊主',dish:0,fee:26},
 A2:{group:'A',icon:'fish1',client:'食客',fish:1,n:2,fee:68},
 A3:{group:'A',icon:'dish5',client:'老摊主',dish:5,fee:44},
 B1:{group:'B',icon:'turtle',client:'海龟邮差',target:ocean('旧邮筒',103,12,'post','投信'),fee:35},
 B2:{group:'B',icon:'lamp',client:'海龟邮差',target:ocean('船铃',536,24,'bell','摇铃'),fee:48},
 B3:{group:'B',icon:'book',client:'海龟邮差',target:ocean('漂流瓶',185,35,'glass','打捞'),fee:64},
 C1:{group:'C',icon:'net',client:'伙计',target:ocean('发声的废网',542,14,'mesh','解开'),fee:40},
 C2:{group:'C',icon:'anchor',client:'伙计',target:ocean('铁秤砣',303,26,'weight','找回'),fee:48},
 C3:{group:'C',icon:'lamp',client:'守灯人',target:ocean('红色浮标',453,39,'buoy','查看'),fee:66}
};
for(const [id,item] of Object.entries(entries))Object.assign(item,stories[id],{id});
const ids=Object.keys(entries);
const groups={D:'夜市闲事',A:'留店',B:'海上邮路',C:'净海船队'};
const fresh=()=>({events:{},pin:''});
function read(value,day){
 const invalid=()=>{throw new TypeError('支线进度无效')};
 if(!value||typeof value!=='object'||!value.events||typeof value.events!=='object'||Array.isArray(value.events))invalid();
 const jobs=fresh();
 for(const [id,e] of Object.entries(value.events)){
  if(!ids.includes(id)||!e||![0,1].includes(e.pick)||!['taken','ready','done','read'].includes(e.stage))invalid();
  if(!Number.isSafeInteger(e.day)||e.day<1||e.day>day||e.stage==='ready'&&entries[id].fish!=null)invalid();
  jobs.events[id]={pick:e.pick,stage:e.stage,day:e.day}
 }
 if(value.pin!==''&&(!ids.includes(value.pin)||!jobs.events[value.pin]||jobs.events[value.pin].stage==='read'))invalid();
 jobs.pin=value.pin;return jobs
}
function unlocked(g,id){
 if(!ids.includes(id))return false;
 if(g.jobs.events[id])return true;
 if(id==='D1')return g.sold>=2;
 if(id==='D2')return g.served>0;
 if(id==='D3')return g.king&&!!g.gift;
 if(!g.endings.includes(id[0]))return false;
 return id[1]==='1'||g.jobs.events[id[0]+String(+id[1]-1)]?.stage==='read'
}
function status(g,id){
 if(!unlocked(g,id))return 'locked';
 const e=g.jobs.events[id],item=entries[id];
 if(!e)return 'offer';
 if(e.stage==='taken'&&item.fish!=null&&g.stock[item.fish]>=item.n)return 'ready';
 if(e.stage==='done'&&g.day>e.day)return 'mail';
 return e.stage
}
function take(g,id,pick){
 if(status(g,id)!=='offer'||![0,1].includes(pick))return false;
 g.jobs.events[id]={stage:'taken',pick,day:g.day};g.jobs.pin=id;return true
}
function tag(g,id){
 if(['read','locked','offer'].includes(status(g,id)))return false;
 g.jobs.pin=id;return true
}
function mark(g,id,kind,value){
 const item=entries[id];
 if(status(g,id)!=='taken'||(kind==='dive'?!item.target:kind==='kitchen'?item.dish==null||item.dish!==value:true))return false;
 if(kind==='kitchen'&&g.prep)delete g.prep[id];
 g.jobs.events[id].stage='ready';g.jobs.pin=id;return true
}
function deliver(g,id){
 if(status(g,id)!=='ready')return null;
 const item=entries[id],e=g.jobs.events[id];
 if(item.fish!=null)ledger.move(g,'job',item.fish,item.n);
 ledger.cash(g,'job',item.fee);
 e.stage='done';e.day=g.day;g.jobs.pin=id;
 return item.options[e.pick].finish
}
function sender(g,id){
 if(!ids.includes(id)||!['mail','read'].includes(status(g,id)))return '';
 return entries[id].options[g.jobs.events[id].pick].next[0]
}
function letter(g,id){
 if(status(g,id)!=='mail')return null;
 const item=entries[id],e=g.jobs.events[id];e.stage='read';
 if(g.jobs.pin===id)g.jobs.pin='';
 return item.options[e.pick].next
}
function sequence(g,id){
 const e=g.jobs.events[id],item=entries[id];
 if(!e||!item)return [];
 const o=item.options[e.pick];
 return [...item.opening,['你',o.text],...(['done','read'].includes(e.stage)?[o.finish]:[]),...(e.stage==='read'?[o.next]:[])]
}
function priority(g,group=null){
 const order=['mail','ready','taken','offer','done','read'];
 const candidates=ids.filter(k=>(!group||group===k[0])&&unlocked(g,k));
 return candidates.sort((a,b)=>order.indexOf(status(g,a))-order.indexOf(status(g,b))||Number(g.jobs.pin===b)-Number(g.jobs.pin===a))
}
function region(id){return id[0]==='B'?'B':id[0]==='C'?'C':'D'}
const regions={B:'邮灯站',C:'珊瑚湾',D:'旧街'};
function targets(g,cargo=[],zone=null){
 return priority(g).filter(k=>status(g,k)==='taken'&&entries[k].target&&!cargo.includes(k)&&(!zone||region(k)===zone))
 .map(k=>({k:'dispatch',job:k,label:entries[k].target.verb+' · '+entries[k].target.name,...entries[k].target}))
}
function badges(g){
 const list=ids.map(id=>status(g,id));
 return Object.fromEntries(['offer','ready','taken','done','mail','read','locked'].map(k=>[k,list.filter(a=>a===k).length]))
}
function routeHint(g,id,P){
 const q=entries[id],s=status(g,id),e=g.jobs.events[id];
 if(s==='done')return '明早看回信';
 if(s==='mail')return sender(g,id)+'来信了';
 if(s==='read')return '已回访 · '+q.options[e.pick].text;
 if(s==='ready')return '交给'+q.client+'，收取 '+q.fee+' 枚';
 if(q.target)return regions[region(id)]+' · '+q.target.depth+' 米 · '+(q.target.x<230?'左侧':q.target.x>400?'右侧':'中央')+' · '+q.target.name;
 if(q.dish!=null)return '做一份'+P.food[q.dish]+'给'+q.client;
 return P.fish[q.fish]+' '+Math.min(g.stock[q.fish],q.n)+' / '+q.n+' 尾 · 交给'+q.client
}
const api={regions,region,entries,ids,groups,fresh,read,unlocked,status,take,mark,deliver,letter,sender,targets,priority,badges,sequence,routeHint,tag};
if(typeof module!=='undefined')module.exports=api;else root.TideVoyages=api
})(globalThis);

