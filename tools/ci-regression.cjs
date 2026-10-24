'use strict';
// Only self-contained checks that use source and assets shipped in this repo.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const tests=[
 'test-theresis.cjs','test-theresis-trial.cjs',
 'test-theresis-attack191.cjs','test-theresis-audio.cjs','test-theresis-attack-audio193.cjs','test-theresis-q191.cjs',
 'test-theresis-q192.cjs','test-theresis-portrait192.cjs','test-chen190.cjs',
 'test-wang189-board.cjs','test-wang189-native.cjs',
 'test-theresis-e193.cjs','test-theresis-q193.cjs','test-jian193.cjs',
 'test-jian193-availability.cjs','test-jian193-native.cjs','test-lane-navigation193.cjs',
 'test-texas193.cjs','test-texas193-availability.cjs','test-texas193-visuals.cjs',
 'test-mobile-status193.cjs','test-theresis-trial-navigation193.cjs'
];
for(const name of tests){
 const file=path.join(__dirname,name);
 if(!fs.existsSync(file))throw Error('Missing regression check: '+name);
 const args=[file,...(['test-theresis-q193.cjs','test-theresis-e193.cjs','test-theresis-attack-audio193.cjs','test-jian193.cjs','test-jian193-availability.cjs','test-lane-navigation193.cjs','test-texas193.cjs','test-texas193-availability.cjs','test-texas193-visuals.cjs','test-mobile-status193.cjs','test-theresis-trial-navigation193.cjs'].includes(name)?['--installed']:[])];
 // This suite completes 43k+ real collision/movement ticks in both engines.
 // Keep the complete scenarios on busy CI runners with a bounded 5-minute cap.
 const timeout=name==='test-theresis-trial-navigation193.cjs'?300000:120000;
 const r=spawnSync(process.execPath,args,{cwd:root,encoding:'utf8',windowsHide:true,timeout,maxBuffer:8*1024*1024});
 if(r.error||r.status!==0){
  console.error('FAIL '+name+'\n'+String(r.error?.message||r.stderr||r.stdout||'Unknown failure').slice(-5000));
  process.exitCode=1;break;
 }
 console.log('PASS '+name);
}
if(!process.exitCode)console.log('Passed '+tests.length+' gameplay and presentation regression suites.');
