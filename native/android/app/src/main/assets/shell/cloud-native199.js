'use strict';
(function(){
 if(window.__ARK_NATIVE_CLOUD199)return;
 const origin='https://appassets.androidplatform.net',prefix='/__cloud199',endpoint=origin+prefix;
 if(location.origin!==origin||location.pathname!=='/game/moba_single.html')return;
 const requests=new Map(),waiting=new Set(),nativeFetch=window.fetch.bind(window);let port=null,next=0,closed=false;
 Object.defineProperty(window,'__ARK_NATIVE_CLOUD199',{value:Object.freeze({endpoint,transport:'webmessage199',ready:true}),configurable:false});
 function failAll(reason){for(const call of [...requests.values()])call.finish(reason);for(const entry of [...waiting])entry.reject(reason);waiting.clear();}
 function receive(event){
  let value;try{value=JSON.parse(event.data);}catch{return;}
  if(value?.kind!=='response'||!Number.isInteger(value.id))return;
  const call=requests.get(value.id);if(!call)return;
  if(!Number.isInteger(value.status)||value.status<200||value.status>599||typeof value.text!=='string'){call.finish(new TypeError('原生云响应无效'));return;}
  try{call.finish(null,new Response([204,205,304].includes(value.status)?null:value.text,{status:value.status,headers:{'Content-Type':typeof value.mime==='string'?value.mime:'application/json','Cache-Control':'no-store'}}));}
  catch(error){call.finish(error);}
 }
 window.addEventListener('message',event=>{
  // Android's private transferable port is delivered only to this exact targetOrigin.
  if(closed||event.data!=='__ARK_CLOUD199_PORT__'||!event.ports?.[0])return;
  if(event.origin!==origin&&event.origin!=='')return;
  if(event.source!==window&&event.source!==null)return;
  if(port){port.close();failAll(new TypeError('原生云连接已更新'));}
  port=event.ports[0];port.onmessage=receive;port.onmessageerror=()=>failAll(new TypeError('原生云通信失败'));port.start?.();
  for(const entry of [...waiting])entry.resolve(port);waiting.clear();
 });
 function getPort(signal){
  if(closed)return Promise.reject(new TypeError('原生云连接已关闭'));
  if(port)return Promise.resolve(port);
  return new Promise((resolve,reject)=>{
   const entry={resolve:value=>done(null,value),reject:error=>done(error)},timer=setTimeout(()=>done(new TypeError('原生云连接尚未就绪，请重试')),8000);
   const abort=()=>done(new DOMException('The operation was aborted.','AbortError'));
   function done(error,value){if(!waiting.delete(entry))return;clearTimeout(timer);signal?.removeEventListener('abort',abort);error?reject(error):resolve(value);}
   waiting.add(entry);if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
  });
 }
 async function post(request){
  if(request.signal.aborted)throw new DOMException('The operation was aborted.','AbortError');
  const body=await request.text();if(new TextEncoder().encode(body).length>8192)throw new TypeError('云请求正文超过限制');
  const capability=request.headers.get('X-Ark-Client-Capabilities')||'';if(capability&&!/^talulah202-v1-[a-f0-9]{16}-[a-f0-9]{16}$/.test(capability))throw new TypeError('云接口能力格式无效');
  const channel=await getPort(request.signal),url=new URL(request.url),id=next=next>=1000000000?1:next+1;
  return new Promise((resolve,reject)=>{
   let finished=false;
   const abort=()=>{try{channel.postMessage(JSON.stringify({kind:'cancel',id}));}catch{}finish(new DOMException('The operation was aborted.','AbortError'));};
   const timer=setTimeout(()=>{try{channel.postMessage(JSON.stringify({kind:'cancel',id}));}catch{}finish(new TypeError('云请求超时，请稍后重试'));},35000);
   function finish(error,response){if(finished)return;finished=true;clearTimeout(timer);request.signal.removeEventListener('abort',abort);requests.delete(id);error?reject(error):resolve(response);}
   requests.set(id,{finish});request.signal.addEventListener('abort',abort,{once:true});
   if(request.signal.aborted){abort();return;}
   try{channel.postMessage(JSON.stringify({kind:'request',id,method:'POST',path:url.pathname+url.search,headers:{authorization:request.headers.get('Authorization')||'','x-ark-client-capabilities':capability},body}));}
   catch(error){finish(error);}
  });
 }
 window.fetch=function(input,init){
  let url;try{url=new URL(input instanceof Request?input.url:String(input),location.href);}catch{return nativeFetch(input,init);}
  if(url.origin!==origin||!url.pathname.startsWith(prefix+'/'))return nativeFetch(input,init);
  let request;try{request=new Request(input,init);}catch(error){return Promise.reject(error);}
  if(request.method==='GET'||request.method==='HEAD')return nativeFetch(request);
  if(request.method!=='POST')return Promise.reject(new TypeError('云接口不支持此方法'));
  return post(request);
 };
 window.addEventListener('pagehide',()=>{closed=true;failAll(new TypeError('页面已退出'));if(port){port.close();port=null;}},{once:true});
})();
