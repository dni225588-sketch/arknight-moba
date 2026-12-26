package cn.prts.arknightmoba;

import android.app.Activity;
import android.app.ActivityManager;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.SharedPreferences;
import android.content.Intent;
import android.webkit.ValueCallback;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.ConsoleMessage;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.SslErrorHandler;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.InputStream;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

public final class MainActivity extends Activity {
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String ASSET_ORIGIN = "https://" + ASSET_HOST;
    private static final String HOME = ASSET_ORIGIN + "/shell/index.html";
    private static final String OFFLINE = ASSET_ORIGIN + "/game/moba_single.html?mobile=1&client199=offline";
    private static final String CLOUD = ASSET_ORIGIN + "/game/moba_single.html?mobile=1&client199=cloud&lobby199=1";
    private static final int PAPER = Color.rgb(233, 237, 229), INK = Color.rgb(31, 39, 42);
    private final Handler handler = new Handler(Looper.getMainLooper());
    private FrameLayout root;
    private volatile WebView web;
    private ProgressBar progress;
    private LinearLayout fault;
    private TextView faultMessage;
    private SharedPreferences preferences;
    private LocalAssetStore localAssets;
    private volatile CloudBridge199 cloudBridge;
    private TextView faultTitle;
    private String targetUrl = HOME, networkOrigin = "";
    private boolean shell = true, paused, pendingExit, leavingDialog;
    private volatile boolean destroyed;
    private boolean rendererRecoveryPending177;
    private String bootPhase177 = "尚未载入本地游戏", displayedDiagnostic177 = "", currentPage177 = HOME;
    private static final int REPLAY_OPEN = 16501, REPLAY_SAVE = 16502;
    private ValueCallback<Uri[]> replayPicker;
    private JsPromptResult replaySavePrompt;
    private long replaySaveBytes;
    private final ReplayExport replayExport = new ReplayExport();

