'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const M=require('../marine'),B=require('../fishBook'),S=require('../shoals');
test('水族 · 四种家常鱼与图鉴按真实物种复用，32 张图鉴和两种近海独有物种都有 12 帧',()=>{
 a.deepEqual(M.common,[0,4,32,33]);
 a.equal(B.list.length,32);a.equal(M.species.length,34);
 const shape=new Set();
 for(const m of M.species){
  const signatures=new Set();
  for(let j=0;j<M.frames;j++){
   const v=M.generate(m.id,j),{w,h,x,y,pixels}=v;
   a.ok(x>=-40&&x+w<=39&&y>=-24&&y+h<=26,m.name+' 的外框');
   a.ok(w>17&&h>9);
   a.equal(w*h,pixels.length);a.ok(pixels.includes(0x121d37));
   signatures.add(pixels.join('.'));
   if(j===1)shape.add(pixels.join('.'));
   for(const n of [1,2]){
    const b=M.generate(m.id,j,n);
    a.ok(b.w>=11&&b.w<=65&&b.h>=8&&b.h<=52,m.name+' 转身帧');
   }
  }
  a.equal(signatures.size,M.frames,m.name);
 }
 a.equal(shape.size,M.species.length)
});
test('水族 · 未发现的剪影只有一个非透明色，内部不透露纹路与稀有度',()=>{
 for(let i=0;i<32;i++){
  const silhouette=M.generate(i,0,0,true),v=M.generate(i,0);
  a.deepEqual([...new Set(silhouette.pixels.filter(x=>x))],[0x102f44]);
  a.deepEqual(silhouette.pixels.map(x=>Number(!!x)),v.pixels.map(x=>Number(!!x)))
 }
});
test('水族 · 尾部摆动与转身由可见位置驱动，前后侧面经过正脸，读档和静态模式不回写游鱼',()=>{
 const f={dir:1,x:100,y:20,speed:21,phase:.4};
 let frame=M.pose(f,0,4);
 a.equal(frame.dir,1);a.equal(frame.bank,0);
 f.dir=-1;Object.freeze(f);
 const angles=[0,.05,.14,.22,.31].map(t=>M.pose(f,t+.03,4));
 a.deepEqual(angles.map(p=>p.bank),[1,1,2,1,0]);
 a.equal(angles[0].dir,1);a.equal(angles.at(-1).dir,-1);
 a.deepEqual(M.pose(f,1,4,true),M.pose(f,2,4,true));
 a.equal(M.pose(f,-2,4).bank,0);
 a.equal(M.pose({...f,dir:1},0,4).dir,1)
});
test('水族 · 缓存按种类与姿态共用，长时游动不按个体或时间戳扩张',()=>{
 const old=global.document;
 let tiles=0,draw=0,depth=0;
 global.document={createElement(){tiles++;return {width:1,height:1,getContext:()=>({
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData(img){a.ok(img.data.some(v=>v>0))}
 })}}};
 const c={save(){depth++},translate(){},scale(){},rotate(){},restore(){depth--},drawImage(){draw++}};
 try{
  const fish=Array.from({length:45},(_,k)=>({x:1,y:32+k*1.2,dir:1,speed:14,phase:k/21}));
  for(let i=0;i<900;i++)for(const f of fish){
   if(i%97===0)f.dir*=-1;
   f.x+=.42*f.dir;M.swim(c,f,4,f.x,f.y,i/30,false);
  }
  a.equal(draw,900*fish.length);a.ok(tiles>=12&&tiles<=16);a.equal(depth,0);
  for(let i=0;i<M.frames*M.common.length;i++){
   const total=tiles;a.equal(M.prepare(),true);a.ok(tiles-total<=1)
  }
  a.equal(M.prepare(),false);
  const count=tiles;
  for(let j=0;j<M.frames;j++)for(const id of M.common)M.draw(c,id,0,0,1,(j+.1)/M.frames);
  a.equal(tiles,count);a.equal(depth,0)
 }finally{global.document=old}
});
test('洄游特殊队形保留，擦肩的两尾常规鱼分道，游远后慢慢回到原水层',()=>{
 const pool=[{x:120,y:126},{x:120,y:126},{x:120,y:126,migrant:0},{x:121,y:126,lampIndex:1},{x:128,y:112,caught:true}];
 const step=S.lanes(pool,57,1084);
 const start=structuredClone(pool);
 const advance=n=>{for(let i=0;i<n;i++){pool.forEach((f,j)=>{f.y=start[j].y});step(1/60)}};
 advance(85);a.ok(pool[1].y-pool[0].y>=17);a.deepEqual(pool.slice(2),start.slice(2));
 a.ok(pool.every((f,j)=>Math.abs(f.y-start[j].y)<=15));
 pool[1].x=370;pool[0].x=210;advance(270);
 a.ok(pool.slice(0,2).every(f=>Math.abs(f.y-126)<.1))
});
