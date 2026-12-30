/* 在原栈桥透视上搭棚沿、两盏小灯、牌匾与桌围。预览和正式营业共用。 */
window.TideStallArt=(()=>{
'use strict';
const color=[null,
 {edge:'#142b4a',dark:'#11517a',mid:'#1e91ae',light:'#7fe1d9',pale:'#ffefd2',warm:'#ffcb59',glow:'#74eeff'},
 {edge:'#422535',dark:'#9e472a',mid:'#ff8f20',light:'#ffd44a',pale:'#fff4c6',warm:'#75ac58',glow:'#ffbd44'},
 {edge:'#371932',dark:'#a52854',mid:'#ee5766',light:'#ffa494',pale:'#ffefd0',warm:'#fda14d',glow:'#ff826e'}
];
function dress(c,view,set,t,period){
 if(!set?.some(Boolean))return;
 const {r,star,light}=view,night=period==='night',dusk=period==='dusk';
 const [cloth,bulb,sign,hem]=set;
 c.save();
 const diamond=(x,y,i,col)=>{for(let k=-i;k<=i;k++){const w=i-Math.abs(k);r(x-w,y+k,w*2+1,1,col)}};
 function sprig(x,y,o){
  r(x-1,y-4,3,9,o.pale);r(x-4,y-1,9,3,o.pale);
  for(const k of [-1,1]){r(x+k*3-1,y-3,3,2,o.pale);r(x+k*3-1,y+2,3,2,o.pale)}
  r(x-1,y-1,3,3,o.warm)
 }
 if(cloth){
  const o=color[cloth];
  // 顶杆和沿棚倾斜的缝线。最左与最右各留一条原来红棚的边。
  r(196,126,157,10,o.edge);r(209,106,146,3,o.edge);
  for(let k=0;k<18;k++){
   const l=Math.floor(12*(1-k/18)),w=155-l,y=109+k;
   r(197+l,y,w,1,o.mid);
   for(let j=0;j<10;j++){
    const x=197+l+Math.round(j*w/10),x1=197+l+Math.round((j+1)*w/10);
    if(j%2===0)r(x,y,x1-x,1,o.pale);
    r(x,y,2,1,j%2===0?o.light:o.dark);r(x1-1,y,1,1,'#40234a5c')
   }
  }
  r(209,109,143,2,'#54204565');r(197,124,155,2,'#fff3bd91');
  r(197,125,155,1,'#20142a48');
  for(let j=0;j<10;j++){
   const x=197+Math.round(j*15.5),w=Math.round(197+(j+1)*15.5-x);
   const fill=j%2?o.dark:o.light;
   r(x,127,w,9,o.edge);r(x+2,136,w-3,2,o.edge);r(x+1,127,w-1,7,fill);r(x+2,134,w-3,2,fill);
   r(x+1,127,w-1,1,o.pale);r(x+1,129,2,5,'#fffad14a');r(x+w-2,129,1,5,'#1c112a40');
   if(cloth===3&&j%2===1)sprig(x+8,132,o);
   if(cloth===1){r(x+5,132,5,1,o.pale);r(x+3,131,3,1,o.pale);r(x+10,131,3,1,o.pale)}
   if(cloth===2){r(x+7,130,3,5,o.pale);r(x+5,131,7,3,o.pale);r(x+6,129,3,1,'#386143')}
  }
 }
 if(bulb){
  const o=color[bulb];
  for(const j of [0,1]){
   const sway=Math.round(Math.sin(t*2.1+j*1.4)*1.5);
   const bx=j?320:222,x=bx+sway,y=151+Math.round(Math.sin(t*2+j)*1.2);
   r(bx-1,134,3,5,o.edge);r(bx,135,1,4,o.warm);
   r(x-1,139,3,7,o.edge);r(x,139,1,6,o.warm);
   light(x,y,(night?38:dusk?28:20)+Math.sin(t*2.3+j)*2.4,o.glow+(night?'d8':dusk?'a8':'76'));
   r(x-5,y-10,11,2,o.edge);r(x-3,y-8,7,1,o.warm);
   if(bulb===1){
    for(let i=0;i<9;i++){
     const w=Math.round(Math.sqrt(77-(i-8)**2));
     r(x-w,y-7+i,2*w+1,1,o.edge);if(i>0)r(x-w+1,y-7+i,2*w-1,1,i<6?o.light:o.mid)
    }
    for(let n=0;n<4;n++){
     for(let i=0;i<8+(n%2)*4;i++){
      const dx=x-6+n*4+Math.sin(t*3+n+i*.61)*1.5;
      r(dx,y+i+2,2,1,i%5===0?o.pale:o.light)
     }
    }
    r(x-3,y-4,3,5,o.pale);r(x,y-5,3,2,o.pale)
   }else if(bulb===2){
    const fruit=(z,w,v,h)=>{r(x-w,y+z,w*2+1,h,v)};
    fruit(-7,5,o.edge,15);fruit(-5,8,o.edge,11);fruit(-6,5,o.mid,13);fruit(-4,7,o.mid,9);
    fruit(-4,5,o.light,8);fruit(-3,3,o.pale,6);
    r(x+1,y-9,6,3,'#92cc62');r(x+5,y-10,4,2,'#538d4b');r(x-2,y+8,5,2,o.edge);r(x,y+10,2,6,o.mid)
   }else{
    diamond(x,y,10,o.edge);diamond(x,y,9,o.mid);diamond(x,y,7,o.light);diamond(x,y,4,o.pale);
    r(x-2,y+8,5,3,o.dark);for(let i=-1;i<=1;i++)r(x+i*2,y+11,1,5-Math.abs(i),o.pale);
    star(x-5,y-3,o.pale,2)
   }
   if(night||dusk)light(x,y,16,o.pale+'76')
  }
 }
 if(sign){
  const o=color[sign],x=272,y=149;
  for(const k of [-1,1]){
   r(x+27*k,131,2,10,o.edge);r(x+27*k,132,1,7,o.warm);
   r(x+31*k-1,y-7,4,15,o.edge)
  }
  r(x-30,y-9,61,22,'#1c102989');r(x-31,y-10,63,21,o.edge);
  r(x-30,y-9,61,19,'#f0b55b');r(x-29,y-8,59,17,o.dark);r(x-28,y-7,57,15,o.edge);
  r(x-28,y-7,57,1,'#fff0ba55');
  for(const k of [-1,1]){
   r(x+25*k,y-6,1,13,o.warm);diamond(x+k*21,y,1,o.pale);
   r(x+28*k,y-8,2,2,'#fff4c2');r(x+28*k,y+7,2,2,'#fff4c2');
  }
  if(sign===1){Art.fish(c,0,x,y,1,.8,.93);star(x+13,y-4,o.pale,1)}
  if(sign===2){
   r(x-12,y-4,25,9,o.mid);r(x-10,y-6,21,13,o.light);
   Art.icon(c,'dish0',x,y,1.12)
  }
  if(sign===3){
   r(x-6,y,13,5,o.light);r(x-4,y-2,9,3,o.light);r(x-3,y+4,7,2,o.pale);
   for(const dx of [-10,-4,4,10])diamond(x+dx,y-(Math.abs(dx)>5?1:5),2,o.light)
  }
 }
 if(hem){
  const o=color[hem];
  for(let i=0;i<4;i++){
   const x=227+30*i;
   r(x,186,27,15,o.edge);r(x+1,188,25,12,o.dark);r(x+1,189,25,1,o.pale);
   r(x+2,190,2,10,'#fffad126');r(x+24,190,2,10,'#170d2444');
   for(let j=0;j<6;j++)r(x+3+j*4,200,2,2,o.light);
   if(hem===1){
    for(let j=0;j<23;j++){const y=194+Math.sin(j*.5)*2;r(x+2+j,y,1,2,o.light);r(x+2+j,y+2,1,1,o.pale)}
   }else if(hem===2){
    for(const k of [-1,0,1]){diamond(x+13+k*7,195,3,o.mid);r(x+13+k*7,191,2,2,o.warm)}
   }else{sprig(x+13,195,o);diamond(x+4,195,1,o.pale);diamond(x+22,195,1,o.pale)}
  }
  r(224,184,122,4,'#472733');r(225,185,120,2,'#ffce79');r(226,185,117,1,'#fff1bd')
 }
 c.restore()
}
return {dress}
})();
