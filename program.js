/* 试玩截点和只读观演。两个节目只构造展示数据，不借用正在进行的旅程。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined';
const P=node?require('./model'):root.Port,A=node?require('./acts'):root.TideActs;
const R=node?require('./reprise'):root.TideReprise,T=node?require('./tutor'):root.TideTutor;
const demoEnd=g=>P.chapter(g)>=2;
function demoAllowed(g){
 const cutoff=demoEnd(g);
 if(cutoff&&(g.passage&&!['square','lamps'].includes(g.passage.step)||g.pending.some(id=>!id.startsWith('2.'))))return false;
 return !g.memory&&P.chapter(g)<=2&&g.served<=1&&!g.family&&!g.gift&&!g.traced&&!g.heart&&!g.route&&!g.feast&&!g.crew&&!g.revival.start
}
function showBattle(){
 return [0,1,2].map(i=>T.make(i))
}
function showTable(saved,table){
 const seed=R.initial(saved||{})?JSON.parse(JSON.stringify(saved)):Object.assign(P.newGame(),{
  route:'A',feast:true,home:true,shop:true,served:1,heart:true,trial:true,crew:true,
  family:'挪碗',gift:'sent',reunion:true,soup:'light',lit:1,period:'night'
 });
 const show=R.plan(seed,R.initial(seed),table);
 const keys=['5.1',...show.keys,'5.2','5.3'];
 return {...show,keys,lines:keys.flatMap(id=>A.lineGroup(table,id))}
}
const api={demoEnd,demoAllowed,showBattle,showTable};
if(node)module.exports=api;else root.TideProgram=api
})(globalThis);
