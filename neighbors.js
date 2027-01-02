/* 不阻塞主线的街坊剧场。正式经历和通关回看分开，条件及收益由存档状态决定。 */
((root)=>{
'use strict';
const nightEvents=typeof module!=='undefined'?require('./nightEvents'):root.TideNight;
const ledger=typeof module!=='undefined'?require('./ledger.js'):root.TideLedger;
const {plays,chatter}=typeof module!=='undefined'?require('./shorts.js'):root.TideShorts;
const ids=Object.keys(plays);
const notes={
 '1A':['chef','老摊主','第一回交鱼当晚','压扁的葱','bowl'],
 '1B':['house','搪瓷盆','第一晚，修好屋顶前','漏雨的节拍','moon'],
 '1C':['dive','老食客','第 2 天，第二趟出海前','第一条鱼','fish0'],
 '2A':['house','老陈','只修好一层时的白天','良心账单','sun'],
 '2B':['ship','阿涛','第一次交鱼当晚','转正考核','bag'],
 '2C':['ship','钱万顺','捐灯当晚到次日白天','慈善生意','lamp'],
 '3A':['ship','阿海','传话后的次日清晨，送饭前','谁买的姜','dish4'],
 '3B':['shop','老罗','喝过怪味汤的次日晚市','值班备忘','dish5'],
 '3C':['shop','邻桌食客','开张后，船工离港前的晚市','海味相亲','dish0'],
 '4A':['sea','海王','摘下提手后 · 旧街 10 米','潮流单品','king',169,278],
 '4B':['sea','海龟邮差','收到信后 · 旧街 15 米','慢递哲学','turtle',458,376],
 '4C':['sea','刺豚','解救刺豚后再次下潜 · 旧街 35 米','情绪管理','weapon2',524,795],
 '5A':['table','煎鱼桌','长桌宴上，老摊主入座前','最后一筷','dish0'],
 '5B':['table','阿葱','长桌宴上，老摊主入座前','阿葱巡桌','fish0'],
 '5C':['invite','老摊主','蓝边碗揭晓后，散席之前','退休宣言','bowl']
};
const water=ids.filter(id=>notes[id][0]==='sea');
function fresh(){return {choices:{},first:0,soup:0,relay:0,herb:0,hire:0}}
function read(value,g){
 const fail=()=>{throw new TypeError('街坊手记缺少日期或选择')};
 if(!value||typeof value!=='object'||Array.isArray(value)||!value.choices||typeof value.choices!=='object'||Array.isArray(value.choices))fail();
 const n=fresh();
 for(const k of ['first','soup','relay']){
  const day=value[k];if(!Number.isSafeInteger(day)||day<0||day>g.day)fail();
  n[k]=day
 }
 const hire=value.hire??0;
 if(!Number.isSafeInteger(hire)||hire<0||hire>g.day+1||hire&&!g.crew)fail();
 n.hire=hire;
 if(n.first&&!g.sold||n.soup&&!g.soup||n.relay&&(!g.family||g.family==='skip'))fail();
 for(const [id,e] of Object.entries(value.choices)){
  if(!ids.includes(id)||!e||![0,1].includes(e.pick)||!Number.isSafeInteger(e.day)||e.day<1||e.day>g.day)fail();
  if(id==='1A'&&(!n.first||n.first!==e.day)||id==='1B'&&e.day!==1||id==='1C'&&e.day!==2||
     id==='2A'&&!g.firstBuild||id==='2B'&&!g.crew||id==='2C'&&!g.lampsAt||
     id==='3A'&&(!n.relay||e.day!==n.relay+1)||id==='3B'&&(!n.soup||e.day!==n.soup+1)||id==='3C'&&!g.served||
     id==='4A'&&!g.king||id==='4B'&&!g.letter||id==='4C'&&!g.elite||id.startsWith('5')&&(!g.trial||!g.heart))fail();
  n.choices[id]={pick:e.pick,day:e.day}
 }
 if(![0,1,2].includes(value.herb)||value.herb&&(n.choices['1A']?.pick!==0||n.first+1>g.day||g.sold<2))fail();
 n.herb=value.herb;return n
}
const picked=(g,k)=>g.neighbors?.choices[k]?.pick;
function offer(g,k,stage='port'){
 return !g.neighbors?.choices?.[k]&&occurs(g,k,stage)
}
// 场次条件与是否已答分开，以便读回同一晚的回应，不能据此再次领取奖励。
function occurs(g,k,stage='port'){
 const n=g.neighbors,{day,period}=g,light=period==='day';
 if(!n||!ids.includes(k)||g.route)return false;
 const spot=notes[k][0];
 if(spot==='table'||spot==='invite')return stage===spot&&g.trial&&!g.feast;
 if(g.heart)return false;
 // 带着本趟收获返港后先接上原话。已入账一次下潜，老食客仍说的是第二天出海前的那条鱼。
 if(stage==='landed'){
  if(g.period!=='dusk'||!g.visits||g.coast?.D?.tide!==g.day||!g.coast.D.trips)return false;
  if(k==='1C')return day===2&&g.visits===2&&n.first===1&&!g.served;
  return spot==='sea'&&occurs(g,k,'sea')
 }
 if(spot==='sea')return stage==='sea'&&!!g.gift&&!!g[{'4A':'king','4B':'letter','4C':'elite'}[k]];
 if(stage!=='port'&&!(stage==='pier'&&k==='1C'))return false;
 switch(k){
  case '1A':return !light&&n.first===day&&g.said.includes('1.2');
  case '1B':return day===1&&!light&&!g.home;
  case '1C':return day===2&&light&&g.visits===1&&n.first===1&&!g.served;
  case '2A':return light&&!!g.firstBuild&&(!g.home||!g.shop)&&!g.gift;
  case '2B':return !light&&g.crew&&g.crewCount>=3&&(n.hire?day===n.hire:g.crewCount===3&&g.crewLast===day);
  case '2C':return g.lampsAt>0&&g.said.includes('2.3')&&(day===g.lampsAt&&!light||day===g.lampsAt+1&&light);
  case '3A':return light&&!!n.relay&&n.relay+1===day&&!!g.family&&g.family!=='skip'&&!g.gift;
  case '3B':return !light&&!!n.soup&&n.soup+1===day&&g.soupVisit&&!g.traced;
  case '3C':return !light&&g.served>0&&!g.gift;
  default:return false
 }
}
function available(g,stage='port',where=''){
 return ids.filter(k=>(!where||where===notes[k][0])&&offer(g,k,stage))
}
// 只提示这一步会错过的现场片段。普通预约、可重复差事和明天还能聊的人不打断玩家。
function farewell(g,step){
 const here=available(g);
 if(step==='home'||step==='shop')return here.filter(k=>
  k==='1B'&&step==='home'||k==='2A'&&(step==='shop'?g.home:g.shop));
 if(step!=='rest'&&step!=='dive')return [];
 const leaveToday=step==='dive'&&g.period==='day';
 return here.filter(k=>{
  if(k==='1C')return step==='rest'; // 下水时浅层木梯旁还能按 K
  if(k==='2C')return step==='dive'||g.day!==g.lampsAt;
  if(k==='3A')return true;
  return !leaveToday&&['1A','1B','2B','3B'].includes(k)
 })
}
function award(g,k,pick,stage='port'){
 if(stage==='landed'&&(g.passage?.step!=='waterShort'||g.passage.side?.id!==k||g.passage.side.part!=='choose'))return false;
 if(![0,1].includes(pick)||!offer(g,k,stage))return false;
 const n=g.neighbors;n.choices[k]={pick,day:g.day};
 if(k==='3C'&&!pick){ledger.cash(g,'pack',12)}
 return message(k,pick)
}
function message(k,pick){
 return ({
 '1A':['次日交鱼时，老摊主会送一把葱花。','明早栈桥左边的银鳞鱼更密。'],
 '2C':['手记新增 · 钱万顺支吾不提处理厂地址。','手记新增 · 钱万顺手上的锈红网扣。'],
 '3B':['手记新增 · 老罗见过半夜熄灯的铁船。','灯塔的伙计惦记着这锅汤。'],
 '3C':['邻桌打包，额外收到 12 枚。','姑娘多吃了一碟小葱。'],
 '4A':['海王指路 · 之后下潜，偶尔能在沉船右下遇到晚霞鲷。','海王把这笔账记给了排污贼。'],
 '4B':['老龟记住你的饭约了。','老龟提起了旧邮路。'],
 '4C':['刺豚吐了一串心形气泡。','刺豚跟你约定，外海见。']
 })[k]?.[pick]||'记下了这段街坊故事。'
}
function receive(g){
 const n=g.neighbors;
 if(n&&picked(g,'1A')===0&&n.first+1===g.day&&!n.herb){
  n.herb=1;return true
 }
 return false
}
function shoals(g){
 const n=g.neighbors;
 if(!n)return [];
 const extra=[];
 if(picked(g,'1A')===1&&n.first+1===g.day)extra.push([0,91,121],[0,140,172]);
 const hint=n.choices['4A'];
 if(hint?.pick===0&&g.day>hint.day&&(g.day-hint.day)%2===1)extra.push([1,437,595]);
 return extra
}
function hints(g){
 const out=[];
 if(picked(g,'2C')===0)out.push('钱万顺支吾不提处理厂地址。');
 if(picked(g,'2C')===1)out.push('钱万顺称锈红网扣随手就能买到。');
 if(picked(g,'3B')===0)out.push('老罗在灯塔上看见破铁船半夜熄灯偷航。');
 return out
}
function format(g,k,text,fish){
 if(k==='1C')return text.replaceAll('银鳞鱼',fish[g.firstFish]).replace('赶紧多攒点钱把你家一楼灶台修起来！',g.shop?'灶台都有了，赶紧把火生起来！':'赶紧多攒点钱把你家一楼灶台修起来！');
 if(k==='5A'&&!g.home)return text.replace('修屋顶修灶台','修灶台');
 if(k==='5B'&&g.soup!=='spicy'){
  // 阿葱闻的是桌上辣椒，只有做过香辣怪味汤才接老罗的汤评。
  return text.replace('守灯人老罗那碗红油滚滚的怪味汤',g.soup?'守灯人老罗那碟自带的辣椒':'桌边那碟红油辣椒')
   .replace('我那汤可是能救命的醒神神器，','')
 }
 return text
}
// 语句编号沿用 NPC 闲聊台词库原表。只根据正在进行的旅程选句，不提前透露暗线或另一条归宿。
const neighbors=[
 ['老摊主','chef'],['老陈','house'],['阿海','guest'],['老周','guest'],['老罗','shop'],['阿涛','ship'],
 ['老食客','guest'],['钱万顺','ship'],['海王','sea'],['海龟邮差','sea'],['阿葱','house']
];
function weather(g){
 if(g.heart&&!g.route)return '';
 if(nightEvents.rain(g)||g.day%5===1&&g.period!=='day'||g.day%7===0)return '小雨';
 if(g.day%4===0||g.lit&&g.day%4===3&&g.period!=='day')return '海雾';
 return ''
}
function sayings(g,i){
 const day=g.period==='day',night=g.period==='night',clear=g.heart,returned=!!g.route,closing=g.traced&&!clear;
 const paid=g.said.includes('2.3'),rain=weather(g)==='小雨',mist=weather(g)==='海雾';
 const a=[],add=(n,ok=true)=>{if(ok&&!a.includes(n))a.push(n)};
 switch(i){
  case 0:
   if(returned)add({A:9,B:10,C:11}[g.route]);
   else if(clear)add(8);
   else if(closing)add(7);
   else if(g.lit)add(6);
   else if(g.served){add(4,paid&&!g.gift);add(5)}
   else add(day?0:night?2:1);
   add(3,rain&&!g.home);add(12,g.said.includes('1.2'));break;
  case 1:
   if(closing)add(6);
   if(clear)add(7,g.route==='C'||!returned);
   add(8,returned&&g.home);
   if(!g.firstBuild)add(0);
   else if(g.home&&g.shop)add(3);
   else add(g.home?2:1);
   add(4,g.shop&&night);add(5,!!g.firstBuild&&(rain||mist));break;
  case 2:
   if(!g.served)break;
   if(clear){add(7,g.route==='B');add(6)}
   else if(closing)add(5);
   else if(g.gift==='sent'&&g.reunion)add(4);
   else if(!g.family)add(0);
   else if(!g.gift&&g.family!=='skip')add({'直说':1,'圆场':2,'挪碗':3}[g.family]);break;
  case 3:
   if(!g.served)break;
   if(clear){add(6,returned);add(5)}
   else{
    if(!g.family)add(0);
    if(g.reunion)add(3);
    if(g.family&&g.family!=='skip'&&!g.gift)add(1);
    add(2,g.ginger);add(4,(rain||mist)&&g.gift&&!g.reunion)
   }
   break;
  case 4:
   if(!g.served)break;
   if(clear){add(6,returned&&!!g.soup);add(5)}
   else{
    add(4,!!g.gift&&!g.traced);add(3,g.lit&&mist&&!day);
    if(!g.soup)add(0);
    else add(g.soup==='spicy'?1:2,g.soupVisit)
   }
   break;
  case 5:
   if(!g.served)break;
   if(!g.crew){add(0);break}
   add(5,returned);add(4,clear);
   add(1,day&&g.crewAway&&g.crewCatch!==3);add(2,!day&&g.crewLast===g.day);add(3,night&&!g.crewAway);break;
  case 6:
   if(clear){add(5,returned);add(4)}
   else{
    add(1,g.firstBuild==='shop'&&g.home);
    add(2,g.firstBuild==='home'&&g.shop);
    add(3,night&&!!g.served);add(0,!g.served)
   }
   break;
  case 7:
   if(clear){add(3);break}
   if(!paid||closing)break;
   add(g.gift?2:g.day===g.lampsAt?0:1);break;
  case 8:
   if(!g.king)break;
   if(clear){add(4,g.route==='C');add(3)}
   else if(closing)add(2);
   else{add(0);add(1,g.clean>0)}
   add(5);break;
  case 9:
   if(!g.letter)break;
   if(clear){add(3,g.route==='B');add(2)}
   else add(0);
   add(1);add(4);break;
  case 10:
   if(!g.room.owned.includes('cat'))break;
   if(!g.room.petCount)add(0);
   else if(g.room.petDay===g.day)add([1,2,5][(g.room.petCount-1)%3]);
   add(3,night&&g.shop);add(4,night);
   if(!a.length)add(0);break
 }
 return a
}
function voice(g,i,j){
 const line=chatter[i]?.lines[j];
 if(!line)return null;
 const name=i===7&&j===3?'街坊':neighbors[i][0];
 return [name,line[1].replace('【街坊传闻】',''),'街坊闲聊'+i,j]
}
const api={neighbors,weather,farewell,sayings,voice,fresh,read,picked,offer,occurs,available,award,receive,shoals,hints,format,message,notes,water,ids,plays,chatter};
if(typeof module!=='undefined')module.exports=api;else root.TideNeighbors=api
})(globalThis);
