import Capacitor
import Foundation
import GameKit
import StoreKit
import UIKit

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
        CAPPluginMethod(name: "cloudPut", returnType: CAPPluginReturnPromise)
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
