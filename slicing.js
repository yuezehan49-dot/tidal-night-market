/* 案板按厨房的 352 × 128 画格判定，横屏和竖屏横放先统一到画布坐标。 */
((host)=>{
'use strict';
const line=n=>47+19*n;
const valid=(x,y)=>Number.isFinite(x)&&Number.isFinite(y);
function create(){
 let path=null;
 function begin(id,x,y,n,touch=true){
  if(path||!valid(x,y)||!Number.isInteger(n)||n<0||n>2||id==null||x<0||x>352||y<0||y>128)return false;
  const target=line(n),tol=touch?15:11;
  path={id,n,x,y,target,tol,max:0,low:y,progress:0,hit:false,
    aligned:Math.abs(x-target)<=tol&&y>=24&&y<=93};
  return true
 }
 function move(id,x,y){
  if(!path||id!==path.id||!valid(x,y))return false;
  const p=path,dist=Math.hypot(x-p.x,y-p.y);
  p.max=Math.max(p.max,dist);
  if(p.hit)return true;
  if(Math.abs(x-p.target)>p.tol||p.low-y>8)p.aligned=false;
  p.low=Math.max(p.low,y);
  const end=Math.max(100,p.y+13);
  p.progress=p.aligned?Math.max(0,Math.min(1,(y-p.y)/(end-p.y))):0;
  if(p.progress>=1)p.hit=true;
  return true
 }
 function end(id,x,y){
  if(!path||id!==path.id)return null;
  const ok=move(id,x,y),p=path;path=null;
  if(!ok)return null;
  return p.hit?'slice':p.max<=5?'tap':'retry'
 }
 function cancel(id){
  if(!path||id!=null&&id!==path.id)return false;
  path=null;return true
 }
 return {begin,move,end,cancel,get path(){return path}}
}
const api={create,line};
if(typeof module!=='undefined')module.exports=api;else host.TideSlicing=api
})(globalThis);
