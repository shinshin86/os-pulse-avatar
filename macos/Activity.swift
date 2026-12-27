import AppKit
import IOKit
import IOKit.ps

// Read aggregate counters only. No application or device names leave this class.
final class Activity: NSObject {
    private var launch = false
    private var wake = false
    private var power: (battery: Double?, external: Bool?) = (nil, nil)
    private var refreshAfter = Date.distantPast

    override init() {
        super.init()
        let workspace = NSWorkspace.shared.notificationCenter
        workspace.addObserver(self, selector: #selector(launched(_:)), name: NSWorkspace.didLaunchApplicationNotification, object: nil)
        workspace.addObserver(self, selector: #selector(resumed), name: NSWorkspace.didWakeNotification, object: nil)
    }

    @objc private func launched(_ notification: Notification) {
        guard let app = notification.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication,
              app.activationPolicy == .regular else { return }
        launch = true
    }

    @objc private func resumed() {
        wake = true
        refreshAfter = .distantPast
    }

    private func readPower() -> (Double?, Bool?) {
        guard let info = IOPSCopyPowerSourcesInfo()?.takeRetainedValue(),
              let sources = IOPSCopyPowerSourcesList(info)?.takeRetainedValue() as? [CFTypeRef]
        else { return (nil, nil) }
        for source in sources {
            guard let fields = IOPSGetPowerSourceDescription(info, source)?.takeUnretainedValue() as? [String: Any],
                  fields[kIOPSTypeKey] as? String == kIOPSInternalBatteryType else { continue }
            let state = fields[kIOPSPowerSourceStateKey] as? String
            let external: Bool? = state == kIOPSACPowerValue ? true : state == kIOPSBatteryPowerValue ? false : nil
            if let current = fields[kIOPSCurrentCapacityKey] as? Double,
               let max = fields[kIOPSMaxCapacityKey] as? Double, max > 0, (0...max).contains(current) {
                return (current / max, external)
            }
            return (nil, external)
        }
        return (nil, nil)
    }

    private func counter(_ service: String, _ key: String, field: String? = nil) -> UInt64? {
        var iterator: io_iterator_t = 0
        guard IOServiceGetMatchingServices(kIOMainPortDefault, IOServiceMatching(service), &iterator) == KERN_SUCCESS else { return nil }
        defer { IOObjectRelease(iterator) }
        var total: UInt64?
        while true {
            let entry = IOIteratorNext(iterator)
            if entry == 0 { return total }
            defer { IOObjectRelease(entry) }
            guard let raw = IORegistryEntryCreateCFProperty(entry, key as CFString, kCFAllocatorDefault, 0)?.takeRetainedValue() else { continue }
            let n: NSNumber?
            if let field {
                n = (raw as? [String: Any])?[field] as? NSNumber
            } else {
                n = raw as? NSNumber
            }
            if let n { total = (total ?? 0) &+ n.uint64Value }
        }
    }

    func next() -> UnsafeMutablePointer<CChar>? {
        if Date() >= refreshAfter {
            power = readPower()
            refreshAfter = Date().addingTimeInterval(5)
        }
        let disk = counter("IOBlockStorageDriver", "Statistics", field: "Bytes (Write)")
        let idle = counter("IOHIDSystem", "HIDIdleTime").map { Double($0) / 1e9 }
        defer { launch = false; wake = false }
        return PulseNext(power.battery ?? -1, power.external.map { $0 ? 1 : 0 } ?? -1,
                         Int32(ProcessInfo.processInfo.thermalState.rawValue), idle ?? -1,
                         disk ?? 0, disk == nil ? 0 : 1, launch ? 1 : 0, wake ? 1 : 0)
    }
}
