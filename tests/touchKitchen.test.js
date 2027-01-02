'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const chef=require('../sousChef'),P=require('../model'),R=require('../rush'),E=require('./entry');
const noop=()=>{},art=new Proxy({},{get:()=>noop});
// 模拟绘图表面，保留实际灶台输入、计时、调味与结账。
function surface(events){
 return function node(){
  const children=new Map(),get=k=>{if(!children.has(k))children.set(k,node());return children.get(k)};
  const classList={add:noop,toggle:noop,remove:noop};
  return {classList,parentElement:{classList},dataset:{},style:{},setAttribute:noop,focus:noop,remove:noop,
   insertAdjacentHTML:noop,replaceChildren(el){this.child=el},
   addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k],getContext:()=>art,
   querySelector:get,querySelectorAll:k=>[get(k+'0'),get(k+'1')]}
 }
}

function kitchen(){
 const g=E.coast('#tune=galley',P).record;P.evening(g,'night');
 const game=R.create(g,P,{dishes:[0,0,0,0]}),events={},bills=[],grabs=[];
 let now=0,frame,kept=0;
 const node=surface(events),window=node(),document={...node(),createElement:node};
 vm.runInNewContext(fs.readFileSync(require.resolve('../rushUI'),'utf8'),{window,document,TideChef:chef,Port:P,TideRush:R,
  TidePatience:{bar:'',paint:noop},TideKitchenArt:()=>art,Art:art,performance:{now:()=>now},
  requestAnimationFrame:f=>{frame=f;return 1},cancelAnimationFrame:noop});
 const ui=window.createTideRush({root:node(),game,steady:true,onPay:b=>bills.push(b),onFinish:noop,sound:noop,checkpoint:()=>kept++});
 function send(cmd,id,ev='pointerdown',opts={}){
  const target={dataset:{rs:cmd},closest:()=>target,setPointerCapture:n=>grabs.push(n)};
  events[ev]({button:0,preventDefault:noop,stopPropagation:noop,target,pointerId:id,pointerType:'touch',detail:0,...opts})
 }
 const tick=n=>{for(let i=0;i<n;i++)frame(now+=50)};
 const resume=()=>events.keydown({code:'KeyP',preventDefault:noop,stopImmediatePropagation:noop});
 return {send,tick,events,grabs,bills,s:game.state,resume,stored:()=>kept,close:ui.finish}
}
test('左灶按住升温后再触同一个键不会提前出菜，右灶和调味仍可独立操作',()=>{
 const {send,tick,grabs,bills,s}=kitchen();
 send('use0',1);tick(30);a.ok(s.stoves[0].heat>.12);
 send('use0',2);send('use0',2,'pointerup');send('use0',3);send('use1',4);send('season0',5);
 a.deepEqual(grabs,[1,4,5]);a.equal(bills.length,0);a.equal(s.stoves[1].stage,'hot');a.equal(s.stoves[0].taste,'spicy');
 send('use0',1,'pointerup');send('use0',1,'click');a.equal(bills.length,0);
 send('use0',6);a.equal(bills.length,1);a.equal(bills[0].pot,0);a.equal(s.stoves[1].stage,'hot')
});
test('双灶丢失捕获、系统取消、转屏后均可重新触摸，重复暂停只保留一次进度',()=>{
 const {send,tick,s,events,resume,stored,close}=kitchen();
 send('season0',4);a.equal(s.stoves[0].taste,'spicy');
 send('season0',4,'pointercancel');send('season0',4);a.equal(s.stoves[0].taste,'light');
 send('season0',4,'lostpointercapture');send('season0',5);a.equal(s.stoves[0].taste,'spicy');
 send('auto0',7);tick(10);
 const start=s.time,before=stored();events['tide-turn']();events.blur();events.pagehide();tick(150);send('use1',9);
 a.equal(s.time,start);a.equal(stored(),before+1);a.equal(s.stoves[1].stage,'cold');a.equal(s.receipts.length,0);
 resume();send('use1',9);a.equal(s.stoves[1].stage,'hot');tick(80);a.equal(s.receipts.length,1);
 close();a.ok(!events['tide-turn']);a.ok(!events.pagehide)
});
test('按键与辅助操作的无指针点击仍生效，系统补发的触屏点击不重复调味',()=>{
 const {send,s}=kitchen();
 send('season1',1);send('season1',1,'pointerup');send('season1',1,'click');
 a.equal(s.stoves[1].taste,'spicy');
 send('season1',-1,'click',{pointerType:''});a.equal(s.stoves[1].taste,'light');
 send('season1',1,'click',{detail:1,pointerType:'mouse'});a.equal(s.stoves[1].taste,'light')
});
test('手动翻面时转屏或切后台会停住火候和耐心，轻微调整窗口不打断，继续后恢复一次',()=>{
 const events={},node=surface(events),root=node(),document={...node(),createElement:node},stored=[];
 let now=0,frame,waited;
 const window={...node(),Art:art,TideStovetop:require('../stovetop'),TideSlicing:require('../slicing'),
  TidePatience:{bar:'',paint(el,limit,time){waited=time}}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../kitchen'),'utf8'),{window,document,
  performance:{now:()=>now},requestAnimationFrame:f=>{frame=f;return 1},cancelAnimationFrame:noop});
 const ui=window.createKitchen({root,dish:0,fish:0,guest:{id:'old',name:'客人',request:'清淡'},steady:true,
  patience:60,waitMs:850,practice:{part:'heat',phase:.15},onPractice:(p,ms)=>stored.push([p.phase,ms])});
 const tick=n=>{for(let i=0;i<n;i++)frame(now+=50)};
 const resume=()=>events.keydown({code:'KeyP',preventDefault:noop,stopPropagation:noop});
 const meter=root.child.querySelector('.kt-pointer'),cover=root.child.querySelector('.kt-break');
 resume();events.resize();a.equal(cover.hidden,true);tick(4);
 for(const reason of ['tide-turn','pagehide']){
  const at=meter.style.left,seconds=waited,count=stored.length;
  events[reason]();events.blur();a.equal(cover.hidden,false);tick(64);
  a.equal(waited,seconds);a.equal(meter.style.left,at);a.equal(stored.length,count+1);
  a.equal(stored.at(-1)[1],Math.floor(seconds*1000));
  resume();tick(2);a.notEqual(meter.style.left,at);a.ok(Math.abs(waited-seconds-.1)<1e-8)
 }
 ui.destroy();a.ok(!events['tide-turn']);a.ok(!events.pagehide)
});
