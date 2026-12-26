'use strict';
const assert = require('node:assert/strict');
const old = "for(const [h,w,x,y,f]of [['mlynar',1128,590,397,60],['mon3tr',884,442,162,67],['exusiai',890,415,154,75],['dionysus',770,295,141,64],['wang',782,490,136,59]])PORTRAITS19[h]={src:AVATARS[h],w,h:1000,eye:[x,y],face:f};";
const fixed = old.replace(']])PORTRAITS19[h]=', ']])if(!PORTRAITS19[h]?.nativeAvatar || PORTRAITS19[h].src!==AVATARS[h])PORTRAITS19[h]=');
function change(text, before, after) {
  assert(before!==after && text.split(before).length===2 && !text.includes(after), 'Expected the release23 portrait registration once');
  return text.replace(before,()=>after);
}
module.exports = {transform:text=>change(text,old,fixed),strip:text=>change(text,fixed,old)};
