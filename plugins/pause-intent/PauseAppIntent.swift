import AppIntents
import Foundation
internal import DowntimePause

// Compiled into the main app target by plugins/with-pause-intent.js: Shortcuts only finds
// actions that belong to the app itself, not to a pod.

@available(iOS 26.0, *)
enum PausedApp: String, AppEnum {
  // Raw values match TriggerSource in src/lib/types.ts.
  case instagram
  case tiktok

  static let typeDisplayRepresentation = TypeDisplayRepresentation(name: "App")
  static let caseDisplayRepresentations: [PausedApp: DisplayRepresentation] = [
    .instagram: "Instagram",
    .tiktok: "TikTok"
  ]
}

/// Run by a personal automation when the chosen app opens.
///
/// Returning to that app fires the automation again, which would loop forever if this action
/// always opened Downtime. So it starts in the background, and only comes forward when there
/// is no active pass.
@available(iOS 26.0, *)
struct PauseAppIntent: AppIntent {
  static let title: LocalizedStringResource = "Pause Before Scrolling"
  static let description = IntentDescription(
    "Shows Downtime's pause screen, unless you chose to scroll anyway in the last 10 minutes.")
  static let supportedModes: IntentModes = [.background, .foreground(.dynamic)]

  @Parameter(title: "App")
  var app: PausedApp

  static var parameterSummary: some ParameterSummary {
    Summary("Pause before opening \(\.$app)")
  }

  func perform() async throws -> some IntentResult {
    let source = app.rawValue
    PauseStore.recordRun(source)

    if PauseStore.hasActivePass(source) {
      return .result()
    }

    // Ask for the pause first, so the screen can be ready by the time Downtime is visible.
    PauseStore.requestPause(source)
    if systemContext.currentMode.canContinueInForeground {
      do {
        try await continueInForeground(alwaysConfirm: false)
      } catch {
        PauseStore.cancelPause()
        throw error
      }
    }
    return .result()
  }
}
