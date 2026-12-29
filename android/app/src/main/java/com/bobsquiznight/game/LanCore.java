package com.bobsquiznight.game;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URI;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import org.java_websocket.WebSocket;
import org.java_websocket.client.WebSocketClient;
import org.java_websocket.handshake.ClientHandshake;
import org.java_websocket.handshake.ServerHandshake;
import org.java_websocket.server.WebSocketServer;

/**
 * The local network part of the game, without anything from Android in it, so that it is also tested on a computer.
 * Host: a WebSocket server for the players and a small page server for a guest who has no app.
 * Guest: a WebSocket client.
 */
public class LanCore {
    public interface Events {
        void onOpen(int conn);
        void onMessage(int conn, String text);
        void onClose(int conn);
        void onError(String what);
    }

    /** Where the pages for a guest without the app come from. Returns null when there is no such file. */
    public interface Files {
        InputStream open(String path) throws IOException;
    }

    private static final int MAX_CONNECTIONS = 40;
    private static final int MAX_MESSAGE = 16 * 1024;

    private final Events events;
    private final Map<Integer, WebSocket> conns = new ConcurrentHashMap<>();
    private final AtomicInteger ids = new AtomicInteger(1);
    private WebSocketServer server;
    private ServerSocket pages;
    private ExecutorService pool;

    public LanCore(Events events) { this.events = events; }

    /* ---- host ---- */
    public synchronized void startServer(int port) throws Exception {
        stopServer();
        final Object ready = new Object();
        final boolean[] state = new boolean[2];
        WebSocketServer s = new WebSocketServer(new InetSocketAddress(port), 1) {
            @Override public void onStart() { synchronized (ready) { state[0] = true; ready.notifyAll(); } }
            @Override public void onOpen(WebSocket c, ClientHandshake h) {
                if (conns.size() >= MAX_CONNECTIONS) { c.close(1013); return; }
                int id = ids.getAndIncrement();
                c.setAttachment(id);
                conns.put(id, c);
                events.onOpen(id);
            }
            @Override public void onMessage(WebSocket c, String text) {
                Integer id = c.getAttachment();
                if (id != null && text.length() <= MAX_MESSAGE) events.onMessage(id, text);
            }
            @Override public void onMessage(WebSocket c, ByteBuffer b) { c.close(1003); }
            @Override public void onClose(WebSocket c, int code, String why, boolean remote) {
                Integer id = c.getAttachment();
                if (id != null && conns.remove(id) != null) events.onClose(id);
            }
            @Override public void onError(WebSocket c, Exception e) {
                if (c == null) synchronized (ready) { state[1] = true; ready.notifyAll(); }
                events.onError(String.valueOf(e));
            }
        };
        s.setReuseAddr(true);
        s.setTcpNoDelay(true);
        s.setConnectionLostTimeout(10);
        s.start();
        synchronized (ready) {
            long until = System.currentTimeMillis() + 4000;
            while (!state[0] && !state[1] && System.currentTimeMillis() < until) ready.wait(200);
        }
        if (!state[0] || state[1]) { try { s.stop(200); } catch (Exception ignored) { } throw new IOException("port " + port + " is not available"); }
        server = s;
    }

    public synchronized void stopServer() {
        if (server != null) { try { server.stop(300); } catch (Exception ignored) { } server = null; }
        for (Integer id : new ArrayList<>(conns.keySet())) if (conns.remove(id) != null) events.onClose(id);
        if (pages != null) { try { pages.close(); } catch (IOException ignored) { } pages = null; }
        if (pool != null) { pool.shutdownNow(); pool = null; }
    }

    public boolean send(int conn, String text) {
        WebSocket c = conns.get(conn);
        if (c == null) return false;
        try { c.send(text); return true; } catch (Exception e) { return false; }
    }

    public void close(int conn) {
        WebSocket c = conns.get(conn);
        if (c != null) c.close(1000);
    }

