'use strict';
// Rasterize only the two original E icons. Runtime uses the same PNG path as native skills.
const fs=require('node:fs'), path=require('node:path');
const {chromium}=require('../browser-dependencies.cjs');
const base=path.resolve(__dirname,'../../art-source/op250');
(async()=>{
  const b=await chromium.launch({channel:'msedge',headless:true});
  try {
    const page=await b.newPage();
    for(const key of ['chongyue','crownslayer']){
      const svg=fs.readFileSync(path.join(base,key+'-e.svg')).toString('base64');
      const b64=await page.evaluate(async url=>{
        const im=new Image();im.src=url;await im.decode();
        const c=document.createElement('canvas');c.width=c.height=256;
        const g=c.getContext('2d');g.drawImage(im,0,0,256,256);
        return c.toDataURL().split(',')[1];
      },'data:image/svg+xml;base64,'+svg);
      fs.writeFileSync(path.join(base,key+'-e.png'), Buffer.from(b64,'base64'));
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
