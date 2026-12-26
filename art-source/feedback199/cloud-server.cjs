'use strict';
const assert=require('node:assert/strict');
const OLD="server.listen(port,'0.0.0.0',",NEXT="server.listen(port,process.env.ARK_BIND_HOST||'0.0.0.0',";
function patchServer(s){if(s.includes(NEXT)){assert.equal(s.split(NEXT).length,2);return s;}assert.equal(s.split(OLD).length,2,'One known server listen address');return s.replace(OLD,NEXT);}
function stripServer(s){if(!s.includes(NEXT))return s;assert.equal(s.split(NEXT).length,2);return s.replace(NEXT,OLD);}
module.exports={patchServer,stripServer};
