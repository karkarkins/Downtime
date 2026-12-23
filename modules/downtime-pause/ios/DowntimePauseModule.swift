import ExpoModulesCore

public class DowntimePauseModule: Module {
  private var observer: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("DowntimePause")

    Events("onPauseRequested")

    OnStartObserving {
      self.observer = NotificationCenter.default.addObserver(
        forName: PauseStore.pauseRequested, object: nil, queue: nil
      ) { [weak self] _ in
        self?.sendEvent("onPauseRequested", [:])
      }
    }

    OnStopObserving {
      if let observer = self.observer {
        NotificationCenter.default.removeObserver(observer)
      }
      self.observer = nil
    }

    Function("isSupported") { () -> Bool in
      if #available(iOS 26.0, *) { return true }
      return false
    }

    Function("takePendingPause") { () -> String? in
      PauseStore.takePendingPause()
    }

    Function("grantPass") { (source: String, seconds: Double) in
      PauseStore.grantPass(source, seconds: seconds)
    }

    // Times are in milliseconds since 1970; 0 means never.
    Function("getStatus") { (source: String) -> [String: Double] in
      [
        "passExpiresAt": PauseStore.passExpiry(source) * 1000,
        "lastRunAt": PauseStore.lastRun(source) * 1000
      ]
    }
  }
}
