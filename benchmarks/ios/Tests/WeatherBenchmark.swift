import XCTest

final class WeatherBenchmark: XCTestCase {
  override func setUp() {
    super.setUp()
    continueAfterFailure = false
  }

  func testSwiftUILaunch() {
    measureLaunch(bundle: "dev.kazutoyo.reflexweather")
  }

  func testNitroUILaunch() {
    measureLaunch(bundle: "dev.kazutoyo.nitroweather")
  }

  func testNitroSearchAndFavorites() {
    let app = XCUIApplication(bundleIdentifier: "dev.kazutoyo.nitroweather")
    app.launch()
    label(app, "Search for a City", "都市を検索する").tap()
    let field = app.descendants(matching: .any).matching(NSPredicate(format: "elementType IN %@", [
      XCUIElement.ElementType.textField.rawValue, XCUIElement.ElementType.textView.rawValue
    ])).firstMatch
    XCTAssertTrue(field.waitForExistence(timeout: 10))
    field.tap()
    field.typeText("Tokyo")
    let submit = app.staticTexts.matching(NSPredicate(format: "label IN %@", ["Search", "検索"]))
      .allElementsBoundByIndex.filter(\.isHittable).min {
        abs($0.frame.midY - field.frame.midY) < abs($1.frame.midY - field.frame.midY)
      }
    XCTAssertNotNil(submit)
    submit?.tap()

    let result = label(app, "Tokyo", "東京都")
    XCTAssertTrue(result.waitForExistence(timeout: 20))
    result.tap()
    XCTAssertTrue(label(app, "7-Day Forecast", "7日間の予報").waitForExistence(timeout: 20))
    let add = label(app, "☆ Add Favorite", "☆ お気に入りに追加")
    let remove = label(app, "★ Remove Favorite", "★ お気に入りから削除")
    if remove.exists { remove.tap() }
    add.tap()
    XCTAssertTrue(remove.waitForExistence(timeout: 5))

    app.terminate()
    app.launch()
    let favorites = app.tabBars.buttons.matching(NSPredicate(format: "label IN %@", ["Favorites", "お気に入り"])).firstMatch
    XCTAssertTrue(favorites.waitForExistence(timeout: 10))
    favorites.tap()
    XCTAssertTrue(result.waitForExistence(timeout: 10))
    result.tap()
    XCTAssertTrue(remove.waitForExistence(timeout: 20))
    remove.tap()
    XCTAssertTrue(add.waitForExistence(timeout: 5))
  }

  func testNitroDeepLink() {
    let app = XCUIApplication(bundleIdentifier: "dev.kazutoyo.nitroweather")
    app.terminate()
    app.open(URL(string: "nitroweather://cities/1850147")!)
    XCTAssertTrue(label(app, "7-Day Forecast", "7日間の予報").waitForExistence(timeout: 20))
    XCTAssertTrue(label(app, "Tokyo, Japan", "東京都, 日本").exists)
  }

  func testNitroCurrentWeather() {
    let app = XCUIApplication(bundleIdentifier: "dev.kazutoyo.nitroweather")
    app.launch()
    XCTAssertTrue(label(app, "7-Day Forecast", "7日間の予報").waitForExistence(timeout: 30))
  }

  private func label(_ app: XCUIApplication, _ english: String, _ japanese: String) -> XCUIElement {
    app.staticTexts.matching(NSPredicate(format: "label IN %@", [english, japanese])).firstMatch
  }

  private func measureLaunch(bundle: String) {
    let app = XCUIApplication(bundleIdentifier: bundle)
    app.launch()
    let denied = label(app, "Location Access Is Off", "位置情報が許可されていません")
    if !denied.waitForExistence(timeout: 3) {
      let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
      let denyLocation = springboard.alerts.buttons.matching(NSPredicate(
        format: "label IN %@", ["Don’t Allow", "Don't Allow", "許可しない"]
      )).firstMatch
      if denyLocation.waitForExistence(timeout: 5) {
        denyLocation.tap()
      }
    }
    XCTAssertTrue(denied.waitForExistence(timeout: 10))
    app.terminate()
    let options = XCTMeasureOptions()
    options.iterationCount = 10
    options.invocationOptions = [.manuallyStop]
    measure(metrics: [XCTApplicationLaunchMetric(waitUntilResponsive: true)], options: options) {
      app.launch()
      stopMeasuring()
      app.terminate()
    }
  }
}
