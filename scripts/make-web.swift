// Re-encode a video for the web with AVFoundation: 1080p H.264 + AAC, MP4, moov atom first.
// Usage: make-web <in.mov|mp4> <out.mp4> [1080|720] [startSeconds]
//   startSeconds: optional; drop everything before this time (e.g. 0.25 to trim a flash frame).
import AVFoundation
import Foundation

let a = CommandLine.arguments
guard a.count >= 3 else {
  FileHandle.standardError.write("usage: make-web in out.mp4 [1080|720] [startSeconds]\n".data(using: .utf8)!); exit(1)
}
let preset = (a.count > 3 && a[3] == "720") ? AVAssetExportPreset1280x720 : AVAssetExportPreset1920x1080
let asset = AVURLAsset(url: URL(fileURLWithPath: a[1]))
let out = URL(fileURLWithPath: a[2])
try? FileManager.default.removeItem(at: out)
guard let export = AVAssetExportSession(asset: asset, presetName: preset) else {
  FileHandle.standardError.write("export session failed\n".data(using: .utf8)!); exit(1)
}
export.outputURL = out
export.outputFileType = .mp4
export.shouldOptimizeForNetworkUse = true
if a.count > 4, let start = Double(a[4]), start > 0 {
  let from = CMTime(seconds: start, preferredTimescale: 600)
  export.timeRange = CMTimeRange(start: from, end: .positiveInfinity)
}
let sem = DispatchSemaphore(value: 0)
var code: Int32 = 0
Task {
  await export.export()
  if let err = export.error { FileHandle.standardError.write("make-web: \(err.localizedDescription)\n".data(using: .utf8)!); code = 1 }
  else {
    let size = (try? FileManager.default.attributesOfItem(atPath: out.path)[.size] as? Int) ?? 0
    print("\(out.lastPathComponent) \(String(format: "%.0f", Double(size) / 1_048_576)) MB")
  }
  sem.signal()
}
sem.wait(); exit(code)
