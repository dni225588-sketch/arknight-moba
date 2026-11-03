package cn.prts.arknightmoba;

import java.io.ByteArrayOutputStream;
import java.io.Closeable;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/** APK-local resources only. A failed AssetManager read must never become a network request. */
public final class LocalAssetStore implements Closeable {
    public interface Opener { InputStream open(String path) throws IOException; }
    private final Opener primary;
    private final File[] archives;
    private final List<ZipFile> opened = new ArrayList<>();
    private boolean indexed, closed;

    public LocalAssetStore(Opener primary, File[] archives) {
        this.primary = primary;
        this.archives = archives.clone();
    }

    static boolean validPath(String path) {
        if (path == null || !(path.startsWith("shell/") || path.startsWith("game/"))) return false;
        if (path.indexOf('\\') >= 0 || path.indexOf('%') >= 0 || path.indexOf('?') >= 0 || path.indexOf('#') >= 0) return false;
        for (int i=0; i<path.length(); i++) if (path.charAt(i)<32) return false;
        for (String part : path.split("/", -1)) if (part.isEmpty() || part.equals(".") || part.equals("..")) return false;
        return true;
    }

    public synchronized InputStream open(String path) throws IOException {
        if (closed) throw new IOException("Local asset store is closed");
        if (!validPath(path)) throw new IOException("Invalid local resource path");
        Exception initial;
        try { return primary.open(path); }
        catch (IOException | RuntimeException e) { initial = e; }
        if (!indexed) {
            indexed = true;
            for (File file : archives) if (file != null && file.isFile()) {
                try { opened.add(new ZipFile(file)); } catch (IOException ignored) { }
            }
        }
        for (ZipFile zip : opened) {
            ZipEntry entry = zip.getEntry("assets/" + path);
            if (entry != null && !entry.isDirectory()) return zip.getInputStream(entry);
        }
        FileNotFoundException error = new FileNotFoundException("Bundled resource missing: " + path);
        error.initCause(initial); throw error;
    }

    public String readText(String path) throws IOException {
        try (InputStream in = open(path); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[16384]; int n;
            while ((n = in.read(buffer)) != -1) {
                if (out.size() + n > 8 * 1024 * 1024) throw new IOException("Local HTML exceeds 8 MiB");
                out.write(buffer, 0, n);
            }
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    @Override public synchronized void close() {
        closed = true;
        for (ZipFile zip : opened) try { zip.close(); } catch (IOException ignored) { }
        opened.clear();
    }
}
