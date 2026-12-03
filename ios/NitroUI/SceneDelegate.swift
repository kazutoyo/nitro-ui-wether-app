import NitroUIRuntime
import UIKit
import WeatherDevice

final class SceneDelegate: NitroUISceneDelegate {
  override func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    for context in connectionOptions.urlContexts {
      WeatherRoutes.open(context.url)
    }
    super.scene(scene, willConnectTo: session, options: connectionOptions)
  }

  func scene(_ scene: UIScene, openURLContexts contexts: Set<UIOpenURLContext>) {
    for context in contexts {
      WeatherRoutes.open(context.url)
    }
  }
}
