package com.bobsquiznight.game;

import android.content.Context;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdServiceInfo;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Connects LanCore to the game's screen, and announces and finds games on the same Wi-Fi (mDNS). */
@CapacitorPlugin(name = "Lan")
public class LanPlugin extends Plugin {
    private static final String TYPE = "_bobsquiz._tcp.";
    private final ExecutorService work = Executors.newSingleThreadExecutor();
    private LanCore core;
    private NsdManager nsd;
    private NsdManager.RegistrationListener announced;
    private NsdManager.DiscoveryListener browsing;
    private final ArrayDeque<NsdServiceInfo> toResolve = new ArrayDeque<>();
    private boolean resolving;

    @Override
    public void load() {
        nsd = (NsdManager) getContext().getSystemService(Context.NSD_SERVICE);
        core = new LanCore(new LanCore.Events() {
            @Override public void onOpen(int c) { event("open", c, null); }
            @Override public void onMessage(int c, String text) { event("message", c, text); }
            @Override public void onClose(int c) { event("close", c, null); }
            @Override public void onError(String what) { android.util.Log.w("Lan", what); }
        });
    }

    private void event(String kind, int conn, String text) {
        JSObject o = new JSObject();
        o.put("kind", kind);
        o.put("conn", conn);
        if (text != null) o.put("text", text);
        notifyListeners("lan", o);
    }

    @PluginMethod
    public void host(PluginCall call) {
        final int wanted = call.getInt("port", 47800);
        final String gid = call.getString("gid", ""), name = call.getString("name", "");
        work.execute(() -> {
            Exception last = null;
            unannounce();
            for (int port = wanted; port < wanted + 10; port += 2) {
                try {
                    core.startServer(port);
                    core.startPages(port + 1, path -> {
                        try { return getContext().getAssets().open("public/" + path); } catch (IOException e) { return null; }
                    });
                    announce(gid, name, port);
                    JSObject out = new JSObject();
                    out.put("port", port);
                    out.put("addresses", new JSArray(LanCore.addresses()));
                    call.resolve(out);
                    return;
                } catch (Exception e) { last = e; core.stopServer(); }
            }
            call.reject(String.valueOf(last));
        });
    }

    @PluginMethod
    public void unhost(PluginCall call) {
        work.execute(() -> { unannounce(); core.stopServer(); call.resolve(); });
    }

    @PluginMethod
    public void send(PluginCall call) {
        core.send(call.getInt("conn", -1), call.getString("text", ""));
        call.resolve();
    }

    @PluginMethod
    public void close(PluginCall call) {
        core.close(call.getInt("conn", -1));
        call.resolve();
    }

    @PluginMethod
    public void connect(PluginCall call) {
        try {
            JSObject out = new JSObject();
            out.put("conn", core.connect(call.getString("url", "")));
            call.resolve(out);
        } catch (Exception e) { call.reject(String.valueOf(e)); }
    }

    @PluginMethod
    public void addresses(PluginCall call) {
        JSObject out = new JSObject();
        out.put("addresses", new JSArray(LanCore.addresses()));
        call.resolve(out);
    }

    /* ---- mDNS ---- */
    private void announce(String gid, String name, int port) {
        try {
            NsdServiceInfo info = new NsdServiceInfo();
            info.setServiceName("bob-" + gid);
            info.setServiceType(TYPE);
            info.setPort(port);
            info.setAttribute("g", gid);
            info.setAttribute("n", name);
            info.setAttribute("p", String.valueOf(port));
            info.setAttribute("a", String.join(",", LanCore.addresses()));
            announced = new NsdManager.RegistrationListener() {
                @Override public void onRegistrationFailed(NsdServiceInfo i, int e) { android.util.Log.w("Lan", "announce failed " + e); }
                @Override public void onUnregistrationFailed(NsdServiceInfo i, int e) { }
                @Override public void onServiceRegistered(NsdServiceInfo i) { }
                @Override public void onServiceUnregistered(NsdServiceInfo i) { }
            };
            nsd.registerService(info, NsdManager.PROTOCOL_DNS_SD, announced);
        } catch (Exception e) { announced = null; android.util.Log.w("Lan", "announce", e); }   /* the QR still works */
    }

    private void unannounce() {
        if (announced == null) return;
        try { nsd.unregisterService(announced); } catch (Exception ignored) { }
        announced = null;
    }

    @PluginMethod
    public void browse(PluginCall call) {
        stopBrowsing();
        browsing = new NsdManager.DiscoveryListener() {
            @Override public void onStartDiscoveryFailed(String t, int e) { android.util.Log.w("Lan", "browse failed " + e); }
            @Override public void onStopDiscoveryFailed(String t, int e) { }
            @Override public void onDiscoveryStarted(String t) { }
            @Override public void onDiscoveryStopped(String t) { }
            @Override public void onServiceFound(NsdServiceInfo i) { synchronized (toResolve) { toResolve.add(i); } resolveNext(); }
            @Override public void onServiceLost(NsdServiceInfo i) {
                JSObject o = new JSObject();
                o.put("lost", i.getServiceName());
                notifyListeners("game", o);
            }
        };
        try { nsd.discoverServices(TYPE, NsdManager.PROTOCOL_DNS_SD, browsing); call.resolve(); }
        catch (Exception e) { browsing = null; call.reject(String.valueOf(e)); }
    }

    /* Android resolves one service at a time */
    private void resolveNext() {
        final NsdServiceInfo next;
        synchronized (toResolve) {
            if (resolving || (next = toResolve.poll()) == null) return;
            resolving = true;
        }
        try {
            nsd.resolveService(next, new NsdManager.ResolveListener() {
                @Override public void onResolveFailed(NsdServiceInfo i, int e) { done(); }
                @Override public void onServiceResolved(NsdServiceInfo i) {
                    Map<String, byte[]> a = i.getAttributes();
                    JSObject o = new JSObject();
                    o.put("service", i.getServiceName());
                    o.put("gid", text(a.get("g")));
                    o.put("name", text(a.get("n")));
                    o.put("addresses", text(a.get("a")));
                    o.put("port", i.getPort());
                    notifyListeners("game", o);
                    done();
                }
            });
        } catch (Exception e) { done(); }
    }

    private void done() { synchronized (toResolve) { resolving = false; } resolveNext(); }

    private static String text(byte[] b) { return b == null ? "" : new String(b, StandardCharsets.UTF_8); }

    private void stopBrowsing() {
        synchronized (toResolve) { toResolve.clear(); }
        if (browsing == null) return;
        try { nsd.stopServiceDiscovery(browsing); } catch (Exception ignored) { }
        browsing = null;
    }

    @PluginMethod
    public void stopBrowse(PluginCall call) { stopBrowsing(); call.resolve(); }

    @Override
    protected void handleOnDestroy() {
        stopBrowsing();
        unannounce();
        core.stopServer();
        work.shutdown();
    }
}
