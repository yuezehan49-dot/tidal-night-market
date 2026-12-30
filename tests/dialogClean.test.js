'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');

test('对话界面极简化：只保留说话人、台词与「下一步」「跳过」两键，无冗余阅读控件',()=>{
 const src=fs.readFileSync(path.join(__dirname,'..','game.js'),'utf8');
 const sayStart=src.indexOf('function say(input');
 const sayEnd=src.indexOf('function sayChoice(');
 assert.ok(sayStart>0&&sayEnd>sayStart);
 const sayBody=src.slice(sayStart,sayEnd);
 assert.match(sayBody,/>下一步<\/button>/);
 assert.match(sayBody,/>跳过<\/button>/);
 for(const forbidden of ['reading-bar','readRun','readPace','readSize','readHistory','skip prev','invite-talk','上一句','连播','已读']){
  assert.equal(sayBody.includes(forbidden),false,'forbidden dialogue widget: '+forbidden);
 }
});

test('分支选择点直接作为对话流内容呈现，不跳独立弹窗',()=>{
 const src=fs.readFileSync(path.join(__dirname,'..','game.js'),'utf8');
 const fc=src.slice(src.indexOf('function familyChoice('),src.indexOf('function relay('));
 const ce=src.slice(src.indexOf('function chooseEnding('),src.indexOf('function ending('));
 assert.match(fc,/sayChoice\(/);
 assert.match(ce,/sayChoice\(/);
 assert.equal(fc.includes('panel('),false);
 assert.equal(ce.includes('panel('),false);
});
