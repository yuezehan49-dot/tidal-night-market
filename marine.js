/* 海里、岸钓和图鉴共用的像素模型。背线、腹线与各片鱼鳍按骨架生成，
   每个姿态只栅格化一次。视觉运动不回写游戏中的位置或捕鱼判定。 */
((root)=>{
'use strict';
const {sin,cos,PI,abs,round,min,max,floor,ceil,sqrt,hypot}=Math;
const TAU=PI*2,frames=12,half=44,high=26,W=half*2,H=high*2;
const ink=0x121d37,snow=0xfffce8,mint=0xb4fffb,glint=0xffffff,midnight=0x102f44;
const clamp=(v,a,b)=>min(b,max(a,v));
const common=[0,4,32,33]; // 月光鱿、金灯鱼属于普通渔场，不占据深潜图鉴编号。
// 暗部、背色、侧身、腹部、鳍、亮纹。尺寸从尾柄到嘴，尾鳍单独建模。
const species=[
 ['shad',24,5,'17365f 196a9d 60ccea e7ffff 367cc5 ffdb60'],
 ['sardine',23,4,'1e3565 195696 6ed4c5 c6f5fd 3c8d9d 97f8ec'],
 ['crab',0,0,'133556 176077 21b699 72f3d3 187282 ffd277'],
 ['goby',23,5,'552637 883b47 c56a4a ffc485 f8894a fff3c4'],
 ['bream',26,8,'812238 c7373a ff7940 ffda92 ffad25 8dfff7'],
 ['scad',27,5,'004566 018573 4bdeb6 bfffd4 1a9584 ffe37e'],
 ['clown',21,7,'902b41 d44427 ff8a30 ffd77e f86425 fffdea'],
 ['eel',36,5,'1a3053 247183 4cb6a5 b2efc7 ffe040 fff6bc'],
 ['mackerel',28,5,'143563 2358a7 57bde7 dcf4ff 3290b9 141e58'],
 ['flat',26,7,'614873 98889f e6ddc4 ffffeb 97c9cd ffceb1'],
 ['oriole',22,9,'a5433e db6426 ffc019 fff491 f29428 fffbbc'],
 ['octopus',0,0,'332261 603993 a568d6 ebb1ff 9340ae ffdd8c'],
 ['grouper',27,8,'602e42 994343 e88a45 ffda99 db6842 60243b'],
 ['perch',29,6,'1d335d 345b99 82bde5 e9fcff 5096b6 023453'],
 ['belt',46,4,'143164 336cbe 93d0fa f3ffff 2ea4c3 ffeed2'],
 ['crown',25,9,'7e2a39 b04d28 ffb227 ffe584 ed6422 fffbc8'],
 ['ruby',26,7,'631435 b21b45 f45351 ffa876 e4383b ffdda5'],
 ['sword',30,5,'15254c 213f8a 3275bc b6eafe 4861a7 6cfffa'],
 ['cuttle',0,0,'3c1b59 74387e c86dd0 f7b5f7 9946a5 fffbcd'],
 ['puffer',20,9,'213250 2c5c68 34a696 b4ffdf 396e80 ffe488'],
 ['salmon',30,7,'872444 bc4e43 fa9856 ffe69e d54835 fff386'],
 ['tuna',30,6,'0b214d 113685 317dc4 c5ecff 1653a4 ffe663'],
 ['glass',0,0,'1f4377 2b79ac 51dbe1 c0fff4 47b3ca ffffb1'],
 ['star',25,8,'25235a 463394 7765d0 dbbaf9 40b4dc 60fff3'],
 ['ghost',42,5,'1d214d 34336c 69429d c794d6 724fbf 7df1fe'],
 ['kingCrab',0,0,'6f1935 ac2f36 f44929 ffb266 ff7638 fff3b6'],
 ['angler',25,10,'231b4d 382061 76479a d780b5 b54165 ffe870'],
 ['living',29,7,'182551 17426c 296da7 65baca 428499 ffe394'],
 ['oarfish',51,5,'712243 be4836 ff9540 ffee9c f32a53 fff7aa'],
 ['horse',0,0,'31175d 7b35ab f36ac3 ffdee4 7787ff 6dffea'],
 ['ray',0,0,'0f2457 164186 196eb1 39bccd 4650a4 83fff6'],
 ['dragon',28,9,'702634 c24427 fa9e2d ffe384 f57336 6bf4d5'],
 ['moon',0,0,'3b235e 6d45ab a179e3 ffd3ff dc91ec fffbbb'],
 ['lamp',23,7,'75352d b65c19 f9ac25 ffea83 ffa923 fffff1']
].map(([name,len,height,col],id)=>{
 const [dark,back,side,light,fin,mark]=col.split(' ').map(s=>parseInt(s,16));
 return {name,id,len,height,dark,back,side,light,fin,mark}
});
const mix=(a,b,v)=>{
 const k=round(256*clamp(v,0,1)),i=256-k;
 return ((((a&0xff00ff)*i+(b&0xff00ff)*k)>>>8)&0xff00ff)|((((a&0xff00)*i+(b&0xff00)*k)>>>8)&0xff00)
};
function raster(){
 const cell=new Uint32Array(W*H),at=(x,y)=>(round(y)+high)*W+round(x)+half;
 const dot=(x,y,col)=>{cell[at(x,y)]=col};
 const r=(x,y,w,h,col)=>{
  const k=at(x,y);w=round(w);h=round(h);
  for(let j=0;j<h;j++)cell.fill(col,k+W*j,k+W*j+w)
 };
 function line(x,y,u,v,col,size=1){
  const n=max(1,ceil(max(abs(u-x),abs(v-y))));
  for(let i=0;i<=n;i++)r(x+(u-x)*i/n,y+(v-y)*i/n,size,size,col)
 }
 function oval(x,y,a,b,col){
  b=max(0,round(b));
  for(let j=-b;j<=b;j++){
   const w=round(a*sqrt(1-(j/(b+.26))**2));r(round(x)-w,round(y)+j,w*2+1,1,col)
  }
 }
 function eye(x,y,iris,large=false){
  const b=large?3:2;
  oval(x,y,b,b,ink);oval(x,y,b-1,b-1,iris);
  if(large){
   oval(x+.6,y,1,1,ink);dot(x,y-1,glint);dot(x-1,y-1,glint);dot(x-1,y+1,mint)
  }else{
   dot(x,y,ink);dot(x+1,y,mix(iris,ink,.48));dot(x-1,y-1,glint);
   dot(x,y-1,mix(iris,ink,.36));dot(x,y+1,mix(iris,snow,.42))
  }
 }
 function finish(shadow){
  let x0=W,y0=H,x1=0,y1=0;
  const out=new Uint32Array(W*H);
  for(let i=W+1;i<cell.length-W-1;i++){
   const a=cell[i];
   if(!a&&!cell[i-1]&&!cell[i+1]&&!cell[i+W]&&!cell[i-W])continue;
   out[i]=shadow?midnight:a||ink;
   const x=i%W,y=floor(i/W);
   x0=min(x,x0);y0=min(y,y0);x1=max(x,x1);y1=max(y,y1)
  }
  const w=x1-x0+1,h=y1-y0+1,pixels=new Uint32Array(w*h);
  for(let j=0;j<h;j++)pixels.set(out.subarray((y0+j)*W+x0,(y0+j)*W+x1+1),j*w);
  return {pixels,w,h,x:x0-half,y:y0-high}
 }
 return {dot,line,eye,oval,r,finish}
}
// 鳍骨扇开。膜与鳍条分别上色，边缘不依赖轮廓描边。
function finRay(p,x,y,u,v,width,a,b,light){
 const len=max(1,round(hypot(u-x,v-y))),nx=(v-y)/len,ny=(x-u)/len;
 for(let i=1;i<=len;i++){
  const k=i/len,w=width*sqrt(k)*(1-k*.68),dx=x+(u-x)*k,dy=y+(v-y)*k;
  p.line(dx-nx*w,dy-ny*w,dx+nx*w,dy+ny*w,mix(a,b,k));
  p.dot(dx+nx*w,dy+ny*w,light);p.dot(dx,dy,k>.24?a:b)
 }
}
function luminous(p,x,y,size,col,hot){
 p.oval(x,y,size+1,size+1,0x844730);
 p.oval(x,y,size,size,col);p.oval(x-.6,y-.4,size-1,size-1,hot?glint:0xffe487);
 if(hot){p.dot(x-size-2,y,snow);p.dot(x,y-size-2,snow);p.dot(x+size+2,y,snow)}
}
function crown(p,x,y,m,phase){
 const {line,r}=p;
 for(const d of [-1,0,1]){
  line(x+2*d,y,x+4*d,y-(d?4:6),m.dark,2);line(x+2*d,y,x+4*d,y-(d?4:6),0xffb72f);
  r(x+4*d-1,y-(d?5:7),2,2,snow)
 }
 r(x-4,y-1,9,2,0xffb438);r(x-1,y-3,3,3,0xe0184b);
 p.dot(x-1,y-3,phase<3?snow:0xff94a4)
}
function lure(p,m,phase,x,high,root){
 const dark=m.name==='angler',tip=high+round(3+sin(phase*TAU/frames));
 for(let i=0;i<=16;i++){
  const a=i/16,u=root+(x-root)*a,y=high+round((1-2*a)**2*(i<8?7:4));
  p.r(u,y,1,2,m.back);p.dot(u,y,m.mark)
 }
 luminous(p,x,tip,dark?3:2,m.mark,phase%6<3)
}

// 柔性尾柄带动上下尾叶。前段近似刚性，波幅向尾端增加。
function swimmer(p,m,phase,bank){
 const {dark,back,side,light,fin,mark,name:n}=m;
 const {dot,r,line,eye,oval}=p,theta=phase*TAU/frames;
 const turn=bank===1?.74:1,w=round(m.len*turn),h=m.height;
 const short=n==='goby'||n==='clown'||n==='living'||n==='puffer'||n==='grouper';
 const fork=n==='tuna'||n==='mackerel'||n==='sardine'||n==='sword'||n==='shad';
 const large=h>=9||n==='ruby'||n==='goby';
 const snout=ceil(w/2)+(n==='sword'?0:2),tail=snout-w;
 const spine=u=>round((1-u)**1.66*sin(theta+3.2*u)*1.87+(n==='salmon'?-1.2*u:0));
 const curve=u=>{
  const g=n==='puffer'||n==='lamp'||n==='angler'?1.5:fork?1.06:1.21;
  return sin(PI*u**g)**(n==='clown'||n==='puffer'?.56:.77)
 };
 const top=u=>spine(u)-round(1+(h-1)*curve(u)*(n==='flat'?.78:1));
 const bot=u=>spine(u)+round(.8+(h-.85)*curve(min(1,u*.97))*(n==='bream'||n==='perch'?.87:1));
 // 尾鳍有自己的滞后。它侧向拍动时露出的膜宽也会变化。
 const beat=sin(theta-1.17),tip=round((fork?8:short?6:7)*turn-1.25*beat*beat);
 const edge=round(min(9,h*.54+3.32)+(fork?1:0));
 const caudal=n==='scad'||n==='oriole'||n==='sardine'?mark:fin;
 for(let j=-edge;j<=edge;j++){
  const v=abs(j/edge),a=short?sqrt(1-v*v):fork?v:powEase(v);
  const l=round(tip*(short?.74+.26*a:.39+.61*a)),dx=tail-l;
  const y=round(j+spine(0)+beat*1.95);
  const head=tail-round(v*tip*.55);
  line(dx,y,head,y,mix(dark,caudal,.68+.26*v));
  if(j%3===0||j===0)line(tail,spine(0),dx,y,mix(caudal,back,.48));
  dot(dx,y,v>.48?mix(light,caudal,.4):back);
  if(v>.84)dot(dx+1,y,snow)
 }
 // 前后背鳍的棘与软条
 const comb=['bream','grouper','perch','ruby','oriole','crown','dragon','living','star'].includes(n);
 const spread=round(sin(theta)),from=round(w*(comb?.17:.26)),to=round(w*(n==='sword'?.62:.69));
 for(let i=from;i<=to;i++){
  const v=(i-from)/(to-from),u=i/w,b=top(u),x=tail+i;
  const a=n==='sword'?12:n==='tuna'?7:comb?5:4;
  const rise=n==='sword'?v:n==='shad'||n==='scad'?sin(v*PI*.89)*.78:v<.68?v*1.4:1.83-v*1.35;
  const dy=round(max(1,(comb?.41+.51*sin(v*2.89):rise)*a+spread*.69-(comb?i%3:0)));
  line(x,b+1,x-2,b-dy,fin,2);line(x,b,x-2,b-dy,i%3===1?light:mix(fin,back,.51));
  if(comb){
   dot(x-2,b-dy,i%3?fin:light);
   if(i%3===0&&i<to-1)line(x-2,b-dy,x-3,b-dy-1,mix(fin,light,.6))
  }
 }
 const end=tail+round(w*.43);
 finRay(p,end,bot(.43)-1,end-5,bot(.43)+2+spread,2,back,fin,light);
 if(n==='mackerel'||n==='tuna'||n==='scad'||n==='sword'){
  for(let j=0;j<4;j++)for(const d of [-1,1]){
   const k=(j*2+1)/w;
   const y=d===1?bot(k):top(k);
   line(tail+j*2+1,y,tail+j*2,y+d*2,n==='tuna'?mark:fin)
  }
 }
 // 圆弧截面由上到下折成几档色阶，镜面反光沿侧线缓慢滑过。
 const shine=.44+.24*sin(theta),belly=mix(light,snow,.67);
 for(let i=0;i<=w;i++){
  const u=i/w,x=tail+i,y0=spine(u),a=top(u),b=bot(u);
  for(let y=a;y<=b;y++){
   const v=(y-y0)/max(1,y<y0?y0-a:b-y0);
   let col=v<-.88?dark:v<-.67?back:v<-.25?mix(back,side,.67):
    v<.22?side:v<.49?mix(side,light,.6):v<.79?light:v<1?belly:mix(light,back,.52);
   if(v<-.43&&v>-.86&&u>.13&&u<.84&&y>a&&i%7!==0)col=mix(col,light,.29);
   if(u<.73&&u>.08&&abs(v)<.55){
    const row=(y+12)>>1;
    if(!(y%2)&&(i+row)%3===0)col=mix(col,light,.29);
    if(y%2&&(i+row)%3===1)col=mix(col,dark,.19)
   }
   if(n==='shad'||n==='sardine'||n==='scad'){
    const stripe=y0+(u>.27&&u<.58?1:0);
    if(u<.72&&y===stripe)col=i%6===0?light:mark;
    if(n==='shad'&&v<-.22&&v>-.6&&u<.65&&(i-y)%4===0)col=0x88f5ef;
    if(n==='sardine'&&y===stripe-1&&i%4===2)col=back;
    if(n==='scad'&&i%2===0&&u<.52&&y===stripe+1)col=snow
   }else if(n==='clown'||n==='oriole'||n==='dragon'){
    const k=i+round(1.2*sin(y*.49+u*4.9)),d=min(abs(k-w*.15),abs(k-w*.45),abs(k-w*.72));
    if(d<2.2&&n==='clown')col=ink;
    if(d<1.21)col=y===a||y===b?mix(mark,dark,.35):mark;
    if(n==='oriole'&&u>.71&&abs(v)<.68&&i===w-4)col=ink
   }else if(n==='bream'||n==='ruby'||n==='crown'){
    if(n==='bream'&&u<.74&&v>-.85&&v<-.07&&i%5===0)col=mix(col,dark,.38);
    if(u<.78&&v>-.82&&v<.3&&y%3===0&&(i-y)%4===0)col=mark;
    if(n==='crown'&&y<=0&&abs(i-w*.42)+abs(y+4)<3)col=i%2?0xff8452:mark
   }else if(n==='star'||n==='living'||n==='grouper'||n==='goby'||n==='salmon'||n==='puffer'){
    const spot=((i*7+y*3+61)%13+13)%13;
    if(u<.8&&v<.28&&y>a&&spot<2)col=mark;
    if(n==='salmon'&&u<.67&&abs(y-y0)<2)col=0xde4551;
    if((n==='grouper'||n==='goby')&&u<.74&&v<.37&&(i+floor(y/2)+18)%7<3)col=mix(col,dark,.5);
    if(n==='star'&&i%7===1&&y===y0)col=snow
   }else if(n==='perch'||n==='mackerel'||n==='tuna'||n==='sword'){
    if(y<=y0&&u<.75&&(i+round(1.3*sin(y*1.31)))%4===0)col=mix(col,dark,.72);
    if(y===y0+1&&u<.79)col=n==='perch'?mark:light
   }else if(n==='lamp'||n==='angler'){
    if(n==='angler'&&v<.2&&u>.54)col=mix(col,dark,.4);
    if(u<.76&&y===bot(u)-2&&i%3===0)col=mark;
    if(v<0&&u<.71&&(i+y)%5===0)col=mix(light,side,.3)
   }else if(n==='flat'){
    if((i+y)%6===0&&v<.32)col=mark;
    if(y===b)col=snow
   }
   if(u<.81&&u>.18&&abs(u-shine)<.104&&v<-.22&&v>-.69&&(i+floor(y*.5))%3===0)col=mix(light,glint,.78);
   dot(x,y,col)
  }
 }
 // 鳃盖和胸鳍。呼吸与尾鳍的拍子错开。
 const gx=snout-round(w*.26)-1,open=round(.5+sin(theta+.9)*.48);
 for(let j=-ceil(h*.61);j<ceil(h*.64);j++){
  const u=gx+round(2*(j/h)**2)-open;
  dot(u,j,mix(back,dark,.46));dot(u+1,j,mix(light,side,.42))
 }
 const wing=round(1.8+2.5*sin(theta+.4));
 finRay(p,gx-2,0,gx-(n==='tuna'||n==='sword'?11:8),wing,2.55,dark,fin,light);
 if(n==='lamp'||n==='angler')lure(p,m,phase,snout+2,-h-7,gx-1);
 if(n==='puffer')for(let j=1;j<7;j++)for(const d of [-1,1]){
  const u=j/8,x=tail+round(u*w),y=d<0?top(u):bot(u);
  line(x,y,x-1,y+d*(2+j%2),mark)
 }
 if(n==='sword'){line(snout-1,0,snout+14,-2,back,2);line(snout,0,snout+14,-2,light)}
 if(n==='flat'){eye(snout-7,-4,mark);eye(snout-3,-2,snow)}
 else eye(snout-(large?5:4),h>=7?-2:-1,n==='shad'||n==='ruby'?0xffd244:mix(snow,mark,.52),large);
 const lip=n==='angler'?4:h>6?2:1;
 line(snout-lip-1,lip,snout,lip-1,ink);dot(snout-1,lip,snow);
 if(n==='angler'){
  for(let i=0;i<7;i++){r(snout-i-1,2,i%2?1:2,2,ink);dot(snout-i-1,i%2?4:2,snow)}
 }
 if(n==='dragon'||n==='crown'||n==='star'){
  crown(p,tail+round(w*.63),top(.63)-1,m,phase);
  if(n==='dragon'){
   for(const d of [-1,1]){
    for(let j=0;j<=8;j++){
     dot(snout-2+j,1+d*(2+sin(theta+j*.52)),mark);
     dot(tail-4-j,spine(0)+d*(edge-2+sin(theta+j*.57)*1.7),light)
    }
   }
  }
 }
}
const powEase=x=>x*(1.7-.7*x);

// 换向时短暂露出正面，左右胸鳍透视收拢，再展开到另一侧。
function face(p,m,phase){
 const {back,dark,side,fin,light,mark,name}=m,{oval,eye,r,dot}=p;
 const move=sin(TAU*phase/frames);
 const h=m.height||7,w=max(4,round(h*.79));
 const low=name==='angler'||name==='lamp';
 for(const d of [-1,1]){
  finRay(p,d*2,1,d*(w+5),move*3,3,dark,fin,light);
  finRay(p,d,3,d*4,h+3,2,dark,fin,side)
 }
 finRay(p,0,-2,3*move,-h-5,1.3,back,fin,light);
 oval(0,0,w,h,back);oval(0,1,w,h-1,side);oval(0,3,w-1,max(1,h-4),light);
 for(const d of [-1,1]){
  const eyeX=d*(w-1);
  for(let i=0;i<3;i++){
   dot(d*(w-1-i),2+i,back);dot(d*(w-2-i),2+i,mix(light,fin,.34));
   if(h>6)dot(d*(2+i),-h+2+i,i%2?light:mark)
  }
  eye(eyeX,-1,mark);
 }
 r(-2,2,5,1,dark);r(-1,3,3,1,snow);
 dot(-1,-h+2,glint);dot(0,-h+2,mint);
 if(['crown','dragon','star'].includes(name))crown(p,0,-h,m,phase);
 if(low)lure(p,m,phase,round(3*move),-h-6,-2)
}
function squid(p,m,phase,bank){
 const {dark,side,light,back,mark,fin,name}=m;
 const {line,r,dot,oval,eye}=p,theta=phase*TAU/frames,glass=name==='glass',wide=name==='cuttle',oct=name==='octopus';
 const pulse=sin(theta),stem=oct?0:bank?-3:-6;
 const w=(oct?9:glass?24:22)-(bank?6:0)-round(1.3*pulse);
 const h=(oct||wide?8:glass?5:6)+round(pulse);
 // 转向时先露出头部两侧的眼，后方外套膜与两片鳍缩短。
 if(bank===2&&!oct){
  const wing=(wide?11:9)+round(pulse),y=-4;
  for(const d of [-1,1]){
   finRay(p,d*2,-2,d*wing,y-3,3,back,fin,light);
   for(let j=0;j<4;j++){
    const reach=10-j*1.4;
    for(let i=0;i<=reach;i++){
     const u=i/reach,x=d*(3+(7-j*3)*u+1.15*sin(theta+u*5+j)*u);
     dot(x,3+i*.84,j%2?side:fin);
     if(!j&&i===reach)r(x-1,3+i*.84,2,1,mark)
    }
   }
  }
  oval(0,y-1,6,7,dark);oval(0,y-2,5,6,side);oval(0,y-5,3,2,light);
  r(-2,y-6,4,1,glint);oval(0,1,7,5,back);oval(0,0,6,4,fin);
  for(const d of [-1,1])eye(4*d,1,glass?mark:mint,true);
  if(glass)luminous(p,0,y-2,2,mark,pulse>0);
  r(-1,3,3,1,dark);dot(0,4,light);return
 }
 // 四对短腕在侧面有遮挡。两根长触腕留出水隙，腕尖的吸盘有独立摆幅。
 if(!oct){
  for(const d of [-1,1])for(let j=0;j<5;j++){
   const reach=round([16,12,10,8,6][j]*(bank?.78:1)*(wide?.87:1));
   const wave=theta+j*.8+d*.43;
   let u0=stem-1,v0=d;
   for(let i=1;i<=reach;i++){
    const u=i/reach,sweep=sin(wave-u*5.6)*u;
    const x=stem-1-i+u*u*cos(wave)*1.3;
    const y=d*((1+.46*u)*(1-j*.16)+[8.5,4.7,1.6,.55,-.4][j]*u)+sweep*(j<2?1.7:1);
    line(u0,v0,x,y,j>1?side:fin);
    if(i<=3&&j<2)dot(x,y+d,side);
    if(i>4&&i%4===1)dot(x,y,light);
    if(j===0&&i===reach){r(x-1,y-1,3,2,fin);r(x-1,y-1,2,1,mark);dot(x,y,light)}
    u0=x;v0=y
   }
  }
 }
 if(oct){
  for(let j=0;j<8;j++){
   const d=j%2?1:-1,f=floor(j/2),length=14-f-(bank?3:0);
   let u0=0,v0=1;
   for(let i=0;i<=length;i++){
    const u=i/length,a=theta*(f===1?2:1)-u*6.3+f*.81;
    const x=d*(3+f*3)*u+d*sin(u*6+theta+f)*1.7;
    const y=2+i*1.32+3*sin(a)*u-f*.52;
    if(u<.68)line(u0,v0,x,y,dark,u<.34?3:2);
    line(u0,v0,x,y,i%4===1?light:j%2?side:fin);
    if(i===length&&!f)r(x-1,y,3,2,mark);
    u0=x;v0=y
   }
  }
  oval(1,-4,9,10,back);oval(2,-6,8,8,side);
  oval(3,-9,6,4,fin);oval(5,-10,3,2,light);r(5,-11,3,1,snow);
  for(let j=0;j<6;j++)dot(-6+j*2,-8+sin(j+theta)*1.6,mark);
  eye(-3,-1,mark,true);eye(5,-1,mark,true);oval(1,3,2,2,dark);r(0,2,2,1,light);return
 }
 // 外套膜与鳍裙。玻璃鱿背部透光带比墨鱼更窄。
 for(let i=0;i<=w;i++){
  const u=i/w,x=stem+i,center=round(sin(theta-4*u)*u*1.55);
  const a=max(0,sin(PI*(.09+.91*u**1.36)));
  const b=max(1,round(h*sqrt(a)*(1-.2*u)));
  const wave=round(sin(theta-TAU*u*1.6)*1.26);
  if((wide&&u>.1)||u>.47){
   const q=round((wide?3:6)*max(0,sin((u-(wide?.1:.47))*PI/(wide?.9:.53))));
   for(const d of [-1,1]){
    const y=center+d*(b+q)+wave;
    line(x,center,x,y,i%3===1?back:fin);
    dot(x,y,i%3===0?light:side)
   }
  }
  for(let j=-b;j<=b;j++){
   const v=j/b;
   let col=v<-.86?back:v<-.54?light:v<-.29?mix(side,light,.55):v<.2?side:v<.77?back:dark;
   if(u<.26||glass)col=mix(col,fin,.16);
   if(u>.26&&abs(v)<.59&&(i+2*j+48)%6===1&&j%2===0)col=wide?dark:mark;
   if(glass&&j===0)col=i%3===0?snow:mark;
   dot(x,center+j,col)
  }
  if((i+phase)%7===0)dot(x,center-b+1,glint)
 }
 oval(stem+1,0,5,5,dark);oval(stem+1,-1,5,4,side);r(stem-1,-4,5,2,light);
 eye(stem,0,glass?mark:mint,true);
 r(stem+4,-3,1,7,back);r(stem+5,-3,1,6,light);
 if(glass)luminous(p,stem+10,0,2,mark,phase%6<3)
}
function eel(p,m,phase,bank){
 const {dark,back,side,light,fin,mark,len,name}=m;
 const {line,r,dot,oval,eye}=p,k=phase*TAU/frames,red=name==='oarfish',head=round(len*(bank?.3:.48));
 const length=bank?round(len*.64):len;
 for(let i=length;i>=0;i--){
  const a=i/length,x=head-i,y=round((red?5:6)*sin(a*7.5-k)*a**.8);
  const h=1+round((1-a**1.22)*(red?4:3));
  r(x,y-h-1,2,2*h+3,dark);
  const u=round((red?4:2)*(1-a)+sin(i*.82-k));
  r(x,y-h-u,2,u+1,fin);dot(x,y-h-u,mark);
  r(x,y-h,2,2*h+1,back);r(x,y-h+1,2,h+1,side);
  if(a>.18&&a<.97){dot(x,y,mark);dot(x,y+1,light)}
  if(i%6===phase%6)dot(x,y-1,snow);
  if(name==='eel'&&a>.77)r(x,y-1,2,2,mark);
  if(name==='ghost'&&i%4===0)dot(x,y+2,mint)
 }
 oval(head-3,0,7,5,back);oval(head-2,1,6,4,side);
 r(head-2,1,6,1,dark);dot(head+2,2,snow);eye(head-1,-1,mark);
 finRay(p,head-6,1,head-12,5+sin(k)*2,2,back,fin,mark);
 if(red){
  for(let j=0;j<3;j++){
   let x=head-3,y=-4;
   for(let i=0;i<12;i++){
    const nx=head-4-i*(.45+j*.31),ny=-4-i*(1-j*.2)+sin(i*.49+k)*1.8;
    line(x,y,nx,ny,fin);x=nx;y=ny
   }
   dot(x,y,mark)
  }
 }
}
function crab(p,m,phase){
 const {dark,back,side,light,fin,mark,name}=m;
 const {line,r,dot,oval,eye}=p,k=phase*TAU/frames,king=name==='kingCrab',w=king?12:10;
 for(const d of [-1,1]){
  const wave=sin(k+d*.85);
  for(let j=0;j<4;j++){
   const a=sin(k+j+d),x=d*(w+6-j*2),y=round(j*2+a*2);
   const end=d*(w+8-2*j+a*2);
   line(d*6,j,x,y,dark,3);line(x,y,end,y+6,back,2);
   line(d*6,j,x,y,side);line(x,y,end,y+5,light);
   r(x-1,y-1,2,2,fin);line(end,y+6,end-d,10+j,side)
  }
  const u=d*(w+5),h=-7+round(wave*2);
  line(d*6,1,u-3*d,h+3,back,5);line(d*6,1,u-3*d,h+3,fin,2);
  oval(u,h+1,5,4,dark);oval(u-d,h,5,3,side);oval(u,h-1,3,2,light);
  line(u-4*d,h,u-3*d,h-4,fin,2);line(u+3*d,h-2,u+d,h-6,side,3);
  r(u-3*d,h-5,2,2,mark);r(u+d,h-7,2,2,mark)
 }
 oval(0,2,w,7,dark);oval(0,1,w-1,6,back);oval(0,-1,w,5,side);
 oval(0,-2,w-2,3,fin);r(-5,3,11,1,light);r(-4,5,9,1,side);
 for(let j=-2;j<=2;j++){
  if(king)finRay(p,j*4,-3,j*5,-9+abs(j),2,dark,side,mark);
  dot(j*3,-2+abs(j),mark)
 }
 for(const d of [-1,1])eye(d*5,-5,light);
 r(-2,1,5,1,dark);r(-1,2,3,1,light)
}
function ray(p,m,phase,bank){
 const {dark,back,side,light,fin,mark}=m,{line,r,dot,oval,eye}=p,k=phase*TAU/frames;
 const w=bank?.75:1;
 for(let j=0;j<30;j++){
  const x=(-7-j)*w,y=round(4*sin(k-j*.28)*j/30);
  r(x,y,2,2,dark);dot(x,y,(j+phase)%8===0?snow:mark)
 }
 // 蝠鲼的头鳍、两片胸鳍与长尾，鳍尖运动迟于鳍根。
 for(const d of [-1,1]){
  const amp=sin(k+d*.4),span=round(18+3*amp);
  for(let j=span;j>=0;j--){
   const a=j/span,y=d*j,x0=round((-14+10*a-2*a*a+5*a*sin(k-2*a))*w),
    x1=round((15*(1-a)**.86+1-5*a+5*a*sin(k-2*a))*w);
   for(let x=x0;x<=x1;x++){
    const b=(x-x0)/max(1,x1-x0);
    let col=b<.12?dark:b<.3?back:b<.5?fin:b<.82?side:light;
    if(b>.15&&b<.74&&j%4===0&&(x+j)%6===1)col=mark;
    if(x===x1)col=(j+phase)%7===0?snow:mark;
    dot(x,y,col)
   }
  }
  line(w*12,d*4,w*19,d*(5+sin(k)*2),dark,2);line(w*12,d*4,w*19,d*(5+sin(k)*2),mark)
 }
 oval(5*w,0,10*w,5,back);oval(6*w,0,8*w,4,light);
 for(const d of [-1,1])eye(10*w,d*4,mark);
 line(-8,0,10*w,0,mark);r(0,-1,6,2,snow)
}
function horse(p,m,phase){
 const {back,dark,side,light,mark,fin}=m,{line,oval,dot,eye,r}=p,k=phase*TAU/frames;
 for(let j=0;j<50;j++){
  const a=j/50,b=a*TAU*1.14+1.32;
  const x=-10+(8-6*a)*cos(b)+sin(k+b),y=9+(7-5*a)*sin(b);
  oval(x,y,1,1,back);dot(x,y,light)
 }
 for(let j=1;j<8;j++)finRay(p,-5,j,-13+sin(k)*2,j*1.5-6,2,back,fin,mark);
 oval(-3,4,6,10,back);oval(-2,4,5,9,side);oval(0,4,3,7,light);
 for(let j=-1;j<10;j+=3)line(-6,j,1,j+1,fin);
 for(let j=0;j<9;j++){oval(-5+j*.9,-j-1,4,4,dark);oval(-4+j*.9,-j-2,3,4,side);dot(-3+j*.9,-j-1,light)}
 oval(4,-9,7,6,back);oval(5,-10,6,5,side);
 line(7,-10,14,-7,back,4);line(7,-10,15,-7,light,2);r(15,-7,2,3,mark);
 crown(p,3,-14,m,phase);eye(6,-10,mark,true)
}

const models=new Map();
for(const id of [11,18,22,32])models.set(id,squid);
for(const id of [7,14,24,28])models.set(id,eel);
for(const id of [2,25])models.set(id,crab);
models.set(29,horse);models.set(30,ray);
function generate(id,phase,bank=0,shadow=false){
 const p=raster(),m=species[id];
 if(!m)throw RangeError('未知海洋生物');
 const model=models.get(id)||(bank===2?face:swimmer);
 model(p,m,phase,bank);
 return p.finish(shadow)
}
const cache=new Map();
function bitmap(data){
 const {w,h,pixels}=data;
 let tile;
 if(typeof document!=='undefined'){
  tile=document.createElement('canvas');tile.width=w;tile.height=h;
  const c=tile.getContext('2d');
  if(c.createImageData&&c.putImageData){
   const img=c.createImageData(w,h),dst=img.data;
   for(let i=0;i<w*h;i++){
    const col=pixels[i];if(!col)continue;
    const n=i<<2;dst[n]=col>>>16;dst[n+1]=(col>>>8)&255;dst[n+2]=col&255;dst[n+3]=255
   }
   c.putImageData(img,0,0);return tile
  }
 }
 // 无位图的离线检查也使用相同色值与逐行像素。
 const draw=c=>{
  for(let y=0;y<h;y++)for(let x=0;x<w;){
   const col=pixels[y*w+x];let i=x+1;
   while(i<w&&pixels[y*w+i]===col)i++;
   if(col){c.fillStyle='#'+col.toString(16).padStart(6,'0');c.fillRect(x,y,i-x,1)}
   x=i
  }
 };
 if(tile){draw(tile.getContext('2d'));return tile}
 return draw
}
function cel(id,phase,bank,shadow){
 // 转身只使用两个不同的鳍姿。限制最大驻留帧数，鱼越多也只画一次相同姿态。
 if(bank)phase=phase<6?2:8;
 if(shadow){phase=0;bank=0}
 const key=id*64+bank*frames+phase+Number(shadow)*48;
 let tile=cache.get(key);
 if(!tile){
  const data=generate(id,phase,bank,shadow);
  tile={image:bitmap(data),x:data.x,y:data.y};cache.set(key,tile)
 }
 return tile
}
// 借登船演出的帧间隙，每次只准备一帧近海模型。跳过演出时仍然按需生成。
let warmed=0;
function prepare(){
 if(typeof document==='undefined'||warmed>=common.length*frames)return false;
 cel(common[warmed%common.length],floor(warmed/common.length),0,false);
 warmed++;return true
}
function paint(c,id,x,y,dir,phase,scale,bank,shadow,tilt){
 const {image,x:left,y:top}=cel(id,phase,bank,shadow);
 c.save();c.translate(round(x),round(y));c.imageSmoothingEnabled=false;
 c.scale(dir<0?-scale:scale,scale);
 if(tilt&&c.rotate)c.rotate(tilt);
 if(typeof image==='function'){c.translate(left,top);image(c)}
 else c.drawImage(image,left,top);
 c.restore()
}
const frame=t=>((floor(t*frames)%frames)+frames)%frames;
function draw(c,id,x,y,dir=1,t=0,scale=1,shadow=false){
 if(!Number.isInteger(id)||!species[id])id=0;
 paint(c,id,x,y,dir,frame(t),scale,0,shadow,0)
}
const motion=new WeakMap();
// 视觉状态只跟随一尾鱼的对象寿命。离开视野或读档后丢弃上次加速度。
function pose(f,t,id,steady=false){
 const dir=f.dir<0?-1:1;
 if(steady)return {dir,bank:0,tilt:0,phase:frame(.42+(f.phase||0))};
 let s=motion.get(f);
 if(!s||t-s.t>.35||s.t>t){
  s={x:f.x,y:f.y,dir,t,a:f.phase||0,tilt:0,turn:-Infinity};
  motion.set(f,s)
 }
 if(s.dir!==dir){s.turn=t;s.dir=dir}
 const dt=t-s.t;
 if(dt>0){
  const dx=(f.x-s.x)/dt,dy=(f.y-s.y)/dt,rate=clamp(hypot(dx,dy)/max(9,f.speed||18),.25,2.15);
  const pitch=clamp(dy/max(28,abs(dx)),-.205,.205);
  s.tilt+=(pitch-s.tilt)*min(1,dt*6.2);
  s.a+=dt*(.63+.38*rate)*([2,7,11,24,25,28,29,30].includes(id)?.76:1);
  s.x=f.x;s.y=f.y;s.t=t
 }
 const age=clamp((t-s.turn)/.286,0,1),turn=age<1;
 const bank=turn?age<.34||age>.66?1:2:0;
 return {dir:age<.5?-dir:dir,bank,tilt:turn?0:round(s.tilt*14)/14,phase:frame(s.a)}
}
function swim(c,f,id,x,y,t,steady,scale=1){
 const a=pose(f,t,id,steady);
 paint(c,id,x,y,a.dir,a.phase,scale,a.bank,false,a.tilt)
}
const api={common,draw,swim,prepare};
if(typeof module!=='undefined')module.exports={...api,generate,pose,species,frames};
else root.TideMarine=api
})(globalThis);
