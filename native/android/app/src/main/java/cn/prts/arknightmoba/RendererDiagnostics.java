package cn.prts.arknightmoba;

import java.net.URI;
import java.util.Locale;

/** Bounded, local-only renderer diagnostics. No arbitrary console text is retained. */
final class RendererDiagnostics {
    static final String BOOT_PREFIX = "[ARK_BOOT177] ";
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    static final int MAX_PHASE = 160;
    static final String PACKAGE_BUILD = "ark-moba-release-197";

    private RendererDiagnostics() { }

    static boolean releaseGameOnHome(boolean confirmedExit, boolean shell, boolean rendererRecoveryPending) {
        return confirmedExit && !shell && !rendererRecoveryPending;
    }

    private static URI uri(String value) {
        try { return new URI(value == null ? "" : value); }
        catch (Exception ignored) { return null; }
    }

    static boolean trustedGameUrl(String value) {
        URI u = uri(value);
        return u != null && "https".equalsIgnoreCase(u.getScheme())
                && ASSET_HOST.equalsIgnoreCase(u.getHost()) && u.getRawUserInfo() == null
                && (u.getPort() == -1 || u.getPort() == 443)
                && u.getRawPath() != null && u.getRawPath().startsWith("/game/")
                && !u.getRawPath().contains("..") && !u.getRawPath().contains("%")
                && !u.getRawPath().contains("\\");
    }

    static String bootPhase(String source, String currentPage, String targetPage, String message) {
        if (message == null || !message.startsWith(BOOT_PREFIX)
                || !trustedGameUrl(source) || !trustedGameUrl(currentPage) || !trustedGameUrl(targetPage)
                || !displayPage(currentPage).equals(displayPage(targetPage))) return null;
        String stage = bounded(message.substring(BOOT_PREFIX.length()), MAX_PHASE);
        return stage.isEmpty() ? null : stage;
    }

    /** Scheme, host, optional port and path only; no credentials, room query or fragment. */
    static String displayPage(String value) {
        URI u = uri(value);
        if (u == null || u.getScheme() == null || u.getHost() == null) return "不可用";
        String host = u.getHost().toLowerCase(Locale.ROOT);
        if (host.indexOf(':') >= 0 && !host.startsWith("[")) host = "[" + host + "]";
        return bounded(u.getScheme().toLowerCase(Locale.ROOT) + "://" + host
                + (u.getPort() < 0 ? "" : ":" + u.getPort())
                + (u.getRawPath() == null || u.getRawPath().isEmpty() ? "/" : u.getRawPath()), 512);
    }

    static String bounded(String value, int max) {
        if (value == null) return "";
        StringBuilder out = new StringBuilder();
        boolean space = false;
        for (int i = 0; i < value.length() && out.length() < max; i++) {
            char c = value.charAt(i);
            if (Character.isISOControl(c) || Character.isWhitespace(c)) { space = out.length() > 0; continue; }
            if (space && out.length() < max) out.append(' ');
            space = false;
            if (out.length() < max) out.append(c);
        }
        return out.toString().trim();
    }

    static String appIdentity(String versionName, long versionCode, boolean process64Bit) {
        return "版本：" + bounded(versionName, 40) + " · android.1（versionCode=" + versionCode + "）"
                + "\n包构建：" + PACKAGE_BUILD + "\n应用进程位数：" + (process64Bit ? "64-bit" : "32-bit");
    }

    static String environment(String appIdentity, String webViewPackage, String model, String androidVersion, String page, String stage) {
        return appIdentity + "\nWebView：" + bounded(webViewPackage, 180)
                + "\n机型：" + bounded(model, 120) + "\nAndroid：" + bounded(androidVersion, 80)
                + "\n页面：" + displayPage(page) + "\n本地最后加载阶段：" + bounded(stage, MAX_PHASE);
    }

    static String rendererExit(boolean didCrash, String appIdentity, String webViewPackage, String model, String androidVersion,
                               String page, String stage, long availableBytes, Boolean lowMemory, String time) {
        String reason = didCrash
                ? "网页渲染器发生崩溃（didCrash=true）。此回调不提供具体崩溃原因。"
                : "网页渲染器被系统终止（didCrash=false）。仅凭此回调不能确定是否内存不足。";
        String memory = availableBytes < 0 ? "不可用" : (availableBytes / (1024L * 1024L)) + " MiB";
        return reason + "\n\n" + environment(appIdentity, webViewPackage, model, androidVersion, page, stage)
                + "\n诊断时间：" + bounded(time, 80)
                + "\n诊断时可用内存：" + memory + "；lowMemory=" + (lowMemory == null ? "不可用" : lowMemory)
                + "\n内存值为退出后诊断快照，不代表崩溃前峰值或退出原因。";
    }
}
