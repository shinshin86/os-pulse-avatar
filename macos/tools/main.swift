import AppKit

let folder = URL(fileURLWithPath: CommandLine.arguments[1])
for size in [16, 32, 128, 256, 512] {
    for factor in [1, 2] {
        let side = size * factor
        let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: side, pixelsHigh: side,
            bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
            colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
        let context = NSGraphicsContext(bitmapImageRep: bitmap)!
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = context
        let cg = context.cgContext
        let scale = CGFloat(side) / 32
        cg.scaleBy(x: scale, y: scale)
        let tile = NSBezierPath(roundedRect: NSRect(x: 2,y: 2,width: 28,height: 28), xRadius: 6.5, yRadius: 6.5)
        NSGradient(starting: NSColor(srgbRed: 1, green: 0.51, blue: 0.43, alpha: 1),
                   ending: NSColor(srgbRed: 0.67, green: 0.08, blue: 0.2, alpha: 1))!.draw(in: tile, angle: -60)
        cg.translateBy(x: 2.8, y: 25.6)
        cg.scaleBy(x: 1.1,y: -1.1)
        cg.beginTransparencyLayer(auxiliaryInfo: nil)
        Mood.calm.draw()
        cg.setBlendMode(.sourceIn)
        cg.setFillColor(NSColor.white.cgColor)
        cg.fill(CGRect(x:0,y:0,width:24,height:18))
        cg.endTransparencyLayer()
        NSGraphicsContext.restoreGraphicsState()
        let filename = "icon_\(size)x\(size)" + (factor == 2 ? "@2x" : "") + ".png"
        try bitmap.representation(using: .png, properties: [:])!.write(to: folder.appendingPathComponent(filename))
    }
}
