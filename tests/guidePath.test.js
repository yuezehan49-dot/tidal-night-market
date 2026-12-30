'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),Guide=require('../guidebook'),Path=require('../guidePath');
const Menu=require('../portMenu'),J=require('../journey'),M=require('../passage');
const Log=require('../sailLog'),Rush=require('../rush'),R=require('../rushResume');
require('./checkpoints');
const stage=i=>P.readProgress(TideReview.make(i,P));
function find(g,query,mode='harbor',extra={}){
 const context={g,mode,query,available:new Map(Menu.headings(g).flatMap(v=>v.items.map(i=>[i.key,i]))),...extra};
 const item=Guide.find(query,0,'first',mode)[0];a.ok(item,query);
 return {id:item.id,...Guide.resolve(item,context)}
}
test('章节查找尊重五章与独立终战的顺序，过去可看、当前可走，未到达只显示正在做的事',()=>{
 const terms=['第一章','第２章','第三章卡住了','第4章','终战进度','第５章','自由经营进度'];
 for(const q of ['第十章','第11章','十二章','第0章','<img>'])a.equal(Path.chapter(q),-1);
 for(let n=0;n<TideReview.list.length;n++){
  const g=stage(n),before=structuredClone(g),chart=J.chart(g,P);
  terms.forEach((q,i)=>{
   const x=find(g,q);a.equal(x.id,'steps');a.equal(x.to,'H');
   a.equal(x.goal,Math.min(i,chart.current));a.ok(x.note.includes(P.chapterNames[chart.current]));
   if(i>chart.current){
    a.ok(x.detail.includes('尚未到达'));a.ok(!x.detail.includes(P.chapterNames[i]))
   }else if(i<chart.current){
    a.ok(x.detail.includes(P.chapterNames[i]));a.match(x.label,/回看/)
   }
   if(i===chart.current&&i<4)a.ok(x.detail.includes(chart.goal));
   a.equal(find(g,q,'dive').to,'')
  });
  a.deepEqual(g,before)
 }
});
test('不同存档显示本人的修缮先后、捎话和宴后选择，锈潮号按实际阶段给出目标',()=>{
 for(const firstBuild of ['shop','home']){
  const g=stage(10);g.firstBuild=firstBuild;g.home=true;
  a.ok(find(g,'第二章').detail.includes(firstBuild==='shop'?'先开摊':'先安家'));
  for(const family of ['直说','圆场','挪碗','skip']){
   g.family=family;g.gift=family==='skip'?'skipped':'sent';
   const x=find(g,'第三章');
   a.ok(x.detail.includes(family==='skip'?'让父子自己说':family));a.ok(x.detail.includes(g.gift==='sent'?'姜汁鱼饭':'目送'))
  }
  g.endings=['B','C','A'];a.ok(find(g,'第五章').detail.includes(P.routes.B))
 }
 const b=stage(6);
 for(const [i,stageName] of ['机械臂','拖网','核心'].entries()){
  b.bossStage=i;const x=find(b,'终战进度');a.ok(x.detail.includes(stageName));a.equal(x.goal,4)
 }
});
test('续玩、练习和经营常用问法能查到相应条目，找不到时的入口按场景提供',()=>{
 const groups={watch:['看船位','邮路怎么继续','船开到一半','保存船位'],wreck:['触礁','货物不足','漏收','救援船'],
  hotPan:['继续掌勺','做菜做到一半','单灶续玩'],hotPans:['双灶续玩','双灶暂停','双灶关页'],
  daily:['码头晚报','继续经营'],pan:['厨房','过火'],budget:['钱不够','缺钱'],pickup:['关页','上次做到哪','接回上文','继续旅程']};
 for(const [id,terms] of Object.entries(groups))for(const w of terms)a.equal(Guide.find(w)[0]?.id,id,w);
 a.equal(Guide.find('关页',0,'dive','dive')[0].id,'return');
 for(const mode of ['boss','dive','sail','guide','title','harbor'])for(const g of [stage(0),stage(3),stage(10)]){
  const picks=Guide.suggestions({g,mode,canContinue:!!g.route});
  a.equal(picks.length,3);
  for(const term of picks)a.ok(Guide.find(term,0,'first',mode).length,term)
 }
});
test('码头、未启程、航行中和标题页显示不同的可用入口，选关页不能接管正式旅程',()=>{
 const g=stage(10);
 a.equal(find(g,'看船位').to,'N');a.equal(find(g,'看船位','sail',{atSea:true}).to,'watch');
 a.equal(find(g,'看船位','sail',{atSea:false}).to,'');
 const title=w=>find(g,w,'title',{canContinue:true});
 a.equal(find(g,'上次做到哪','title').to,'archive');
 a.equal(title('上次做到哪').to,'continue');
 a.equal(find(g,'上次做到哪','title',{review:true,canContinue:true}).to,'');
 const ship=Log.create(g,'C');ship.update(2.02);const spot={x:g.x,zone:'market',floor:''};
 g.passage={...M.at('onWatch'),sail:ship.record(),spot};
 a.equal(title('看船位').to,'continue');a.match(title('看船位').note,/珊瑚湾巡航/);
 a.equal(title('双灶续玩').to,'');
 const game=Rush.create(g,P,{count:3});
 g.passage={...M.at('doubleStove'),shift:R.capture(R.start(g,game.state,true),game.state),spot};
 a.equal(title('双灶续玩').to,'continue');a.match(title('双灶续玩').note,/0 \/ 3 桌/);
 a.equal(title('看船位').to,'');
 g.passage=null;
 const opt=find(g,'上次做到哪','title',{canContinue:true,rescue:true});
 a.equal(opt.to,'continue');a.match(opt.note,/尚未返港/)
});

