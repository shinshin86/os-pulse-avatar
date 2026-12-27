import Foundation

struct Reading: Decodable {
    let cpu, memory, busy, fatigue: Double
    let sleepy, hot, lowBattery: Bool?
    let writing: Double?
    let event: String?
    let timeMs: Int64
}

// Keep the menu icon stable between the engine's rush and relief events.
struct Indicator {
    private var working = false
    private var focusing = false
    private var relaxingUntil: Int64 = 0

    mutating func update(_ f: Reading) -> Mood {
        if f.event == "rush" { working = true }
        if f.event == "relief" || f.event == "power" {
            working = false
            relaxingUntil = f.timeMs + 1800
        }
        if f.busy > 0.62 { working = true }
        if f.busy < 0.3 { working = false }
        if f.busy > 0.3 { focusing = true }
        if f.busy < 0.21 { focusing = false }
        if f.hot == true || f.lowBattery == true { return .tired }
        if working { return f.fatigue > 0.65 ? .tired : .busy }
        if f.timeMs < relaxingUntil { return .relief }
        if (f.writing ?? 0) > 0.35 { return .focus }
        if f.sleepy == true { return .sleepy }
        return focusing ? .focus : .calm
    }
}
