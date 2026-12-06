import SwiftUI

struct ContentView: View {
    @EnvironmentObject private var engine: EQEngine

    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            header
            if !engine.hasBlackHole { blackHoleBanner }
            routing
            Divider()
            presets
            bands
            Divider()
            masterControls
        }
        .padding(22)
        .frame(width: 660)
    }

    // MARK: Sections

    private var header: some View {
        HStack(alignment: .center) {
            VStack(alignment: .leading, spacing: 4) {
                Text("Bass Tamer").font(.title2.bold())
                Text(engine.status)
                    .font(.callout)
                    .foregroundStyle(engine.isRunning ? Color.green : Color.secondary)
                    .lineLimit(2)
            }
            Spacer()
            Toggle("Bypass EQ", isOn: $engine.bypass)
                .toggleStyle(.checkbox)
                .help("Turn off the EQ for a moment to compare before and after")
                .disabled(!engine.isRunning)
            Toggle("", isOn: Binding(get: { engine.isRunning },
                                     set: { $0 ? engine.start() : engine.stop() }))
                .toggleStyle(.switch)
                .labelsHidden()
                .controlSize(.large)
        }
    }

    private var blackHoleBanner: some View {
        VStack(alignment: .leading, spacing: 6) {
            Label("BlackHole isn't installed", systemImage: "exclamationmark.triangle.fill")
                .font(.headline).foregroundStyle(.orange)
            Text("Bass Tamer needs the free BlackHole 2ch audio driver to capture your Mac's sound. In Terminal, run:")
                .font(.callout)
            Text("brew install blackhole-2ch").font(.system(.callout, design: .monospaced)).textSelection(.enabled)
            Text("Then restart your Mac (or log out and back in) and click Refresh.").font(.callout)
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(.orange.opacity(0.12), in: RoundedRectangle(cornerRadius: 8))
    }

    private var routing: some View {
        HStack(spacing: 12) {
            Picker("Capture", selection: $engine.inputUID) {
                ForEach(engine.inputDevices) { Text($0.name).tag($0.uid) }
            }
            Image(systemName: "arrow.right").foregroundStyle(.secondary)
            Picker("Speakers", selection: $engine.outputUID) {
                ForEach(engine.outputDevices) { Text($0.name).tag($0.uid) }
            }
            Button {
                engine.refreshDevices()
            } label: {
                Image(systemName: "arrow.clockwise")
            }
            .help("Refresh device list")
        }
    }

    private var presets: some View {
        HStack(spacing: 6) {
            ForEach(Preset.all) { preset in
                Button(preset.name) { engine.apply(preset) }
                    .buttonStyle(.bordered)
                    .tint(engine.currentPresetName == preset.name ? .accentColor : nil)
            }
            Spacer()
            Text(engine.currentPresetName == "Custom" ? "Custom" : "")
                .font(.caption).foregroundStyle(.secondary)
        }
    }

    private var bands: some View {
        HStack(alignment: .top, spacing: 0) {
            dbScale
            ForEach(EQEngine.frequencies.indices, id: \.self) { i in
                BandSlider(value: $engine.gains[i], label: Self.label(EQEngine.frequencies[i]),
                           isBass: EQEngine.frequencies[i] <= 250)
                    .frame(maxWidth: .infinity)
            }
        }
        .padding(.vertical, 6)
    }

    private var dbScale: some View {
        VStack {
            Text("+12").padding(.top, 22)
            Spacer()
            Text("0")
            Spacer()
            Text("-12").padding(.bottom, 24)
        }
        .font(.caption2.monospacedDigit())
        .foregroundStyle(.secondary)
        .frame(width: 28, height: 230)
    }

    private var masterControls: some View {
        Grid(alignment: .leading, horizontalSpacing: 12, verticalSpacing: 10) {
            GridRow {
                Text("Preamp")
                Slider(value: $engine.preamp, in: EQEngine.gainRange, step: 0.5)
                Text(String(format: "%+.1f dB", engine.preamp)).monospacedDigit().frame(width: 70, alignment: .trailing)
            }
            GridRow {
                Text("Volume")
                Slider(value: $engine.volume, in: 0...1)
                Text("\(Int(engine.volume * 100))%").monospacedDigit().frame(width: 70, alignment: .trailing)
            }
        }
        .font(.callout)
    }

    private static func label(_ hz: Float) -> String {
        hz >= 1000 ? "\(Int(hz / 1000))k" : "\(Int(hz))"
    }
}

/// A vertical -12…+12 dB slider. Double-click resets it to 0.
private struct BandSlider: View {
    @Binding var value: Float
    let label: String
    let isBass: Bool
    private let length: CGFloat = 180

    var body: some View {
        VStack(spacing: 6) {
            Text(String(format: "%+.0f", value))
                .font(.caption.monospacedDigit())
                .foregroundStyle(value == 0 ? .secondary : .primary)
            Slider(value: $value, in: EQEngine.gainRange, step: 0.5)
                .tint(isBass ? .orange : .accentColor)
                .frame(width: length)
                .rotationEffect(.degrees(-90))
                .frame(width: 30, height: length)
                .onTapGesture(count: 2) { value = 0 }
            Text(label).font(.caption.bold())
            Text("Hz").font(.caption2).foregroundStyle(.secondary)
        }
    }
}
