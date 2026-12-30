/* 续玩直达。12 个经营场景取自验收导出。日常从同一份五级进度按游戏时钟推进，保留玩家所有选项。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined',S=node?require('../street'):root.TideStreet;
const seed=node?require('./harborSamples'):root.TideReview.harborSeed;
const journey=node?require('./shoreJourney'):root.TideReview.shoreJourney;
const ports=[
 ['fish3','最后一尾荧光斑','满月夜进暗礁带，追踪 F24。','fish'],
 ['net','鲜箱只剩一格','把较早入箱的鱼挑出来卖，给下一趟留空间。','box'],
 ['lamp','三十二种集齐','领取图鉴奖励，试换星海皇冠相框。','medals'],
 ['sun','双节还没挂灯','第十四天白天，挂灯后可办两场庆典。','festival'],
 ['shell','三块田都种下了','看看作物和水槽，等到收成时自己摘。','garden'],
 ['anchor','三件失物，先找谁','完成六连后开两条人物线，试试打捞。','stories'],
 ['heart','阿葱的第三个夜晚','已经摸了三天，跟着小脚印夜巡。','cat'],
 ['lamp','海雾里的旧怀表','老罗在等你，去旧街寻回他的铜表。','keeper'],
 ['dish0','一班船还剩五桌','二号票已经结清，可以单点，也能整班开灶。','visitors'],
 ['bowl','满月双班开火前','第二十一天，先挂灯，接两班共十二桌。','festival'],
 ['coin','满月十二张票根','两班都已交齐，查每位游客的结算。','tickets'],
 ['book','两张封面都在','翻小事簿，重取抱猫、颠勺两张封面。','album']
];
const hints=['拆穿老摊主，还是加入投喂？','等到深夜，带两份墨汁面潜往 15 米礁石。','起哄加赛赚双倍小费，或给父子送姜汤。','试喝新奶茶或劝老摊主收手。','选红包或把今天的菜单价再提高三成。','给龟壳打蜡或收下珍稀海贝。','后院留稻草人，或引来两班游客。','帮忙找失主，或让刺豚跟着你下潜。','选抱猫或颠勺，导出自己的杂志封面。','给老船长做姜汁鱼饭，看看他的字条。','教阿涛做煎鱼，第二天收喜糖分红。','第三十天到场十位街坊，礼物只领一次。'];
function harbor(i,P){
 const g=seed(i,P);
 if(i===7)P.sleep(g);
 if(i===6||i===7)P.evening(g,'night');
 return P.readProgress(g)
}
function daily(i,P){
 const g=seed(12,P);
 for(let n=0;n<60;n++){
  const q=S.schedule(g);
  if(q.id===i&&!q.done)return P.readProgress(g);
  P.sleep(g)
 }
 throw Error('没有到达指定小事 '+i)
}
const H={list:ports.map(([ic,label,note,open])=>({ic,label,note,open})),load:harbor};
const D={list:S.days.map((d,i)=>({ic:i===11?'lamp':ports[i][0],label:d.title,note:hints[i],open:'daily'})),load:daily};
const api={H,D,S:journey};
if(node)module.exports=api;else root.TideReview.harborStarts=api
})(globalThis);
