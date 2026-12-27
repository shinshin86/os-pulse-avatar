import AppKit
import WebKit
import UniformTypeIdentifiers

// The menu-bar app has no Edit or Window menu to handle shortcuts.
final class DashboardWindow: NSWindow, WKNavigationDelegate, WKUIDelegate {
    private let origin: URL
    private let view = WKWebView()
    private var dashboard: URL { origin.appendingPathComponent("dashboard.html") }

    init(port: Int32) {
        origin = URL(string: "http://127.0.0.1:\(port)/")!
        let screen = NSScreen.main?.visibleFrame.size ?? NSSize(width: 1200, height: 800)
        let size = NSSize(width: min(1200, screen.width - 32), height: min(720, screen.height - 64))
        super.init(contentRect: NSRect(origin: .zero, size: size),
                   styleMask: [.titled, .closable, .miniaturizable, .resizable],
                   backing: .buffered, defer: false)
        title = "OS Pulse Avatar"
        isReleasedWhenClosed = false
        contentMinSize = NSSize(width: 380, height: 440)
        contentView = view
        view.navigationDelegate = self
        view.uiDelegate = self
        center()
        setFrameAutosaveName("OSPulseDashboard")
        view.load(URLRequest(url: dashboard))
    }

    func showDashboard() {
        if isMiniaturized { deminiaturize(nil) }
        if let url = view.url, url != dashboard { view.load(URLRequest(url: dashboard)) }
        NSApp.activate(ignoringOtherApps: true)
        makeKeyAndOrderFront(nil)
    }

    override func performKeyEquivalent(with event: NSEvent) -> Bool {
        if event.modifierFlags.intersection(.deviceIndependentFlagsMask) == .command {
            switch event.charactersIgnoringModifiers {
            case "w": performClose(nil); return true
            case "m": performMiniaturize(nil); return true
            case "a": return NSApp.sendAction(#selector(NSText.selectAll(_:)), to: nil, from: self)
            case "c": return NSApp.sendAction(#selector(NSText.copy(_:)), to: nil, from: self)
            case "v": return NSApp.sendAction(#selector(NSText.paste(_:)), to: nil, from: self)
            case "x": return NSApp.sendAction(#selector(NSText.cut(_:)), to: nil, from: self)
            default: break
            }
        }
        return super.performKeyEquivalent(with: event)
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard action.targetFrame?.isMainFrame == true, let url = action.request.url else {
            decisionHandler(.cancel)
            return
        }
        if url == origin.appendingPathComponent("offline") {
            decisionHandler(.cancel)
            saveViewer(url)
            return
        }
        decisionHandler(url == dashboard || url == origin ? .allow : .cancel)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if isVisible { webView.reload() }
    }

    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        guard frame.isMainFrame else { completionHandler(nil); return }
        let panel = NSOpenPanel()
        panel.allowedContentTypes = [UTType(filenameExtension: "mavatar") ?? .data]
        panel.allowsMultipleSelection = false
        panel.beginSheetModal(for: self) { result in
            completionHandler(result == .OK ? panel.urls : nil)
        }
    }

    private func saveViewer(_ url: URL) {
        let panel = NSSavePanel()
        panel.nameFieldStringValue = "os-pulse-avatar.html"
        panel.allowedContentTypes = [.html]
        panel.beginSheetModal(for: self) { [weak self] result in
            guard result == .OK, let file = panel.url else { return }
            URLSession.shared.dataTask(with: url) { data, response, error in
                do {
                    if let error { throw error }
                    guard (response as? HTTPURLResponse)?.statusCode == 200, let data else {
                        throw URLError(.badServerResponse)
                    }
                    try data.write(to: file, options: .atomic)
                } catch {
                    DispatchQueue.main.async { self?.presentError(error) }
                }
            }.resume()
        }
    }
}
