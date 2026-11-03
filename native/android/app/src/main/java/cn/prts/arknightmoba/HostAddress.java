package cn.prts.arknightmoba;

import java.net.InetAddress;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.URLDecoder;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Pure Java validation, shared by typed addresses and full-page navigation. */
public final class HostAddress {
    private HostAddress() { }

    public static String connectUrl(String input) {
        URI uri = validate(input);
        List<String> query = new ArrayList<>();
        if (uri.getRawQuery() != null && !uri.getRawQuery().isEmpty()) {
            for (String part : uri.getRawQuery().split("&", -1)) {
                if (part.isEmpty()) continue;
                String key = part.split("=", 2)[0];
                try { key = URLDecoder.decode(key, "UTF-8"); }
                catch (Exception e) { throw new IllegalArgumentException("地址中的参数格式不正确。"); }
                if (!"mobile".equals(key) && !"lan".equals(key)) query.add(part);
            }
        }
        query.add("mobile=1");
        query.add("lan=1");
        String host = plainHost(uri);
        if (host.indexOf(':') >= 0) host = "[" + host + "]";
        String pathname = uri.getRawPath();
        if (pathname == null || pathname.isEmpty()) pathname = "/";
        return uri.getScheme().toLowerCase(Locale.ROOT) + "://" + host
                + (uri.getPort() < 0 ? "" : ":" + uri.getPort()) + pathname + "?"
                + String.join("&", query)
                + (uri.getRawFragment() == null ? "" : "#" + uri.getRawFragment());
    }

    public static URI validate(String input) {
        if (input != null) for (int i = 0; i < input.length(); i++) if (Character.isISOControl(input.charAt(i)))
            throw new IllegalArgumentException("房主地址中不能包含非法控制字符。");
        if (input == null || input.trim().isEmpty())
            throw new IllegalArgumentException("请填写电脑房主的地址，例如 192.168.1.8:8787。");
        String value = input.trim();
        if (value.length() > 2048 || value.matches("(?s).*\\s+.*")
                || value.indexOf('\\') >= 0 || value.indexOf('\0') >= 0)
            throw new IllegalArgumentException("房主地址中不能包含空格或非法字符。");
        if (!value.matches("(?i)^[a-z][a-z0-9+.-]*://.*")) value = "http://" + value;
        final URI uri;
        try { uri = new URI(value); }
        catch (URISyntaxException e) { throw new IllegalArgumentException("地址格式不正确，请检查 IP、端口及路径。"); }
        String scheme = uri.getScheme();
        if (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme))
            throw new IllegalArgumentException("仅支持 http 或 https 房主地址。");
        if (uri.getRawUserInfo() != null || uri.getHost() == null || uri.isOpaque())
            throw new IllegalArgumentException("请使用完整 IP 或域名地址，不要包含账号和密码。");
        String path = uri.getPath();
        if (path != null) {
            if (path.indexOf('\\') >= 0 || path.indexOf('%') >= 0)
                throw new IllegalArgumentException("地址路径中包含不支持的编码或反斜杠。");
            for (int i = 0; i < path.length(); i++) if (path.charAt(i) < 32)
                throw new IllegalArgumentException("地址路径中包含非法控制字符。");
            for (String segment : path.split("/", -1)) if (segment.equals(".") || segment.equals(".."))
                throw new IllegalArgumentException("请填写规范的房主路径，不要包含路径跳转。");
        }
        if (uri.getPort() == 0 || uri.getPort() > 65535 || uri.getPort() < -1)
            throw new IllegalArgumentException("端口必须在 1 至 65535 之间。");
        String authority = uri.getRawAuthority();
        if (authority.endsWith(":")) throw new IllegalArgumentException("冒号后需要填写端口。");
        String host = plainHost(uri);
        if (host.equals("localhost") || host.endsWith(".localhost")
                || host.equals("appassets.androidplatform.net"))
            throw localAddress();
        if (host.indexOf(':') >= 0) {
            if (host.indexOf('%') >= 0) throw new IllegalArgumentException("暂不支持带区域编号的 IPv6 地址。");
            try {
                InetAddress address = InetAddress.getByName(host);
                if (address.isLoopbackAddress() || address.isAnyLocalAddress()) throw localAddress();
            } catch (IllegalArgumentException e) { throw e; }
            catch (Exception e) { throw new IllegalArgumentException("IPv6 地址格式不正确。"); }
        } else if (host.matches("[0-9.]+")) {
            String[] parts = host.split("\\.", -1);
            if (parts.length != 4) throw new IllegalArgumentException("IPv4 地址需要完整的四段数字。");
            for (String part : parts) {
                if (part.isEmpty() || part.length() > 3 || part.length() > 1 && part.startsWith("0"))
                    throw new IllegalArgumentException("请使用标准十进制 IPv4 地址。");
                int n;
                try { n = Integer.parseInt(part); } catch (NumberFormatException e) { n = -1; }
                if (n < 0 || n > 255) throw new IllegalArgumentException("IPv4 地址的每一段应在 0 至 255 之间。");
            }
            if (parts[0].equals("127") || parts[0].equals("0")) throw localAddress();
        } else {
            if (host.matches("(?i)(?:0x[0-9a-f]+|[0-9]+)(?:\\.(?:0x[0-9a-f]+|[0-9]+))*"))
                throw new IllegalArgumentException("请使用标准 IP 地址或域名。");
            if (host.length() > 253) throw new IllegalArgumentException("域名过长。");
            for (String label : host.split("\\.", -1))
                if (!label.matches("[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?"))
                    throw new IllegalArgumentException("域名格式不正确。");
        }
        return uri;
    }

    public static String origin(URI uri) {
        int port = uri.getPort();
        if (port < 0) port = "https".equalsIgnoreCase(uri.getScheme()) ? 443 : 80;
        String host = plainHost(uri);
        if (host.indexOf(':') >= 0) {
            try { host = InetAddress.getByName(host).getHostAddress().toLowerCase(Locale.ROOT); }
            catch (Exception e) { throw new IllegalArgumentException("IPv6 地址格式不正确。"); }
            if (host.indexOf(':') >= 0) host = "[" + host + "]";
        }
        return uri.getScheme().toLowerCase(Locale.ROOT) + "://" + host + ":" + port;
    }

    private static String plainHost(URI uri) {
        String host = uri.getHost().toLowerCase(Locale.ROOT);
        if (host.startsWith("[") && host.endsWith("]")) host = host.substring(1, host.length() - 1);
        while (host.endsWith(".")) host = host.substring(0, host.length() - 1);
        return host;
    }

    private static IllegalArgumentException localAddress() {
        return new IllegalArgumentException("这个地址指向手机自身。请填写电脑的局域网 IP 或可达的公网地址，不能使用 localhost、127.0.0.1 或 0.0.0.0。");
    }
}
