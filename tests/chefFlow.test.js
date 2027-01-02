'use strict';
const test=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const C=require('../sousChef'),P=require('../model'),R=require('../rush'),E=require('./entry');
const load=(file,globals)=>vm.runInNewContext(fs.readFileSync(require.resolve('../'+file),'utf8'),globals);
const noop=()=>{},art=new Proxy({},{get:()=>noop});
const fresh=()=>{const g=E.coast('#tune=galley',P).record;P.evening(g,'night');return g};
test('分工选择保留手动，厨师页面支持暂停、失焦、取消与从上次进度继续',()=>{
 const g=fresh(),window={TideChef:C,Port:P},dom={};
 const document={hidden:false,querySelector:k=>dom[k]??={isConnected:true,style:{},querySelector:i=>document.querySelector(k+' '+i)}};
 load('sousChefUI.js',{window,document});
 let content,selected,player,closed=0,saved=0;const buttons=new Map(),output=[];
 const ops={panel:(title,x,html)=>content=html,action:(label,fn,cls,off)=>{if(!off)buttons.set(label,fn);return label},
  bar:(...b)=>b.join(' '),icon:id=>id,hint:x=>x,save:()=>saved++,sound:noop,player:x=>player=x};
 const ticket={name:'回头客',fav:'spicy'},ui=window.TideChefUI;
 ui.choose(g,0,0,ticket,noop,w=>{selected=w},ops);
 a.match(content,/上桌 8 份/);a.match(content,/雇人做 · 8 枚/);a.match(content,/再做 3 份/);
 buttons.get('亲自掌勺')();a.equal(selected,null);buttons.get('自动做 · 免费')();a.equal(selected.mode,'auto');
 buttons.get('雇人做 · 8 枚')();a.equal(selected.mode,'hire');
 const mark={assist:{mode:'hire',ms:560}};
 const cook=restore=>ui.cook(selected,0,ticket,mark,restore,r=>output.push(r),()=>closed++,ops);
 cook(true);player.tick(4);a.equal(output.length,0);a.equal(dom['.cf-pause'].textContent,'继续');
 player.keydown({code:'KeyP'});player.tick(.5);player.pause();a.equal(mark.assist.ms,1060);a.ok(saved>0);
 player.tick(5);buttons.get('暂停')();document.hidden=true;player.tick(4);document.hidden=false;
 a.equal(output.length,0);player.keydown({code:'Escape'});player.tick(7);a.equal(closed,1);a.equal(output.length,0);
 cook(true);player.keydown({code:'KeyP'});player.tick(.73);a.equal(output.length,0);player.tick(.02);player.tick(1);
 a.equal(output.length,1);a.equal(output[0].quality,2);a.equal(output[0].taste,'spicy');a.equal(output[0].work,selected)
});
test('双灶输入、同帧支付与下一桌状态刷新走实际界面循环，暂停不走时，收摊解除按键',()=>{
 const g=fresh(),game=R.create(g,P,{dishes:[0,0,0,0]}),listeners={},paid=[];
 let frame,ui,now=0,saves=0,done=0;
 function element(){
  const children=new Map();
  return {classList:{add:noop,toggle:noop},addEventListener:(k,f)=>listeners[k]=f,removeEventListener:k=>delete listeners[k],
   getContext:()=>art,style:{},setAttribute:noop,focus:noop,remove:noop,querySelector:k=>{
    if(!children.has(k))children.set(k,element());return children.get(k)
   },querySelectorAll:k=>[0,1].map(i=>thisRef(k+i))};
  function thisRef(k){if(!children.has(k))children.set(k,element());return children.get(k)}
 }
 const window=element(),document={...element(),createElement:element};
 load('rushUI.js',{window,document,TideChef:C,Port:P,TideRush:R,TidePatience:{bar:'',paint:noop},
  TideKitchenArt:()=>art,Art:art,performance:{now:()=>now},requestAnimationFrame:f=>{frame=f;return 1},cancelAnimationFrame:noop});
 const ctx=window.createTideRush({root:{replaceChildren:x=>ui=x},game,steady:true,sound:noop,checkpoint:()=>saves++,onPay:b=>paid.push(b),onFinish:()=>done++});
 const press=code=>listeners.keydown({code,preventDefault:noop,stopImmediatePropagation:noop});
 const tick=n=>{for(let j=0;j<n;j++)frame(now+=50)};
 const [l,r]=ui.querySelectorAll('.rs-side');
 a.match(ui.innerHTML,/data-rs="auto0"/);a.equal(l.querySelector('.rs-take').hidden,false);
 press('KeyZ');a.equal(r.querySelector('[data-rs^="hire"]').disabled,true);press('KeyX');
 a.equal(game.state.stoves[1].stage,'cold');press('Digit2');a.equal(saves,2);tick(10);listeners.blur();
 const paused=game.state.time;tick(100);a.equal(game.state.time,paused);press('KeyP');
 tick(27);a.equal(paid.length,1);a.equal(paid[0].assist.mode,'hire');a.equal(l.querySelector('.rs-take').hidden,false);
 a.match(ui.querySelector('#rsMoney').textContent,/净收/);
 tick(48);a.equal(paid.length,2);a.equal(paid[1].assist.mode,'auto');a.equal(game.state.fees,8);
 const target={dataset:{rs:'auto0'}};listeners.pointerdown({button:0,preventDefault:noop,target:{closest:()=>target}});press('Digit2');
 tick(85);a.equal(paid.length,4);a.ok(game.state.ended);tick(21);
 a.equal(done,1);a.ok(!listeners.keydown);ctx.finish();a.equal(done,1)
});
