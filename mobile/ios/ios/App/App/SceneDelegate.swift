import UIKit
import WebKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = ViceBridgeViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func sceneWillResignActive(_ scene: UIScene) {
        (window?.rootViewController as? ViceBridgeViewController)?.setGameActive(false)
    }

    func sceneDidBecomeActive(_ scene: UIScene) {
        (window?.rootViewController as? ViceBridgeViewController)?.setGameActive(true)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}


final class ViceBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(ViceHaptics())
    }

    func setGameActive(_ active: Bool) {
        let value = active ? "true" : "false"
        webView?.evaluateJavaScript("window.dispatchEvent(new CustomEvent('vice:native-active',{detail:\(value)}));") { _, _ in }
    }
}

@objc(ViceHaptics)
final class ViceHaptics: CAPPlugin, CAPBridgedPlugin {
    let identifier = "ViceHaptics"
    let jsName = "ViceHaptics"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "pulse", returnType: CAPPluginReturnPromise)].compactMap { $0 }
    private var lastPulse = Date.distantPast

    @objc func pulse(_ call: CAPPluginCall) {
        let style = call.getString("style") ?? "selection"
        DispatchQueue.main.async {
            guard Date().timeIntervalSince(self.lastPulse) >= 0.08 else {
                call.resolve()
                return
            }
            self.lastPulse = Date()
            switch style {
            case "impact":
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
            case "success":
                UINotificationFeedbackGenerator().notificationOccurred(.success)
            default:
                UISelectionFeedbackGenerator().selectionChanged()
            }
            call.resolve()
        }
    }
}
