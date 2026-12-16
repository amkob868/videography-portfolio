// Grab poster frames from a video with AVFoundation (macOS only).
// Usage: make-poster <in.mp4> <out-prefix> <seconds> [<seconds> ...]
// Writes <out-prefix>-<seconds>.jpg (full frame size, JPEG q 0.85) for each timestamp.
import AVFoundation
import AppKit
import Foundation

let a = CommandLine.arguments
guard a.count >= 4 else {
  FileHandle.standardError.write("usage: make-poster in.mp4 out-prefix seconds [seconds...]\n".data(using: .utf8)!); exit(1)
}
let asset = AVURLAsset(url: URL(fileURLWithPath: a[1]))
let gen = AVAssetImageGenerator(asset: asset)
gen.appliesPreferredTrackTransform = true
gen.requestedTimeToleranceBefore = .zero
gen.requestedTimeToleranceAfter = .zero
for s in a[3...] {
  guard let sec = Double(s) else { continue }
  let t = CMTime(seconds: sec, preferredTimescale: 600)
  do {
    let cg = try gen.copyCGImage(at: t, actualTime: nil)
    let rep = NSBitmapImageRep(cgImage: cg)
    guard let data = rep.representation(using: .jpeg, properties: [.compressionFactor: 0.85]) else { continue }
    let out = URL(fileURLWithPath: "\(a[2])-\(s).jpg")
    try data.write(to: out)
    print("\(out.lastPathComponent) \(cg.width)x\(cg.height)")
  } catch {
    FileHandle.standardError.write("make-poster: \(sec)s: \(error.localizedDescription)\n".data(using: .utf8)!)
  }
}
