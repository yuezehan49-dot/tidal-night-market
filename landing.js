/* 本次下潜的回港结算。正常返港和意外关页共用同一份结算，演算结果不改变仍在海里的玩家。 */
((root)=>{
'use strict';
const Run=typeof module!=='undefined'?require('./tideRun.js'):root.TideRun;
const diveLog=typeof module!=='undefined'?require('./diveLog.js'):root.TideDiveLog;
const coast=typeof module!=='undefined'?require('./coast.js'):root.TideCoast;
const lens=typeof module!=='undefined'?require('./lens.js'):root.TideLens;
const P=typeof module!=='undefined'?require('./model.js'):root.Port;
const A=typeof module!=='undefined'?require('./acts.js'):root.TideActs;
const V=typeof module!=='undefined'?require('./voyages.js'):root.TideVoyages;
const passage=typeof module!=='undefined'?require('./passage.js'):root.TidePassage;
const NN=typeof module!=='undefined'?require('./neighbors.js'):root.TideNeighbors;
const copy=v=>JSON.parse(JSON.stringify(v));
const clues={king:'海王的消息',letter:'奶奶的信与管线图',buckle:'锈红网扣'};
function receive(g,s,key){
 if(!Object.hasOwn(clues,key)||s.zone!=='D'||g[key])return false;
 g[key]=true;
 (s.clues??=[]).push(key);
 return true
}
function gains(base,g,s){
 return !!s.run&&(s.run.earned.samples.some(Boolean)||Run.band(s.maxDepth)>Run.band(base.coast[s.zone].maxDepth))||!!s.side||s.photoChanges>0||Object.keys(g.neighbors?.choices||{}).some(k=>!base.neighbors?.choices[k])||P.total(s.bag)>0||s.trash>0||s.xp>base.xp||s.cargo?.length>0||
  s.zone==='D'&&((s.chest&&!base.chest)||s.found||s.elite||s.boss)||
  !base.trial&&g.heart&&s.pulses>0||
  ['king','letter','buckle'].some(k=>!base[k]&&g[k])
}
// 只在实际收获变化、收信、对白结束或明确暂停时写入临时副本。
function stamp(g,s){
 return [s.zone,s.run?Run.value(s.run.earned):0,Run.band(s.maxDepth||0),s.photoChanges,...s.bag,s.trash,s.xp,s.chest,s.found,s.elite,s.boss,s.pulses>0,
  s.cargo?.length,s.openStory,s.openPage,s.side?.id,s.side?.part,s.side?.page,Object.keys(g.neighbors?.choices||{}).length,g.king,g.letter,g.buckle,g.said.length].join('|')
}
// 旧档若停在读信或管口展示中途，只在原片段末尾补验图，保留开头的页码和顺序。
function withComparison(g,ids,brief=false){
 const line='4.3-验图';
 if(brief||g.traced||!g.letter||!g.rescued||ids.length>=10||g.said.includes(line)||ids.includes(line))return ids;
 if(!ids.some(k=>k==='4.2'||k==='4.3')||ids.some(k=>k.startsWith('4.4')))return ids;
 return [...ids,line]
}
function prepare(g,d,brief,words,interrupted='',reason='pending'){
 const next=copy(g),wasTrial=next.trial,unit=P.total(d.bag);
 // 外海使用不可再开的宝箱占位，不能把它当成旧街图纸。
 const s=d.zone==='D'?d:{...d,chest:g.chest,waste:g.waste};
 const scenes=[];
 if(['4.1','4.2','3.3-未送'].includes(interrupted)&&!g.said.includes(interrupted))scenes.push(interrupted);
 if(!g.chest&&s.chest)scenes.push('4.1-宝箱');
 if(coast.crossed(d.zone,g.waste.length,s.coast?.fixed.length))scenes.push('4.1-净海');
 if(!brief&&s.found)scenes.push('4.1-鱼灯');
 if(s.elite&&brief)scenes.push('4.3-刺豚');
 if(s.boss)scenes.push('4.3');
 // 上次先见过管口，这一趟才从邮差手里拿到图。中断时先接完原信的页码。
 const received=s.clues?.includes('letter')||interrupted==='4.2';
 if(!brief&&!g.traced&&g.letter&&(s.boss||g.rescued&&received)&&!g.said.includes('4.3-验图'))scenes.push('4.3-验图')
 const deliveries=(s.cargo||[]).filter(id=>V.mark(next,id,'dive'));
 const repaired=P.settle(next,s);
 const logged=diveLog.store(next,d,reason);
 if(repaired)P.log(next,repaired+' · 固定废物已清完');
 P.evening(next);
 const trial=!wasTrial&&next.trial;
 if(trial){scenes.push('终4');P.sleep(next)}
 // x=49 是临时返航记录的旧版校验值，实际落点由分屏场景统一设置。
 next.period=trial?'day':'dusk';next.x=49;
 A.queue(next,words,scenes,brief);
 next.pendingLine=interrupted&&next.pending[0]===interrupted&&Number.isInteger(s.openPage)?Math.min(1024,Math.max(0,s.openPage)):0;
 // 已选择的鱼货和回答使用原本的结算。另存的只有现场页码，离开短剧后再接回待看主线。
 if(d.zone==='D'&&s.side&&!interrupted&&reason==='pending'){
  const anchor=passage.at('waterShort',{brief}),{id,part,page}=s.side;
  const side=passage.sideCut(next,anchor,id,part,page,P.fish);
  if(side)next.passage={...anchor,side}
 }
 P.log(next,'带回 '+unit+' 尾鱼，回收 '+s.trash+' 件垃圾');
 const rewards=[...new Set((s.clues||[]).filter(k=>Object.hasOwn(clues,k)&&g[k]).map(k=>clues[k])),...deliveries.map(id=>V.entries[id].title+' · 可交付'),!g.chest&&s.chest?'墨汁面图纸':'',s.found?'旧鱼灯':'',s.elite?'解救刺豚':'',s.boss?'解救巨鱼':'',trial?'潮汐之心试用':''].filter(Boolean);
 if(s.run)rewards.push(...Run.summary(g,next,s));
 if(s.photoChanges)rewards.push('海底相册 · 本趟留存 '+s.photoSlots.filter(Boolean).length+' 张');
 const crewArrival=next.crewCount>g.crewCount;
 return {next:P.readProgress(next),logged,scenes,trial,crewArrival,crewFish:crewArrival?P.crewManifest(g):null,repaired,deliveries,unit,rewards}
}
// 先读本趟新对白，再接玩家选择的去处。试用、送件和主动回家有各自必到的下一站。
function stops(trial,deliveries,home){
 const list=[];
 if(trial)list.push('chapter');
 if(deliveries.length)list.push('board');
 if(home)list.push('home');
 return list
}
function onward({scenes,trial,deliveries},goHome,said,words){
 const destination=stops(trial,deliveries,goHome)[0]||'pier';
 const unread=scenes.some(id=>Object.hasOwn(words,id)&&!said.includes(id));
 return {destination,unread,optional:destination==='pier'}
}
function describe(base,next){
 const items=[];
 const shots=lens.delta(base,next);
 if(next.coins>base.coins)items.push('本趟海货与巧捕 +'+(next.coins-base.coins)+' 枚');
 for(const zone of ['D','B','C'])if(Run.band(next.coast[zone].maxDepth)>Run.band(base.coast[zone].maxDepth))items.push('新下潜索 · '+Run.layers[Run.band(next.coast[zone].maxDepth)].name);
 if(shots)items.push('海底相册 · '+shots+' 张');
 for(const [key,name] of Object.entries({chest:'墨汁面图纸',lamp:'旧鱼灯',elite:'解救刺豚',rescued:'解救巨鱼',...clues,trial:'潮汐之心试用'})){
  if(next[key]&&!base[key])items.push(name)
 }
 for(const k of Object.keys(next.neighbors?.choices||{}))if(!base.neighbors?.choices[k])items.push('访友 · '+NN.notes[k][1]);
 for(const [k,item] of Object.entries(next.jobs.events)){
  const prior=base.jobs.events[k];
  if(prior&&prior.stage!==item.stage&&V.entries[k])items.push(V.entries[k].title)
 }
 return {items,fish:P.total(next.caught)-P.total(base.caught),trash:next.clean-base.clean,xp:next.xp-base.xp,crew:next.crewCount-base.crewCount}
}
// 手记只读预览。本趟确实捡到的物件立即显示，不提前收取伙计渔获，也不触发换日。
function readout(g,s){
 if(!s)return g;
 const local=s.zone==='D';
 return {...g,xp:s.xp,clean:g.clean+s.trash,
  stock:g.stock.map((n,i)=>n+s.bag[i]),caught:g.caught.map((n,i)=>n+s.bag[i]),
  chest:g.chest||local&&!!s.chest,lamp:g.lamp||local&&!!s.found,
  elite:g.elite||local&&!!s.elite,rescued:g.rescued||local&&!!s.boss,
  trial:g.trial||g.heart&&s.pulses>0}
}
function goal(g,s){
 if(!s)return P.objective(g);
 if(s.cargo?.length)return ['harbor','返港交付 · '+s.cargo.map(id=>V.entries[id].title).join('、'),'按 R 返港，再打开委托簿领取酬金。'];
 const [where,title,tip]=P.objective(readout(g,s));
 if(g.route)return ['dive',V.regions[s.zone]+' · 自由下潜','按 M 选择潜点和鱼群。按 R 返港，回到码头可接今日差事。'];
 if(where==='dive'&&!g.sold)return ['dive','捕第一条鱼','找发亮的银鳞鱼，靠近按空格。也能在图鉴选择目标。'];
 return where==='dive'?[where,title,tip]:['harbor','返港后 · '+title,'按 R 带回收获。'+tip]
}
// 有专门目的地时先送完故事，不能被「直接回家」或「卖鱼」绕过。
// 下潜结束只排去处。进面摊、修缮页或下一天仍要玩家自己选。
function steps(route,{learning=false,stock=0,unit=0,goal='',evidence='',tin=false,quote=false,
 opening='',repair=false,shop=false,readyOrders=false,trace=false,night=false,home=false}={}){
 const {destination,unread,optional}=route;
 const choices=[];
 function add(id,label,afterStory='',theme='teal'){
  choices.push({id,label:unread&&afterStory?afterStory:label,color:theme})
 }
 const end=()=>{if(trace)add('trace','回看航迹','','blue');return choices};
 if(!optional){
  add('after',({board:'返回 · 交委托',home:'带着收获回家',chapter:home?'看完回家':'继续 · 回到港口'})[destination]||'回到码头','','gold');
  return end()
 }
 if(evidence)add('evidence',evidence==='all'?'去船坞核对':'去船坞看证物',evidence==='all'?'读完去船坞':'读完看证物');
 if(tin)add('lunch','回长凳看饭盒','读完看饭盒');
 if(repair)add('repair','看老屋修缮','读完看修缮');
 else if(opening==='sell')add('plan','看留鱼方案','读完看留鱼方案');
 if(quote&&!repair)add('budget','回面摊试算','读完去试算');
 else if(!unread&&quote)add('budget','回面摊试算','','blue');
 else if(!quote&&(unit||learning&&stock))add('market','去卖鱼','读完去卖鱼');
 if(shop&&stock)add('cook','去开摊','读完去开摊',opening==='cook'?'teal':'blue');
 if(learning&&!stock&&!unread)add('fish',night?'明早下海':'去捕鱼');
 add('after','回到码头','','blue');
 if(!unread&&!repair)add('home','直接回家','','blue');
 // 有熟客待上桌时，上方已有金色入口。保留选择，不突出出售预留鱼的动作。
 const main=readyOrders?'after':learning?(quote?'budget':stock?'market':'after'):
  evidence==='all'?'evidence':tin?'lunch':repair?'repair':quote?'budget':
  opening==='sell'?'plan':opening==='cook'?'cook':evidence?'evidence':
  goal==='chef'?'market':goal==='shop'&&shop?'cook':'after';
 const i=choices.findIndex(a=>a.id===main),target=i<0?choices.findIndex(a=>a.id==='after'):i;
 const [first]=choices.splice(target,1);
 if(!readyOrders)first.color='gold';
 choices.unshift(first);
 return end()
}
const api={stops,steps,withComparison,gains,stamp,prepare,onward,describe,readout,goal,receive};
if(typeof module!=='undefined')module.exports=api;else root.TideLanding=api
})(globalThis);
