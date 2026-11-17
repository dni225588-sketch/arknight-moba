package cn.prts.arknightmoba;

import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.Closeable;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Future;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

/** Private capability port for JSON POSTs; normal Chromium fetch/EventSource handle GET streams. */
public final class CloudBridge199 implements Closeable {
    private final WebView owner;
    private final CloudProxy199 proxy = new CloudProxy199();
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ThreadPoolExecutor workers = new ThreadPoolExecutor(8, 8, 30, TimeUnit.SECONDS,
            new ArrayBlockingQueue<Runnable>(48), r -> { Thread t = new Thread(r, "ArkCloud199"); t.setDaemon(true); return t; });
    private final Map<Long, Task> tasks = new ConcurrentHashMap<>();
    private volatile boolean trusted, closed, paused;
    private volatile long generation;
    private WebMessagePort port;
    public CloudBridge199(WebView owner) { this.owner = owner; workers.allowCoreThreadTimeOut(true); }
    public void pageStarted(String url) { reset(); trusted = CloudProxy199.trustedDocument(url); }
    public void attach(String url) {
        if (closed || !trusted || !CloudProxy199.trustedDocument(url) || port != null) return;
        final long page = generation;
        WebMessagePort[] pair = owner.createWebMessageChannel(); port = pair[0];
        port.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort source, WebMessage message) {
                if (closed || !trusted || generation != page || source != port || !CloudProxy199.trustedDocument(owner.getUrl())) return;
                receive(message.getData(), page);
            }
        });
        owner.postWebMessage(new WebMessage("__ARK_CLOUD199_PORT__", new WebMessagePort[] { pair[1] }), Uri.parse(CloudProxy199.ASSET_ORIGIN));
    }
    private void receive(String raw, long page) {
        long id = 0;
        try {
            if (raw == null || raw.length() > 65536) throw new IllegalArgumentException("请求过大");
            JSONObject value = new JSONObject(raw); id = value.getLong("id");
            if (id < 1 || id > 1000000000L) throw new IllegalArgumentException("无效请求编号");
            if ("cancel".equals(value.optString("kind"))) { Task old = tasks.remove(id); if (old != null) old.cancel(); return; }
            if (paused) { reply(page, id, 503, "application/json", "{\"error\":\"应用已暂停，请恢复后重试\"}"); return; }
            if (!"request".equals(value.optString("kind")) || !"POST".equals(value.getString("method"))) throw new IllegalArgumentException("无效原生请求");
            JSONObject headers = value.optJSONObject("headers");
            if (headers != null) {
                java.util.Iterator<String> names = headers.keys();
                while (names.hasNext()) {
                    String name = names.next();
                    if (!"authorization".equals(name) && !"x-ark-client-capabilities".equals(name))
                        throw new IllegalArgumentException("不支持的云请求头");
                    if (!(headers.get(name) instanceof String)) throw new IllegalArgumentException("请求头格式无效");
                }
            }
            String authorization = headers == null ? "" : headers.optString("authorization", "");
            String capability = headers == null ? "" : headers.optString("x-ark-client-capabilities", "");
            CloudProxy199.Request request = CloudProxy199.request("POST", value.getString("path"), authorization, capability,
                    value.optString("body", "").getBytes(StandardCharsets.UTF_8));
            Task task = new Task(id, page, request);
            if (tasks.putIfAbsent(id, task) != null) throw new IllegalArgumentException("请求编号已存在");
            try { task.future = workers.submit(task); }
            catch (RuntimeException error) { tasks.remove(id, task); reply(page, id, 503, "application/json", "{\"error\":\"云请求过多，请稍后重试\"}"); }
        } catch (Exception error) {
            if (id > 0 && id <= 1000000000L) reply(page, id, 403, "application/json", "{\"error\":\"原生云请求被拒绝\"}");
        }
    }
    private final class Task implements Runnable {
        final long id, page;
        final CloudProxy199.Request request;
        final CloudProxy199.Cancellation cancellation = new CloudProxy199.Cancellation();
        volatile Future<?> future;
        volatile boolean cancelled;
        Task(long id, long page, CloudProxy199.Request request) { this.id = id; this.page = page; this.request = request; }
        void cancel() { cancelled = true; cancellation.cancel(); Future<?> f = future; if (f != null) f.cancel(true); }
        @Override public void run() {
            try {
                if (cancelled || closed || page != generation || !trusted) return;
                CloudProxy199.Exchange response = proxy.open(request, cancellation);
                String text = response.text();
                if (!cancelled) reply(page, id, response.status, response.mime, text);
            } catch (Exception error) {
                if (!cancelled) reply(page, id, 502, "application/json", "{\"error\":\"云连接暂不可用，请稍后重试\"}");
            } finally { tasks.remove(id, this); }
        }
    }
    private void reply(long page, long id, int status, String mime, String text) {
        ui.post(() -> {
            if (closed || !trusted || page != generation || port == null || !CloudProxy199.trustedDocument(owner.getUrl())) return;
            try {
                JSONObject value = new JSONObject(); value.put("kind", "response"); value.put("id", id);
                value.put("status", status); value.put("mime", mime); value.put("text", text);
                port.postMessage(new WebMessage(value.toString()));
            } catch (Exception ignored) { }
        });
    }
    public WebResourceResponse intercept(String method, String path, String authorization) {
        return intercept(method, path, authorization, "");
    }
    public WebResourceResponse intercept(String method, String path, String authorization, String capability) {
        if (!trusted || closed) return failure(403, "Forbidden");
        if (paused) return failure(503, "Service Unavailable");
        try {
            if (!"GET".equals(method)) return failure(405, "Method Not Allowed");
            CloudProxy199.Exchange response = proxy.open(CloudProxy199.request(method, path, authorization, capability, null));
            Map<String, String> headers = new HashMap<>(); headers.put("Cache-Control", "no-store");
            headers.put("X-Content-Type-Options", "nosniff"); headers.put("X-Accel-Buffering", "no");
            return new WebResourceResponse(response.mime, "UTF-8", response.status,
                    response.status < 400 ? "OK" : "Cloud API Error", headers, response.body);
        } catch (IllegalArgumentException error) { return failure(403, "Forbidden"); }
        catch (Exception error) { return failure(502, "Bad Gateway"); }
    }
    private static WebResourceResponse failure(int status, String reason) {
        return new WebResourceResponse("application/json", "UTF-8", status, reason, new HashMap<>(),
                new ByteArrayInputStream("{\"error\":\"云接口暂不可用\"}".getBytes(StandardCharsets.UTF_8)));
    }
    public void pause() {
        paused = true;
        cancelPending();
    }
    public void resume() { if (!closed) paused = false; }
    private void cancelPending() {
        for (Task task : tasks.values()) { task.cancel(); reply(task.page, task.id, 503, "application/json", "{\"error\":\"应用已暂停，请恢复后重试\"}"); }
        tasks.clear(); proxy.cancelAll();
    }
    private void reset() {
        trusted = false; generation++; cancelPending();
        if (port != null) { port.close(); port = null; }
    }
    @Override public void close() {
        if (closed) return; closed = true; reset(); workers.shutdownNow(); proxy.close(); ui.removeCallbacksAndMessages(null);
    }
}
