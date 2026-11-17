'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {place}=require('../../art-source/minions194/bar-layout.js');

test('a minion bar keeps its chosen row as neighbours move and disappear',()=>{
 const viewport={width:1200,height:700},anchor={x:500,y:350},width=30,height=4;
 const first=place(anchor,width,height,[{x:484,y:345,w:32,h:6}],viewport);
 assert.equal(first.row,1);
 for(const others of [[],[{x:484,y:338,w:32,h:6}],[{x:484,y:331,w:32,h:6}]]){
  const next=place(anchor,width,height,others,viewport,first.row);
  assert.equal(next.row,first.row);
  assert.equal(next.x,first.x);
  assert.equal(next.y,first.y);
 }
});

test('crowded bars stay close to their owner and track camera movement',()=>{
 const viewport={width:1200,height:700},reserved=Array.from({length:8},(_,i)=>({x:484,y:346-i*7,w:32,h:6}));
 const a=place({x:500,y:350},30,4,reserved,viewport);
 assert.ok(a.row<=2);
 assert.ok(a.distance<=14);
 const b=place({x:506,y:353},30,4,[],viewport,a.row);
 assert.equal(b.x-a.x,6);
 assert.equal(b.y-a.y,3);
});
