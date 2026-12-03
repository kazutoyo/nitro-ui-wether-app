public import Foundation
internal import NitroModules

@MainActor
public enum WeatherRoutes {
  private static var pending: String?
  private static var listener: (any Callback<String, Void>)?

  public static func open(_ url: URL) {
    guard url.scheme == "nitroweather" else { return }
    let path = "/" + (url.host ?? "") + url.path
    if let listener {
      listener.callAndForget(path)
    } else {
      pending = path
    }
  }

  static func listen(_ callback: (any Callback<String, Void>)?) {
    listener = callback
    if let callback, let path = pending {
      pending = nil
      callback.callAndForget(path)
    }
  }
}
