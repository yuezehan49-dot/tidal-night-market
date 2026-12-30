/* 船坞、航海手记和返航页共用一套证物条件。路线只指路，不代替收信、拾取、救援和出航。 */
((root)=>{
'use strict';
const E=typeof module!=='undefined'?require('./coast'):root.TideCoast;
const rows=[
 ['letter','奶奶的管线图','图上的红管从老渡口的桥桩一直通向外海。',21,76],
 ['buckle','锈红网扣','旧街断网里的铁扣，和清运车上的一样。',51,51],
 ['rescued','深海管口','巨鱼照亮了排污口。管壁上留着同样的红锈。',76,27]
];
const ready=g=>!!(g.king&&g.lit&&g.letter&&g.buckle&&g.rescued);
function path(g,id,live=null){
 const sea=!!live,overnight=!sea&&E.overnight(g);
 const step=(type,label,note,key='')=>({type,label,note,key});
 const wait=note=>step('','',note);
 if(g.traced)return wait('已锁定 · 锈潮号');
 if(sea&&live.hand)return wait('先收起手抛网，再选去处。');
 if(sea&&live.zone!=='D')return wait('回港后从旧街下潜。');
 const dock=(spot,label,note)=>sea?step('return','返港看证物',note):step('dock',label,note,spot);
 const seek=(key,label,note)=>step('seek',(overnight?'明早':'')+label,note,key);
 const family=()=>g.served?dock('guest','去长凳','先在长凳决定要不要送饭。'):wait('开摊接待第一桌，再去长凳。');
 if(ready(g))return sea?step('return','返港看证物','三件齐了，回船坞核对。'):step('trace','核对线索','三件都已齐。');
 if(!g[id]){
  if(id==='letter'){
   if(!g.lamp)return seek('lamp','去捞旧鱼灯','潜到旧街 36 米，捞起鱼灯带回红棚摊。');
   if(!g.gift)return family();
   if(!g.lit)return dock('shop','去红棚挂灯','鱼灯已经找回，挂在红棚摊前，明早等信。');
   if(g.day<=g.lit)return dock('house','回老屋休息','鱼灯刚点亮。休息到明早，银鱼会带路。');
   return seek('turtle','去找邮差','跟随银鱼游到旧街右侧 15 米，亲手收信。')
  }
  if(id==='buckle'){
   if(!g.gift)return family();
   if(g.gift==='sent')return dock('house','回老屋休息','饭盒还在船上，阿海明早会送回来。');
   return seek('buckle','去找锈红网扣','船已经开了。去旧街左侧 26 米，从断网里拾取。')
  }
  if(id==='rescued'){
   if(g.xp<30)return step('upgrade','声波炮升级路线','救援需要声波炮，还差 '+(30-g.xp)+' XP。');
   return seek('giant','去救巨鱼','旧街 44 米。灯亮先避开，网扣露出时用声波炮。')
  }
 }
 if(!g.gift)return family();
 if(!g.king)return seek('king','去找海王','旧街左侧 10 米，问问海王。');
 if(!g.lit&&g.letter)return dock('shop','去红棚挂灯','去红棚摊挂起旧鱼灯。');
 const next=rows.find(([k])=>!g[k]);
 return next?step('inspect','看'+next[1],'还有证物待查。',next[0]):wait('回船坞查看。')
}
function inspect(g,focus='',live=null){
 const known=rows.filter(([id])=>g[id]).length;
 const seen=!g.buckle&&g.said.includes('2.3');
 const index=rows.findIndex(([key])=>key===focus);
 const first=rows.findIndex(([key])=>!g[key]);
 const current=index>=0?index:first>=0?first:0;
 const [id,name,text]=rows[current];
 const route=path(g,id,live);
 const found=!!g[id];
 const desc=id==='buckle'&&g.reunion?'饭盒夹层里的铁扣，与清运车上的网扣同色。':text;
 return {id,name,current,known,seen,found,route,desc:found?desc:route.note,proof:id==='buckle'&&(seen||g.buckle)}
}
function arrival(g,s){
 if(!g.gift||g.traced||s.zone!=='D')return '';
 if(ready(g))return s.boss||s.clues?.length||s.caseTrip?'all':'';
 if(s.found&&!g.lit)return 'letter';
 if(s.boss&&!g.letter)return 'letter';
 if(s.clues?.length||s.boss||s.caseTrip)return rows.find(([key])=>!g[key])?.[0]||'letter';
 return ''
}
const api={rows,ready,path,inspect,arrival};
if(typeof module!=='undefined')module.exports=api;else root.TideCasebook=api
})(globalThis);
