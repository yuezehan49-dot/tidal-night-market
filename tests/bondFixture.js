'use strict';
const assert=require('node:assert/strict'),P=require('../model'),F=require('../bonds'),Y=require('../revival'),H=require('./revivalFixture'),U=require('../loft'),D=require('../recovery');
function play(g,k,n){
 assert.equal(F.goal(g,k).type,'play',JSON.stringify(F.goal(g,k)));
 assert.ok(F.advance(g,k,n));assert.ok(!F.advance(g,k,n));H.roundTrip(g)
}
function find(g,k){
 const run=D.begin(g,k);assert.ok(run);run.guide();
 for(let i=0;i<700&&!run.s.done;i++){run.step(1/60);if(run.s.near)run.press(true)}
 assert.equal(run.s.done,'已打捞');
 H.roundTrip(g)
}
function plan(){
 const g=H.full(true);
 assert.ok(F.greet(g,4));assert.ok(F.give(g,4,0));
 for(const k of ['king','turtle']){
  play(g,k,0);find(g,k);play(g,k,1);play(g,k,2)
 }
 play(g,'case',0);assert.ok(F.found(g,'case','contract'));play(g,'case',1);play(g,'case',2);
 assert.ok(U.buy(g,'cat'));assert.ok(U.pet(g));
 assert.ok(Y.promote(g,3));assert.ok(Y.premium(g));assert.ok(Y.promote(g,4));return H.roundTrip(g)
}
function full(){
 const g=plan();
 for(let i=0;i<2;i++){P.sleep(g);assert.ok(U.pet(g))}
 P.evening(g,'night');play(g,'cat',0);assert.ok(F.found(g,'cat','trail'));play(g,'cat',1);play(g,'cat',2);
 P.sleep(g);P.evening(g,'night');play(g,'keeper',0);find(g,'keeper');assert.ok(F.fix(g));play(g,'keeper',1);play(g,'keeper',2);
 return H.roundTrip(g)
}
module.exports={find,play,plan,full};
