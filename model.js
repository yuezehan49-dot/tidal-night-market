/* 可序列化的存档、交易与任务条件，和渲染分离。 */
((host)=>{
'use strict';
const Pastimes=typeof module!=='undefined'?require('./pastimes.js'):host.TidePastimes;
const Chef=typeof module!=='undefined'?require('./sousChef.js'):host.TideChef;
const Run=typeof module!=='undefined'?require('./tideRun.js'):host.TideRun;
const cycle=typeof module!=='undefined'?require('./marketCycle'):host.TideMarketCycle;
const street=typeof module!=='undefined'?require('./street'):host.TideStreet;
const visitors=typeof module!=='undefined'?require('./visitors.js'):host.TideVisitors;
const counter=typeof module!=='undefined'?require('./counter.js'):host.TideCounter;
const shallow=typeof module!=='undefined'?require('./shallow.js'):host.TideShallow;
const escort=typeof module!=='undefined'?require('./escort.js'):host.TideEscort;
const fittings=typeof module!=='undefined'?require('./fittings.js'):host.TideFittings;
const portrait=typeof module!=='undefined'?require('./portrait.js'):host.TidePortrait;
const lens=typeof module!=='undefined'?require('./lens.js'):host.TideLens;
const ledger=typeof module!=='undefined'?require('./ledger.js'):host.TideLedger;
const events=typeof module!=='undefined'?require('./voyages.js'):host.TideVoyages;
const life=typeof module!=='undefined'?require('./living.js'):host.TideLiving;
const prints=typeof module!=='undefined'?require('./prints.js'):host.TidePrints;
const loft=typeof module!=='undefined'?require('./loft.js'):host.TideLoft;
const diveLog=typeof module!=='undefined'?require('./diveLog.js'):host.TideDiveLog;
const coast=typeof module!=='undefined'?require('./coast.js'):host.TideCoast;
const regulars=typeof module!=='undefined'?require('./regulars.js'):host.TideRegulars;
const friends=typeof module!=='undefined'?require('./bonds'):host.TideBonds;
const revival=typeof module!=='undefined'?require('./revival.js'):host.TideRevival;
const strand=typeof module!=='undefined'?require('./strand.js'):host.TideStrand;
const fishBook=typeof module!=='undefined'?require('./fishBook.js'):host.TideFishBook;
const interludes=typeof module!=='undefined'?require('./interludes.js'):host.TideInterludes;
const memory=typeof module!=='undefined'?require('./tideMemory'):host.TideMemory;
const pierBudget=typeof module!=='undefined'?require('./pierBudget.js'):host.TidePierBudget;
const homeward=typeof module!=='undefined'?require('./homeward.js'):host.TideHomeward;
const passage=typeof module!=='undefined'?require('./passage.js'):host.TidePassage;
const drills=typeof module!=='undefined'?require('./drills.js'):host.TideDrills;
const rush=typeof module!=='undefined'?require('./rush.js'):host.TideRush;
const neighbors=typeof module!=='undefined'?require('./neighbors.js'):host.TideNeighbors;
const fish = ['银鳞鱼','晚霞鲷','月光鱿','金灯鱼'];
const price = [12,16,26,38];
const food = ['葱香煎鱼','柚子鲷鱼饭','墨汁面','金汤鱼羹','姜汁鱼饭','怪味汤'];
const mealPrice = [29,38,58,86,39,42];
const weapons = ['','渔网','鱼叉','声波炮','潮汐之心'];
const chapterNames = ['一把旧钥匙','楼上楼下','捎句话','海王的烦恼','锈潮号','一条鱼，两碗面','潮起又潮落'];
const labels = ['第一章','第二章','第三章','第四章','终战','第五章','自由经营'];
const cost = {shop:48,home:36,crew:58,tank:50,bag:42};
const roofTerms={materials:16,meals:10};
const routes={A:'留店',B:'接下海上邮路',C:'开办净海船队'};
const total=arr=>arr.reduce((a,b)=>a+b,0);
const capacity=g=>(g.sold<2?4:8)+(g.bag?5:0)+(g.home?3:0);
const rank=xp=>xp>=30?3:xp>=10?2:1;
const newGame=()=>({
  version:1,street:street.fresh(),visitors:visitors.fresh(),bonds:friends.fresh(),revival:revival.fresh(),interludes:{},fishBook:fishBook.fresh(),escort:escort.fresh(),fittings:fittings.fresh(),photos:[],portraits:[],ledger:null,neighbors:neighbors.fresh(),drills:drills.fresh(),passage:null,coast:coast.fresh(),traces:{},regulars:regulars.fresh(),rush:rush.fresh(),jobs:events.fresh(),prep:{},paper:life.fresh(),room:loft.fresh(),chapterShown:-1,day:1,period:'day',coins:0,stock:[0,0,0,0],caught:[0,0,0,0],xp:0,
  shop:false,home:false,roof:null,firstBuild:'',firstFish:0,openingPlate:null,sold:0,dishes:[0,0,0,0,0,0],served:0,
  bag:false,tank:false,crew:false,crewAway:false,crewCount:0,crewAuto:false,crewLast:0,crewOrder:1,crewCatch:1,
  family:'',ginger:false,gift:'',giftDay:0,reunion:false,soup:'',soupVisit:false,
  chest:false,lamp:false,lit:0,lampsAt:0,king:false,letter:false,buckle:false,elite:false,rescued:false,clean:0,waste:[],
  traced:false,bossStage:0,heart:false,trial:false,feast:false,route:'',endings:[],said:[],pending:[],pendingLine:0,stars:0,visits:0,
  revenue:0,best:[0,0,0,0,0,0],journal:[],x:269
});
function chapter(g){
  if(g.endings.length)return 6;
  if(g.heart&&g.trial)return 5;
  if(g.traced)return 4;
  if(g.family && g.gift)return 3;
  if(g.served)return 2;
  return g.sold>=2?1:0;
}
// 老摊主每次收一尾也能教菜。鱼货够了只提示能交，真正卖出才算进度。
function apprenticeship(g,haul=0){
 if(g.sold>=2)return null;
 const home=total(g.stock),fish=home+haul,done=g.sold;
 const missing=Math.max(0,2-done-fish),ready=!missing;
 const title=!done?(fish?'把第一条鱼卖给老摊主':'到栈桥下海，捕第一条鱼'):
  fish?'再交一尾，学葱香煎鱼':'再捕一尾，回港交鱼学菜';
 const note=done?(ready?'再卖一尾就能学菜，练手的鱼由老摊主出。':'再捕一尾，交给老摊主学葱香煎鱼。'):
  ready?'鱼已够两次。先交一尾，听完老摊主的话再交一尾。':
  fish?'这一尾可以先卖。再送一尾，就能学煎鱼。':'先捕一尾就能卖钱。两尾可以一趟捕齐。';
 return {home,fish,done,ready,missing,title,note}
}
function objective(g){
  const count=total(g.stock);
  const offer=apprenticeship(g);
  if(offer)return [count?'chef':'dive',offer.title,!g.sold&&!count?'游到鱼身发亮，按空格收网。按 R 带着鱼回港。':offer.note];
  if(!g.shop){
    if(g.coins>=cost.shop)return ['house',g.home?'修好一楼，点亮招牌':'第一笔积蓄，去修老屋',
      (g.home?'二楼已修好，去一楼修灶。':'可以先开摊或先安家。')+(count?'留一尾鱼给第一桌。':'开张还要捕一尾鱼。')];
    if(!g.home&&g.coins>=cost.home)return ['house','先安家，或再存 '+(cost.shop-g.coins)+' 枚修灶','修好二楼可以多带三尾鱼。想先开摊，'+(count?'可从老屋去隔壁卖鱼。':'可从老屋直接下海补货。')];
    if(!g.home){
      const target='安家差 '+(cost.home-g.coins)+'　开摊差 '+(cost.shop-g.coins);
      return [count?'chef':'dive',(count?'卖鱼':'捕鱼')+' · '+target,'二楼安家 '+cost.home+' 枚，一楼开摊 '+cost.shop+' 枚。可以先修任一层，去隔壁试算卖几尾。']
    }
    if(count)return ['chef','卖鱼攒修缮费 · '+g.coins+' / '+cost.shop,'可以单卖，也可以选择把所有渔获卖出。'];
    return ['dive','捕鱼攒钱 · 修灶还差 '+(cost.shop-g.coins)+' 枚','一楼开摊要 '+cost.shop+' 枚。下海捕鱼，回港卖给老摊主。'];
  }
  if(!g.served)return count?['shop','开张，做第一道菜','备菜三刀，指针在绿区时起锅，按客人口味调味。']:['dive','给晚市留一条鱼','任何鱼都能做第一道菜，记得留一条。'];
  if(!g.family)return ['guest','听听船工的悄悄话','去长凳边招待父子。也可以让他们自己聊。'];
  if(!g.gift)return ['guest','送一份姜汁鱼饭，或目送船离港','任意鱼都能做姜汁鱼饭。错过也不会耽误出航。'];
  if(g.endings.length)return ['shop',routes[g.route]+' · 红棚摊照常开张','按 N 查看今日差事，M 打开海图。随时可以出海、开摊或重温散席。'];
  if(g.heart){
    if(!g.trial)return ['dive','试用潮汐之心，清理海面','下水按住空格蓄力，卷起碎网，带鱼返港。'];
    return ['guest',g.feast?'散席之后，选择你的归宿':'一起摆好码头长桌宴','去长凳边参加长桌宴，三种归宿都可以主动选择。'];
  }
  if(g.traced)return ['ship','登船，迎战锈潮号','穿过排污水流，破坏机械臂、拖网和排污核心。'];
  if(!g.king)return ['dive','在浅海寻找海王 · 约 10 米','游向左侧的海王，靠近后交谈。'];
  if(!g.lamp)return ['dive','捞起旧鱼灯 · 约 36 米','一路向下，靠近水底发光的鱼灯后按空格。'];
  if(!g.lit)return ['shop','把旧鱼灯挂在摊前','到红棚摊前挂灯，灯会指引海龟邮差。'];
  if(g.day<=g.lit)return ['house','在老屋休息，等邮差来信',g.home?'回二楼睡到明早，去水下 15 米找海龟邮差。':'屋顶没有修好也能在老屋过夜。'];
  if(!g.letter)return ['dive','找海龟邮差取信 · 约 15 米','跟随鱼灯下的银鱼，找水下右侧的海龟。'];
  if(!g.buckle&&g.gift==='sent')return ['house','休息到明早，等船工还饭盒','阿海还在外海。回老屋过夜，等他带饭盒和网扣回来。'];
  if(!g.buckle)return ['dive','去旧街捡回锈红网扣 · 约 26 米','在旧街左侧找到网扣。没有送饭也能取证。'];
  if(g.xp<30)return ['dive','捕到 30 点经验，解锁声波炮','在中层救刺豚也能增加经验。当前 '+g.xp+' / 30。'];
  if(!g.rescued)return ['dive','解救灯笼鮟鱇 · 约 44 米','按 Q 切到声波炮，靠近巨鱼，避开冲撞并连续击碎锁扣。'];
  return ['ship','核对管线图，找出污染源','上船去外海，找到偷排污物的幕后老板。'];
}
function log(g,s){g.journal.unshift('第 '+g.day+' 天 · '+s);g.journal=g.journal.slice(0,35)}
function sell(g,id,all=false){
  if(!Number.isInteger(id)||id<0||id>3||!g.stock[id])return 0;
  const units=all&&g.sold>0?g.stock[id]:1, money=price[id]*units;
  if(!counter.canPay(g,{units,income:money}))return 0;
  if(!g.sold){g.firstFish=id;g.neighbors.first=g.day}
  ledger.move(g,'sold',id,units);ledger.cash(g,'sale',money);g.sold+=units;return money;
}
// 分鱼时留下一尾最便宜的鱼备菜，其余按面摊牌价出售。预览不改库存。
function splitSale(g,commit=false){
 if(!g.sold||total(g.stock)<2)return null;
 const id=g.stock.findIndex(n=>n>0);
 const amount=g.stock.reduce((sum,n,i)=>sum+n*price[i],0)-price[id];
 if(commit){
  if(!counter.canPay(g,{units:total(g.stock)-1,income:amount}))return null;
  g.stock[id]--;
  for(let i=0;i<4;i++)sell(g,i,true);
  g.stock[id]++
 }
 return {id,amount}
}
function canBarter(g){
 return g.firstBuild==='shop'&&g.shop&&!g.home&&!g.roof&&g.served>0
}
function build(g,key,barter=false){
  if(barter&&(key!=='home'||!canBarter(g)))return false;
  const due=barter?roofTerms.materials:cost[key];
  if(!Object.hasOwn(cost,key)||g[key]||g.coins<due||g.sold<2||key==='crew'&&!g.served)return false;
  ledger.cash(g,key,due);g[key]=true;
  if(barter)g.roof={started:g.day,last:0,stamps:[]};
  if(!g.firstBuild&&(key==='home'||key==='shop'))g.firstBuild=key;
  if(key==='crew'){g.crewAway=true;g.neighbors.hire=g.day+Number(g.period!=='day')}
  if(key==='home'||key==='shop')loft.finishHome(g);
  return true;
}
const crewManifest=shallow.manifest;
const chooseCrew=(g,rule)=>shallow.choose(g,counter.demand(g),rule);
function dispatchCrew(g){
 if(!g.crew||g.crewAway||g.crewLast===g.day)return false;
 g.crewCatch=chooseCrew(g).n;g.crewAway=true;return true
}
function crewSchedule(g,auto){
 if(!g.crew||typeof auto!=='boolean'||g.crewAuto===auto)return false;
 g.crewAuto=auto;
 if(auto)dispatchCrew(g);
 return true
}
function collectCrew(g){
 const cargo=crewManifest(g);if(!cargo)return false;
 g.crewAway=false;g.crewLast=g.day;g.crewCount+=total(cargo);
 cargo.forEach((n,i)=>{if(n)ledger.move(g,'crew',i,n)});
 log(g,'阿涛卸货 · '+shallow.label(cargo));
 return true
}
function evening(g,period='dusk'){
 const delivery=g.period==='day'&&collectCrew(g);
 if(g.period!=='night')g.period=period;
 return delivery
}
// 任意鱼食谱优先取未被预约或委托占用的鱼，与正式下锅用料一致。
function fishFor(g,id,source=''){return counter.ingredient(g,id,-1,source)?.used??-1}
function recipes(g){return [g.sold>=2,g.served>0,g.chest,g.king,g.ginger||Boolean(g.family)&&g.family!=='skip',g.served>0]}
// 食谱试做和正式上菜共用售价。预看不会消耗葱花、鱼或待办。
function menuPrice(g,id,offset=0,slot=0){return cycle.adjust(g,id,revival.priceParts(g,mealPrice[id],id),offset,slot).total}
function dishQuote(g,id,quality,matched,gift=false,omitHerbs=false){
 if(!Number.isInteger(id)||id<0||id>=mealPrice.length||![1,2,3].includes(quality))return null;
 const garnish=!gift&&!omitHerbs;
 const fromNeighbor=garnish&&g.neighbors.herb===1;
 const herbs=fromNeighbor||garnish&&g.room.herbs>0?5:0;
 const pricing=gift?null:cycle.adjust(g,id,revival.priceParts(g,mealPrice[id],id),0,0,quality,matched);
 const base=pricing?.total||0,heat=gift||pricing.flat?0:(quality-1)*6,flavor=!gift&&matched?8:0;
 const street=!gift&&matched&&g.bonds?friends.bonus(g):0;
 return {fromNeighbor,herbs,base,heat,flavor,...(pricing?{pricing}:{}),...(street?{street}:{}),earned:base+heat+flavor+herbs+street}
}
function serve(g,id,used,quality,taste,fav,gift=false,omitHerbs=false,burnt=false){
  if(!Number.isInteger(id)||!Number.isInteger(used)||used<0||used>3||gift&&(id!==4||g.gift)||!g.shop||!recipes(g)[id]||!g.stock[used]||![1,2,3].includes(quality)||!['spicy','light'].includes(taste))return null;
  if(id>=1&&id<=3&&id!==used)return null;
  const matched=!burnt&&taste===fav;
  const quote=dishQuote(g,id,quality,matched,gift,omitHerbs);
  const {fromNeighbor,herbs,earned,street=0}=quote;
  // 单价和加赏按这盘菜上桌时封存。同一晚后面的菜，葱花和加赏可能已经变了。
  const before=total(g.stock);
  if(fromNeighbor)g.neighbors.herb=2;else if(herbs)g.room.herbs--;
  ledger.serve(g,id,used,earned-street,gift);if(street)ledger.cash(g,'streetTip',street);
  g.dishes[id]++;g.best[id]=Math.max(g.best[id],quality);g.stars+=quality;
  if(!gift){if(!g.served)g.openingPlate={dish:id,fish:used};g.served++;revival.note(g)}
  const delivered=!gift&&evening(g,'night');
  return {earned,matched,quality,taste,herbs,...(street?{street}:{}),...(!gift?{quote}:{}),stock:{before,used,delivered}};
}
// 为修屋食客下厨。食客自带原料，账页只记承诺与菜品，不与收费委托混结。
function roofOrder(g){
 const r=g.roof;
 if(!r||!g.home||!g.shop)return null;
 const n=r.stamps.length,complete=n>=roofTerms.meals;
 return {n,complete,ready:!complete&&r.last<g.day,fav:[2,3,5,8].includes(n)?'spicy':'light'}
}
function serveRoof(g,quality,taste){
 const o=roofOrder(g);
 if(!o?.ready||![1,2,3].includes(quality)||!['light','spicy'].includes(taste))return null;
 const matched=taste===o.fav;
 g.roof.stamps.push(matched?quality:-quality);g.roof.last=g.day;
 ledger.serve(g,0,null,0);g.dishes[0]++;g.served++;g.best[0]=Math.max(g.best[0],quality);g.stars+=quality;
 const before=total(g.stock),delivered=evening(g,'night');
 return {...roofOrder(g),matched,quality,stock:{before,used:null,delivered}}
}
// 一次晚市可能跨过黄昏。按已经结算的菜品核算，提前收摊不扣未上桌的原料。
function stockBill(meals){
 if(!meals?.length)return null;
 const before=meals[0].stock.before,used=fish.map(()=>0);
 let received=0;
 for(const {stock} of meals){
  if(stock.delivered)received+=3;
  if(stock.used!==null)used[stock.used]++
 }
 return {before,used,received,after:before-total(used)+received}
}
function readRoof(value,g){
 if(value===null)return null;
 const fail=()=>{throw TypeError('折饭券数据不完整')};
 if(!value||typeof value!=='object'||!g.shop||!g.home||g.firstBuild!=='shop'||g.served<1)fail();
 const {started,last,stamps}=value;
 if(!Number.isSafeInteger(started)||started<1||started>g.day||!Number.isSafeInteger(last)||last<0||last>g.day)fail();
 if(!Array.isArray(stamps)||stamps.length>roofTerms.meals||stamps.length>g.dishes[0]||stamps.length>=g.served||stamps.some(n=>!Number.isInteger(n)||Math.abs(n)<1||Math.abs(n)>3))fail();
 if(stamps.length?last<started+stamps.length-1:last!==0)fail();
 return {started,last,stamps:stamps.slice()}
}
function sleep(g){
  let result=[];
  if(collectCrew(g))result.push('阿涛带回了'+shallow.label(shallow.cargo(g))+'。');
  ++g.day;cycle.roll(g);delete g.rush.incidents;g.period='day';if(g.visitors)g.visitors.today=[];ledger.roll(g);
  const candy=street.morning(g);if(candy)result.push(candy);
  if(g.crewAuto)dispatchCrew(g);
  if(g.gift==='sent'&&!g.reunion){g.reunion=true;g.buckle=true;result.push('船工还了饭盒，夹层里有一枚锈红网扣。')}
  if(g.soup&&!g.soupVisit){g.soupVisit=true;result.push(g.soup==='spicy'?'守灯人带了整班同事，想再尝那碗汤。':'守灯人这次自己带了辣椒。')}
  if(g.lit&&g.day===g.lit+1)result.push('灯下聚满了银鱼。海龟邮差在 15 米深处等你。');
  return result;
}
function settle(g,s){
  if(g.fishBook)g.fishBook.regular=fishBook.measure(g,s.bag);
  g.xp=s.xp;g.visits++;g.clean+=s.trash;if(!s.zone||s.zone==='D')g.waste=s.waste||g.waste;
  s.bag.forEach((n,i)=>{ledger.move(g,'sea',i,n);g.caught[i]+=n});
  if(s.chest)g.chest=true;if(s.found)g.lamp=true;if(s.elite)g.elite=true;if(s.boss)g.rescued=true;
  if(g.heart&&s.pulses>0)g.trial=true;
  Run.commit(g,s.run,ledger);
  return coast.commit(g,s);
}
// 只认本关的首个胜利。上岸、读战后对白、查看奖励均不再结算。
function clearBattle(g,stage,brief=false){
 if(!g.traced||!g.rescued||g.heart||g.bossStage!==stage||![0,1,2].includes(stage))return false;
 const remember=k=>{if(!g.said.includes(k))g.said.push(k)};
 remember('终'+(stage+1));if(!stage&&g.elite)remember('刺豚支援');
 if(stage<2)g.bossStage=stage+1;
 else{g.heart=true;g.bonds.defeat=g.day}
 g.pending=[];g.pendingLine=0;delete g.pendingBrief;
 g.passage=stage===0&&brief?passage.at('battleBefore',{n:2,brief}):passage.at('battleAfter',{n:stage+1,brief});
 return true
}
function finish(g,route){
  if(!g.feast||!g.trial||!g.heart||!g.traced||!g.rescued||!Object.hasOwn(routes,route))return false;
  g.route=route;if(!g.endings.includes(route))g.endings.push(route);street.schedule(g);return true;
}
function feastDetails(g){
 const family={'直说':'52straight','圆场':'52cover','挪碗':'52bowl'};
 return [family[g.family]||'52pass',...(g.reunion&&g.gift==='sent'?['52sent']:[]),
    g.soup==='spicy'?'52hot':g.soup==='light'?'52light':'52none',g.crew?'52hired':'52friends']
}
// 读取本地存档和文件导入共用一套校验。旧存档可省略后来加入的显示状态。
function readProgress(data){
 const invalid=()=>{throw new TypeError('存档数据不完整或版本不支持')};
 if(!data||data.version!==1||!Array.isArray(data.stock))invalid();
 const g=newGame(),number=x=>Number.isSafeInteger(x)&&x>=0&&x<=999999999;
 if(Object.hasOwn(data,'memory'))g.memory=memory.read(data.memory,api);
 const cleanText=x=>typeof x==='string'&&x.length<256&&!/[<>&]/.test(x);
 const groups={stock:4,caught:4,dishes:6,best:6};
 for(const k of Object.keys(g)){
  if(!Object.hasOwn(data,k)){
   if(['street','visitors','bonds','revival','fishBook','interludes','escort','fittings','photos','portraits','ledger','neighbors','coast','traces','drills','regulars','passage','rush','jobs','prep','paper','room','roof','crewAuto','crewLast','crewOrder','crewCatch','chapterShown','bossStage','ginger','pending','pendingLine','soupReward','firstFish','openingPlate','lampsAt'].includes(k))continue;
   invalid()
  }
  const v=data[k];
  if(k==='street'||k==='visitors'||k==='bonds'||k==='revival'||k==='fishBook'||k==='interludes'||k==='escort'||k==='fittings'||k==='photos'||k==='portraits'||k==='ledger'||k==='neighbors'||k==='passage'||k==='coast'||k==='traces'||k==='drills')continue;
  if(k==='openingPlate'||k==='prep')continue;
  if(k==='regulars'){g.regulars=regulars.read(v,data);continue}
  if(k==='rush'){g.rush=rush.read(v,data,api);continue}
  if(k==='roof'){g.roof=readRoof(v,data);continue}
  if(k==='room'){g.room=loft.read(v,data.day,data.home);continue}
  if(k==='paper'){g.paper=life.read(v,data.day,data.endings);continue}
  if(k==='jobs'){g.jobs=events.read(v,data.day);continue}
  if(typeof v!==typeof g[k])invalid();
  if(Array.isArray(g[k])){
   if(!Array.isArray(v)||v.length>256)invalid();
   if(groups[k]){
    if(v.length!==groups[k]||!v.every(number)||k==='best'&&v.some(n=>n>3))invalid()
   }else if(k==='waste'){
    if(v.some(n=>!number(n)||n>5))invalid()
   }else if(!v.every(cleanText))invalid();
   g[k]=v.slice();continue
  }
  if(typeof v==='string'&&!cleanText(v))invalid();
  if(typeof v==='number'&&!(k==='x'?Number.isFinite(v)&&v>=25&&v<=610:k==='chapterShown'?Number.isInteger(v)&&v>=-1&&v<=6:number(v)))invalid();
  g[k]=v;
 }
 const values={period:['day','night','dusk'],firstBuild:['','home','shop'],family:['','skip','直说','圆场','挪碗'],gift:['','skipped','sent'],soup:['','light','spicy'],route:['',...Object.keys(routes)]};
 for(const [k,opts] of Object.entries(values))if(!opts.includes(g[k]))invalid();
 if(data.openingPlate!=null){
  const {dish,fish}=data.openingPlate;
  if(!g.served||!number(dish)||dish>=food.length||!number(fish)||fish>=4||
    !g.dishes[dish]||!recipes(g)[dish]||dish>0&&dish<4&&dish!==fish)invalid();
  g.openingPlate={dish,fish}
 }else if(!Object.hasOwn(data,'openingPlate')&&g.served&&g.chest&&g.dishes[2]===g.served&&!g.dishes[0]){
  // 只有一种菜且原料确定时，才可还原早期存档的第一碗面。
  g.openingPlate={dish:2,fish:2}
 }
 if(g.crewLast>g.day||!g.crew&&(g.crewAuto||g.crewLast)||g.crewAway&&g.crewLast===g.day||g.crewLast&&g.crewCount<3)invalid();
 if(g.pendingLine>1024||g.day<1||g.firstFish>3||g.bossStage>2||g.lampsAt>g.day||g.lit>g.day||g.giftDay>g.day||g.crewAway&&!g.crew||g.served&&!g.shop)invalid();
 if(g.endings.some(k=>!Object.hasOwn(routes,k))||g.endings.length>3||new Set(g.endings).size!==g.endings.length)invalid();
 if(g.endings.length&&!g.route||g.route&&(!g.feast||!g.endings.includes(g.route))||g.feast&&!g.trial||g.trial&&!g.heart||g.heart&&!g.traced||g.traced&&!g.rescued)invalid();
 if(data.escort!==undefined)g.escort=escort.read(data.escort,g);
 if(data.fittings!==undefined)g.fittings=fittings.read(data.fittings,g);
 if(data.coast!==undefined)g.coast=coast.read(data.coast,g);
 if(data.drift!==undefined)g.drift=Run.read(data.drift,g);
 if(data.photos!==undefined)g.photos=lens.read(data.photos,g);
 if(data.portraits!==undefined)g.portraits=portrait.read(data.portraits,g);
 // 床头是独立冲印的一张。要等海域与角色进度读完，再用海底相册同一套规则还原。
 if(data.room?.portrait!=null){
  if(g.room.picture||!g.home||!loft.owned(g,'frame'))invalid();
  g.room.portrait=portrait.read([data.room.portrait],g)[0]
 }
 if(data.room?.photo!=null){
  if(g.room.picture||g.room.portrait||!g.home||!loft.owned(g,'frame'))invalid();
  g.room.photo=lens.read([data.room.photo],g)[0]
 }
 if(data.ledger!==undefined)g.ledger=ledger.read(data.ledger,g,price);
 const pastimes=Pastimes.read(data.pastimes,g);if(pastimes)g.pastimes=pastimes;
 if(data.neighbors!==undefined)g.neighbors=neighbors.read(data.neighbors,g);
 if(data.drills!==undefined)g.drills=drills.read(data.drills,g);
 if(data.traces!==undefined)g.traces=diveLog.read(data.traces,g);
 if(data.prep!==undefined)g.prep=counter.readPrep(data.prep,g,api);
 if(!prints.valid(g,api,g.room.picture))invalid();
 if(data.strand!==undefined)g.strand=strand.read(data.strand,g);
 if(data.fishBook!==undefined)g.fishBook=fishBook.read(data.fishBook,g);
 g.street=street.verify(data.street===undefined?street.fresh():data.street,g,data.revival?.start||0);
 g.revival=revival.read(data.revival===undefined?revival.fresh():data.revival,g);
 if(data.galley!==undefined)g.galley=Chef.read(data.galley,g);
 else if(g.ledger?.some(p=>p.money.chef))invalid();
 if(!shallow.validSave(g))invalid();
 const prior=data.bonds===undefined?friends.fresh(g.heart?(g.trial?Math.max(0,g.day-1):g.day):0):data.bonds;
 g.bonds=friends.read(prior,g);street.match(g);
 g.visitors=visitors.read(data.visitors===undefined?visitors.fresh():data.visitors,g,api);
 if(data.interludes!==undefined)g.interludes=interludes.read(data.interludes,g);
 if(Object.hasOwn(data,'tide'))g.tide=cycle.read(data.tide,g,api);
 g.passage=passage.read(data.passage,g,fish,api);
 if(Object.hasOwn(data,'afterDive'))g.afterDive=homeward.read(data.afterDive,g,api);
 if(Object.hasOwn(data,'afterSale')){
  const bill=pierBudget.receipt(g,api,data.afterSale);
  if(!bill)invalid();
  g.afterSale=bill.item
 }
 if(Object.hasOwn(data,'pendingBrief')){
  if(typeof data.pendingBrief!=='boolean')invalid();
  if(g.pending.length)g.pendingBrief=data.pendingBrief
 }
 if(g.passage?.step==='interlude'&&g.interludes[g.passage.n]!==interludes.variant(g,g.passage.n,cost))invalid();
 if(host.document?.documentElement?.dataset?.demo==='true'&&host.TideProgram&&!host.TideProgram.demoAllowed(g))invalid();
 return g
}

const api={clearBattle,apprenticeship,menuPrice,dishQuote,chooseCrew,crewManifest,stockBill,dispatchCrew,crewSchedule,evening,roofTerms,canBarter,roofOrder,serveRoof,capacity,splitSale,readProgress,feastDetails,fish,price,food,mealPrice,weapons,chapterNames,labels,cost,routes,total,rank,newGame,chapter,objective,log,sell,build,fishFor,recipes,serve,sleep,settle,finish};
if(typeof module!=='undefined')module.exports=api;else host.Port=api;
})(globalThis);
