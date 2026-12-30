import Capacitor
import Foundation
import GameKit
import StoreKit
import UIKit
import UserNotifications

/// Project-owned GameKit bridge behind `window.Shell.gc` (native/shell.js):
/// sign-in, Game Center profile identity, leaderboard scores, achievements and
/// the native Game Center sheets. iOS only - there is no Android source, so
/// the shell keeps its degrade path everywhere else.
@objc(GameKitPlugin)
public class GameKitPlugin: CAPPlugin, CAPBridgedPlugin, GKGameCenterControllerDelegate {
    public let identifier = "GameKitPlugin"
    public let jsName = "GameKit"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "submitScore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showLeaderboard", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unlockAchievement", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showAchievements", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestReview", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cloudGet", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cloudPut", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "notifStatus", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "notifRequest", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "notifSchedule", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "notifCancel", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "shareContent", returnType: CAPPluginReturnPromise)
    ]

    private static let notAuthenticated = "NOT_AUTHENTICATED"
    private static let invalidArgument = "INVALID_ARGUMENT"
    private static let gameKitFailed = "GAMEKIT_ERROR"
    private static let noViewController = "NO_VIEW_CONTROLLER"

    private var pendingSignIns: [CAPPluginCall] = []

    // MARK: - sign in

    @objc func signIn(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if GameCenter.isAuthenticated {
                call.resolve(GameCenter.playerPayload())
                return
            }
            if GameCenter.didReportState {
                call.reject("Not signed in to Game Center", GameKitPlugin.notAuthenticated)
                return
            }
            self.pendingSignIns.append(call)
            GameCenter.startAuthentication(
                present: { [weak self] viewController in self?.presentSignIn(viewController) },
                onState: { [weak self] error in self?.authenticationChanged(error) }
            )
        }
    }

    private func presentSignIn(_ viewController: UIViewController) {
        guard !present(viewController) else { return }
        drainSignIns { $0.reject("No view controller to present Game Center sign-in from",
                                 GameKitPlugin.notAuthenticated) }
    }

    private func authenticationChanged(_ error: Error?) {
        let payload = GameCenter.playerPayload()
        if GameCenter.isAuthenticated {
            drainSignIns { $0.resolve(payload) }
        } else {
            let message = error?.localizedDescription ?? "Game Center sign-in was not completed"
            drainSignIns { $0.reject(message, GameKitPlugin.notAuthenticated, error) }
        }
        notifyListeners("playerChanged", data: payload)
    }

    private func drainSignIns(_ settle: (CAPPluginCall) -> Void) {
        let waiting = pendingSignIns
        pendingSignIns = []
        waiting.forEach(settle)
    }

    // MARK: - scores and achievements

    @objc func submitScore(_ call: CAPPluginCall) {
        guard let leaderboardID = call.getString("leaderboardId"), !leaderboardID.isEmpty else {
            call.reject("leaderboardId is required", GameKitPlugin.invalidArgument)
            return
        }
        guard let score = call.getInt("score") else {
            call.reject("score is required", GameKitPlugin.invalidArgument)
            return
        }
        guard GameCenter.isAuthenticated else {
            call.reject("Not signed in to Game Center", GameKitPlugin.notAuthenticated)
            return
        }
        GameCenter.submitScore(score, leaderboardID: leaderboardID) { error in
            GameKitPlugin.settle(call, error)
        }
    }

    @objc func unlockAchievement(_ call: CAPPluginCall) {
        guard let achievementID = call.getString("achievementId"), !achievementID.isEmpty else {
            call.reject("achievementId is required", GameKitPlugin.invalidArgument)
            return
        }
        guard GameCenter.isAuthenticated else {
            call.reject("Not signed in to Game Center", GameKitPlugin.notAuthenticated)
            return
        }
        GameCenter.reportAchievement(id: achievementID, percent: call.getDouble("percent", 100)) { error in
            GameKitPlugin.settle(call, error)
        }
    }

    private static func settle(_ call: CAPPluginCall, _ error: Error?) {
        if let error = error {
            call.reject(error.localizedDescription, GameKitPlugin.gameKitFailed, error)
        } else {
            call.resolve()
        }
    }

    // MARK: - native Game Center screens

    @objc func showLeaderboard(_ call: CAPPluginCall) {
        guard let leaderboardID = call.getString("leaderboardId"), !leaderboardID.isEmpty else {
            call.reject("leaderboardId is required", GameKitPlugin.invalidArgument)
            return
        }
        DispatchQueue.main.async {
            self.presentGameCenter(GKGameCenterViewController(leaderboardID: leaderboardID,
                                                              playerScope: .global,
                                                              timeScope: .allTime),
                                   for: call)
        }
    }

    @objc func showAchievements(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.presentGameCenter(GKGameCenterViewController(state: .achievements), for: call)
        }
    }

    private func presentGameCenter(_ viewController: GKGameCenterViewController, for call: CAPPluginCall) {
        viewController.gameCenterDelegate = self
        if present(viewController) {
            call.resolve()
        } else {
            call.reject("No view controller to present Game Center from", GameKitPlugin.noViewController)
        }
    }

    public func gameCenterViewControllerDidFinish(_ gameCenterViewController: GKGameCenterViewController) {
        gameCenterViewController.dismiss(animated: true)
    }

    // MARK: - App Store review sheet

    @objc func requestReview(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let scene = self.activeScene() else {
                call.reject("No active window scene for the review prompt", GameKitPlugin.noViewController)
                return
            }
            if #available(iOS 16.0, *) {
                Task { @MainActor in
                    AppStore.requestReview(in: scene)
                }
            } else {
                SKStoreReviewController.requestReview(in: scene)
            }
            call.resolve()
        }
    }

    private func activeScene() -> UIWindowScene? {
        if let scene = bridge?.viewController?.view.window?.windowScene {
            return scene
        }
        return UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .first { $0.activationState == .foregroundActive }
    }

    // MARK: - iCloud key-value store

    @objc func cloudGet(_ call: CAPPluginCall) {
        guard let key = call.getString("key"), !key.isEmpty else {
            call.reject("key is required", GameKitPlugin.invalidArgument)
            return
        }
        let store = NSUbiquitousKeyValueStore.default
        store.synchronize()
        if let value = store.string(forKey: key) {
            call.resolve(["value": value])
        } else {
            call.resolve(["value": NSNull()])
        }
    }

    @objc func cloudPut(_ call: CAPPluginCall) {
        guard let key = call.getString("key"), !key.isEmpty else {
            call.reject("key is required", GameKitPlugin.invalidArgument)
            return
        }
        guard let value = call.getString("value") else {
            call.reject("value is required", GameKitPlugin.invalidArgument)
            return
        }
        let store = NSUbiquitousKeyValueStore.default
        store.set(value, forKey: key)
        call.resolve(["synced": store.synchronize()])
    }

    // MARK: - local notifications

    private static func mapAuthStatus(_ status: UNAuthorizationStatus) -> String {
        switch status {
        case .authorized:
            return "authorized"
        case .denied:
            return "denied"
        case .provisional:
            return "provisional"
        case .notDetermined:
            return "notDetermined"
        default:
            return "provisional"
        }
    }

    @objc func notifStatus(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().getNotificationSettings { settings in
            call.resolve(["status": GameKitPlugin.mapAuthStatus(settings.authorizationStatus)])
        }
    }

    @objc func notifRequest(_ call: CAPPluginCall) {
        let center = UNUserNotificationCenter.current()
        center.requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
            center.getNotificationSettings { settings in
                call.resolve([
                    "granted": granted,
                    "status": GameKitPlugin.mapAuthStatus(settings.authorizationStatus)
                ])
            }
        }
    }

    @objc func notifSchedule(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), !id.isEmpty else {
            call.reject("id is required", GameKitPlugin.invalidArgument)
            return
        }
        let title = call.getString("title") ?? "Build a GOAT"
        let body = call.getString("body") ?? ""
        let delay = max(60.0, call.getDouble("delaySec") ?? 60.0)

        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [id])

        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = .default

        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: delay, repeats: false)
        let request = UNNotificationRequest(identifier: id, content: content, trigger: trigger)
        center.add(request) { error in
            if let error = error {
                call.reject(error.localizedDescription, GameKitPlugin.gameKitFailed, error)
            } else {
                call.resolve(["ok": true])
            }
        }
    }

    @objc func notifCancel(_ call: CAPPluginCall) {
        let center = UNUserNotificationCenter.current()
        if let ids = call.getArray("ids", String.self), !ids.isEmpty {
            center.removePendingNotificationRequests(withIdentifiers: ids)
        } else {
            center.removeAllPendingNotificationRequests()
        }
        call.resolve(["ok": true])
    }

    // MARK: - native share sheet

    @objc func shareContent(_ call: CAPPluginCall) {
        let text = call.getString("text")
        let title = call.getString("title")
        let urlString = call.getString("url")
        let imageBase64 = call.getString("imageBase64")

        DispatchQueue.main.async {
            var items: [Any] = []
            if let b64Raw = imageBase64, !b64Raw.isEmpty {
                let cleaned: String
                if let comma = b64Raw.firstIndex(of: ","), b64Raw.hasPrefix("data:") {
                    cleaned = String(b64Raw[b64Raw.index(after: comma)...])
                } else {
                    cleaned = b64Raw
                }
                if let data = Data(base64Encoded: cleaned, options: .ignoreUnknownCharacters),
                   let image = UIImage(data: data) {
                    items.append(image)
                }
            }
            if let text = text, !text.isEmpty {
                items.append(text)
            } else if let title = title, !title.isEmpty, items.isEmpty {
                items.append(title)
            }
            if let urlString = urlString, !urlString.isEmpty, let url = URL(string: urlString) {
                items.append(url)
            }
            guard !items.isEmpty else {
                call.reject("Nothing to share", GameKitPlugin.invalidArgument)
                return
            }
            guard let host = self.topViewController() else {
                call.reject("No view controller to present share sheet from", GameKitPlugin.noViewController)
                return
            }
            let activityVC = UIActivityViewController(activityItems: items, applicationActivities: nil)
            if let title = title, !title.isEmpty {
                activityVC.setValue(title, forKey: "subject")
            }
            if let popover = activityVC.popoverPresentationController {
                popover.sourceView = host.view
                popover.sourceRect = CGRect(
                    x: host.view.bounds.midX,
                    y: host.view.bounds.midY,
                    width: 1,
                    height: 1
                )
                popover.permittedArrowDirections = []
            }
            var settled = false
            activityVC.completionWithItemsHandler = { _, completed, _, _ in
                guard !settled else { return }
                settled = true
                call.resolve(["shared": completed])
            }
            host.present(activityVC, animated: true)
        }
    }

    // MARK: - presentation

    @discardableResult
    private func present(_ viewController: UIViewController) -> Bool {
        guard let host = topViewController() else { return false }
        host.present(viewController, animated: true)
        return true
    }

    private func topViewController() -> UIViewController? {
        var top: UIViewController? = bridge?.viewController ?? keyWindow()?.rootViewController
        while let presented = top?.presentedViewController {
            top = presented
        }
        return top
    }

    private func keyWindow() -> UIWindow? {
        return UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .flatMap { $0.windows }
            .first { $0.isKeyWindow }
    }
}
