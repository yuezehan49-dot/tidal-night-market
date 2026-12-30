/* 只由分章验收页加载。每次进入均新建内存进度，不读写玩家存档。 */
(function(root){
'use strict';
const list=[
 ['bowl','第一章','一把旧钥匙','新游戏，从老屋出发'],
 ['sun','第二章','楼上楼下','先安家或先开摊，备有鱼货'],
 ['dish0','经营','红棚晚市','六道菜，切菜、火候、调味'],
 ['dish4','第三章','捎句话','传话、饭盒、招人和怪味汤'],
 ['king','第四章','海王的烦恼','没送饭、没雇人，旧街取证'],
 ['lamp','救援','灯笼鮟鱇','已收信，前往 44 米深处'],
 ['anchor','独立终战','锈潮号','三阶段战斗，未救刺豚'],
 ['heart','返航','潮汐之心','下海试用第四件武器'],
 ['bowl','第五章','一条鱼，两碗面','完整共宴，全支线跳过'],
 ['book','归宿','散席之后','直接选三种归宿，无附加条件'],
 ['lamp','支线','群岛海图','已看三种归宿，可从四组委托中任选'],
 ['turtle','回访','潮水送来了信','码头拆信、重读对话，查看后续'],
 ['anchor','取证','找到锈潮号','已救巨鱼，船坞核对三件证物'],
 ['dish5','宴席','短剧分支','送过饭、喝过辣汤、已雇伙计'],
 ['lamp','经营','每日三班','点 N 驾船送信、清湾或接晚市头盘'],
 ['sun','老屋','二楼安家','楼上楼下已修好，去老屋看看'],
 ['dish1','经营','双灶晚市','按 T，双灶同时掌勺接待六桌客人'],
 ['dish0','修屋','十顿煎鱼','按 E，到老屋选食客帮忙补屋顶']
];
function sample(i,P){
 const g=P.newGame();
 if(!i)return g;
 const set=opts=>Object.assign(g,opts);
 set({day:2,period:'dusk',visits:2,sold:4,stock:[4,2,0,0],caught:[8,2,0,0],xp:22,revenue:48,coins:48,x:368,said:['1.1','1.2','1.3']});
 if(i===1)return g;
 set({shop:true,firstBuild:'shop',day:3,visits:4,served:3,dishes:[2,1,0,0,0,0],stars:7,revenue:188,coins:140,best:[2,3,0,0,0,0],period:'night',xp:39,x:161});
 g.said.push('2.1','2.1-先开摊','2.2','2.3');
 if(i===17){g.x=368;g.chapterShown=2;return g}
 if(i===3)return g;
 set({day:4,period:'day',family:'skip',gift:'skipped',x:49});
 if(i===4)return g;
 set({king:true,chest:true,lamp:true,day:5,lit:4,letter:true,buckle:true,visits:6,xp:53});
 g.said.push('4.1','4.1-宝箱','4.1-鱼灯','4.2');
 if(i===2){
  set({stock:[5,4,3,2],caught:[11,5,3,2],xp:72,period:'dusk',family:'圆场',x:271});return g
 }
 if(i===5)return g;
 set({rescued:true,traced:true,xp:83,day:6,x:581});g.said.push('4.3-巨鱼','4.3','4.3-验图','4.4');
 if(i===12){
  set({traced:false,chapterShown:3,x:581});g.said=g.said.filter(k=>k!=='4.4');return g
 }
 if(i===6)return g;
 set({heart:true,bossStage:2,x:49});if(i===7)return g;
 set({trial:true,stock:[7,5,0,0],caught:[11,5,0,0],clean:3,visits:8,xp:92,day:7,x:161});
 g.said.push('终4');
 if(i===13){
  set({family:'挪碗',soup:'spicy',soupVisit:true,gift:'sent',giftDay:3,reunion:true,crew:true,ginger:true});return g
 }
 if(i>=9){set({feast:true,period:'night',chapterShown:5});g.said.push('5.1','5.2','5.3')}
 if(i>=10){
  set({route:'A',endings:['A','B','C'],period:'day',day:9,x:271,chapterShown:6,stock:[8,6,4,2]});
  if(i===15)set({home:true,x:368,coins:480});
  if(i===16)set({home:true,ginger:true,soup:'spicy',soupVisit:true,stock:[2,2,1,1],x:271});
  if(i===11){
   for(const id of ['D1','A1','B1','C1'])g.jobs.events[id]={pick:id==='A1'?0:1,day:8,stage:'done'}
  }
 }
 return g
}
// 等各入口的角色、送饭、口味和宴会状态确定后，再写回那条路线的旧事。
function make(i,P){
 const g=sample(i,P);
 if(g.home&&g.shop)g.said.push('2.1-修齐');
 if(g.crew)g.said.push('2.2-伙计');
 if(g.family==='skip')g.said.push('33pass');
 else if(g.family){
  g.said.push('3.1','3.2','3.2-'+g.family,'3.3');
  if(g.gift)g.said.push(g.gift==='sent'?'33send':'33skip')
 }
 if(g.reunion)g.said.push('3.3-送饭');
 else if(g.buckle&&g.gift!=='sent')g.said.push('3.3-未送');
 if(g.soup){
  const spicy=g.soup==='spicy';
  g.said.push('3.4',spicy?'3.4-香辣':'3.4-清淡');
  if(g.soupVisit)g.said.push(spicy?'34hot':'34light')
 }
 if(g.feast)g.said.push(...P.feastDetails(g));
 return g
}
root.TideReview={list,make};
})(globalThis);
