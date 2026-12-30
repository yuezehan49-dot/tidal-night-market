/* 奶奶的老屋 · 安全区逻辑。任何阶段都可回家休息、存档、看任务板和触发家庭剧情，不修改存档结构。 */
((root)=>{
'use strict';
const P=typeof module!=='undefined'?require('./model'):root.Port;
const H=typeof module!=='undefined'?require('./loft'):root.TideLoft;
const V=typeof module!=='undefined'?require('./voyages'):root.TideVoyages;
const N=typeof module!=='undefined'?require('./neighbors'):root.TideNeighbors;

function canReturnHome(mode,modal,busy,drill){
 if(busy||modal||drill)return false;
 return ['harbor','dive','boss','sail','guide'].includes(mode);
}

function status(g,tired=false){
 const canRepair=g.sold>=2&&((!g.shop&&g.coins>=P.cost.shop)||(!g.home&&g.coins>=P.cost.home)||P.canBarter(g));
 const loftReady=g.home&&H.ids.some(id=>{
  if(!H.owned(g,id))return false;
  return id==='green'&&g.room.cut!==g.day&&g.room.herbs<3||
   id==='cat'&&g.room.petDay!==g.day||
   id==='mail'&&V.badges(g).mail>0;
 });
 const homeStories=familyStories(g,N).some(item=>item.fresh);
 return {
  repaired:!!g.home,
  shopReady:!!g.shop,
  floorName:g.home?'奶奶的老屋 · 二楼':'奶奶的老屋 · 安全区',
  stamina:tired?'略显疲惫 · 可小憩恢复':'精力充沛 · 安全区',
  tired:!!tired,
  canRepair,
  loftReady,
  homeStories
 };
}

function downstairsSpots(g){
 const canRepair=g.sold>=2&&((!g.shop&&g.coins>=P.cost.shop)||(!g.home&&g.coins>=P.cost.home)||P.canBarter(g));
 const hasFresh=familyStories(g,N).some(item=>item.fresh);
 return [
  {id:'rest',label:'床铺小憩',x:300,y:102,tone:'teal'},
  {id:'repair',label:g.shop&&g.home?'修缮与布置':canRepair?'修缮老屋 !':'查看老屋',x:122,y:148,tone:canRepair?'gold':'blue'},
  {id:'board',label:'墙上任务板',x:428,y:140,tone:'blue'},
  {id:'story',label:hasFresh?'家庭剧情 !':'老屋记忆',x:224,y:284,tone:hasFresh?'gold':'teal'},
  {id:'save',label:'安全存档',x:362,y:278,tone:'blue'}
 ];
}

// 只用存档里已有的首次事件标记。二楼修好会赠送葱盆，此时尚未剪葱。
const keepsakes=[
 ['upstairs','推开窗','二楼修好的那天'],
 ['cat','凳子上的小客人','阿葱搬进老屋'],
 ['pet1','翻肚皮','第一次陪阿葱玩'],
 ['pet2','滚落的铅笔','第二次陪阿葱玩'],
 ['pet3','隔壁的锅铲声','第三次陪阿葱玩'],
 ['green','搪瓷盆长出小葱','剪下第一把葱'],
 ['tank','窗边水波','第一尾鱼入缸'],
 ['rug','织花地毯','老陈来铺地毯'],
 ['frame','谁没看镜头','床头的老合影'],
 ['mail','门槛下的信','钉好小信箱']
];
function roomMemories(g){
 if(!g.home)return [];
 const {petCount,seen}=g.room;
 return keepsakes.filter(([id])=>id.startsWith('pet')?
  H.owned(g,'cat')&&petCount>=Number(id.at(-1)):
  seen.includes(id)&&(id==='upstairs'||H.owned(g,id))
 ).map(([id,title,desc])=>({id,key:'屋-'+id,title,desc,icon:id==='upstairs'?'sun':id.startsWith('pet')||id==='cat'?'heart':H.catalogue[id].icon}))
}

function familyStories(g,neighborsMod=N){
 const list=[];
 const avail=neighborsMod?neighborsMod.available(g,'port','house'):[];
 for(const k of avail){
  const [,who,,title,ic]=neighborsMod.notes[k];
  list.push({id:'short:'+k,kind:'short',key:k,icon:ic,title:who+' · '+title,desc:'老屋门前的新故事，点此触发。',fresh:true});
 }
 if(g.home&&H.owned(g,'cat')&&g.room.petDay!==g.day){
  list.push({id:'cat',kind:'room',key:'cat',icon:'bowl',title:'阿葱在窗边等你',desc:'摸摸小橘猫，听它呼噜一声。',fresh:true});
 }
 if(g.home&&H.owned(g,'frame')){
  list.push({id:'frame',kind:'room',key:'frame',icon:'lamp',title:'床头老合影',desc:'看看奶奶、老摊主与你的合影。',fresh:false});
 }
 if(g.said.includes('1.1')){
  list.push({id:'note',kind:'replay',key:'1.1',icon:'relic0',title:'奶奶留下的字条',desc:'“楼上漏雨，楼下漏烟。隔壁老头要说不饿，别信。”',fresh:false});
 }
 if(g.letter&&g.said.includes('4.2')){
  list.push({id:'letter',kind:'replay',key:'4.2',icon:'book',title:'寄往旧渡口的信',desc:'海龟邮差送来的信，里面夹着老渡口的管线图。',fresh:false});
 }
 if(g.said.includes('5.2')){
  list.push({id:'bowls',kind:'replay',key:'5.2',icon:'bowl',title:'一双缺口蓝边碗',desc:'长桌宴上解开三十年前的旧约定。',fresh:false});
 }
 if(!list.length){
  list.push({id:'intro',kind:'tip',key:'',icon:'sun',title:'刚刚搬进老屋',desc:'屋里有些冷清，先去码头走走，故事就会慢慢多起来。',fresh:false});
 }
 return list;
}

const api={canReturnHome,status,downstairsSpots,familyStories,roomMemories};
if(typeof module!=='undefined')module.exports=api;else root.TideSafeHome=api;
})(globalThis);
