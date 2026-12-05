import ExpoModulesCore
import FamilyControls
import ManagedSettings
import SwiftUI
import UIKit

public final class DeviceAppsModule: Module {
  private var picker: UIViewController?
  private var requestingAuthorization = false

  public func definition() -> ModuleDefinition {
    Name("RestForMoreDeviceApps")

    AsyncFunction("pickApps") { (selected: [String], dark: Bool, promise: Promise) in
      Task { @MainActor in
        guard self.picker == nil && !self.requestingAuthorization else {
          promise.reject("ERR_PICKER_OPEN", "De appkiezer is al geopend.")
          return
        }
        self.requestingAuthorization = true
        defer { self.requestingAuthorization = false }
        do {
          let alreadyAuthorized = AuthorizationCenter.shared.authorizationStatus == .approved
          try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
          guard AuthorizationCenter.shared.authorizationStatus == .approved else {
            promise.reject("ERR_AUTHORIZATION", "Schermtijdtoegang is niet verleend.")
            return
          }
          guard let presenter = self.appContext?.utilities?.currentViewController() else {
            promise.reject("ERR_NO_SCREEN", "De appkiezer kan nu niet worden geopend.")
            return
          }
          // A new authorization invalidates tokens from the previous authorization.
          let initial = alreadyAuthorized ? self.decodeSelection(selected) : FamilyActivitySelection()
          let view = DeviceAppPicker(selection: initial) { [weak self] result in
            guard let self, let controller = self.picker else { return }
            self.picker = nil
            controller.dismiss(animated: true)
            do {
              if let result {
                promise.resolve(try self.encodeSelection(result))
              } else {
                promise.resolve(nil as [String]?)
              }
            } catch {
              promise.reject("ERR_SELECTION", "De appselectie kon niet worden opgeslagen.")
            }
          }
          let controller = UIHostingController(rootView: view.preferredColorScheme(dark ? .dark : .light))
          controller.modalPresentationStyle = .pageSheet
          controller.isModalInPresentation = true
          self.picker = controller
          presenter.present(controller, animated: true)
        } catch {
          promise.reject("ERR_AUTHORIZATION", "Schermtijdtoegang is niet verleend. Controleer de toestemming en probeer opnieuw.")
        }
      }
    }
  }

  private func decodeSelection(_ values: [String]) -> FamilyActivitySelection {
    var selection = FamilyActivitySelection()
    let decoder = JSONDecoder()
    for value in values {
      guard let separator = value.firstIndex(of: ":"),
        let data = Data(base64Encoded: String(value[value.index(after: separator)...])) else { continue }
      switch String(value[..<separator]) {
      case "ios-app":
        if let token = try? decoder.decode(ApplicationToken.self, from: data) { selection.applicationTokens.insert(token) }
      case "ios-category":
        if let token = try? decoder.decode(ActivityCategoryToken.self, from: data) { selection.categoryTokens.insert(token) }
      case "ios-domain":
        if let token = try? decoder.decode(WebDomainToken.self, from: data) { selection.webDomainTokens.insert(token) }
      default: break
      }
    }
    return selection
  }

  private func encodeSelection(_ selection: FamilyActivitySelection) throws -> [String] {
    let encoder = JSONEncoder()
    let apps = try selection.applicationTokens.map { "ios-app:" + (try encoder.encode($0)).base64EncodedString() }
    let categories = try selection.categoryTokens.map { "ios-category:" + (try encoder.encode($0)).base64EncodedString() }
    let domains = try selection.webDomainTokens.map { "ios-domain:" + (try encoder.encode($0)).base64EncodedString() }
    return (apps + categories + domains).sorted()
  }
}

private struct DeviceAppPicker: View {
  @State var selection: FamilyActivitySelection
  let onFinish: (FamilyActivitySelection?) -> Void

  var body: some View {
    NavigationStack {
      VStack(spacing: 0) {
        FamilyActivityPicker(selection: $selection)
        Text("De volgorde wordt door iOS bepaald. Appblokkering is nog niet gekoppeld.")
          .font(.footnote)
          .foregroundStyle(.secondary)
          .padding()
      }
      .navigationTitle("Apps kiezen")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) {
          Button("Annuleren") { onFinish(nil) }
        }
        ToolbarItem(placement: .confirmationAction) {
          Button("Gereed") { onFinish(selection) }
        }
      }
    }
  }
}
