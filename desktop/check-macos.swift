// Look only for the process launched by this job. The app orders its NSWindow
// front after scene_ready; a running process alone cannot pass this check.
import CoreGraphics
import Foundation

guard let pid = Int(CommandLine.arguments[1]) else { exit(2) }
let deadline = Date().addingTimeInterval(30)
while Date() < deadline {
    let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements],
                                         kCGNullWindowID) as? [[String: Any]] ?? []
    for window in list {
        guard window[kCGWindowOwnerPID as String] as? Int == pid,
              window[kCGWindowLayer as String] as? Int == 0,
              let bounds = window[kCGWindowBounds as String] as? [String: NSNumber],
              let width = bounds["Width"]?.intValue, width >= 800,
              let height = bounds["Height"]?.intValue, height >= 600 else { continue }
        print("PASS signed Universal game appeared on screen (\(width)×\(height))")
        exit(0)
    }
    Thread.sleep(forTimeInterval: 0.25)
}
print("No visible game window after 30 seconds")
exit(1)
