package cn.prts.arknightmoba;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.Closeable;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.Set;

/** Fixed-upstream API proxy. No WebView setting, arbitrary URL or cookie access. */
public final class CloudProxy199 implements Closeable {
    public static final String ASSET_ORIGIN = "https://appassets.androidplatform.net";
    public static final String PREFIX = "/__cloud199";
    public static final String ENDPOINT = ASSET_ORIGIN + PREFIX;
    public static final String UPSTREAM = "http://152.175.241.151";
    public static final String CAPABILITY_HEADER = "X-Ark-Client-Capabilities";
    private static final String CAPABILITY_PATTERN = "talulah202-v1-[a-f0-9]{16}-[a-f0-9]{16}";
    public static final int MAX_BODY = 8192, MAX_REPLY = 8 * 1024 * 1024;
    private static final Set<String> GET = set("status", "lobby", "capabilities", "events", "spectator-stream");
    private static final Set<String> POST = set("create", "join", "ready", "start", "options", "heartbeat", "leave",
            "command", "loaded", "config", "draft149s", "spectate", "spectator-config", "spectator-heartbeat", "spectator-leave");
    private final URI upstream;
    private final Set<HttpURLConnection> active = new LinkedHashSet<>();
    private final Set<HttpURLConnection> streams = new LinkedHashSet<>();
    private boolean closed;

