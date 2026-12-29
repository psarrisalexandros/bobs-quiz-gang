import com.bobsquizgang.game.LanCore;
import java.io.*;
import java.net.InetSocketAddress;
import java.nio.file.*;
import org.java_websocket.WebSocket;
import org.java_websocket.handshake.ClientHandshake;
import org.java_websocket.server.WebSocketServer;

/** Runs the phone's network code on a computer. A test page controls it over a loopback socket, the way the app's screen controls the plugin. */
public class DevHost {
    static volatile WebSocket page;
    static void tell(String s) { WebSocket p = page; if (p != null && p.isOpen()) p.send(s); }
    public static void main(String[] a) throws Exception {
        Path www = Paths.get(a[1]).toRealPath();
        LanCore core = new LanCore(new LanCore.Events() {
            public void onOpen(int c) { tell("open " + c); }
            public void onMessage(int c, String t) { tell("message " + c + " " + t); }
            public void onClose(int c) { tell("close " + c); }
            public void onError(String w) { System.err.println("core: " + w); }
        });
        WebSocketServer ctl = new WebSocketServer(new InetSocketAddress("127.0.0.1", Integer.parseInt(a[0]))) {
            public void onStart() { System.out.println("ready"); }
            public void onOpen(WebSocket c, ClientHandshake h) { }
            public void onClose(WebSocket c, int x, String y, boolean r) { }
            public void onError(WebSocket c, Exception e) { System.err.println(e); }
            public void onMessage(WebSocket c, String m) {
                String[] w = m.split(" ", 3);
                /* the browser also runs the script on a blank page first: only the page that gives orders is the real one */
                page = c;
                try {
                    if (w[0].equals("host")) {
                        int p = Integer.parseInt(w[1]);
                        core.startServer(p);
                        core.startPages(p + 1, path -> { Path f = www.resolve(path); return Files.isRegularFile(f) ? Files.newInputStream(f) : null; });
                        c.send("hosted " + p);
                    }
                    if (w[0].equals("unhost")) { core.stopServer(); c.send("unhosted"); }
                    if (w[0].equals("send")) core.send(Integer.parseInt(w[1]), w[2]);
                    if (w[0].equals("close")) core.close(Integer.parseInt(w[1]));
                    if (w[0].equals("connect")) c.send("connected " + core.connect(w[1]));
                } catch (Exception e) { c.send("failed " + e); }
            }
        };
        ctl.setReuseAddr(true);
        ctl.start();
    }
}
