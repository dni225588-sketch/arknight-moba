package cn.prts.arknightmoba;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URI;
import java.io.IOException;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.Base64;
import java.util.List;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public final class CloudProxy199Test {
    static int passed;
    static String mode="json", posted="", auth="", capability="", query="", method="";
    static final String TOKEN=new String(new char[48]).replace('\0','a');
    static final String CAPABILITY="talulah202-v1-0123456789abcdef-fedcba9876543210";
    static void ok(boolean value,String name){if(!value)throw new AssertionError(name);passed++;System.out.println("PASS "+name);}
    interface Checked {void run() throws Exception;}
    static void deny(Checked action,String name) throws Exception {try{action.run();throw new AssertionError(name);}catch(IllegalArgumentException expected){passed++;System.out.println("PASS "+name);}}
    static String read(InputStream input) throws IOException {ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] b=new byte[4096];int n;while((n=input.read(b))!=-1)out.write(b,0,n);return new String(out.toByteArray(),StandardCharsets.UTF_8);}
    static CloudProxy199.Request req(String method,String path,String data){return CloudProxy199.request(method,CloudProxy199.PREFIX+path,"Bearer "+TOKEN,data==null?null:data.getBytes(StandardCharsets.UTF_8));}
    public static void main(String[] args) throws Exception {
        ok(CloudProxy199.trustedDocument(CloudProxy199.ASSET_ORIGIN+"/game/moba_single.html?mobile=1&client199=cloud"),"local game trust");
        for(String url:new String[]{"http://appassets.androidplatform.net/game/moba_single.html","https://evil.test/game/moba_single.html","https://appassets.androidplatform.net:444/game/moba_single.html","https://appassets.androidplatform.net/shell/index.html","https://user@appassets.androidplatform.net/game/moba_single.html"})ok(!CloudProxy199.trustedDocument(url),"reject document "+url);
        ok(req("GET","/api/lobby",null).path.equals("/api/lobby"),"fixed prefix stripping");
        ok(req("GET","/api/capabilities",null).path.equals("/api/capabilities"),"capability handshake GET allowed");
        deny(()->req("POST","/api/capabilities","{}"),"capability handshake POST denied");
        deny(()->req("GET","/api/capabilities?cap202="+CAPABILITY,null),"handshake arbitrary query denied");
        ok(req("GET","/api/events?token="+TOKEN,null).stream,"player SSE");
        ok(req("GET","/api/spectator-stream?token="+TOKEN+"aaaaaaaaaaaaaaaa",null).stream,"spectator SSE");
        ok(req("GET","/api/events?cap202="+CAPABILITY+"&token="+TOKEN,null).stream,"player capability SSE");
        ok(req("GET","/api/spectator-stream?token="+TOKEN+"&cap202="+CAPABILITY,null).stream,"spectator capability reverse order");
        for(String query:new String[]{"token="+TOKEN+"&cap202="+CAPABILITY+"&cap202="+CAPABILITY,"token="+TOKEN+"&token="+TOKEN,"cap202="+CAPABILITY,"token="+TOKEN+"&cap202=talulah202-v1","token="+TOKEN+"&cap202="+CAPABILITY.toUpperCase(),"token="+TOKEN+"&cap202=","token="+TOKEN+"&other="+CAPABILITY})deny(()->req("GET","/api/events?"+query,null),"invalid stream parameters "+query);
        deny(()->CloudProxy199.request("GET",CloudProxy199.PREFIX+"/api/events?token="+TOKEN+"&cap202="+CAPABILITY,"",CAPABILITY.replace('0','1'),null),"conflicting header and stream capabilities denied");
        for(String cap:new String[]{"talulah202-v1",CAPABILITY+",other",CAPABILITY+"\r\nHost: evil",CAPABILITY.toUpperCase()})deny(()->CloudProxy199.request("POST",CloudProxy199.PREFIX+"/api/create","",cap,null),"invalid capability header denied");
        for(String path:new String[]{"/api/admin","/api/editor/map","/api/balance149k","/api/lobby?url=http://evil.test","/api/events?token="+TOKEN+"&url=x","/api/events","/api/../status","/api/%2e/status","//evil.test/api/status","/api/status#x"})deny(()->req("GET",path,null),"deny path "+path);
        deny(()->CloudProxy199.request("POST",CloudProxy199.PREFIX+"/api/create","Bearer bad\r\nHost:x",null),"header injection");
        deny(()->req("DELETE","/api/leave",null),"method policy");
        deny(()->req("GET","/api/status","{}"),"GET body denied");
        deny(()->req("POST","/api/create",new String(new char[4097]).replace('\0','中')),"UTF8 body limit");
        deny(()->new CloudProxy199(URI.create("http://evil.test")),"test injection rejects external origin");
        HttpServer fixture=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        ExecutorService executor=Executors.newCachedThreadPool();fixture.setExecutor(executor);AtomicInteger followed=new AtomicInteger();CountDownLatch sent=new CountDownLatch(1),release=new CountDownLatch(1);
        fixture.createContext("/api/",exchange->{try{
            posted=read(exchange.getRequestBody());auth=exchange.getRequestHeaders().getFirst("Authorization");capability=exchange.getRequestHeaders().getFirst(CloudProxy199.CAPABILITY_HEADER);query=exchange.getRequestURI().getRawQuery();method=exchange.getRequestMethod();
            String current=mode;
            if("redirect".equals(current)){exchange.getResponseHeaders().set("Location","http://127.0.0.1:"+fixture.getAddress().getPort()+"/redirect-target");exchange.sendResponseHeaders(302,-1);return;}
            if("fixture-sse".equals(current)){byte[] b="data: fixture\n\n".getBytes(StandardCharsets.UTF_8);exchange.getResponseHeaders().set("Content-Type","text/event-stream");exchange.sendResponseHeaders(200,b.length);exchange.getResponseBody().write(b);return;}
            if("sse".equals(current)){exchange.getResponseHeaders().set("Content-Type","text/event-stream");exchange.sendResponseHeaders(200,0);exchange.getResponseBody().write("data: first\n\n".getBytes(StandardCharsets.UTF_8));exchange.getResponseBody().flush();sent.countDown();try{release.await(3,TimeUnit.SECONDS);}catch(InterruptedException ignored){}exchange.getResponseBody().write("data: second\n\n".getBytes(StandardCharsets.UTF_8));return;}
            byte[] b=("error".equals(current)?"{\"error\":\"denied\"}":"large".equals(current)?new String(new char[CloudProxy199.MAX_REPLY+1]).replace('\0','x'):"{\"ok\":true}").getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type","application/json; charset=utf-8");exchange.sendResponseHeaders("error".equals(current)?403:200,b.length);exchange.getResponseBody().write(b);
        }catch(IOException ignored){}finally{exchange.close();}});
        fixture.createContext("/redirect-target",exchange->{followed.incrementAndGet();exchange.sendResponseHeaders(200,-1);exchange.close();});fixture.start();
        try(CloudProxy199 proxy=new CloudProxy199(URI.create("http://127.0.0.1:"+fixture.getAddress().getPort()))){
            CloudProxy199.Exchange json=proxy.open(req("POST","/api/create","{\"name\":\"测试\"}"));ok(json.status==200&&json.text().equals("{\"ok\":true}"),"real JSON POST");
            ok(posted.equals("{\"name\":\"测试\"}")&&("Bearer "+TOKEN).equals(auth),"UTF8 and Bearer forwarding");ok(proxy.activeRequests()==0,"finite request released");
            CloudProxy199.Request capabilityPost=CloudProxy199.request("POST",CloudProxy199.PREFIX+"/api/create","Bearer "+TOKEN,CAPABILITY,"{}".getBytes(StandardCharsets.UTF_8));proxy.open(capabilityPost).text();ok(CAPABILITY.equals(capability)&&("Bearer "+TOKEN).equals(auth),"real POST capability header forwarded");
            proxy.open(CloudProxy199.request("GET",CloudProxy199.PREFIX+"/api/capabilities","",CAPABILITY,null)).text();ok("GET".equals(method)&&CAPABILITY.equals(capability),"real GET capability header forwarded");
            if(args.length>0){List<String> wireFixture=Files.readAllLines(Paths.get(args[0]),StandardCharsets.UTF_8);ok(wireFixture.size()==15,"JS wire fixture has POST plus two streams");for(int i=0;i<wireFixture.size();i+=5){String[] row=new String[5];for(int j=0;j<5;j++)row[j]=new String(Base64.getDecoder().decode(wireFixture.get(i+j)),StandardCharsets.UTF_8);CloudProxy199.Request request=CloudProxy199.request(row[0],row[1],row[2],row[3],row[4].getBytes(StandardCharsets.UTF_8));mode=request.stream?"fixture-sse":"json";proxy.open(request).text();if("POST".equals(row[0]))ok(CAPABILITY.equals(capability)&&("Bearer "+TOKEN).equals(auth)&&row[4].equals(posted),"JS serialized POST reaches Java loopback with exact capability auth UTF8");else ok(request.stream&&query.equals("cap202="+CAPABILITY+"&token="+TOKEN),"JS stream query reaches Java loopback unchanged");}mode="json";}
            mode="error";CloudProxy199.Exchange error=proxy.open(req("POST","/api/ready","{}"));ok(error.status==403&&error.text().contains("denied"),"HTTP rejection body preserved");
            mode="redirect";try{proxy.open(req("GET","/api/status",null));throw new AssertionError("redirect");}catch(IOException expected){ok(followed.get()==0&&proxy.activeRequests()==0,"redirect never followed");}
            mode="sse";long start=System.nanoTime();CloudProxy199.Exchange stream=proxy.open(req("GET","/api/events?token="+TOKEN,null));ok(sent.await(1,TimeUnit.SECONDS),"SSE first chunk sent");byte[] first=new byte[13];int n=stream.body.read(first);ok(n>0&&new String(first,0,n,StandardCharsets.UTF_8).contains("first")&&(System.nanoTime()-start)<1500000000L,"SSE streams before completion");ok(proxy.activeStreams()==1,"SSE tracked");stream.close();ok(proxy.activeStreams()==0&&proxy.activeRequests()==0,"SSE close releases native connection");release.countDown();
            mode="large";try{proxy.open(req("GET","/api/status",null)).text();throw new AssertionError("reply bound");}catch(IOException expected){ok(proxy.activeRequests()==0,"finite reply bounded and released");}
            CloudProxy199.Cancellation cancelled=new CloudProxy199.Cancellation();cancelled.cancel();try{proxy.open(req("GET","/api/status",null),cancelled);throw new AssertionError("cancel");}catch(IOException expected){ok(proxy.activeRequests()==0,"pre-cancel prevents request");}
            mode="json";proxy.cancelAll();ok(proxy.open(req("GET","/api/status",null)).text().contains("true"),"resume after pause cancellation");
            proxy.close();try{proxy.open(req("GET","/api/status",null));throw new AssertionError("closed");}catch(IOException expected){ok(proxy.activeRequests()==0,"destroy prevents reconnect");}
        }finally{release.countDown();fixture.stop(0);executor.shutdownNow();}
        System.out.println("{\"passed\":true,\"tests\":"+passed+",\"actualAndroidDeviceTested\":false}");
    }
}
