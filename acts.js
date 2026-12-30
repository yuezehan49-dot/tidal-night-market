// 只负责分场、断句和条件选择。只读输入，不改变进度。
(function(root){
'use strict';
const roles={'男食客':'sailor','女食客':'girl','老食客':'father','你':'hero','奶奶':'granny','老摊主':'chef','食客':'girl','船工':'sailor','父亲':'father','木匠':'carpenter','伙计':'crew','清运老板':'owner','年轻人':'youth','守灯人':'aunt','钱万顺':'owner','街坊':'girl','阿涛':'crew','阿海':'sailor','老周':'father','老罗':'aunt','老陈':'carpenter','收信人':'father'};
const lighting=[['旁白','灯芯才亮，桥桩底下就多了几道银光。天一亮，顺着鱼群去找海龟邮差吧。']];
const expanded=(compact,drama)=>({...compact,...drama,'4.1-挂灯':lighting});
const stops=/[。！？，、；……—]/,tails=/[。！？，、；：…—”’）】]/;
// 保留原句、标点和人物，翻页仍沿用同一帧演出指令。
function pages(lines,limit=64){
 const result=[];
 for(const [who,text,...cue] of lines){
  let chars=Array.from(text);
  while(chars.length>limit){
   const ideal=Math.min(limit-2,Math.ceil(chars.length/Math.ceil(chars.length/limit)));
   let best=ideal,score=-1e6;
   for(let n=14;n<=limit;n++){
    if(tails.test(chars[n]))continue;
    const before=chars[n-1];
    const value=(/[。！？]/.test(before)?30:stops.test(before)?16:0)-Math.abs(n-ideal)-(chars.length-n<11?17:0);
    if(value>score){best=n;score=value}
   }
   result.push([who,chars.splice(0,best).join(''),...cue])
  }
  result.push([who,chars.join(''),...cue])
 }
 return result
}
function lineGroup(table,id,from=0,to,fish='',plate=null){
 return (table[id]||[]).slice(from,to).map(([name,text],i)=>{
  if(id==='1.2'&&fish)text=text.replaceAll('银鳞鱼',fish);
  // 提前开过沉船宝箱，可用墨汁面开张。只保留原话中与所上菜品相符的部分。
  if(id==='2.1-先开摊'&&!from&&!i&&plate&&(plate.dish!==0||plate.fish===2)){
   text=text.replace('外焦里嫩，鱼皮一点没破，','');
   if(plate.dish===2)text=text.replace('煎鱼的香味','墨汁面的香味')
  }
  return [name,text,id,i+from]
 })
}
// 保留原对白的场次与行号。核完管线先喝汤，离开船坞后才听见船上的回话。
function traceLines(table){
 const all=lineGroup(table,'4.4');
 const first=all.findIndex(([who])=>who!=='你');
 const split=first<0?all.length:first;
 return {dock:all.slice(0,split),ship:all.slice(split)}
}
function awaitShip(g){
 return !!(g.traced&&!g.bossStage&&!g.heart&&g.said.includes('4.4-定位')&&!g.said.includes('4.4'))
}
// 阿海说完后插入去老周那头的动作。保留原稿行号和 3.2 的选择提示。
// 前三句交代敌情。有刺豚时把气泡提示放在开战前，简版的断臂指令也在此时说完。
// 行号沿用原场次，断点与回忆读同一份剧情。
function battleLines(table,stage,after,elite,brief){
 if(![0,1,2].includes(stage))return [];
 const cut=stage===0&&brief?5:4;
 return lineGroup(table,'终'+(stage+1),after?cut:0,after?undefined:cut)
  .filter(([, , ,i])=>stage!==0||i!==3||elite)
}
function familyLines(table){
 const complete=lineGroup(table,'3.1');
 const firstDad=complete.findIndex(([role])=>roles[role]==='father');
 const pivot=Math.max(1,firstDad-1);
 return {son:complete.slice(0,pivot),dad:[...complete.slice(pivot),...lineGroup(table,'3.2')]}
}
function tableTalk(g,Port,Loft){
 const family=Port.feastDetails(g);
 return [
  {x:487,label:g.crew?'阿涛的鱼篓':'街坊搭把手',keys:[family.at(-1)]},
  {x:163,label:'父子与空凳',keys:family.slice(0,-2)},
  {x:406,label:'守灯人的汤',keys:[family.at(-2)]},
  ...(g.home&&Loft.owned(g,'cat')?[{x:541,label:'给阿葱留鱼',keys:['52cat']}]:[])
 ]
}
// 桌边交谈与席间小剧场互相独立。没有待访街坊时仍给玩家入座的选择。
function tableVisit(g,guests,Neighbors){
 const open=guests.filter(o=>o.keys.some(k=>!g.said.includes(k)));
 const plays=Neighbors.available(g,'table');
 return {open,plays,first:open[0],greeted:guests.length-open.length,total:guests.length}
}
// 5.3 首句附带可选的退休宣言。翻过首句或已经回应后不再打断。
function inviteChoices(g,Neighbors){
 return g.passage?.step==='invite'&&g.passage.page===0&&Neighbors.offer(g,'5C','invite')
}
const chapters=[
 ['一把旧钥匙',[
 ['1.1','碗底的旧铜钥匙'],['1.2','一条鱼，收不收'],['1.3','等鱼皮自己松口']]],
 ['楼上楼下',[
 ['2.1','木匠上门'],['2.1-先开摊','屋顶漏雨'],['2.1-折饭','工钱折成十顿鱼'],['2.1-先安家','先安家'],['2.1-后开摊','桌腿短了一截'],['2.1-修齐','搪瓷盆里的葱'],['2.2-全卖','全部卖鱼'],['2.2-留鱼','留一尾鱼'],['2.2','开张的第一位客人'],['2.2-伙计','阿涛报到'],['2.3','热心的清运老板'],['2.3-隔日','灯亮了，鱼呢']]],
 ['捎句话',[
 ['3.1','隔着两张空凳'],['3.2','一个铜板'],['3.2-直说','照原话说'],['3.2-圆场','替他留面子'],['3.2-挪碗','把碗挪近'],['33pass','给他们留点时间'],['3.3','姜汁鱼饭'],['33send','送上饭盒'],['33skip','目送船离港'],['3.3-送饭','船工归来'],['3.3-未送','落在旧街的网扣'],['3.4','怪味汤'],['3.4-香辣','香辣'],['3.4-清淡','清淡'],['34hot','守灯人带了同事'],['34light','自带的辣椒']]],
 ['海王的烦恼',[
 ['4.1','失踪的王冠'],['4.1-宝箱','沉船上的图纸'],['4.1-净海','捞上五件废弃物'],['4.1-鱼灯','鱼灯底座'],['4.1-挂灯','点亮鱼灯'],['4.2','迟到三年的信'],['4.3-刺豚','刺豚'],['4.3-巨鱼','巨鱼的远光灯'],['4.3','巨鱼引路'],['4.3-验图','旧图与管口'],['4.4','锈潮号现身']]],
 ['锈潮号',[
 ['终1','机械臂'],['终2','三把锁'],['终3','停掉排污泵'],['终4','潮汐之心']]],
 ['一条鱼，两碗面',[
 ['52friends','街坊抬桌'],['52hired','阿涛的鱼篓'],['52straight','一枚铜板'],['52cover','两片姜'],['52bowl','留一张凳'],['52pass','那块鱼肉'],['52sent','铝饭盒'],['52hot','整班的汤'],['52light','红油辣椒'],['52none','两盏灯'],['52cat','阿葱验收'],['5.1','请他坐下'],['5.2','缺口蓝边碗'],['5.3','三份邀请']]]
];
// 只根据亲眼见过的分支和已完成的战斗阶段开放旧事。不会泄露其他归宿。
function album(g,table,Port){
 const unlocked=new Set(g.said);
 if(g.lit)unlocked.add('4.1-挂灯');
 if(g.heart||g.bossStage>=1)unlocked.add('终1');
 if(g.heart||g.bossStage>=2)unlocked.add('终2');
 if(g.heart)unlocked.add('终3');
 if(g.trial)unlocked.add('终4');
 if(g.feast&&!unlocked.has('5.3'))for(const key of ['5.1','5.2','5.3',...Port.feastDetails(g)])unlocked.add(key);
 const groups=chapters.map(([title,list])=>({title,rows:list.filter(([key])=>unlocked.has(key)&&table[key])}));
 if(awaitShip(g)&&table['4.4'])groups[3].rows.push(['4.4','船坞 · 核对管线']);
 return groups
}
function recollection(table,id,g,Port){
 if(id==='4.4'&&awaitShip(g))return traceLines(table).dock;
 const lines=lineGroup(table,id,0,undefined,Port.fish[g.firstFish||0],g.openingPlate);
 return id==='终1'&&!(g.said.includes('终1')?g.said.includes('刺豚支援'):g.elite)?lines.filter((_,index)=>index!==3):lines
}
// 载入时只允许恢复港口叙事，不执行存档内的任意标签、交易或结局动作。
const canResume=new Set(chapters.flatMap(ch=>ch[1].map(([key])=>key)).filter(k=>!k.startsWith('5')&&(!k.startsWith('终')||k==='终4')));
function resumeList(g,table,ids){
 return [...new Set(ids)].filter(k=>canResume.has(k)&&Object.hasOwn(table,k)&&!g.said.includes(k)).slice(0,10)
}
// 两版剧本的同名段落行数、说话人和镜头可能不同。书签只钉住本段用的版本。
// 旧档没有版本标记时沿用当前偏好，不从句数猜测，也不修改偏好。
function readingBrief(g,current){
 return g.pending?.length&&typeof g.pendingBrief==='boolean'?g.pendingBrief:!!current
}
function queue(g,table,ids,brief,keepPage=false){
 const pending=resumeList(g,table,ids);
 if(!pending.length||!keepPage||pending.join('|')!==g.pending.join('|'))g.pendingLine=0;
 g.pending=pending;
 if(g.pending.length)g.pendingBrief=!!brief;
 else delete g.pendingBrief;
 return g.pending.length>0
}
function clearQueue(g){
 g.pending=[];g.pendingLine=0;delete g.pendingBrief
}
// 首次开摊才插入街心行走。旧存档以段内分页为准，不把读到一半的 2.3 倒回开头。
function lampBreak(g,ids,lines,brief){
 if(brief||!g.served||!g.shop||g.family||g.gift||g.trial||g.route||ids.at(-1)!=='2.3'||g.said.includes('2.3'))return -1;
 const start=lines.findIndex(([,_,id])=>id==='2.3');
 if(start<0)return -1;
 return !g.pendingLine||g.pendingLine<pages(lines.slice(0,start)).length?start:-1
}
function firstOrder(g,brief){
 const guest=brief?[]:g.firstBuild==='home'?['2.1-后开摊']:!g.home?['2.1-先开摊']:[];
 return [...guest,'2.2','2.3']
}
const api={expanded,battleLines,roles,traceLines,awaitShip,pages,lineGroup,familyLines,tableTalk,tableVisit,inviteChoices,album,recollection,chapters,resumeList,readingBrief,queue,clearQueue,firstOrder,lampBreak};
if(typeof module!=='undefined')module.exports=api;else root.TideActs=api
})(globalThis);
