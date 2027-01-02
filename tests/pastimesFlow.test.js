'use strict';
// 仅注入面板、计时与画布接口，不依赖浏览器。走真实的按键/触摸控制器，不直接替玩家设置得分。
const test=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const P=require('../model'),E=require('./entry'),M=require('../pastimes');
function setup(id){
 const g=E.coast('#tune='+id,P).record,beach=id==='shore';
 const inputs=[],actions=new Map(),sound=[],noop=()=>{};
 let html,el,player,stored=0,exits=0;
 function node(){
  const map=new Map();
  return {textContent:'',innerHTML:'',dataset:{},style:{},isConnected:true,classList:{toggle:noop},
   setAttribute:noop,getContext:()=>({drawImage:noop,fillRect:noop}),
   querySelector:k=>{if(!map.has(k))map.set(k,node());return map.get(k)},querySelectorAll:()=>inputs}
 }
 const document={createElement:node,hidden:false};
 const window={TidePastimes:M,Port:P,Art:{person:noop,icon:noop},TideMarine:{draw:noop},
  TidePierPaint:{paint:()=>({r:noop,oval:noop,star:noop,log:noop})},TideKitchenArt:()=>({backdrop:noop,lamp:noop})};
 vm.runInNewContext(fs.readFileSync(require.resolve('../pastimesUI'),'utf8'),Object.assign(window,{document}));
 for(let i=0;i<(beach?5:3);i++)inputs.push(node());
 window.TidePastimesUI.open(g,id,{
  action:(n,f)=>{actions.set(n,f);return n},bar:(...x)=>x.join(' '),panel:(title,ic,v)=>{if(el)el.isConnected=false;el=node();html=v},
  overlay:{querySelector:()=>el},sound:k=>sound.push(k),player:p=>player=p,icon:k=>k,sprites:noop,seascapes:{B:{},C:{}},
  back:()=>{el.isConnected=false;exits++},save:()=>{stored++},steady:false,relaxed:false
 });
 const tick=t=>{for(let j=0;j<t;j++)player.tick(.05)};
 const press=(code,repeat=false)=>player.keydown({code,repeat});
 const until=(where,guard=150)=>{for(let i=0;i<guard;i++){if(where())return;tick(1)}a.fail('等待界面超时，'+find('.pg-head span').textContent)};
 const find=k=>el.querySelector(k);
 const tap=b=>{b.onpointerdown({isPrimary:true,button:0,preventDefault:noop});b.onclick({detail:1})};
 const phase=k=>until(()=>find('.pg-head span').textContent.includes(k));
 return {g,inputs,press,tick,tap,until,find,phase,begin:()=>actions.get('开始小赛')(),again:()=>actions.get('再来一局')(),
  html:()=>html,stored:()=>stored,exits:()=>exits,pause:()=>player.pause(),document,sound}
}
test('赶海点触控制器每次按下一次，五轮四次拾取后收篓，成绩页可再来且暂停期间无计时',()=>{
 const ui=setup('shore'),before=ui.g.coins;
 a.match(ui.html(),/最高档/);a.equal(ui.stored(),0);ui.begin();
 ui.pause();const time=ui.find('.pg-head b').textContent;ui.tick(210);a.equal(ui.find('.pg-head b').textContent,time);
 a.equal(ui.find('.pg-cover').hidden,false);ui.press('Space');
 for(let n=0;n<5;n++){
  ui.phase('赶海');ui.until(()=>ui.inputs.some(b=>b.dataset.type==='pearl'));
  for(const b of ui.inputs)if(['shell','pearl'].includes(b.dataset.type))ui.tap(b);
  a.equal(ui.find('.pg-main').textContent,'收篓 +6');ui.tap(ui.find('.pg-main'));
  ui.phase('换轮')
 }
 ui.until(()=>ui.stored()>0);a.equal(ui.stored(),1);a.equal(ui.g.coins,before+12);
 a.match(ui.html(),/30 分/);a.match(ui.html(),/本局到账 \+12 枚/);a.equal(P.readProgress(ui.g).pastimes.shore.points,30);
 ui.again();ui.press('Escape');ui.press('Escape');ui.tick(200);a.equal(ui.exits(),1);a.equal(ui.stored(),1)
});
test('传菜按真实牌面记单，遮牌时没有偷看内容，按键长按不连传，五桌后只结一次',()=>{
 const ui=setup('relay'),before=ui.g.coins;ui.begin();
 for(let n=0;n<5;n++){
  ui.phase('记菜');
  const card=ui.find('.pg-order'),keys=[...card.innerHTML.matchAll(/<b>([123])<\/b>/g)].map(x=>x[1]);
  a.equal(keys.length,[3,3,4,5,5][n]);ui.press('Digit1');ui.phase('传菜');a.doesNotMatch(card.innerHTML,/dish/);
  ui.press('Digit1',true);a.doesNotMatch(card.innerHTML,/dish/);
  if(!n){
   ui.document.hidden=true;ui.tick(200);ui.document.hidden=false;ui.press('KeyP');a.equal(card.innerHTML,'');ui.press('KeyP')
  }
  for(const k of keys)ui.press('Digit'+k);
  ui.phase('换轮')
 }
 ui.until(()=>ui.stored()>0);ui.tick(200);a.equal(ui.stored(),1);
 a.equal(ui.g.coins,before+12);a.match(ui.html(),/5 轮/);a.equal(ui.g.pastimes.relay.best,30);
 a.ok(ui.sound.includes('coin'))
});
test('横版进阶导航的六张图卡能跳到可用临时进度，每张图均随本地版提供',()=>{
 const path=require('node:path'),base=path.resolve(__dirname,'../材料');
 const page=fs.readFileSync(path.join(base,'进阶玩法试玩.html'),'utf8');
 const cards=Array.from(page.matchAll(/<a href="\.\.\/分章验收\.html(#tune=\w+)"[^>]*>\s*<img src="([^"]+)" alt="[^"]+"/g));
 a.deepEqual(cards.map(m=>m[1]),['drift','hunt','galley','score','shore','relay'].map(k=>'#tune='+k));
 for(const [,hash,img] of cards){
  a.ok(E.coast(hash,P)?.record);a.ok(fs.statSync(path.join(base,img)).isFile())
 }
});
