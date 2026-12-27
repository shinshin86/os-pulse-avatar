import AppKit

enum Mood: String, CaseIterable {
    case calm = "のんびり待機中"
    case focus = "集中中"
    case busy = "せっせと作業中"
    case tired = "ちょっとお疲れ"
    case relief = "ふぅ、ひと休み"
    case sleepy = "うとうと…"
    case offline = "計測できません"

    // The face is negative space so the system can tint the whole mark.
    func icon() -> NSImage {
        let image = NSImage(size: NSSize(width: 24, height: 18), flipped: true) { _ in
            self.draw()
            return true
        }
        image.isTemplate = true
        image.accessibilityDescription = rawValue
        return image
    }

    func draw() {
        let ctx = NSGraphicsContext.current!.cgContext
        ctx.saveGState()
        defer { ctx.restoreGState() }
        ctx.setFillColor(NSColor.black.cgColor)
        ctx.setStrokeColor(NSColor.black.cgColor)
        ctx.setLineCap(.round)
        ctx.setLineJoin(.round)
        func oval(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat) {
            ctx.fillEllipse(in: CGRect(x:x, y:y, width:w, height:h))
        }
        func line(_ points: [CGPoint], _ width: CGFloat = 1.3) {
            ctx.setLineWidth(width)
            ctx.addLines(between: points)
            ctx.strokePath()
        }
        func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x:x, y:y) }

        ctx.saveGState()
        let marked = self == .busy || self == .tired || self == .sleepy || self == .offline
        ctx.translateBy(x: marked ? 9.6 : 12, y: 9)
        if marked { ctx.scaleBy(x: 0.91, y: 0.91) }
        if self == .relief { ctx.rotate(by: -0.21) }
        if self == .sleepy || self == .tired { ctx.rotate(by: 0.17) }
        // Twin buns, ribbons and hair.
        for s: CGFloat in [-1, 1] {
            oval(6.65*s-3.05, -8.1, 6.1, 6.1)
            line([p(8*s,-3),p(9.5*s,2.7)],1.2)
            oval(9.5*s-1.05,2,2.1,2.7)
        }
        oval(-7.6,-7.1,15.2,15.1)
        ctx.setBlendMode(.clear)
        ctx.move(to:p(-5.6,0.7))
        ctx.addQuadCurve(to:p(-2.9,-2.3), control:p(-3.9,0.4))
        ctx.addLine(to:p(-2.5,-0.5))
        ctx.addLine(to:p(1.1,-0.5))
        ctx.addLine(to:p(1.5,-2.4))
        ctx.addQuadCurve(to:p(5.6,0.7),control:p(3,-0.2))
        ctx.addCurve(to:p(-5.6,0.7),control1:p(5.5,8.2),control2:p(-5.5,8.2))
        ctx.fillPath()
        ctx.setBlendMode(.normal)
        for s: CGFloat in [-1, 1] {
            let x = s*2.55
            switch self {
            case .busy, .focus:
                line([p(x+s,1.2),p(x-s,2.4)],1.55)
            case .relief:
                line([p(x-1,2.6),p(x,1.6),p(x+1,2.6)])
            case .sleepy, .tired:
                line([p(x-1,2.3),p(x+1,2.3)])
            default:
                oval(x-0.91,0.9,1.82,2.7)
            }
        }
        ctx.restoreGState()
        switch self {
        case .busy, .tired:
            ctx.move(to:p(21.5,5.8))
            ctx.addCurve(to:p(21.5,12.9),control1:p(21.8,7),control2:p(26.2,12.6))
            ctx.addCurve(to:p(21.5,5.8),control1:p(17,12.6),control2:p(21,7))
            ctx.fillPath()
        case .sleepy:
            line([p(19.7,2),p(23.2,2),p(19.7,6),p(23.2,6)])
        case .offline:
            line([p(21.5,5),p(21.5,9.5)],2)
            oval(20.5,11.5,2,2)
        default: break
        }
    }
}