    /* ---- guest ---- */
    public int connect(String url) throws Exception {
        final int id = ids.getAndIncrement();
        WebSocketClient c = new WebSocketClient(new URI(url)) {
            @Override public void onOpen(ServerHandshake h) { events.onOpen(id); }
            @Override public void onMessage(String text) { events.onMessage(id, text); }
            @Override public void onClose(int code, String why, boolean remote) { conns.remove(id); events.onClose(id); }
            @Override public void onError(Exception e) { events.onError(String.valueOf(e)); }
        };
        c.setTcpNoDelay(true);
        c.setConnectionLostTimeout(10);
        conns.put(id, c);
        Thread t = new Thread(() -> { try { c.connectBlocking(3500, java.util.concurrent.TimeUnit.MILLISECONDS); if (!c.isOpen()) c.close(); } catch (Exception ignored) { } });
        t.setDaemon(true);
        t.start();
        return id;
    }

    /* ---- the page for a guest without the app ---- */
    public synchronized void startPages(int port, Files files) throws IOException {
        final ServerSocket s = new ServerSocket();
        s.setReuseAddress(true);
        s.bind(new InetSocketAddress(port));
        final ExecutorService p = Executors.newFixedThreadPool(6);
        pages = s;
        pool = p;
        Thread t = new Thread(() -> {
            while (!s.isClosed()) {
                try { Socket c = s.accept(); p.execute(() -> page(c, files)); } catch (Exception e) { if (s.isClosed()) return; }
            }
        });
        t.setDaemon(true);
        t.start();
    }

    private static void page(Socket c, Files files) {
        try (Socket sock = c) {
            sock.setSoTimeout(5000);
            InputStream in = sock.getInputStream();
            ByteArrayOutputStream head = new ByteArrayOutputStream();
            int b, tail = 0;
            while (head.size() < 8192 && (b = in.read()) >= 0) {
                head.write(b);
                tail = (b == '\n') ? tail + 1 : (b == '\r' ? tail : 0);
                if (tail == 2) break;
            }
            String[] first = head.toString("ISO-8859-1").split("\r?\n", 2)[0].split(" ");
            OutputStream out = sock.getOutputStream();
            if (first.length < 2 || !first[0].equals("GET")) { reply(out, "405 Method Not Allowed", "text/plain", new byte[0]); return; }
            String path = first[1].split("\\?", 2)[0];
            if (path.equals("/")) path = "/index.html";
            InputStream f = path.matches("(/[A-Za-z0-9_-][A-Za-z0-9._-]*)+") ? files.open(path.substring(1)) : null;
            if (f == null) { reply(out, "404 Not Found", "text/plain", "404".getBytes(StandardCharsets.UTF_8)); return; }
            ByteArrayOutputStream body = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            try (InputStream src = f) { for (int n; (n = src.read(buf)) > 0; ) body.write(buf, 0, n); }
            reply(out, "200 OK", type(path), body.toByteArray());
        } catch (Exception ignored) { /* the visitor left */ }
    }

    private static void reply(OutputStream out, String status, String type, byte[] body) throws IOException {
        out.write(("HTTP/1.1 " + status + "\r\nContent-Type: " + type + "\r\nContent-Length: " + body.length
            + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.UTF_8));
        out.write(body);
        out.flush();
    }

    private static String type(String p) {
        if (p.endsWith(".html")) return "text/html; charset=utf-8";
        if (p.endsWith(".js")) return "text/javascript; charset=utf-8";
        if (p.endsWith(".css")) return "text/css; charset=utf-8";
        if (p.endsWith(".png")) return "image/png";
        return "application/octet-stream";
    }

    /** This phone's addresses on the Wi-Fi or on its own hotspot, not on mobile data or a VPN. */
    public static List<String> addresses() {
        List<String> wifi = new ArrayList<>(), other = new ArrayList<>();
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback() || n.isPointToPoint()) continue;
                String name = n.getName();
                if (name.startsWith("rmnet") || name.startsWith("ccmni") || name.startsWith("tun")) continue;
                for (InetAddress a : Collections.list(n.getInetAddresses())) {
                    if (!(a instanceof Inet4Address) || !a.isSiteLocalAddress()) continue;
                    (name.startsWith("wlan") || name.startsWith("ap") || name.startsWith("swlan") ? wifi : other).add(a.getHostAddress());
                }
            }
        } catch (Exception ignored) { }
        wifi.addAll(other);
        return wifi;
    }
}