    // Install before bundled gameplay can create an AudioContext; remote pages retain callback installation.
    private static final String AUDIO_INSTALL = AudioLifecycle197.INSTALL;
    private static final String AUDIO_PAUSE = AudioLifecycle197.PAUSE;
    private static final String AUDIO_RESUME = AudioLifecycle197.RESUME;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        preferences = getSharedPreferences("terminal149x", MODE_PRIVATE);
        List<File> archives = new ArrayList<>();
        ApplicationInfo app = getApplicationInfo();
        archives.add(new File(app.sourceDir));
        if (app.splitSourceDirs != null) for (String file : app.splitSourceDirs) archives.add(new File(file));
        localAssets = new LocalAssetStore(path -> getAssets().open(path), archives.toArray(new File[0]));
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN, WindowManager.LayoutParams.FLAG_FULLSCREEN);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        root = new FrameLayout(this); root.setBackgroundColor(INK); setContentView(root);
        createWebView();
        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100); progress.setProgressTintList(android.content.res.ColorStateList.valueOf(Color.rgb(201, 220, 56)));
        root.addView(progress, new FrameLayout.LayoutParams(-1, dp(3), Gravity.TOP));
        createFaultView();
        // Activity stays alive during rotation/background. Save/restore the real WebView history on recreation.
        if (state != null) {
            targetUrl = state.getString("target", HOME); shell = state.getBoolean("shell", true);
            networkOrigin = state.getString("origin", "");
            rendererRecoveryPending177 = state.getBoolean("rendererRecoveryPending177", false);
            if (rendererRecoveryPending177) showFailure(preferences.getString("lastRendererDiagnostic177", "网页渲染器已退出。请手动选择重新载入或返回终端。"), "");
            else if (isLocal(Uri.parse(targetUrl))) loadTarget();
            else if (web.restoreState(state) == null) web.loadUrl(targetUrl);
            updateChrome();
        } else showHome();
        immersive();
        checkWebViewVersion();
    }

    private void createWebView() {
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        web = new WebView(this); web.setBackgroundColor(INK);
        cloudBridge = new CloudBridge199(web);
        root.addView(web, 0, new FrameLayout.LayoutParams(-1, -1));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setDatabaseEnabled(false);
        s.setAllowFileAccess(false); s.setAllowContentAccess(true); // User-selected replay document URIs.
        s.setAllowFileAccessFromFileURLs(false); s.setAllowUniversalAccessFromFileURLs(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(false); s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false); s.setBuiltInZoomControls(false); s.setDisplayZoomControls(false);
        s.setUseWideViewPort(true); s.setLoadWithOverviewMode(true); s.setTextZoom(100);
        s.setCacheMode(WebSettings.LOAD_DEFAULT); s.setSafeBrowsingEnabled(true);
        web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, true);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        final WebView consoleView177 = web;
        web.setWebViewClient(new Client());
        web.setDownloadListener((url, agent, disposition, mime, size) -> {
            if (consoleView177 == web && !destroyed)
                notice("手机端不下载 Windows 安装器。联机请使用同一 Wi-Fi 电脑的局域网地址，或可达的公网地址。");
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage message) {
                if (consoleView177 != web || destroyed) return false;
                String stage = RendererDiagnostics.bootPhase(message.sourceId(), consoleView177.getUrl(), targetUrl, message.message());
                if (stage == null) return false;
                // Only explicit boot markers from the active trusted APK page are retained, never general logs.
                bootPhase177 = stage;
                return true;
            }
            @Override public void onProgressChanged(WebView view, int value) {
                if (destroyed || view != web) return;
                if (progress != null) { progress.setProgress(value); progress.setVisibility(value == 100 ? View.GONE : View.VISIBLE); }
                installAudio();
            }
            @Override public boolean onJsAlert(WebView view, String url, String message, JsResult result) {
                if (destroyed || view != web) { result.cancel(); return true; }
                new AlertDialog.Builder(MainActivity.this).setTitle("作战终端").setMessage(message)
                        .setPositiveButton("确定", (d, w) -> result.confirm()).setOnCancelListener(d -> result.cancel()).show(); return true;
            }
            @Override public boolean onJsConfirm(WebView view, String url, String message, JsResult result) {
                if (destroyed || view != web) { result.cancel(); return true; }
                new AlertDialog.Builder(MainActivity.this).setTitle("作战终端").setMessage(message)
                        .setPositiveButton("确定", (d, w) -> result.confirm())
                        .setNegativeButton("取消", (d, w) -> result.cancel()).setOnCancelListener(d -> result.cancel()).show(); return true;
            }
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (destroyed || view != web) { callback.onReceiveValue(null); return true; }
                if (!replayOrigin(view.getUrl())) { callback.onReceiveValue(null); return true; }
                if (replayPicker != null) replayPicker.onReceiveValue(null);
                replayPicker = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, false);
                try { startActivityForResult(intent, REPLAY_OPEN); }
                catch (Exception e) { replayPicker.onReceiveValue(null); replayPicker = null; notice("无法打开系统文件选择器"); }
                return true;
            }
            @Override public boolean onJsPrompt(WebView view, String url, String message, String initial, JsPromptResult result) {
                if (destroyed || view != web) { result.cancel(); return true; }
                if (message.startsWith("__ARK_REPLAY_SAVE165__")) {
                    saveReplayPrompt(url, message.substring("__ARK_REPLAY_SAVE165__".length()), initial, result); return true;
                }
                android.widget.EditText text = new android.widget.EditText(MainActivity.this); text.setText(initial);
                new AlertDialog.Builder(MainActivity.this).setTitle("作战终端").setMessage(message).setView(text)
                        .setPositiveButton("确定", (d, w) -> result.confirm(text.getText().toString()))
                        .setNegativeButton("取消", (d, w) -> result.cancel()).setOnCancelListener(d -> result.cancel()).show(); return true;
            }
            @Override public void onShowCustomView(View view, CustomViewCallback callback) {
                callback.onCustomViewHidden(); if (destroyed || consoleView177 != web) return;
                immersive(); notice("当前已使用横屏全屏模式。");
            }
        });
    }

    private void createFaultView() {
        fault = new LinearLayout(this); fault.setOrientation(LinearLayout.VERTICAL); fault.setGravity(Gravity.CENTER);
        fault.setPadding(dp(34), dp(20), dp(34), dp(20)); fault.setBackgroundColor(PAPER); fault.setVisibility(View.GONE);
        ScrollView scroll = new ScrollView(this); scroll.setFillViewport(true);
        LinearLayout content = new LinearLayout(this); content.setOrientation(LinearLayout.VERTICAL); content.setGravity(Gravity.CENTER);
        scroll.addView(content, new ScrollView.LayoutParams(-1, -2)); fault.addView(scroll, new LinearLayout.LayoutParams(-1, -1));
        faultTitle = new TextView(this); faultTitle.setText("PRTS / 连接诊断"); faultTitle.setTextColor(INK); faultTitle.setTextSize(27); content.addView(faultTitle);
        faultMessage = new TextView(this); faultMessage.setTextColor(INK); faultMessage.setTextSize(15); faultMessage.setTextIsSelectable(true); faultMessage.setPadding(0, dp(16), 0, dp(16)); content.addView(faultMessage);
        LinearLayout actions = new LinearLayout(this); actions.setGravity(Gravity.CENTER);
        Button retry = new Button(this); retry.setText("重新载入"); retry.setOnClickListener(v -> { fault.setVisibility(View.GONE); loadTarget(); }); actions.addView(retry);
        Button offline = new Button(this); offline.setText("离线作战"); offline.setOnClickListener(v -> openOffline()); actions.addView(offline);
        Button back = new Button(this); back.setText("返回终端"); back.setOnClickListener(v -> showHome()); actions.addView(back);
        content.addView(actions);
        Button copy = new Button(this); copy.setText("复制诊断"); copy.setOnClickListener(v -> {
            ClipboardManager clipboard = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
            if (clipboard != null) { clipboard.setPrimaryClip(ClipData.newPlainText("PRTS 本机诊断", displayedDiagnostic177)); notice("诊断已复制；仅保存在本机，未上传。"); }
        }); content.addView(copy); root.addView(fault, new FrameLayout.LayoutParams(-1, -1));
    }

    private void showHome() { showHome(false); }
    private void showHome(boolean confirmedExit) {
        boolean releaseGame = RendererDiagnostics.releaseGameOnHome(confirmedExit, shell, rendererRecoveryPending177);
        pendingExit = false; handler.removeCallbacks(exitTimeout); handler.removeCallbacks(exitPoll);
        shell = true; networkOrigin = ""; targetUrl = HOME;
        // Only the existing successful leave/replay completion may discard the
        // live game. Initial launch and renderer-fault recovery keep their host.
        if (releaseGame) { releaseGameWebView1954(); createWebView(); }
        if (fault != null) fault.setVisibility(View.GONE); updateChrome(); web.stopLoading(); loadTarget();
    }
    private void releaseGameWebView1954() {
        CloudBridge199 bridge = cloudBridge; cloudBridge = null; if (bridge != null) bridge.close();
        WebView old = web; web = null;
        if (old == null) return;
        old.stopLoading(); old.setDownloadListener(null);
        old.setWebChromeClient(null); old.setWebViewClient(null);
        root.removeView(old); old.destroy();
    }
    private void openOffline() { shell = false; networkOrigin = ""; targetUrl = OFFLINE; fault.setVisibility(View.GONE); updateChrome(); web.stopLoading(); loadTarget(); }
    private void openCloud() { shell = false; networkOrigin = ""; targetUrl = CLOUD; fault.setVisibility(View.GONE); updateChrome(); web.stopLoading(); loadTarget(); }
    private static boolean isLocal(Uri uri) { return ASSET_HOST.equalsIgnoreCase(uri.getHost()); }
    private void loadTarget() {
        rendererRecoveryPending177 = false;
        currentPage177 = RendererDiagnostics.displayPage(targetUrl);
        bootPhase177 = RendererDiagnostics.trustedGameUrl(targetUrl) ? "原生页面载入" : "尚未载入本地游戏";
        if (!isLocal(Uri.parse(targetUrl))) { web.loadUrl(targetUrl); return; }
        try {
            String asset = assetPath(Uri.parse(targetUrl).getEncodedPath());
            String html = localAssets.readText(asset);
            if (HOME.equals(targetUrl)) {
                html = html.replace("<link rel=\"stylesheet\" href=\"terminal.css\">", "<style>" + localAssets.readText("shell/terminal.css") + "</style>")
                        .replace("<script src=\"terminal.js\"></script>", "<script>" + localAssets.readText("shell/terminal.js") + "</script>");
            }
            // Deliver the document from the APK directly; keep HTTPS for relative assets, fetch and storage.
            // Preserve the leading doctype/standards mode. This executes before bundled runtime scripts.
            int head = html.indexOf("<head>");
            if (head < 0) throw new IllegalStateException("Bundled page has no head");
            String cloudInstall = CloudProxy199.trustedDocument(targetUrl) ? localAssets.readText("shell/cloud-native199.js") : "";
            html = html.substring(0, head + 6) + "<script>" + cloudInstall + "</script><script>" + AUDIO_INSTALL
                    + (paused ? AUDIO_PAUSE : "") + "</script>" + html.substring(head + 6);
            web.loadDataWithBaseURL(targetUrl, html, "text/html", null, targetUrl);
        } catch (Exception error) {
            android.util.Log.e("PRTS_LOCAL", "Document load failed: " + targetUrl, error);
            if (HOME.equals(targetUrl)) {
                String fallback = "<!doctype html><html lang='zh-CN'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>"
                        + "<style>body{background:#e9ede5;color:#1f272a;font:20px sans-serif;padding:7vw}h1{border-left:8px solid #d92b56;padding-left:20px}a,button{display:inline-block;padding:18px;background:#c9dc38;color:#1f272a;border:0;text-decoration:none;margin:12px 0}input{padding:16px;font-size:18px}</style>"
                        + "<h1>PRTS / 手机作战终端</h1><p>v2.0.3 · 云联机 / 离线作战</p><a href='/cloud'>云端联机</a> <a href='/offline'>离线作战</a>"
                        + "<form action='/connect'><input name='url' placeholder='电脑房主 IP:端口'><button>连接房主</button></form></html>";
                web.loadDataWithBaseURL(HOME, fallback, "text/html", null, HOME);
            } else failure("无法读取安装包内的离线游戏。\n资源：game/moba_single.html\n原因：" + error.getClass().getSimpleName());
        }
    }
    private void connect(String value) {
        try {
            String address = HostAddress.connectUrl(value); networkOrigin = HostAddress.origin(HostAddress.validate(address));
            preferences.edit().putString("host", value.trim()).apply(); shell = false; targetUrl = address;
            rendererRecoveryPending177 = false; bootPhase177 = "联机页面（不采集控制台阶段）";
            currentPage177 = RendererDiagnostics.displayPage(address);
            fault.setVisibility(View.GONE); updateChrome(); web.loadUrl(address);
        } catch (IllegalArgumentException e) { new AlertDialog.Builder(this).setTitle("检查房主地址").setMessage(e.getMessage()).setPositiveButton("修改地址", null).show(); }
    }
    private void updateChrome() {
        if (!shell && !paused) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }
    private void failure(String detail) {
        showFailure(detail, RendererDiagnostics.environment(appIdentity1954(), webViewPackage177(), Build.MANUFACTURER + " " + Build.MODEL,
                Build.VERSION.RELEASE + " / API " + Build.VERSION.SDK_INT, targetUrl, bootPhase177));
    }
    private void showFailure(String detail, String context) {
        if (destroyed) return;
        boolean local = isLocal(Uri.parse(targetUrl));
        faultTitle.setText(local ? "PRTS / 本地资源诊断" : "PRTS / 连接诊断");
        displayedDiagnostic177 = detail + "\n\n" + (local
                ? "这是安装包内页面的问题，无需电脑房主。可手动重新载入或返回终端；若重复出现，请复制诊断。"
                : "请确认电脑房主仍在运行，手机与电脑处于同一 Wi-Fi，且地址、端口正确。也可直接选择离线作战。")
                + (context.isEmpty() ? "" : "\n\n" + context) + "\n诊断仅保存在本机，不会上传。";
        faultMessage.setText(displayedDiagnostic177);
        preferences.edit().putString("lastNativeDiagnostic177", displayedDiagnostic177).apply();
        fault.setVisibility(View.VISIBLE); progress.setVisibility(View.GONE);
    }
    private String webViewPackage177() {
        try { PackageInfo info = WebView.getCurrentWebViewPackage();
            return info == null ? "未知" : info.packageName + " " + (info.versionName == null ? "未知版本" : info.versionName);
        } catch (RuntimeException ignored) { return "无法读取"; }
    }
    private String appIdentity1954() {
        try {
            PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
            long versionCode = Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
            return RendererDiagnostics.appIdentity(info.versionName, versionCode, android.os.Process.is64Bit());
        } catch (Exception ignored) {
            return RendererDiagnostics.appIdentity("未知", -1, android.os.Process.is64Bit());
        }
    }
    private String rendererDiagnostic177(RenderProcessGoneDetail detail) {
        long available = -1; Boolean low = null;
        try { ActivityManager manager = (ActivityManager) getSystemService(ACTIVITY_SERVICE);
            if (manager != null) { ActivityManager.MemoryInfo memory = new ActivityManager.MemoryInfo(); manager.getMemoryInfo(memory); available = memory.availMem; low = memory.lowMemory; }
        } catch (RuntimeException ignored) { }
        return RendererDiagnostics.rendererExit(detail.didCrash(), appIdentity1954(), webViewPackage177(), Build.MANUFACTURER + " " + Build.MODEL,
                Build.VERSION.RELEASE + " / API " + Build.VERSION.SDK_INT, currentPage177, bootPhase177, available, low,
                new java.text.SimpleDateFormat("yyyy-MM-dd HH:mm:ss Z", Locale.ROOT).format(new java.util.Date()));
    }
    private void notice(String message) { Toast.makeText(this, message, Toast.LENGTH_LONG).show(); }
    private void checkWebViewVersion() {
        PackageInfo info = WebView.getCurrentWebViewPackage();
        if (info == null || info.versionName == null) return;
        try {
            int major = Integer.parseInt(info.versionName.split("\\.")[0]);
            if (major < 110) new AlertDialog.Builder(this).setTitle("建议更新系统 WebView")
                    .setMessage("当前 Android System WebView 版本较旧（" + major + "），可能无法显示模型、特效或触屏界面。请先更新 Android System WebView 或 Chrome 至较新版本，再进入游戏。")
                    .setPositiveButton("我知道了", null).show();
        } catch (NumberFormatException ignored) { }
    }
    private void installAudio() { if (web != null && !destroyed) {
        web.evaluateJavascript(AUDIO_INSTALL, null);
        if (replayOrigin(web.getUrl())) web.evaluateJavascript("window.__ARK_REPLAY_NATIVE165=true;", null);
    } }
    private boolean replayOrigin(String url) {
        try { Uri u = Uri.parse(url == null ? "" : url);
            if ("https".equals(u.getScheme()) && ASSET_HOST.equals(u.getHost()) && u.getPath().startsWith("/game/")) return true;
            return !networkOrigin.isEmpty() && networkOrigin.equals(HostAddress.origin(HostAddress.validate(url)));
        } catch (Exception e) { return false; }
    }
    private void saveReplayPrompt(String origin, String payload, String data, JsPromptResult result) {
        if (!replayOrigin(origin) || web == null || !replayOrigin(web.getUrl())) { result.confirm("保存来源无效"); return; }
        try {
            JSONObject request = new JSONObject(payload); String action = request.getString("action");
            if ("begin".equals(action)) {
                if (replaySavePrompt != null) throw new IllegalStateException("已有保存任务");
                long bytes = request.getLong("bytes"); if (bytes < 1 || bytes > ReplayExport.MAX_BYTES) throw new IllegalArgumentException("文件超过 256 MB");
                replayExport.cancel();
                String name = request.getString("name").replace('/', '_').replace('\\', '_');
                if (!name.endsWith(".arkreplay") || name.length() > 160) throw new IllegalArgumentException("文件名无效");
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream");
                intent.putExtra(Intent.EXTRA_TITLE, name); replaySaveBytes = bytes; replaySavePrompt = result;
                startActivityForResult(intent, REPLAY_SAVE); return;
            }
            if ("append".equals(action)) replayExport.append(data);
            else if ("finish".equals(action)) replayExport.finish();
            else if ("cancel".equals(action)) replayExport.cancel();
            else throw new IllegalArgumentException("无效的保存操作");
            result.confirm("ok");
        } catch (Exception e) { replaySavePrompt = null; try { replayExport.cancel(); } catch (Exception ignored) { }
            result.confirm("保存失败：" + e.getMessage()); }
    }
    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (code == REPLAY_OPEN && replayPicker != null) {
            replayPicker.onReceiveValue(uri == null ? null : new Uri[] { uri }); replayPicker = null;
        } else if (code == REPLAY_SAVE && replaySavePrompt != null) {
            JsPromptResult pending = replaySavePrompt; replaySavePrompt = null;
            if (uri == null) pending.confirm("cancelled");
            else try { replayExport.open(getContentResolver().openOutputStream(uri, "w"), replaySaveBytes); pending.confirm("ok"); }
            catch (Exception e) { pending.confirm("无法保存：" + e.getMessage()); }
        }
    }

    private void askReturn() {
        if (leavingDialog || pendingExit) return;
        if (shell) {
            leavingDialog = true;
            new AlertDialog.Builder(this).setTitle("退出终端？").setMessage("是否关闭应用？")
                    .setPositiveButton("退出", (d, w) -> finish()).setNegativeButton("取消", null)
                    .setOnDismissListener(d -> leavingDialog = false).show(); return;
        }
        leavingDialog = true;
        new AlertDialog.Builder(this).setTitle("返回手机终端？")
                .setMessage(networkOrigin.isEmpty() ? "结束当前离线作战并返回首页。" : "先退出当前房间，再返回首页。其他玩家可以继续对局。")
                .setPositiveButton("退出并返回", (d, w) -> leaveGame()).setNegativeButton("继续作战", null)
                .setOnDismissListener(d -> leavingDialog = false).show();
    }
    private final Runnable exitTimeout = () -> { if (pendingExit) { pendingExit = false; exitFailure("尚未收到退出确认。请恢复房主连接后重试，当前对局会保留。"); } };
    private final Runnable exitPoll = new Runnable() {
        @Override public void run() {
            if (!pendingExit || destroyed || web == null) return;
            final WebView exitView1954 = web;
            web.evaluateJavascript("String((window.__ANDROID_EXIT149X||{}).status||'pending')", value -> {
                if (!pendingExit || destroyed || exitView1954 != web) return;
                if ("\"ok\"".equals(value)) { pendingExit = false; handler.removeCallbacks(exitTimeout); showHome(true); }
                else if ("\"failed\"".equals(value)) { pendingExit = false; handler.removeCallbacks(exitTimeout); exitFailure("房主未能确认退出。请检查连接后重试；当前对局没有被丢弃。"); }
                else handler.postDelayed(this, 150);
            });
        }
    };
    private void leaveGame() {
        pendingExit = true; handler.postDelayed(exitTimeout, 10000);
        // Preserve the authenticated leave acknowledgement before destroying the local game.
        String script = "(function(){window.__ANDROID_EXIT149X={status:'pending'};Promise.resolve().then(async()=>{"
                + "const cloud=window.__ARK_NATIVE_CLOUD199?.endpoint;const base=(new URLSearchParams(location.search).get('client199')==='cloud'&&cloud)||'';"
                + "const watch=JSON.parse(sessionStorage.getItem('ark_watch199')||'null');if(watch?.token){"
                + "const r=await fetch(base+'/api/spectator-leave',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+watch.token},body:'{}'});"
                + "if(!r.ok&&r.status!==401)throw Error('watch leave failed');sessionStorage.removeItem('ark_watch199');}"
                + "await window.__REPLAY165?.finish?.();const saved=JSON.parse(sessionStorage.getItem('ark_lan')||'null');"
                + "if(saved&&saved.token){const r=await fetch(base+'/api/leave',{method:'POST',headers:{"
                + "'Content-Type':'application/json',Authorization:'Bearer '+saved.token},body:'{}'});"
                + "if(!r.ok)throw Error('leave failed');sessionStorage.removeItem('ark_lan');}"
                + "}).then(()=>{window.__ANDROID_EXIT149X.status='ok';},()=>{window.__ANDROID_EXIT149X.status='failed';});})()";
        web.evaluateJavascript(script, null);
        handler.postDelayed(exitPoll, 150);
    }
    private void exitFailure(String message) {
        new AlertDialog.Builder(this).setTitle("暂时无法退出房间").setMessage(message)
                .setPositiveButton("重试退出", (d, w) -> leaveGame()).setNegativeButton("继续作战", null).show();
    }

    private final class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            if (destroyed || view != web) return response(410, "Gone");
            Uri uri = request.getUrl();
            if (!ASSET_HOST.equalsIgnoreCase(uri.getHost())) return null;
            if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getPort() != -1 && uri.getPort() != 443) return response(403, "Forbidden");
            String apiPath = uri.getPath();
            if (apiPath != null && apiPath.startsWith(CloudProxy199.PREFIX + "/")) {
                CloudBridge199 bridge = cloudBridge;
                if (bridge == null || request.isForMainFrame()) return response(403, "Forbidden");
                String auth = "", capability = ""; boolean capabilitySeen = false;
                for (Map.Entry<String, String> header : request.getRequestHeaders().entrySet()) {
                    if ("Authorization".equalsIgnoreCase(header.getKey())) auth = header.getValue();
                    if (CloudProxy199.CAPABILITY_HEADER.equalsIgnoreCase(header.getKey())) {
                        capability = capabilitySeen ? capability + "," + header.getValue() : header.getValue();
                        capabilitySeen = true;
                    }
                }
                return bridge.intercept(request.getMethod(), uri.getEncodedPath()
                        + (uri.getEncodedQuery() == null ? "" : "?" + uri.getEncodedQuery()), auth, capability);
            }
            if (apiPath != null && (apiPath.startsWith("/api/") || apiPath.startsWith("/game/api/"))) {
                boolean status = (apiPath.equals("/api/status") || apiPath.equals("/game/api/status")) && "GET".equals(request.getMethod());
                String body = status ? "{\"build\":\"Android离线版\",\"offline\":true,\"canHost\":false,\"joinUrls\":[],\"rooms\":[],\"maps\":[]}"
                        : "{\"error\":\"手机离线模式无法开房，请先输入电脑房主地址连接\"}";
                return new WebResourceResponse("application/json", "UTF-8", status ? 200 : 503,
                        status ? "OK" : "Service Unavailable", new HashMap<>(), new ByteArrayInputStream(body.getBytes(StandardCharsets.UTF_8)));
            }
            if (!"GET".equals(request.getMethod()) && !"HEAD".equals(request.getMethod())) return response(405, "Method Not Allowed");
            String encoded = uri.getEncodedPath(), asset = assetPath(encoded);
            if (asset == null) return response(403, "Forbidden");
            try {
                InputStream stream = "HEAD".equals(request.getMethod()) ? new ByteArrayInputStream(new byte[0]) : localAssets.open(asset);
                Map<String, String> headers = new HashMap<>(); headers.put("X-Content-Type-Options", "nosniff");
                headers.put("Cache-Control", asset.startsWith("game/assets/") ? "public, max-age=31536000, immutable" : "no-cache");
                String mime = mime(asset), encoding = mime.startsWith("text/") || mime.contains("json") || mime.contains("javascript") ? "UTF-8" : null;
                return new WebResourceResponse(mime, encoding, 200, "OK", headers, stream);
            } catch (Exception e) {
                android.util.Log.e("PRTS_LOCAL", "Resource load failed: " + asset, e);
                return response(404, "Not Found");
            }
        }
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (destroyed || view != web) return true;
            if (!request.isForMainFrame()) return false;
            return navigation(request.getUrl());
        }
        @Override public boolean shouldOverrideUrlLoading(WebView view, String url) { return destroyed || view != web || navigation(Uri.parse(url)); }
        @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
            if (destroyed || view != web) return;
            if (cloudBridge != null) cloudBridge.pageStarted(url);
            currentPage177 = RendererDiagnostics.displayPage(url);
            if (progress != null) progress.setVisibility(View.VISIBLE); installAudio();
        }
        @Override public void onPageCommitVisible(WebView view, String url) { if (!destroyed && view == web) { installAudio(); if (cloudBridge != null) cloudBridge.attach(url); } }
        @Override public void onPageFinished(WebView view, String url) {
            if (destroyed || view != web) return;
            installAudio(); immersive(); if (cloudBridge != null) cloudBridge.attach(url);
            if (HOME.equals(url)) web.evaluateJavascript("(function(){const e=document.getElementById('hostAddress');if(e)e.value=" + JSONObject.quote(preferences.getString("host", "")) + ";})()", null);
            if (paused) web.evaluateJavascript(AUDIO_PAUSE, null);
        }
        @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (destroyed || view != web) return;
            if (currentFailure(request)) failure("页面加载失败：" + error.getDescription());
        }
        @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse error) {
            if (destroyed || view != web) return;
            if (currentFailure(request)) failure(isLocal(request.getUrl())
                    ? "安装包内页面读取失败（HTTP " + error.getStatusCode() + "）。"
                    : "房主返回了错误页面（HTTP " + error.getStatusCode() + "）。请检查地址和端口。");
        }
        private boolean currentFailure(WebResourceRequest request) {
            if (!request.isForMainFrame()) return false;
            // Late errors from the previous host must not cover the local terminal after navigation.
            return request.getUrl().toString().equals(targetUrl);
        }
        @Override public void onReceivedSslError(WebView view, SslErrorHandler ssl, SslError error) { ssl.cancel(); if (!destroyed && view == web) failure("HTTPS 证书校验失败。请使用有效证书；同一 Wi-Fi 可使用电脑的 http 局域网地址。"); }
        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (destroyed || view != web) return true; // Replaced hosts have already been destroyed.
            String diagnostic = rendererDiagnostic177(detail);
            preferences.edit().putString("lastRendererDiagnostic177", diagnostic).apply();
            rendererRecoveryPending177 = true; pendingExit = false;
            handler.removeCallbacks(exitTimeout); handler.removeCallbacks(exitPoll);
            if (replayPicker != null) { replayPicker.onReceiveValue(null); replayPicker = null; }
            if (replaySavePrompt != null) { replaySavePrompt.cancel(); replaySavePrompt = null; }
            try { replayExport.cancel(); } catch (Exception ignored) { }
            if (cloudBridge != null) { cloudBridge.close(); cloudBridge = null; }
            root.removeView(view); view.destroy(); web = null;
            // Recreate only the blank host. The failed page is loaded solely by a user's recovery action.
            createWebView(); showFailure(diagnostic, ""); return true;
        }
    }

    private boolean navigation(Uri uri) {
        if (ASSET_HOST.equalsIgnoreCase(uri.getHost()) && "https".equalsIgnoreCase(uri.getScheme())) {
            String path = uri.getPath();
            if ("/connect".equals(path)) { if (shell) connect(uri.getQueryParameter("url")); return true; }
            if ("/offline".equals(path)) { if (shell) openOffline(); return true; }
            if ("/cloud".equals(path)) { if (shell) openCloud(); return true; }
            if ("/home".equals(path)) { askReturn(); return true; }
            if ("/webgl-lost".equals(path)) { failure("图形上下文已丢失。请重试载入，或降低游戏画质后再次进入。"); return true; }
            if (path != null && (path.startsWith("/shell/") || path.startsWith("/game/"))) return false;
            return true;
        }
        String path = uri.getPath() == null ? "" : uri.getPath().toLowerCase(Locale.ROOT);
        if (path.endsWith(".exe") || path.endsWith(".msi") || path.endsWith(".bat") || path.endsWith(".cmd") || path.endsWith(".ps1")) {
            notice("这是 Windows 安装文件，安卓无法运行。请连接同一 Wi-Fi 电脑房主的局域网地址；Radmin 没有安卓客户端。"); return true;
        }
        try {
            URI checked = HostAddress.validate(uri.toString());
            if (!networkOrigin.isEmpty() && networkOrigin.equals(HostAddress.origin(checked))) return false;
            notice("请先返回终端，再填写新的房主地址。");
        } catch (IllegalArgumentException e) { notice(e.getMessage()); }
        return true;
    }

    static String assetPath(String encoded) {
        if (encoded == null || !encoded.startsWith("/") || encoded.contains("//")) return null;
        if (encoded.matches("(?s).*%(?![0-9a-fA-F]{2}).*")) return null;
        if (encoded.matches("(?i).*%(?:2f|5c).*")) return null;
        String path = Uri.decode(encoded);
        if (path.indexOf('\\') >= 0 || path.indexOf('%') >= 0) return null;
        for (int i = 0; i < path.length(); i++) if (path.charAt(i) < 32) return null;
        String[] parts = path.substring(1).split("/", -1);
        if (parts.length < 2 || !"shell".equals(parts[0]) && !"game".equals(parts[0])) return null;
        for (String part : parts) if (part.isEmpty() || part.equals(".") || part.equals("..")) return null;
        return path.substring(1);
    }
    private static WebResourceResponse response(int code, String reason) {
        return new WebResourceResponse("text/plain", "UTF-8", code, reason, new HashMap<>(), new ByteArrayInputStream(reason.getBytes(StandardCharsets.UTF_8)));
    }
    static String mime(String path) {
        String p = path.toLowerCase(Locale.ROOT);
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js") || p.endsWith(".cjs") || p.endsWith(".mjs")) return "application/javascript";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".gif")) return "image/gif";
        if (p.endsWith(".ico")) return "image/x-icon";
        if (p.endsWith(".wav")) return "audio/wav";
        if (p.endsWith(".ogg")) return "audio/ogg";
        if (p.endsWith(".mp3")) return "audio/mpeg";
        if (p.endsWith(".mp4")) return "video/mp4";
        if (p.endsWith(".wasm")) return "application/wasm";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".woff")) return "font/woff";
        if (p.endsWith(".ttf")) return "font/ttf";
        if (p.endsWith(".atlas") || p.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }
    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) { controller.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars()); controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override public void onWindowFocusChanged(boolean focused) { super.onWindowFocusChanged(focused); if (focused) immersive(); }
    @Override public void onBackPressed() { askReturn(); }
    @Override protected void onPause() {
        paused = true; updateChrome();
        if (cloudBridge != null) cloudBridge.pause();
        if (web != null) { web.evaluateJavascript(AUDIO_PAUSE, null); web.onPause(); web.pauseTimers(); }
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume(); paused = false;
        if (cloudBridge != null) cloudBridge.resume();
        if (web != null) { web.resumeTimers(); web.onResume(); web.evaluateJavascript(AUDIO_RESUME, null); }
        updateChrome(); immersive();
    }
    @Override protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state); state.putString("target", targetUrl); state.putBoolean("shell", shell); state.putString("origin", networkOrigin); state.putBoolean("rendererRecoveryPending177", rendererRecoveryPending177); if (web != null) web.saveState(state);
    }
    @Override protected void onDestroy() {
        destroyed = true; handler.removeCallbacksAndMessages(null);
        if (replayPicker != null) { replayPicker.onReceiveValue(null); replayPicker = null; }
        if (replaySavePrompt != null) { replaySavePrompt.cancel(); replaySavePrompt = null; }
        try { replayExport.cancel(); } catch (Exception ignored) { }
        releaseGameWebView1954();
        if (localAssets != null) localAssets.close();
        super.onDestroy();
    }
}
