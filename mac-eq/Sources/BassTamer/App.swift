import AppKit
import SwiftUI

final class AppDelegate: NSObject, NSApplicationDelegate {
    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.regular)
        NSApp.activate(ignoringOtherApps: true)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    // Put the Mac's sound output back the way it was, so it never stays routed to BlackHole.
    func applicationWillTerminate(_ notification: Notification) {
        EQEngine.shared.stop()
    }
}

@main
struct BassTamerApp: App {
    @NSApplicationDelegateAdaptor(AppDelegate.self) private var appDelegate
    @StateObject private var engine = EQEngine.shared

    var body: some Scene {
        WindowGroup("Bass Tamer") {
            ContentView().environmentObject(engine)
        }
        .windowResizability(.contentSize)
    }
}
