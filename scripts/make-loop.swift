// Cut a short, muted, web-sized loop from a video using AVFoundation (no ffmpeg needed).
// Usage: make-loop <in.mp4> <out.mp4> <startSeconds> <durationSeconds> [540|720]
import AVFoundation
import Foundation

let a = CommandLine.arguments
guard a.count >= 5, let start = Double(a[3]), let dur = Double(a[4]) else {
  FileHandle.standardError.write("usage: make-loop in.mp4 out.mp4 start duration [540|720]\n".data(using: .utf8)!)
  exit(1)
}
let height = a.count > 5 ? a[5] : "540"
let preset = height == "720" ? AVAssetExportPreset1280x720 : AVAssetExportPreset960x540

let asset = AVURLAsset(url: URL(fileURLWithPath: a[1]))
let composition = AVMutableComposition()
let semaphore = DispatchSemaphore(value: 0)
var exitCode: Int32 = 0

Task {
  do {
    guard let srcTrack = try await asset.loadTracks(withMediaType: .video).first else {
      throw NSError(domain: "make-loop", code: 1, userInfo: [NSLocalizedDescriptionKey: "no video track"])
    }
    let dstTrack = composition.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid)!
    let range = CMTimeRange(start: CMTime(seconds: start, preferredTimescale: 600), duration: CMTime(seconds: dur, preferredTimescale: 600))
    try dstTrack.insertTimeRange(range, of: srcTrack, at: .zero)
    dstTrack.preferredTransform = try await srcTrack.load(.preferredTransform)

    let out = URL(fileURLWithPath: a[2])
    try? FileManager.default.removeItem(at: out)
    guard let export = AVAssetExportSession(asset: composition, presetName: preset) else {
      throw NSError(domain: "make-loop", code: 2, userInfo: [NSLocalizedDescriptionKey: "export session failed"])
    }
    export.outputURL = out
    export.outputFileType = .mp4
    export.shouldOptimizeForNetworkUse = true   // moov atom first: starts playing before fully downloaded
    await export.export()
    if let err = export.error { throw err }
    let size = (try? FileManager.default.attributesOfItem(atPath: out.path)[.size] as? Int) ?? 0
    print("\(out.lastPathComponent) \(String(format: "%.1f", Double(size) / 1_048_576)) MB, \(dur)s from \(start)s, \(height)p")
  } catch {
    FileHandle.standardError.write("make-loop: \(error.localizedDescription)\n".data(using: .utf8)!)
    exitCode = 1
  }
  semaphore.signal()
}
semaphore.wait()
exit(exitCode)
