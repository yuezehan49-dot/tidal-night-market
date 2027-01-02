/* 十二位街坊的相识、每天问候/送礼与五条人物线。回看台词只读，支线奖励与剧情判定分开。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined';
const prep=node?require('./signature'):root.TideSignature;
const data=node?require('./fieldNotes'):root.TideFieldNotes;
const scripts=node?require('./bondText'):root.TideBondText;
const L=node?require('./ledger'):root.TideLedger;
const B=node?require('./fishBook'):root.TideFishBook;
const N=node?require('./neighbors'):root.TideNeighbors;
const keys=Object.keys(scripts);
const jobs={
 king:{id:8,name:'海王',item:'红珊瑚扣',depth:3,reward:'潮汐三叉戟挂坠',benefit:'稀有鱼出现率再加 15 个百分点，可看深海鱼点。',end:'收下挂坠',note:'微服干饭王'},
 turtle:{id:9,name:'海龟邮差',item:'泛黄航海日志',depth:3,reward:'老渡口绝版邮票',benefit:'海上邮路和上浮返航加速，可查限定食谱提示。',end:'替奶奶签收',note:'件件有下落'},
 keeper:{id:4,name:'老罗',item:'停摆的旧铜怀表',depth:2,reward:'灯塔防雾铜镜',benefit:'深海和雾夜看得更清，学会安神海带鱼汤。',end:'端上安神汤',note:'终于睡着觉的夜班战神'},
 cat:{id:10,name:'阿葱',item:'小梅花脚印',reward:'阿葱的幸运铃铛',benefit:'夜晚获额外小费的机会提高 10 个百分点，可看稀有鱼线索。',end:'分无盐鱼松',note:'午夜猫界教父'},
 case:{id:7,name:'钱万顺余波',item:'清运合同第三条',reward:'星海清白夜市牌匾',benefit:'街坊感谢礼 180 枚，复兴计划增加两份满星口碑。',end:'退回清运费',note:'铁窗外的残党账本'}
};
const portraits=['chef','carpenter','sailor','father','aunt','crew','neighbor','owner','king','turtle','cat','granny'];
const hints=['给隔壁卖第一尾鱼','修好一层老屋','开摊接待第一位客人','去听船工的家事','给老罗做怪味汤','到船坞雇阿涛','听补屋约定或累计招待六位客人','找出偷排的人','帮海王取下提手','从旧街收到奶奶的信','到老屋二楼领养阿葱','打开奶奶的老屋'];
// 每人第一份为从邻摊订的熟食或实物。第二份只消耗玩家选定的食材。
const offers=[
 ['葱香煎鱼',14,0],['葱香煎鱼',14,null],['姜汁鱼饭',16,'sea'],['清淡鱼面',14,1],['香辣怪味汤',15,null],
 ['铜板奖金',12,null],['葱香煎鱼',14,null],null,['葱香鱼面',18,'crown'],['清淡鱼汤',16,null],['无刺清蒸鱼',12,'silver'],null
];
const people=data.people.map((d,i)=>({...d,i,art:portraits[i],hint:hints[i],line:keys.find(k=>jobs[k].id===i)||''}));
const valid=i=>Number.isInteger(i)&&i>=0&&i<people.length;
const fresh=(day=0)=>Object.assign({defeat:day,people:people.map(()=>({visits:0,gifts:0,seen:0,gave:0,extras:0}))},
 Object.fromEntries(keys.map(key=>[key,{step:0,found:0,fixed:false,done:false,day:0}])));
const active=key=>typeof key==='string'&&keys.includes(key);
const done=g=>keys.filter(k=>g.bonds?.[k]?.done).length;
function met(g,i){
 return valid(i)&&!![g.sold,g.shop||g.home,g.served,g.family,g.soup,g.crew,g.roof||g.served>=6||g.said.includes('2.1-折饭'),
   g.traced||g.heart,g.king,g.letter,g.room.owned.includes('cat'),true][i]
}
const known=(g,i)=>met(g,i)||!!g.memory?.people.includes(i);
const tokens=g=>keys.filter(k=>g.bonds[k].done||g.memory?.wall.includes(k));
const count=g=>people.filter(p=>met(g,p.i)).length;
const points=p=>p.visits+2*p.gifts+p.extras;
function level(g,i){
 if(!met(g,i))return 0;
 if(i===11)return g.heart&&g.trial?5:g.letter?4:g.gift?3:g.served?2:1;
 const r=g.bonds.people[i],key=people[i].line,line=key&&g.bonds[key];
 if(i===7)return !g.heart?1:line.done?5:2+line.step;
 if(line?.done)return 5;
 return Math.min(5,1+Math.floor(points(r)/2))
}
// 档案与送礼预览共用实际支线判定。案情和回忆不纳入每日人情。
function relation(g,i){
 if(!met(g,i)||!offers[i])return null;
 const p=g.bonds.people[i],lv=level(g,i),score=points(p),line=people[i].line;
 return {i,lv,score,gap:lv===5?0:lv*2-score,canGreet:p.seen!==g.day,canGive:p.gave!==g.day,
  goal:line?goal(g,line):null,secret:lv===5&&(!line||g.bonds[line].done)}
}
function preview(g,i,kind){
 const q=relation(g,i);
 if(!q||!(kind==='gift'?q.canGive:kind==='greet'&&q.canGreet))return null;
 const group=g.bonds.people.slice(),p=group[i]={...group[i]};
 if(kind==='gift'){p.gifts++;p.gave=g.day}else{p.visits++;p.seen=g.day}
 const next=relation({...g,bonds:{...g.bonds,people:group}},i);
 return {...next,unlocked:q.goal?.type==='visit'&&next.goal.type!=='visit',levelUp:next.lv>q.lv,newSecret:!q.secret&&next.secret}
}
// 优先能通过交往解锁的街坊，然后是差一点升级的。只在打开图鉴时计算。
function visits(g){
 const rank=q=>q.goal?.type==='visit'?0:q.gap===1?1:q.gap?2:3;
 return people.map(({i})=>relation(g,i)).filter(q=>q?.canGreet)
  .sort((a,b)=>rank(a)-rank(b)||a.i-b.i).map(q=>q.i)
}
// 先选回复再记问候，离开选择页不会用掉今天的机会。
function greeting(g,i){
 if(!met(g,i)||!offers[i]||g.bonds.people[i].seen===g.day)return null;
 const who=N.neighbors[i][0],lines=node?require('./stallLines'):root.TideStallLines;
 const pair=lines.greet[i===3?'阿海':who];
 if(!pair)return null;
 const [text,options]=pair;
 return {who,text,options:options.map(([label,name,reply])=>({label,name,reply}))}
}
function answer(g,i,day,index){
 if(g.day!==day||![0,1].includes(index))return null;
 const selected=greeting(g,i)?.options[index];
 if(!selected||!greet(g,i))return null;
 return [selected.name,selected.reply,'街坊问候'+i,index]
}
function greet(g,i){
 if(!met(g,i)||!offers[i])return false;
 const c=g.bonds.people[i];if(c.seen===g.day)return false;
 c.visits++;c.seen=g.day;return true
}
// 阿海偏好鲜嫩海鱼，不用蟹、头足类、刺豚或收藏海马。按售价排列，先展示普通鱼。
function presents(g,i){
 if(!met(g,i)||![2,8,10].includes(i))return [];
 return prep.plan(g).loose.filter(x=>i===8?x.id===15:i===10?x.id===0:
  ![2,11,18,19,22,25,29].includes(x.id)&&B.price(g,x)?.left>0)
  .sort((x,y)=>B.list[x.id].price-B.list[y.id].price||x.at-y.at||x.cm-y.cm)
}
function gifts(g,i,selected=null){
 if(!met(g,i)||!offers[i])return [];
 const [name,price,other]=offers[i],spent=g.bonds.people[i].gave===g.day;
 const result=[{name,price,note:(i===5?'直接发放':'请邻摊备好')+' · '+price+' 枚',enabled:!spent&&g.coins>=price}];
 if(typeof other==='number'){
  const p=prep.plan(g),n=p.free[other];
  const note=p.held[other]?'备菜留 '+p.held[other]+' 份，余 '+n+' 份可送':'后院有 '+n+' 份，用 1 份';
  result.push({name:['海风小葱','老姜'][other],crop:other,note,enabled:!spent&&n>0})
 }else if(other){
  const items=presents(g,i),item=selected===null?items[0]:items.includes(selected)?selected:undefined;
  const want=other==='crown'?'皇冠金鲷':other==='silver'?'银鳞鱼':'嫩海鱼';
  result.push({name:item?B.list[item.id].name:want,item,count:items.length,note:item?B.list[item.id].rank+' · '+item.cm+' cm　鲜价 '+B.price(g,item).total+' 枚':g.revival?.prep?.length?'没有可送的'+want:'鲜箱暂无'+want,enabled:!spent&&!!item})
 }
 return result
}
function give(g,i,j,item){
 const q=gifts(g,i,item)[j];
 if(!Number.isInteger(j)||!q?.enabled||q.item!==item)return false;
 const c=g.bonds.people[i];
 if(q.price)L.cash(g,'neighborGift',q.price);
 else if(q.item){g.fishBook.box.splice(g.fishBook.box.indexOf(item),1);L.open(g).deepGift++}
 else{g.revival.stock[q.crop]--;g.revival.given[q.crop]++}
 c.gifts++;c.gave=g.day;return true
}
function medals(g){
 const n=count(g);
 return data.medals.slice(4).map((m,i)=>({...m,open:i===0?n>=6:i===1?n>=12:done(g)>=3,prog:i===2?done(g):n,need:[6,12,3][i]}))
}
const post=g=>Object.entries(g.jobs.events).filter(([id,r])=>id[0]==='B'&&['done','read'].includes(r.stage)).length;
function goal(g,k){
 if(!active(k))return null;
 const v=g.bonds[k],j=jobs[k],p=g.bonds.people[j.id],lv=level(g,j.id);
 const go=(type,label,detail='')=>({type,label,detail,key:k,step:v.step});
 const at=(label,detail='')=>go('play',label,detail);
 if(v.done)return go('done','已完成',j.reward);
 if(!v.step){
  if(!met(g,j.id))return go(k==='cat'?'home':'story','查看条件',hints[j.id]);
  if(k==='king'&&g.clean<10&&lv<2)return go('visit','赠礼或问候','净海 '+g.clean+' / 10 件，或好感 2 级');
  if(k==='turtle'&&post(g)<2&&lv<2)return go('visit','赠礼或问候','邮路 '+post(g)+' / 2 件，或好感 2 级');
  if(k==='keeper'){
   const chats=p.visits+g.regulars[4].visits;
   if(chats<3&&lv<2)return go('visit','赠礼或问候','交谈与用餐 '+chats+' / 3 次，或好感 2 级');
   if(g.period!=='night'||N.weather(g)!=='海雾'){
    for(let i=0;i<32;i++)if(N.weather({...g,day:g.day+i,period:'night'})==='海雾')return go('time','看潮等雾','预计第 '+(g.day+i)+' 天夜晚有雾');
    return go('story','看旅程','等长桌宴散席后再看雾夜')
   }
  }
  if(k==='cat'){
   if(g.room.petCount<3)return go('home','回二楼','已经摸阿葱 '+g.room.petCount+' / 3 天');
   if(g.period!=='night')return go('time','等到夜晚','入夜后查看窗边')
  }
  if(k==='case'&&!g.heart)return go('story','看旅程','先让锈潮号停下来');
  if(k==='case'&&g.day<=g.bonds.defeat)return go('time','等到次日','锈潮号落败的第二天到夜市街口');
  return at(['去浅海礁石','看旧邮筒','听老罗讲','去窗口看','到夜市街口'][keys.indexOf(k)],scripts[k].acts[0].place)
 }
 if(v.step===1){
  if(!v.found){
   if(k==='cat')return go('trail','跟着脚印','从窗台一路找到栈桥下');
   if(k==='case')return go('contract','核对合同','找出清运合同里的关键条款');
   if(!B.open(g,j.depth))return go('gear','看装备','需要开放'+B.layers[j.depth].name);
   return go('search','下潜打捞',B.layers[j.depth].name+' · '+j.item)
  }
  if(k==='keeper'&&!v.fixed)return go('repair','修旧怀表','工作台 · 擦亮表盖，按回齿轮');
  if(k==='king'&&g.period!=='night')return go('time','等到夜晚','红珊瑚扣带到摊前，入夜等海王');
  return at(['归还珊瑚扣','核对日志','交还怀表','悄悄跟上','出示证据'][keys.indexOf(k)],j.item+'已找回')
 }
 return at(j.end,scripts[k].acts[2].name)
}
// 改编稿中的 unlock 含给编剧的说明。给玩家看当前条件，开场后只回顾上一幕。
function briefing(g,k){
 if(!active(k))return '';
 const v=g.bonds[k],j=jobs[k];
 if(g.memory?.branch===k)return '潮汐记忆 · 三幕已完成，可重看';
 if(v.done)return '第 '+v.day+' 天办妥'+(j.note===scripts[k].title?' · 三幕都可以回看':' · '+j.note);
 if(v.step)return '上一幕 · '+scripts[k].acts[v.step-1].name;
 if(!met(g,j.id))return hints[j.id];
 if(k==='king')return '净海满 10 件或好感到 2 级，去浅海礁石找海王。';
 if(k==='turtle')return '完成 2 件邮路委托或好感到 2 级，再看旧邮筒。';
 if(k==='keeper')return '交谈与用餐共 3 次或好感到 2 级，等一个雾夜。';
 if(k==='cat')return '摸过阿葱 3 天后，入夜再去二楼窗边看看。';
 return (g.heart&&g.bonds.defeat?'第 '+(g.bonds.defeat+1)+' 天起':'锈潮号停摆的次日')+'，去夜市街口核对清运费。'
}
function advance(g,key,step){
 const q=goal(g,key);
 if(!q||q.type!=='play'||q.step!==step)return false;
 if(key==='case'&&step===2&&Math.max(g.revenue,g.coins)>999999819)return false;
 const b=g.bonds[key];b.day=g.day;b.step++;b.done=b.step===3;
 if(key==='case'&&b.done)L.cash(g,'gratitude',180);
 return true
}
function found(g,k,type){
 if(!active(k)||!['trail','contract','search'].includes(type)||goal(g,k).type!==type)return false;
 g.bonds[k].found=g.day;return true
}
function fix(g){
 if(goal(g,'keeper').type!=='repair')return false;
 g.bonds.keeper.fixed=true;return true
}
function available(g){
 return keys.filter(k=>!g.bonds[k].done&&!['story','home','time','gear','visit'].includes(goal(g,k).type))
}
function tipChance(g){
 return (count(g)===12?.15:0)+(g.bonds?.cat.done?.1:0)
}
function bonus(g){
 const p=tipChance(g);if(!p)return 0;
 const n=g.served+g.day*11+g.visits*3;
 return ((Math.imul(n,37)+17)>>>0)%100<p*100?6:0
}
function read(v,g){
 const bad=()=>{throw TypeError('人物图鉴、问候或支线进度不完整')};
 const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999;
 const date=n=>valid(n)&&n<=g.day;
 if(!v||Array.isArray(v)||!date(v.defeat)||!g.heart&&v.defeat||!Array.isArray(v.people)||v.people.length!==12)bad();
 const b=fresh(v.defeat);
 for(const [i,p] of v.people.entries()){
  if(!p||!date(p.visits)||!date(p.seen)||!date(p.gifts)||!date(p.gave)||!valid(p.extras)||p.visits>p.seen||
   p.gifts>p.gave||!!p.visits!==!!p.seen||!!p.gifts!==!!p.gave||(!offers[i]||!met(g,i))&&(p.visits||p.gifts))bad();
  b.people[i]={visits:p.visits,gifts:p.gifts,seen:p.seen,gave:p.gave,extras:p.extras}
 }
 for(const k of keys){
  const q=v[k],j=jobs[k];
  if(g.memory?.branch===k){
   if(!q||q.step!==3||q.done!==true||q.day!==0||q.fixed!==false||q.found!==0)bad();
   Object.assign(b[k],{step:3,done:true});continue
  }
  if(!q||!valid(q.step)||q.step>3||!date(q.found)||!date(q.day)||!!q.step!==!!q.day||
    q.step&&!met(g,j.id)||q.done!==(q.step===3)||typeof q.fixed!=='boolean'||q.fixed&&(!q.found||k!=='keeper')||
    q.found&&(!q.step||q.step===1&&q.found<q.day||j.depth!==undefined&&!B.open(g,j.depth))||q.step>=2&&(!q.found||q.found>q.day||k==='keeper'&&!q.fixed)||
    k==='case'&&q.step&&(!g.heart||q.day<=v.defeat)||k==='cat'&&q.step&&g.room.petCount<3)bad();
  b[k]={step:q.step,found:q.found,fixed:q.fixed,done:q.done,day:q.day}
 }
 if(g.memory?.branch!=='king'&&b.king.step&&g.clean<10&&points(b.people[8])<2||g.memory?.branch!=='turtle'&&b.turtle.step&&post(g)<2&&points(b.people[9])<2||
   g.memory?.branch!=='keeper'&&b.keeper.step&&b.people[4].visits+g.regulars[4].visits<3&&points(b.people[4])<2)bad();
 if(g.revival.made[5]&&!b.keeper.done||g.revival.level>=4&&keys.filter(k=>b[k].step).length<2)bad();
 const hist=g.ledger||[],given=g.revival.given;
 const fishGifts=[2,8,10].reduce((s,i)=>s+b.people[i].gifts,0);
 const cost=b.people.reduce((s,r,i)=>s+(offers[i]?.[1]||0)*r.gifts,0);
 if(given[0]>b.people[0].gifts||given[1]>b.people[3].gifts||given[2]||
  hist.reduce((s,r)=>s+r.deepGift,0)>fishGifts||hist.reduce((s,r)=>s+r.money.neighborGift,0)>cost||
  hist.some(r=>r.money.gratitude&&(r.money.gratitude!==180||r.day!==b.case.day)))bad();
 if(hist.reduce((s,r)=>s+r.deepGift+r.deepSold,0)+g.revival.made.reduce((a,b)=>a+b,0)>g.fishBook.casts-g.fishBook.box.length||
  hist.reduce((s,r)=>s+r.money.gratitude,0)>(b.case.done?180:0))bad();
 return b
}
const api={known,tokens,keys,jobs,people,scripts,portraits,fresh,done,met,count,level,relation,preview,visits,greet,greeting,answer,presents,gifts,give,medals,post,goal,briefing,advance,found,fix,available,tipChance,bonus,read};
if(node)module.exports=api;else root.TideBonds=api
})(globalThis);
