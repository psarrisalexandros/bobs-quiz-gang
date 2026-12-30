import UIKit
import Capacitor
import Network

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = QuizViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

class QuizViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(LanPlugin())
        /* if the host's screen locks, everybody's game stops */
        UIApplication.shared.isIdleTimerDisabled = true
        #if DEBUG
        /* the automatic test on the simulator says what to do: simctl launch ... -quizScript "<javascript>" */
        if let script = UserDefaults.standard.string(forKey: "quizScript") {
            runWhenReady(script)
        }
        #endif
    }
    #if DEBUG
    /* a slow simulator can need minutes to load the page */
    private func runWhenReady(_ script: String) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
            self.webView?.evaluateJavaScript("!!window.__quiz") { ready, _ in
                guard ready as? Bool == true else { return self.runWhenReady(script) }
                self.webView?.evaluateJavaScript(script) { value, error in CAPLog.print("Test script:", value ?? "-", error ?? "no error") }
            }
        }
    }
    #endif
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .portrait }
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }
}

/// The host's side of the local network on iPhone: a WebSocket server, and announcing and finding games with Bonjour.
/// Guests on iPhone use the web view's own WebSocket. Everything here runs on one queue.
@objc(LanPlugin)
public class LanPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "LanPlugin"
    public let jsName = "Lan"
    public let pluginMethods: [CAPPluginMethod] = ["host", "unhost", "send", "close", "addresses", "browse", "stopBrowse"]
        .map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }

    private static let type = "_bobsquiz._tcp"
    private static let maxConnections = 40
    private let queue = DispatchQueue(label: "quiz.lan")
    private var listener: NWListener?
    private var browser: NWBrowser?
    private var conns: [Int: NWConnection] = [:]
    private var nextId = 1

    private func event(_ kind: String, _ id: Int, _ text: String? = nil) {
        var d: [String: Any] = ["kind": kind, "conn": id]
        if let text { d["text"] = text }
        notifyListeners("lan", data: d)
    }

    // MARK: host

    @objc func host(_ call: CAPPluginCall) {
        let port = call.getInt("port") ?? 47800, gid = call.getString("gid") ?? "", name = call.getString("name") ?? ""
        queue.async { self.stopHost(); self.open(port, port, gid, name, call) }
    }

    private func open(_ port: Int, _ first: Int, _ gid: String, _ name: String, _ call: CAPPluginCall) {
        guard port < first + 10, let p = NWEndpoint.Port(rawValue: UInt16(port)) else { return call.reject("no free port") }
        let tcp = NWProtocolTCP.Options()
        tcp.noDelay = true
        tcp.enableKeepalive = true
        tcp.keepaliveIdle = 10
        let params = NWParameters(tls: nil, tcp: tcp)
        params.allowLocalEndpointReuse = true
        let ws = NWProtocolWebSocket.Options()
        ws.autoReplyPing = true
        ws.maximumMessageSize = 16 * 1024
        params.defaultProtocolStack.applicationProtocols.insert(ws, at: 0)
        guard let l = try? NWListener(using: params, on: p) else { return open(port + 2, first, gid, name, call) }
        let addresses = Self.localAddresses()
        l.service = NWListener.Service(name: "bob-" + gid, type: Self.type,
            txtRecord: NWTXTRecord(["g": gid, "n": name, "p": String(port), "a": addresses.joined(separator: ",")]))
        var answered = false
        l.stateUpdateHandler = { [weak self, weak l] state in
            guard let self else { return }
            switch state {
            case .ready:
                if !answered { answered = true; call.resolve(["port": port, "addresses": addresses]) }
            case .failed(let error):
                CAPLog.print("Lan listener:", error)
                l?.cancel()
                if !answered { answered = true; self.open(port + 2, first, gid, name, call) }
            default: break
            }
        }
        l.newConnectionHandler = { [weak self] c in self?.accept(c) }
        listener = l
        l.start(queue: queue)
    }

    private func accept(_ c: NWConnection) {
        guard conns.count < Self.maxConnections else { return c.cancel() }
        let id = nextId
        nextId += 1
        conns[id] = c
        c.stateUpdateHandler = { [weak self] state in
            switch state {
            case .ready: self?.event("open", id); self?.receive(id, c)
            case .failed, .cancelled: self?.gone(id)
            default: break
            }
        }
        c.start(queue: queue)
    }

    private func receive(_ id: Int, _ c: NWConnection) {
        c.receiveMessage { [weak self] data, context, _, error in
            guard let self, self.conns[id] != nil else { return }
            let meta = context?.protocolMetadata(definition: NWProtocolWebSocket.definition) as? NWProtocolWebSocket.Metadata
            if error != nil || meta == nil || meta?.opcode == .close { return self.gone(id) }
            if meta?.opcode == .text, let data, let text = String(data: data, encoding: .utf8) { self.event("message", id, text) }
            self.receive(id, c)
        }
    }

    private func gone(_ id: Int) {
        guard let c = conns.removeValue(forKey: id) else { return }
        c.cancel()
        event("close", id)
    }

    private func stopHost() {
        listener?.stateUpdateHandler = nil
        listener?.newConnectionHandler = nil
        listener?.cancel()
        listener = nil
        for id in Array(conns.keys) { gone(id) }
    }

    @objc func unhost(_ call: CAPPluginCall) { queue.async { self.stopHost(); call.resolve() } }

    @objc func send(_ call: CAPPluginCall) {
        let id = call.getInt("conn") ?? -1, text = call.getString("text") ?? ""
        queue.async {
            let context = NWConnection.ContentContext(identifier: "text", metadata: [NWProtocolWebSocket.Metadata(opcode: .text)])
            self.conns[id]?.send(content: Data(text.utf8), contentContext: context, isComplete: true, completion: .contentProcessed { _ in })
            call.resolve()
        }
    }

    @objc func close(_ call: CAPPluginCall) {
        let id = call.getInt("conn") ?? -1
        queue.async { self.gone(id); call.resolve() }
    }

    @objc func addresses(_ call: CAPPluginCall) { call.resolve(["addresses": Self.localAddresses()]) }

    // MARK: finding games

    @objc func browse(_ call: CAPPluginCall) {
        queue.async {
            self.browser?.cancel()
            let b = NWBrowser(for: .bonjourWithTXTRecord(type: Self.type, domain: nil), using: .tcp)
            b.browseResultsChangedHandler = { [weak self] results, changes in
                for change in changes { if case .removed(let r) = change, case .service(let name, _, _, _) = r.endpoint { self?.notifyListeners("game", data: ["lost": name]) } }
                for r in results {
                    guard case .service(let service, _, _, _) = r.endpoint, case .bonjour(let txt) = r.metadata else { continue }
                    self?.notifyListeners("game", data: ["service": service, "gid": txt["g"] ?? "", "name": txt["n"] ?? "", "addresses": txt["a"] ?? "", "port": Int(txt["p"] ?? "") ?? 47800])
                }
            }
            b.stateUpdateHandler = { state in CAPLog.print("Lan browser:", state) }
            self.browser = b
            b.start(queue: self.queue)
            call.resolve()
        }
    }

    @objc func stopBrowse(_ call: CAPPluginCall) { queue.async { self.browser?.cancel(); self.browser = nil; call.resolve() } }

    /// This phone's addresses on the Wi-Fi (en…) or on its own hotspot (bridge…), not on mobile data or a VPN.
    static func localAddresses() -> [String] {
        var list: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&list) == 0, let first = list else { return [] }
        defer { freeifaddrs(list) }
        var out: [String] = []
        for i in sequence(first: first, next: { $0.pointee.ifa_next }) {
            let name = String(cString: i.pointee.ifa_name)
            guard let a = i.pointee.ifa_addr, a.pointee.sa_family == UInt8(AF_INET), name.hasPrefix("en") || name.hasPrefix("bridge") else { continue }
            var host = [CChar](repeating: 0, count: Int(NI_MAXHOST))
            guard getnameinfo(a, socklen_t(a.pointee.sa_len), &host, socklen_t(host.count), nil, 0, NI_NUMERICHOST) == 0 else { continue }
            let ip = String(cString: host)
            if !ip.hasPrefix("169.254.") && !out.contains(ip) { out.append(ip) }
        }
        return out
    }
}
