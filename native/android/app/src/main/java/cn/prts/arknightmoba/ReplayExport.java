package cn.prts.arknightmoba;

import java.io.IOException;
import java.io.OutputStream;
import java.util.Base64;

/** Writes only to the document explicitly selected in Android's save picker. */
final class ReplayExport {
    static final long MAX_BYTES = 256L * 1024 * 1024;
    private OutputStream stream;
    private long expected, written;

    synchronized void open(OutputStream target, long bytes) throws IOException {
        if (target == null || bytes < 1 || bytes > MAX_BYTES) {
            if (target != null) target.close();
            throw new IOException("回放大小超出限制");
        }
        cancel(); stream = target; expected = bytes; written = 0;
    }
    synchronized void append(String encoded) throws IOException {
        if (stream == null) throw new IOException("请先选择保存位置");
        if (encoded == null || encoded.length() > 131072) throw new IOException("分段过大");
        byte[] bytes;
        try { bytes = Base64.getDecoder().decode(encoded); }
        catch (IllegalArgumentException e) { throw new IOException("回放分段损坏"); }
        if (written + bytes.length > expected) throw new IOException("回放大小不匹配");
        stream.write(bytes); written += bytes.length;
    }
    synchronized void finish() throws IOException {
        if (stream == null || written != expected) throw new IOException("回放尚未写入完整");
        try { stream.flush(); } finally { cancel(); }
    }
    synchronized void cancel() throws IOException {
        OutputStream old = stream; stream = null; written = expected = 0;
        if (old != null) old.close();
    }
}
