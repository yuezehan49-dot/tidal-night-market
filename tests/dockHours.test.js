'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),E=require('./entry'),H=require('../dockHours'),W=require('../wharf'),N=require('../neighbors'),F=require('../bonds');
const stage=()=>E.at('#play=H10',P).record;
test('日程、次日预告、问候路线与港口名单一致，跨月刷新，雾夜老罗必到',()=>{
 const g=stage();
 g.crewAway=false;g.giftDay=3;g.gift='sent';g.reunion=true;
 for(let day=4;day<=64;day++)for(const period of ['day','dusk','night']){
  Object.assign(g,{day,period});const list=H.list(g),actors=H.pier(g,W.cast(g,0));
  a.equal(list.length,4);
  a.equal(H.can(g,2),day%4===0);a.equal(H.can(g,5),period==='dusk');
  a.equal(H.can(g,8),day%30===1||day%14===0);
  if(N.weather(g)==='海雾'&&period==='night')a.ok(H.can(g,4));
  for(const v of list){
   a.equal(v.now,H.can(g,v.i));a.equal(actors.some(o=>o.talk===v.i&&!o.order&&!o.scene)||actors.some(o=>o.talk===v.i)&&(v.now),v.now);
   if(v.next)a.ok(H.can({...g,...v.next},v.i));
   a.equal(v.tomorrow,['day','dusk','night'].findIndex(p=>H.can({...g,day:day+1,period:p},v.i)));
   if(!v.now)a.ok(!H.visits(g).includes(v.i))
  }
 }
});
test('错过船期不消耗今日次数或礼物，午后卸货后可交往，过时的按钮不能跨日使用',()=>{
 const g=stage();g.crewAway=true;g.period='day';g.crewLast=0;
 const before=structuredClone(g),give=()=>F.give(g,5,0);
 a.equal(H.access(g,5,g.day,give),null);a.deepEqual(g,before);
 a.equal(H.info(g,5).next.period,'dusk');P.evening(g);a.ok(H.info(g,5).now);
 const day=g.day;a.ok(H.access(g,5,day,give));a.ok(!H.access(g,5,day,give));
 P.sleep(g);P.evening(g);a.equal(H.access(g,5,day,give),null);
 P.evening(g,'night');a.match(H.info(g,5).hint,/明天/)
});
