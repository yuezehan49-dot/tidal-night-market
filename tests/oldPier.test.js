'use strict';
const test=require('node:test'),a=require('node:assert/strict'),N=require('../navigation'),R=require('../rescueLesson');
const E=require('./entry'),P=require('../model');
global.window={};require('../dive');
const g=E.at('#play=C05',P).record;
// 使用实际移动、惯性、灯的互动半径和声波炮蓄力。每轮亮灯后按一次光圈，等露扣再出手。
function early({hz,wait,level,relaxed,pad,startx,starty=144}){
 const d=window.createDive({zone:'D',level,xp:g.xp,elite:false,hasLamp:false,chest:false,padCamera:pad,relaxed});
 const s=d.state,m=s.beacons.find(m=>m.big);
 s.cargo=[];s.x=startx;s.worldY=starty;d.update(1/120,{stop:true});
 let course='giant',took=0,visibleAt=null,wrong=0,fired=0;
 for(let i=0;i<25*hz&&m.hp;i++){
  const p=R.live(s,course,true),t=i/hz;
  if(p&&p.round>took){
   if(visibleAt===null)visibleAt=t;
   if(t-visibleAt>=wait){course='dodge';took=p.round;visibleAt=null}
  }
  let move;
  if(p||course==='dodge'){
   move=course==='dodge'&&p&&N.steering(s,p);
   if(!move)course=''
  }else if(course==='giant'){
   move=N.steering(s,N.points(g,s).find(q=>q.key==='giant'));if(!move)course=''
  }
  if(s.lampNear&&m.round&&took>=m.round&&['warn','rest','dash'].includes(m.phase))wrong++;
  if(m.opened&&!s.winding&&!s.cooldown&&s.guard===m&&d.cast())fired++;
  d.update(1/hz,{...move,course,stop:true});
  if(m.round>3)break
 }
 return [m.hp,m.round,wrong,fired,m.bumps,s.found,s.boss,s.xp]
}
function run(options){
 a.deepEqual(early(options),[0,3,0,3,0,false,1,g.xp+30],JSON.stringify(options))
}
test('旧灯仍在水下，六条入水路线、三档帧率和三个反应时间都能三轮无伤救援（432 组）',()=>{
 let cases=0;
 for(const level of [0,1])for(const relaxed of [false,true])for(const pad of [true,false])
  for(const hz of [14,30,60])for(const wait of [.09,.28,.46])for(const startx of [75,210,286,355,432,550]){
   run({level,relaxed,pad,hz,wait,startx});cases++
  }
 a.equal(cases,432)
});
test('从旧灯附近七列五层起步不会被拾取范围截停，包含舒缓、气瓶和触屏镜头（560 组）',()=>{
 let cases=0;
 for(const level of [0,1])for(const relaxed of [false,true])for(const pad of [true,false])
  for(const hz of [30,60])for(const startx of [204,248,286,306,332,383,427])for(const starty of [620,780,816,870,920]){
   run({level,relaxed,pad,hz,wait:.29,startx,starty});cases++
  }
 a.equal(cases,560)
});
test('主动去捞灯仍能直接取得，拾取后不再绕开鱼灯，同一趟只获一盏',()=>{
 for(const level of [0,1])for(const relaxed of [false,true]){
  const d=window.createDive({zone:'D',level,xp:39,relaxed});
  const s=d.state;s.cargo=[];
  const point=key=>N.points(g,s).find(p=>p.key===key);
  const lamp=point('lamp');
  for(let i=0;i<600&&!s.lampNear;i++)d.update(1/60,N.steering(s,lamp)||{stop:true});
  a.ok(s.lampNear&&!s.guard);d.cast();a.ok(s.found);a.equal(point('lamp'),undefined);
  const giant=point('giant');a.equal(require('../rescue').giantApproach(s,giant),giant)
 }
});
