'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const OLD='function num41(a,b){return typeof a===\'number\'&&typeof b===\'number\'&&Math.abs(a-b)<1e-3;}',NEW='/* FEEDBACK201_EXACT_TIMER_ZERO */function num41(a,b){return typeof a===\'number\'&&typeof b===\'number\'&&a!==0&&b!==0&&Math.sign(a)===Math.sign(b)&&Math.abs(a-b)<1e-3;}';
const BEGIN='/* FEEDBACK201_CONTROL_TIMER_BEGIN */',END='/* FEEDBACK201_CONTROL_TIMER_END */',START=' /* NATIVE_CONTROL149X original buff_stun overlay;',STOP='})(ASSETS_CONTROL_ANIMATION149X);';
function stripServer(s){return s.includes(NEW)?s.replace(NEW,OLD):s;}
function patchServer(s){s=stripServer(s);assert.equal(s.split(OLD).length,2,'Unique existing numeric delta tolerance');const out=s.replace(OLD,NEW);new vm.Script(out);return out;}
function stripRuntime(s){const a=s.indexOf(BEGIN);if(a<0){assert(!s.includes(END));return s;}const b=s.indexOf(END,a);assert(b>a&&s.indexOf(BEGIN,a+1)<0&&s[a-1]==='\n'&&s[b+END.length]==='\n');const middle=s.slice(a+BEGIN.length+1,b-1);assert.equal(middle.split('u.stun>1e-3').length,3);return s.slice(0,a-1)+middle.replaceAll('u.stun>1e-3','u.stun>0')+s.slice(b+END.length+1);}
function patchRuntime(s){s=stripRuntime(s);const a=s.indexOf(START),b=s.indexOf(STOP,a);assert(a>=0&&b>a&&s.indexOf(START,a+1)<0);const body=s.slice(a,b);assert.equal(body.split('u.stun>0').length,3,'Two native control render filters');const out=s.slice(0,a)+'\n'+BEGIN+'\n'+body.replaceAll('u.stun>0','u.stun>1e-3')+'\n'+END+'\n'+s.slice(b);new vm.Script(out);assert.equal(stripRuntime(out),s);return out;}
module.exports={patchServer,stripServer,patchRuntime,stripRuntime,OLD,NEW,BEGIN,END};