test('问开店能看见不同阶段的下一站，查找不动鱼、钱袋、时间或场景',()=>{
 const g=stage(0);
 function check(goal,to='reach'){
  const before=structuredClone(g);
  for(const q of ['请问，怎么开店？','开张','怎么做第一桌','怎么做第一道菜','如何开摊','开店']){
   const r=find(g,q);
   a.equal(r.id,'firstTable');a.equal(r.to,to);a.equal(r.goal,goal);a.ok(r.detail)
  }
  a.deepEqual(g,before)
 }
 check('dive');
 Object.assign(g,{stock:[3,1,0,0],period:'dusk',visits:1,said:['1.1']});
 check('chef');P.sell(g,0);g.said.push('1.2');check('chef');
 P.sell(g,1);g.said.push('1.3');check('shop','budget');
 a.equal(find(g,'怎么开店').detail,require('../pierBudget').opening(g,P).line);
 P.sell(g,0,true);check('home');
 a.ok(P.build(g,'shop'));check('dive');a.match(find(g,'鱼卖光了').note,/确认/);
 g.stock[1]=1;check('shop');a.match(find(g,'怎么做第一桌').detail,/掌勺/);
 a.equal(find(g,'偷师').to,'recipe')
});
test('手中没鱼时，算清开张缺口再带目标下水，实际捕到后提示按 R 带回',()=>{
 const g=stage(0),q=find(g,'去哪捕鱼');
 a.equal(q.goal,'dive');a.equal(find(g,'学菜','dive',{haul:1}).to,'nav');
 a.match(find(g,'学菜','dive',{haul:2}).detail,/本趟已有 2 尾/);
 Object.assign(g,{stock:[2,0,0,0],period:'dusk',visits:1,said:['1.1','1.2','1.3']});
 P.sell(g,0);P.sell(g,0);
 a.equal(find(g,'怎么做第一桌').goal,'saveForShop');a.equal(find(g,'第一桌').goal,'shop');
 a.equal(find(g,'去哪里卖鱼').goal,'dive');
 a.equal(find(g,'听雨').goal,'1B');
 require('../neighbors').award(g,'1B',0);
 a.equal(find(g,'听雨').to,'K');a.match(find(g,'听雨').detail,/已听过/);
 g.stock[1]=1;
 for(const w of ['去哪里卖鱼','把鱼卖给谁','请问老摊主在哪？','交鱼','去哪里 卖鱼'])a.equal(find(g,w).goal,'chef')
});
test('交货单和临行的标题入口只接回本人当前的记录，收起后查当日账本',()=>{
 const g=stage(0),Money=require('../pierBudget');
 Object.assign(g,{stock:[2,1,0,0],period:'dusk',visits:1,said:['1.1','1.2']});P.sell(g,0);
 const open=term=>find(g,term,'title',{canContinue:true});
 a.notEqual(open('交货单').to,'continue');
 const marker=require('../departure').plan(g,P,'dive',false,-1);
 g.passage={...M.at('departure'),plan:marker,spot:{zone:'market',x:g.x,floor:''}};
 a.equal(open('临行前的街坊').to,'continue');
 g.passage=null;a.notEqual(open('临行前的街坊').to,'continue');
 const qty=[1,0,0,0],batch=require('../counter').ticket(g,P)(qty);
 P.log(g,Money.saleText(batch.income));
 g.afterSale=Money.remember(g,P,{id:'shop',keep:true},qty);
 a.equal(open('交货单').to,'continue');a.match(open('交货单').note,/12 枚/);
 delete g.afterSale;
 a.equal(find(g,'交货单').to,'Z');a.notEqual(open('交货单').to,'continue')
});
test('卖鱼和开店问题不会越过章节、战斗、护送、航行或标题的边界',()=>{
 for(const g of [stage(0),stage(1),stage(3),stage(8),stage(10)]){
  const before=structuredClone(g);
  for(const mode of ['title','sail','guide','dive','boss']){
   for(const word of ['店','如何开店','去哪里卖鱼','临行','听雨','开张','做第一桌','交货单','鱼卖光了','怎么学菜']){
    const r=find(g,word,mode);
    a.notEqual(r.to,'reach');a.notEqual(r.to,'continue');
    if(mode!=='dive')a.equal(r.to,'')
   }
  }
  a.deepEqual(g,before)
 }
});
