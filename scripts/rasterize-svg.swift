// Rasterize an SVG to a transparent PNG using AppKit (macOS 13+ renders SVG natively).
// Usage: swift scripts/rasterize-svg.swift in.svg out.png <width>
import AppKit
let a = CommandLine.arguments
guard a.count == 4, let width = Int(a[3]), let img = NSImage(contentsOfFile: a[1]) else {
  FileHandle.standardError.write("usage: rasterize-svg.swift in.svg out.png width\n".data(using: .utf8)!); exit(1)
}
let scale = CGFloat(width) / img.size.width
let height = Int((img.size.height * scale).rounded())
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: width, pixelsHigh: height, bitsPerSample: 8,
  samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
NSGraphicsContext.current?.imageInterpolation = .high
img.draw(in: NSRect(x: 0, y: 0, width: width, height: height), from: .zero, operation: .sourceOver, fraction: 1)
NSGraphicsContext.restoreGraphicsState()
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: a[2]))
print("\(a[2]) \(width)x\(height)")
