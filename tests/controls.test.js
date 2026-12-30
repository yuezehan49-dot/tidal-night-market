'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {local,vector,make}=require('../controls');
test('横屏与旋转后竖屏的点选、虚拟摇杆、调味罐坐标保持一致',()=>{
 for(const [x,y]of [[0,0],[.5,.5],[1,1],[.16,.8],[275/352,.6],[304/352,.68]]){
  const wide=local({left:75,top:20,width:694,height:390},75+x*694,20+y*390);
  const tall=local({left:0,top:44,width:390,height:694},(1-y)*390,44+x*694,true);
  for(const got of [wide,tall]){
   assert.ok(Math.abs(got.x-x)<1e-8);assert.ok(Math.abs(got.y-y)<1e-8)
  }
  assert.equal(tall.x<289/352,wide.x<289/352)
 }
});
test('摇杆有中心死区，轻微偏移仍直行，斜向不加速，拖出边缘不会超限',()=>{
 assert.deepEqual(vector({x:.47,y:.45}),{dx:0,dy:0,px:50,py:50});
 assert.equal(vector({x:.96,y:.54}).dy,0);
 assert.equal(vector({x:.47,y:.01}).dy,-1);
 for(let i=-25;i<=25;i++)for(let j=-25;j<=25;j++){
  const {dx,dy,px,py}=vector({x:i/10,y:j/10});assert.ok(Math.hypot(dx,dy)<=1.0000001);
  assert.ok(Math.hypot(px-50,py-50)<=29.00001)
 }
});
test('摇杆只跟踪最初的触点，松开攻击指不会中断移动，系统取消触控时归中',()=>{
 const listeners={},e={pointerId:3,clientX:100,clientY:50,preventDefault(){}};
 const el={firstElementChild:{style:{}},classList:{add(){},remove(){}},setPointerCapture(){},addEventListener(k,fn){listeners[k]=fn},getBoundingClientRect(){return {left:0,top:0,width:100,height:100}}};
 global.document={body:{classList:{contains:()=>false}}};let stops=0;
 const pad=make(el,()=>stops++);pad.start(e);
 assert.equal(pad.dx,1);pad.start({...e,pointerId:76,clientX:0});assert.equal(pad.id,3);
 pad.release({pointerId:76});assert.equal(pad.dx,1);
 listeners.pointermove({...e,clientX:50,clientY:0});assert.equal(pad.dy,-1);
 listeners.lostpointercapture(e);assert.equal(pad.dx,0);assert.equal(pad.dy,0);assert.equal(pad.id,null);
 assert.equal(el.firstElementChild.style.left,'50%');assert.equal(stops,2);delete global.document
});
test('菜单按画面位置选按钮，旋转显示和横屏一致，不会跳向远处的斜角按钮',()=>{
 const {neighbor}=require('../controls');
 const boxes=[[40,10],[100,10],[160,10],[40,60],[100,60],[160,60],[190,310]].map(([left,top])=>({left,top,width:46,height:30}));
 const tall=boxes.map(b=>({left:360-b.top-b.height,top:b.left,width:b.height,height:b.width}));
 for(const [grid,turn] of [[boxes,false],[tall,true]]){
  for(const [index,key,expected] of [[-1,'Down',0],[0,'Right',1],[0,'Left',0],[2,'Right',2],[3,'Right',4],[4,'Up',1],[2,'Down',5],[5,'Left',4],[5,'Down',6]]){
   assert.equal(neighbor(grid,index,'Arrow'+key,turn),expected)
  }
 }
 assert.equal(neighbor([],0,'ArrowUp'),-1)
});

function testBoard(open=true){
 const pressed=[],marked=[];
 const make=disabled=>({disabled,setAttribute(key,value){
  assert.equal(key,'aria-keyshortcuts');this.code=value;marked.push(value)
 },click(){pressed.push(this.code)}});
 const fish=Array.from({length:4},(_,i)=>make(i===1));
 const extra=Object.fromEntries((open?['.ss-agenda','.ss-rush','.reg-line .action','.ss-today','.ss-recipe','.ss-decor']:['.ss-agenda','.ss-today']).map(x=>[x,make()]));
 const board={querySelectorAll:s=>s==='.stockpick'?fish:[],querySelector:s=>extra[s]};
 const keys=require('../controls').stallKeys(board);
 return {pressed,marked,key:(code,repeat=false)=>keys.keydown({code,repeat})}
}
test('红棚小摊只触发本页可用的按钮，字母键和标注一致，换料后重新关联',()=>{
 const a=testBoard(),b=testBoard();
 assert.deepEqual(a.marked.sort(),[...'1234GORTVZ']);
 for(const key of 'RVTOGZ'){
  assert.ok(a.key('Key'+key));assert.ok(a.key('Key'+key,true))
 }
 for(const key of '1234')assert.ok(b.key('Digit'+key));
 assert.deepEqual(a.pressed,[...'RVTOGZ']);assert.deepEqual(b.pressed,[...'134']);
 for(const code of ['Escape','ArrowLeft','Space','KeyE','Tab'])assert.equal(a.key(code),false)
});
test('开张前不借用其他界面按钮，未分配的数字不能误进掌勺或消耗鱼货',()=>{
 const a=testBoard(false);
 for(const key of 'RVGT')assert.equal(a.key('Key'+key),false);
 for(const key of '056789')assert.ok(a.key('Digit'+key));
 assert.deepEqual(a.pressed,[]);
 for(const key of 'OZ')assert.ok(a.key('Key'+key));
 assert.deepEqual(a.pressed,['O','Z'])
});
