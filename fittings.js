/* 红棚摊布置。试搭只生成报价，确认时复核全部部件，钱不够时原样返回。 */
((root)=>{
'use strict';
const ledger=typeof module!=='undefined'?require('./ledger'):root.TideLedger;
const themes=['老样子','蓝湾','柑橘','夜樱'];
const racks=[
 ['棚沿',['旧红棚','蓝白浪纹','青柠条纹','樱红花布'],[0,45,60,72]],
 ['挂灯',['旧铜灯','水母灯','橘子灯','星月灯'],[0,32,48,56]],
 ['招牌',['不挂匾','银鳞木匾','煎鱼圆牌','猫爪招牌'],[0,36,42,65]],
 ['桌围',['原木色','海浪桌围','蜜柑桌围','樱花桌围'],[0,25,35,44]]
];
const style=v=>Array.isArray(v)&&v.length===4&&Array.from(v).every(n=>Number.isInteger(n)&&n>=0&&n<=3);
const fresh=()=>({arranged:[0,0,0,0],owned:[1,1,1,1]});
const has=(g,r,i)=>!!(g.fittings.owned[r]&(1<<i));
function read(v,g){
 const fail=()=>{throw new TypeError('摊位装饰记录不完整')};
 if(!v||!style(v.arranged)||!Array.isArray(v.owned)||v.owned.length!==4||
    !Array.from(v.owned).every(n=>Number.isInteger(n)&&n>=1&&n<=15&&(n&1)&&
     ((g.shop&&g.served)||n===1))||v.arranged.some((n,r)=>!(v.owned[r]&(1<<n))))fail();
 return {arranged:v.arranged.slice(),owned:v.owned.slice()}
}
function quote(g,set){
 if(!g.shop||!g.served||!style(set))return null;
 let cost=0;
 const buys=[],changed=[];
 set.forEach((n,r)=>{
  if(n!==g.fittings.arranged[r])changed.push(r);
  if(has(g,r,n))return;
  const item=racks[r],price=item[2][n];cost+=price;
  buys.push({r,n,price,name:item[1][n]})
 });
 return {cost,buys,changed,left:g.coins-cost,afford:g.coins>=cost}
}
function apply(g,set,agreed){
 const q=quote(g,set);
 if(!q||!q.afford||!q.changed.length||agreed!==q.cost)return false;
 ledger.cash(g,'fittings',q.cost);
 for(const {n,r} of q.buys)g.fittings.owned[r]|=1<<n;
 g.fittings.arranged=set.slice();
 return q
}
const api={themes,racks,fresh,read,quote,apply,has};
if(typeof module!=='undefined')module.exports=api;else root.TideFittings=api
})(globalThis);
