import AppKit
import WebKit
import UniformTypeIdentifiers

// Only the assets packaged with the app are served. No loopback port is needed.
final class Assets: NSObject, WKURLSchemeHandler {
    struct Model {
        let data: Data
        let ext: String
    }
    var current: Model?
    var candidate: Model?

    private func resource(_ name: String) -> Data? {
        if let current, name == "current." + current.ext { return current.data }
        if let candidate, name == "candidate." + candidate.ext { return candidate.data }
        guard let file = Bundle.main.url(forResource: name, withExtension: nil) else { return nil }
        return try? Data(contentsOf: file, options: .mappedIfSafe)
    }

    private let types = ["html":"text/html", "js":"text/javascript", "css":"text/css",
                         "mavatar":"application/octet-stream"]
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.host == "local",
              let mime = ["current", "candidate"].contains(url.deletingPathExtension().lastPathComponent)
                ? "application/octet-stream" : types[url.pathExtension],
              let bytes = resource(url.lastPathComponent) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        // WebKit reports status 0 for a plain URLResponse. The avatar loader
        // checks fetch().ok even for a bundle resource.
        let headers = ["Cache-Control": "no-store", "Content-Type": mime, "Content-Length": String(bytes.count)]
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: nil, headerFields: headers)!)
        task.didReceive(bytes)
        task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class MenuApp: NSObject, NSApplicationDelegate, NSWindowDelegate, NSPopoverDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
    let popover = NSPopover()
    private(set) var web: WKWebView?
    private let activity = Activity()
    let assets = Assets()
    private var gentle = false
    private var reactions = true
    private var animatedIcon = true
    private var picker: NSOpenPanel?
    private var extensions = [String]()
    private var indicator = Indicator()
    private(set) var mood = Mood.calm
    private var latest = "null"
    private var ready = false
    private var timer: Timer?

    func applicationDidFinishLaunching(_ notification: Notification) {
        guard let button = item.button else { NSApp.terminate(nil); return }
        button.image = mood.icon()
        button.target = self
        button.action = #selector(toggle)
        button.sendAction(on: [.leftMouseUp, .rightMouseUp])
        button.setAccessibilityLabel("OS Pulse Avatar")
        popover.behavior = .transient
        popover.animates = false
        popover.delegate = self
        sample()
        let clock = Timer(timeInterval: 0.5, repeats: true) { [weak self] _ in self?.sample() }
        clock.tolerance = 0.04
        RunLoop.main.add(clock, forMode: .common)
        timer = clock
    }

    private func sample() {
        guard let data = activity.next() else {
            indicator = Indicator()
            latest = "null"
            display(.calm, hint: "計測中…")
            return
        }
        defer { free(data) }
        latest = String(cString: data)
        guard let f = try? JSONDecoder().decode(Reading.self, from: Data(latest.utf8)) else {
            display(.offline, hint: Mood.offline.rawValue)
            return
        }
        let state = indicator.update(f)
        let metrics = "CPU \(Int((f.cpu*100).rounded()))%   メモリ \(Int((f.memory*100).rounded()))%"
        display(state, hint: state.rawValue + "  ·  " + metrics)
    }

    private func display(_ state: Mood, hint: String) {
        if mood != state {
            mood = state
            item.button?.image = (animatedIcon ? mood : .calm).icon()
        }
        item.button?.toolTip = "OS Pulse Avatar  ·  " + hint
        refresh()
    }

    private func refresh() {
        guard ready, let web else { return }
        web.evaluateJavaScript("window.pulse(\(latest), '\(mood.rawValue)')")
    }

    private var sharing = false
    private(set) var dashboardWindow: DashboardWindow?

    private func warn(_ message: String) {
        let alert = NSAlert()
        alert.messageText = message
        alert.runModal()
    }

    @objc private func dashboard() {
        popover.close()
        if dashboardWindow == nil {
            let port = PulseDashboard()
            guard port > 0 else { warn("デバイス一覧を起動できませんでした。"); return }
            dashboardWindow = DashboardWindow(port: port)
            dashboardWindow?.delegate = self
        }
        dashboardWindow?.showDashboard()
    }

    func windowWillClose(_ notification: Notification) {
        guard let window = notification.object as? DashboardWindow, window === dashboardWindow else { return }
        dashboardWindow = nil
    }

    @objc private func stopSharing() {
        PulseShare(nil, 0)
        sharing = false
    }

    @objc private func share() {
        let panel = NSOpenPanel()
        panel.title = "信頼できる共有設定（.local）を選択"
        panel.allowsMultipleSelection = false
        panel.allowedContentTypes = [UTType(filenameExtension: "local") ?? .data]
        guard panel.runModal() == .OK, let url = panel.url else { return }
        guard let size = try? url.resourceValues(forKeys: [.fileSizeKey]).fileSize, size <= 65536,
              let json = try? String(contentsOf: url, encoding: .utf8), !json.utf8.contains(0),
              let summary = json.withCString({ PulseShare(UnsafeMutablePointer(mutating: $0), 0) }) else {
            warn("共有設定を読み込めませんでした。ファイルの内容を確認してください。")
            return
        }
        defer { free(summary) }
        let alert = NSAlert()
        alert.messageText = "共有を開始しますか？"
        alert.informativeText = String(cString: summary) + "\n\n送信する場合、CPUやメモリ、通信量、アバターの状態やイベントが相手に伝わります。共有は右クリックで停止できます。"
        alert.addButton(withTitle: "開始")
        alert.addButton(withTitle: "キャンセル")
        guard alert.runModal() == .alertFirstButtonReturn else { return }
        if let error = json.withCString({ PulseShare(UnsafeMutablePointer(mutating: $0), 1) }) {
            warn(String(cString: error))
            free(error)
            return
        }
        sharing = true
        dashboard()
    }

    @objc func toggle() {
        guard let button = item.button else { return }
        if NSApp.currentEvent?.type == .rightMouseUp {
            popover.close()
            let menu = NSMenu()
            menu.addItem(withTitle: "デバイス一覧を開く", action: #selector(dashboard), keyEquivalent: "").target = self
            if sharing {
                menu.addItem(withTitle: "共有を停止", action: #selector(stopSharing), keyEquivalent: "").target = self
            } else {
                menu.addItem(withTitle: "共有設定を読み込む…", action: #selector(share), keyEquivalent: "").target = self
            }
            menu.addItem(.separator())
            let quit = menu.addItem(withTitle: "OS Pulse Avatar を終了", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
            quit.target = NSApp
            menu.popUp(positioning: nil, at: NSPoint(x: 0, y: button.bounds.maxY), in: button)
            return
        }
        if popover.isShown { popover.close(); return }
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.setURLSchemeHandler(assets, forURLScheme: "ospulse")
        config.userContentController.add(self, name: "menu")
        let view = WKWebView(frame: NSRect(x: 0, y: 0, width: 336, height: 424), configuration: config)
        web = view
        view.navigationDelegate = self
        let vc = NSViewController()
        vc.view = view
        popover.contentViewController = vc
        popover.contentSize = view.frame.size
        view.load(URLRequest(url: URL(string: "ospulse://local/panel.html")!))
        popover.show(relativeTo: button.bounds, of: button, preferredEdge: .minY)
        view.window?.makeKey()
    }

    func popoverDidClose(_ notification: Notification) {
        ready = false
        assets.candidate = nil
        web?.configuration.userContentController.removeScriptMessageHandler(forName: "menu")
        web?.stopLoading()
        web = nil
        popover.contentViewController = nil
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        ready = false
        webView.reload()
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.webView === web, message.frameInfo.isMainFrame,
              message.frameInfo.request.url?.scheme == "ospulse",
              let command = message.body as? String else { return }
        if command.hasPrefix("ready:") {
            extensions = command.dropFirst(6).split(separator: ",").compactMap { suffix in
                guard suffix.first == ".", suffix.count > 1, suffix.dropFirst().allSatisfy({ $0.isLetter || $0.isNumber }) else { return nil }
                return String(suffix.dropFirst())
            }
            ready = true
            web?.evaluateJavaScript("window.configure('\(assets.current?.ext ?? "")', \(gentle), \(reactions), \(animatedIcon))")
            refresh()
            return
        }
        switch command {
        case "dashboard": dashboard()
        case "choose": choose()
        case "accept": assets.current = assets.candidate; assets.candidate = nil
        case "discard": assets.candidate = nil
        case "standard": assets.current = nil
        case "gentle": gentle.toggle()
        case "reactions": reactions.toggle()
        case "icon":
            animatedIcon.toggle()
            item.button?.image = (animatedIcon ? mood : .calm).icon()
        case "close": popover.close()
        case "quit": NSApp.terminate(nil)
        default: break
        }
    }

    private func choose() {
        guard picker == nil, let view = web, let window = view.window else { return }
        let panel = NSOpenPanel()
        picker = panel
        panel.allowedContentTypes = extensions.compactMap { UTType(filenameExtension: $0) }
        panel.allowsMultipleSelection = false
        let behavior = popover.behavior
        popover.behavior = .applicationDefined
        panel.beginSheetModal(for: window) { [weak self, weak view] result in
            guard let self else { return }
            self.picker = nil
            self.popover.behavior = behavior
            guard let view, self.web === view, result == .OK, let url = panel.url else { return }
            let ext = url.pathExtension.lowercased()
            guard self.extensions.contains(ext),
                  let size = try? url.resourceValues(forKeys: [.fileSizeKey]).fileSize,
                  size <= 64 * 1024 * 1024, let data = try? Data(contentsOf: url) else {
                view.evaluateJavaScript("window.fileError()")
                return
            }
            self.assets.candidate = Assets.Model(data: data, ext: ext)
            view.evaluateJavaScript("window.loadCandidate('\(ext)')")
        }
    }
}
