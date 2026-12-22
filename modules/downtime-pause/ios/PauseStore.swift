import Foundation

/// State shared by the Shortcuts action (which can run before any JavaScript has loaded)
/// and the app. Both run in the app's own process, so no App Group is needed.
public enum PauseStore {
  public static let pauseRequested = Notification.Name("DowntimePauseRequested")

  /// A pause older than this is ignored, so a missed one can't appear out of nowhere later.
  static let pendingLifetime: TimeInterval = 30

  private static var defaults: UserDefaults { .standard }
  private static let pendingKey = "downtime.pause.pending"
  private static func passKey(_ source: String) -> String { "downtime.pause.pass.\(source)" }
  private static func lastRunKey(_ source: String) -> String { "downtime.pause.lastRun.\(source)" }

  // MARK: Pass ("Scroll anyway")

  public static func grantPass(_ source: String, seconds: Double, now: Date = Date()) {
    defaults.set(now.timeIntervalSince1970 + seconds, forKey: passKey(source))
  }

  public static func hasActivePass(_ source: String, now: Date = Date()) -> Bool {
    defaults.double(forKey: passKey(source)) > now.timeIntervalSince1970
  }

  static func passExpiry(_ source: String) -> Double {
    defaults.double(forKey: passKey(source))
  }

  // MARK: Pause waiting to be shown

  public static func requestPause(_ source: String, now: Date = Date()) {
    defaults.set(["source": source, "at": now.timeIntervalSince1970], forKey: pendingKey)
    NotificationCenter.default.post(name: pauseRequested, object: nil)
  }

  public static func cancelPause() {
    defaults.removeObject(forKey: pendingKey)
  }

  static func takePendingPause(now: Date = Date()) -> String? {
    guard let pending = defaults.dictionary(forKey: pendingKey) else { return nil }
    defaults.removeObject(forKey: pendingKey)
    guard let source = pending["source"] as? String,
          let at = pending["at"] as? Double,
          now.timeIntervalSince1970 - at < pendingLifetime else { return nil }
    return source
  }

  // MARK: Last run, shown on the setup screen

  public static func recordRun(_ source: String, now: Date = Date()) {
    defaults.set(now.timeIntervalSince1970, forKey: lastRunKey(source))
  }

  static func lastRun(_ source: String) -> Double {
    defaults.double(forKey: lastRunKey(source))
  }
}
