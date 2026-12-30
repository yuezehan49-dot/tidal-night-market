/* 净海后六尾回游鱼共享航线与队形。仍是普通鱼群中的六个个体，捕走的不再入镜。 */
((root)=>{
'use strict';
const {sin,cos,PI,min,max,hypot,round}=Math,T=2*PI;
const routes={
 D:{name:'双行',kinds:[0,1,0],y:187,tide:14,drift:25,period:10,
  form:[[-51,-15],[0,-20],[51,-24],[51,15],[0,20],[-51,24]]},
 B:{name:'灯环',kinds:[1,2,0],y:354,tide:12,drift:49,period:9,
  form:[[54,0],[27,-26],[-27,-26],[-54,0],[-27,26],[27,26]]},
 C:{name:'浪花',kinds:[1,2,3],y:504,tide:11,drift:68,period:8,
  form:[[-49,-23],[-3,-26],[47,-11],[49,23],[3,26],[-47,11]]}
};
const number=6;
function create(s,fish,options){
 const pack=fish.filter(f=>f.migrant!=null);
 if(pack.length!==number||options.firstNet)return null;
 const route=routes[s.zone];
 const a={zone:s.zone,route,pack,x:320,y:route.y,n:number,tight:false,scale:1,word:'',phase:0,rate:options.relaxed?.78:1};
 move(a,0);return a
}
function move(a,elapsed){
 if(!a)return;
 const r=a.route,t=elapsed*a.rate;
 const wave=t*T/r.tide,f=t*T/r.period+.2;
 // 海面下方留出整幅取景窗。三处回游水层的横游方向、张合节拍和队形不同。
 const x=a.x=320+133*sin(wave),y=a.y=r.y+r.drift*sin(.5*wave+.3);
 a.depth=round((y-60)/21);
 const scale=a.scale=1+1.62*Math.pow((1+cos(f))*.5,1.45);
 a.tight=scale<=1.10;a.word=a.tight?'靠拢了':sin(f)>=0?'聚拢中':'散开中';
 a.n=0;a.phase=f;
 for(const o of a.pack){
  if(o.caught)continue;
  const j=o.migrant,[u,v]=r.form[j];
  const progress=wave+.055*j;
  const off=t*1.4+j*1.98;
  o.x=x+u*scale+2.5*sin(off);
  o.y=y+v*scale+2.4*cos(off);
  o.dir=cos(progress)<0?-1:1;
  a.n++
 }
}
function follow(a,s){
 if(!a||!a.n)return null;
 // 与队形等高，给画面中心留出位置。低速跟游时按距离减速。
 const dx=a.x-56-s.x,dy=a.y-s.worldY;
 const gain=max(24,hypot(dx,dy));
 return {stop:true,dx:dx/gain,dy:dy/gain}
}
function glimmer(c,x,y,t,index){
 c.save();c.fillStyle='#71ffed';
 const u=round(x+6*sin(2.7*t+index)),v=round(y-14+1.5*cos(t*2.2+index));
 c.fillRect(u-3,v,7,1);c.fillRect(u,v-3,1,7);
 c.fillStyle='#eeffeb';c.fillRect(u-1,v-1,3,3);
 c.fillStyle='#6fe7f6';c.fillRect(u+5,v+1,2,2);c.fillRect(u-7,v-2,2,1);c.restore()
}
// 0 和 1 是旧式外观，2 和 3 留给刺豚姿势。
const style=4;
const member=a=>a[0]<4&&a[5]===style;
function proper(life,zone){
 const types=routes[zone].kinds,allowed=[0,0,0,0];
 for(const i of types)allowed[i]+=2;
 return life.every(a=>!member(a)||--allowed[a[0]]>=0)
}
const api={number,style,routes,create,move,follow,glimmer,member,proper};
if(typeof module!=='undefined')module.exports=api;else root.TideMigration=api
})(globalThis);