    public CloudProxy199() { upstream = URI.create(UPSTREAM); }
    // Test-only dependency injection is package-private; no URL is ever accepted from JavaScript.
    CloudProxy199(URI testOrigin) {
        if (!"http".equals(testOrigin.getScheme()) || !"127.0.0.1".equals(testOrigin.getHost()) || testOrigin.getPort() < 1)
            throw new IllegalArgumentException("Loopback test origin required");
        upstream = testOrigin;
    }
    private static Set<String> set(String... items) { return Collections.unmodifiableSet(new HashSet<>(Arrays.asList(items))); }
    public static boolean trustedDocument(String url) {
        try {
            URI u = URI.create(url == null ? "" : url);
            return "https".equals(u.getScheme()) && "appassets.androidplatform.net".equals(u.getHost())
                    && (u.getPort() == -1 || u.getPort() == 443) && u.getRawUserInfo() == null
                    && "/game/moba_single.html".equals(u.getRawPath());
        } catch (IllegalArgumentException ignored) { return false; }
    }
    public static final class Request {
        public final String method, path, authorization, capability;
        public final byte[] body;
        public final boolean stream;
        private Request(String method, String path, String authorization, String capability, byte[] body, boolean stream) {
            this.method = method; this.path = path; this.authorization = authorization; this.capability = capability; this.body = body; this.stream = stream;
        }
    }
    public static Request request(String method, String rawPath, String authorization, byte[] body) {
        return request(method, rawPath, authorization, "", body);
    }
    public static Request request(String method, String rawPath, String authorization, String capability, byte[] body) {
        if (!"GET".equals(method) && !"POST".equals(method)) throw new IllegalArgumentException("不支持的云接口方法");
        if (rawPath == null || rawPath.length() > 256 || !rawPath.startsWith(PREFIX + "/api/")
                || rawPath.indexOf('%') >= 0 || rawPath.indexOf('#') >= 0 || rawPath.contains("//")
                || rawPath.contains("..") || rawPath.indexOf('\\') >= 0 || rawPath.matches("(?s).*\\s.*"))
            throw new IllegalArgumentException("云接口路径无效");
        String value = rawPath.substring(PREFIX.length()), path = value.split("\\?", -1)[0];
        boolean stream = "/api/events".equals(path) || "/api/spectator-stream".equals(path);
        String key = path.substring("/api/".length());
        boolean replay = path.matches("/api/replays165(?:/[A-Za-z0-9-]{1,80}/(?:meta|[0-9]{1,8}))?");
        if ("GET".equals(method) ? !GET.contains(key) && !replay : !POST.contains(key))
            throw new IllegalArgumentException("该云接口不可用");
        if (capability == null) capability = "";
        if (!capability.isEmpty() && !capability.matches(CAPABILITY_PATTERN))
            throw new IllegalArgumentException("云接口能力格式无效");
        if (value.contains("?")) {
            if (!stream) throw new IllegalArgumentException("云接口参数无效");
            boolean tokenSeen = false, capabilitySeen = false;
            for (String parameter : value.substring(value.indexOf('?') + 1).split("&", -1)) {
                if (parameter.matches("token=(?:[a-f0-9]{48}|[a-f0-9]{64})") && !tokenSeen) tokenSeen = true;
                else if (parameter.matches("cap202=" + CAPABILITY_PATTERN) && !capabilitySeen) {
                    String queryCapability = parameter.substring("cap202=".length());
                    if (!capability.isEmpty() && !capability.equals(queryCapability))
                        throw new IllegalArgumentException("云接口能力不一致");
                    capabilitySeen = true;
                } else throw new IllegalArgumentException("云接口参数无效");
            }
            if (!tokenSeen) throw new IllegalArgumentException("缺少流凭据");
        } else if (stream) throw new IllegalArgumentException("缺少流凭据");
        if (authorization == null) authorization = "";
        if (!authorization.isEmpty() && !authorization.matches("Bearer (?:[a-f0-9]{48}|[a-f0-9]{64})"))
            throw new IllegalArgumentException("云接口凭据格式无效");
        byte[] bytes = body == null ? new byte[0] : body;
        if (bytes.length > MAX_BODY || "GET".equals(method) && bytes.length != 0)
            throw new IllegalArgumentException("云请求正文过大");
        return new Request(method, value, authorization, capability, bytes, stream);
    }
    public static final class Cancellation {
        private boolean cancelled;
        private HttpURLConnection connection;
        synchronized void attach(HttpURLConnection c) throws IOException {
            if (cancelled) { c.disconnect(); throw new IOException("Request cancelled"); }
            connection = c;
        }
        synchronized void detach(HttpURLConnection c) { if (connection == c) connection = null; }
        public synchronized void cancel() { cancelled = true; if (connection != null) connection.disconnect(); }
    }
    public final class Exchange implements Closeable {
        public final int status;
        public final String mime;
        public final InputStream body;
        private final HttpURLConnection connection;
        private final Cancellation cancellation;
        private boolean done;
        Exchange(HttpURLConnection connection, Cancellation cancellation, Request request, int status, String mime, InputStream input) {
            this.connection = connection; this.cancellation = cancellation; this.status = status; this.mime = mime;
            body = new FilterInputStream(input) {
                private long bytes;
                private boolean ended;
                private final byte[] one = new byte[1];
                @Override public int read() throws IOException { return read(one, 0, 1) < 0 ? -1 : one[0] & 255; }
                @Override public int read(byte[] b, int off, int len) throws IOException {
                    if (ended) return -1;
                    try {
                        int n = super.read(b, off, Math.min(len, 16384));
                        if (n < 0) { ended = true; finish(false); return -1; }
                        if (!request.stream && (bytes += n) > MAX_REPLY) throw new IOException("Cloud reply too large");
                        return n;
                    } catch (IOException e) { ended = true; finish(true); throw e; }
                }
                @Override public void close() throws IOException { ended = true; try { super.close(); } finally { finish(request.stream); } }
            };
        }
        private synchronized void finish(boolean abort) {
            if (done) return; done = true;
            synchronized (CloudProxy199.this) { active.remove(connection); streams.remove(connection); }
            cancellation.detach(connection);
            if (abort) connection.disconnect();
        }
        public String text() throws IOException {
            ByteArrayOutputStream out = new ByteArrayOutputStream(); byte[] block = new byte[8192]; int n;
            try { while ((n = body.read(block)) != -1) out.write(block, 0, n); return new String(out.toByteArray(), StandardCharsets.UTF_8); }
            finally { close(); }
        }
        @Override public void close() throws IOException { body.close(); }
    }
    public Exchange open(Request request) throws IOException { return open(request, new Cancellation()); }
    public Exchange open(Request request, Cancellation cancellation) throws IOException {
        final HttpURLConnection connection = (HttpURLConnection) upstream.resolve(request.path).toURL().openConnection();
        synchronized (this) {
            if (closed || active.size() >= 12 || request.stream && streams.size() >= 2) {
                connection.disconnect(); throw new IOException("Cloud transport unavailable");
            }
            active.add(connection); if (request.stream) streams.add(connection);
        }
        try {
            cancellation.attach(connection);
            connection.setInstanceFollowRedirects(false); connection.setUseCaches(false);
            connection.setConnectTimeout(10000); connection.setReadTimeout(request.stream ? 35000 : 20000);
            connection.setRequestMethod(request.method);
            connection.setRequestProperty("Accept", request.stream ? "text/event-stream" : "application/json");
            connection.setRequestProperty("User-Agent", "ArknightMOBA-Android/2.0.3");
            if (!request.authorization.isEmpty()) connection.setRequestProperty("Authorization", request.authorization);
            if (!request.capability.isEmpty()) connection.setRequestProperty(CAPABILITY_HEADER, request.capability);
            if ("POST".equals(request.method)) {
                connection.setDoOutput(true); connection.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                connection.setFixedLengthStreamingMode(request.body.length);
                try (java.io.OutputStream output = connection.getOutputStream()) { output.write(request.body); }
            }
            int status = connection.getResponseCode();
            if (status < 200 || status >= 300 && status < 400 || status > 599) throw new IOException("Cloud redirect or invalid status refused");
            String mime = connection.getContentType(); if (mime == null) mime = "application/json"; mime = mime.split(";", 2)[0];
            if (request.stream && status == 200 && !"text/event-stream".equalsIgnoreCase(mime)) throw new IOException("Invalid event stream type");
            InputStream input = status >= 400 ? connection.getErrorStream() : connection.getInputStream();
            if (input == null) input = new ByteArrayInputStream(new byte[0]);
            return new Exchange(connection, cancellation, request, status, mime, input);
        } catch (IOException | RuntimeException e) {
            synchronized (this) { active.remove(connection); streams.remove(connection); }
            cancellation.detach(connection); connection.disconnect(); throw e;
        }
    }
    public synchronized int activeRequests() { return active.size(); }
    public synchronized int activeStreams() { return streams.size(); }
    public void cancelAll() {
        HttpURLConnection[] pending;
        synchronized (this) { pending = active.toArray(new HttpURLConnection[0]); active.clear(); streams.clear(); }
        for (HttpURLConnection c : pending) c.disconnect();
    }
    @Override public void close() { synchronized (this) { closed = true; } cancelAll(); }
}
