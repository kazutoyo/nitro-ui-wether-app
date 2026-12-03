internal import CoreLocation
internal import Foundation
internal import NitroModules
internal import UIKit

final class HybridWeatherDevice: HybridWeatherDeviceSpec {
  func language() -> String {
    Locale.preferredLanguages.first ?? "en"
  }

  func requestPermission() -> any Promise<String> {
    .async { @MainActor in await DeviceLocation.shared.requestPermission() }
  }

  func currentPosition() -> any Promise<Coordinates> {
    .async { @MainActor in try await DeviceLocation.shared.currentPosition() }
  }

  func placeName(coords: Coordinates) -> any Promise<String?> {
    let latitude = coords.latitude
    let longitude = coords.longitude
    return .async { @MainActor in
      let location = CLLocation(latitude: latitude, longitude: longitude)
      let marks = try await CLGeocoder().reverseGeocodeLocation(location)
      let mark = marks.first
      return mark?.locality ?? mark?.subAdministrativeArea ?? mark?.administrativeArea
    }
  }

  func openSettings() {
    Task { @MainActor in
      guard let url = URL(string: UIApplication.openSettingsURLString) else { return }
      UIApplication.shared.open(url)
    }
  }

  func setRouteListener(listener: (any Callback<String, Void>)?) {
    MainActor.assumeIsolated { WeatherRoutes.listen(listener) }
  }

  func readFavorites() -> String {
    UserDefaults.standard.string(forKey: "favorites") ?? "[]"
  }

  func saveFavorites(json: String) {
    UserDefaults.standard.set(json, forKey: "favorites")
  }
}

@MainActor
private final class DeviceLocation: NSObject, @preconcurrency CLLocationManagerDelegate {
  static let shared = DeviceLocation()

  private let manager = CLLocationManager()
  private var permissionWaiters: [CheckedContinuation<String, Never>] = []
  private var positionWaiters: [CheckedContinuation<Coordinates, Error>] = []

  override init() {
    super.init()
    manager.delegate = self
    manager.desiredAccuracy = kCLLocationAccuracyHundredMeters
  }

  private var permission: String {
    switch manager.authorizationStatus {
    case .authorizedAlways, .authorizedWhenInUse: "granted"
    case .notDetermined: "ask"
    default: "denied"
    }
  }

  func requestPermission() async -> String {
    if permission != "ask" { return permission }
    return await withCheckedContinuation { waiter in
      permissionWaiters.append(waiter)
      if permissionWaiters.count == 1 { manager.requestWhenInUseAuthorization() }
    }
  }

  func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
    guard permission != "ask" else { return }
    let waiters = permissionWaiters
    permissionWaiters.removeAll()
    waiters.forEach { $0.resume(returning: permission) }
  }

  func currentPosition() async throws -> Coordinates {
    guard permission == "granted" else { throw RuntimeError("Location access is off") }
    return try await withCheckedThrowingContinuation { waiter in
      positionWaiters.append(waiter)
      if positionWaiters.count == 1 { manager.requestLocation() }
    }
  }

  func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
    guard let location = locations.last else { return }
    let coordinate = location.coordinate
    complete(.success(Coordinates(latitude: coordinate.latitude, longitude: coordinate.longitude)))
  }

  func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
    complete(.failure(RuntimeError("Cannot get the location")))
  }

  private func complete(_ result: Result<Coordinates, Error>) {
    let waiters = positionWaiters
    positionWaiters.removeAll()
    waiters.forEach { $0.resume(with: result) }
  }
}
