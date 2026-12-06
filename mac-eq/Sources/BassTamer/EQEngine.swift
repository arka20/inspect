import AVFoundation
import Combine

/// Routes audio: BlackHole (system output) -> ring buffer -> EQ -> your speakers.
final class EQEngine: ObservableObject {
    static let shared = EQEngine()
    static let frequencies: [Float] = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]
    static let gainRange: ClosedRange<Float> = -12...12

    @Published var gains: [Float]     { didSet { applySettings(); save() } }
    @Published var preamp: Float      { didSet { applySettings(); save() } }
    @Published var volume: Float      { didSet { applySettings(); save() } }
    @Published var bypass: Bool       { didSet { applySettings(); save() } }
    @Published var inputUID: String   { didSet { save(); restartIfRunning() } }
    @Published var outputUID: String  { didSet { save(); restartIfRunning() } }

    @Published private(set) var isRunning = false
    @Published private(set) var status = "Off"
    @Published private(set) var devices: [AudioDevice] = []

    private var inputEngine: AVAudioEngine?
    private var outputEngine: AVAudioEngine?
    private var eq: AVAudioUnitEQ?
    private var previousDefaultOutput: AudioDeviceID?
    private var restartScheduled = false
    private var observers: [NSObjectProtocol] = []
    private let defaults = UserDefaults.standard

    var currentPresetName: String {
        Preset.all.first { $0.gains == gains }?.name ?? "Custom"
    }

    var hasBlackHole: Bool { devices.contains { $0.isBlackHole && $0.inputChannels > 0 } }
    var inputDevices: [AudioDevice] { devices.filter { $0.inputChannels > 0 } }
    var outputDevices: [AudioDevice] { devices.filter { $0.outputChannels > 0 && $0.uid != inputUID } }

    private init() {
        gains = (defaults.array(forKey: "gains") as? [Float]).flatMap { $0.count == 10 ? $0 : nil }
            ?? Preset.all[1].gains
        preamp = defaults.object(forKey: "preamp") as? Float ?? 0
        volume = defaults.object(forKey: "volume") as? Float ?? 0.8
        bypass = defaults.bool(forKey: "bypass")
        inputUID = defaults.string(forKey: "inputUID") ?? ""
        outputUID = defaults.string(forKey: "outputUID") ?? ""
        refreshDevices()
    }

    // MARK: - Public controls

    func refreshDevices() {
        devices = AudioDevices.all()
        if !devices.contains(where: { $0.uid == inputUID && $0.inputChannels > 0 }),
           let bh = devices.first(where: { $0.isBlackHole && $0.inputChannels > 0 }) {
            inputUID = bh.uid
        }
        if !outputDevices.contains(where: { $0.uid == outputUID }) {
            let current = devices.first { $0.id == AudioDevices.defaultOutput }
            let pick = (current.map { $0.isBlackHole } == false ? current : nil)
                ?? outputDevices.first { !$0.isBlackHole }
            if let pick { outputUID = pick.uid }
        }
    }

    func apply(_ preset: Preset) { gains = preset.gains }

    func start() {
        guard !isRunning else { return }
        switch AVCaptureDevice.authorizationStatus(for: .audio) {
        case .authorized:
            break
        case .notDetermined:
            status = "Waiting for audio permission…"
            AVCaptureDevice.requestAccess(for: .audio) { ok in
                DispatchQueue.main.async {
                    if ok { self.start() } else { self.status = "Audio input permission denied" }
                }
            }
            return
        default:
            status = "Allow Bass Tamer in System Settings › Privacy & Security › Microphone"
            return
        }

        do {
            try startEngines()
        } catch {
            teardownEngines()
            status = error.localizedDescription
            return
        }

        // Send all Mac audio into BlackHole so it passes through the EQ.
        guard let input = AudioDevices.device(uid: inputUID) else { return }
        if previousDefaultOutput == nil {
            let current = AudioDevices.defaultOutput
            previousDefaultOutput = current == input.id ? AudioDevices.device(uid: outputUID)?.id : current
        }
        AudioDevices.setDefaultOutput(input.id)
        isRunning = true
        status = "On: Mac audio → \(input.name) → EQ → \(AudioDevices.device(uid: outputUID)?.name ?? "?")"
    }

    func stop() {
        teardownEngines()
        if let prev = previousDefaultOutput {
            AudioDevices.setDefaultOutput(prev)
        } else if let out = AudioDevices.device(uid: outputUID),
                  let input = AudioDevices.device(uid: inputUID),
                  AudioDevices.defaultOutput == input.id {
            AudioDevices.setDefaultOutput(out.id)   // never leave the Mac silent
        }
        previousDefaultOutput = nil
        isRunning = false
        status = "Off"
    }

    // MARK: - Engine plumbing

    private struct SetupError: LocalizedError {
        let errorDescription: String?
        init(_ msg: String) { errorDescription = msg }
    }

    private func startEngines() throws {
        guard let input = AudioDevices.device(uid: inputUID), input.inputChannels > 0 else {
            throw SetupError("Pick an input device (install BlackHole 2ch first)")
        }
        guard let output = AudioDevices.device(uid: outputUID), output.outputChannels > 0 else {
            throw SetupError("Pick the output device your Sony is connected to")
        }
        guard input.id != output.id else { throw SetupError("Input and output must be different devices") }

        // Capture side: BlackHole -> sink node -> ring buffer
        let inEngine = AVAudioEngine()
        guard let inUnit = inEngine.inputNode.audioUnit,
              AudioDevices.bind(inUnit, to: input.id) == noErr else {
            throw SetupError("Couldn't open \(input.name)")
        }
        let hwIn = inEngine.inputNode.inputFormat(forBus: 0)
        guard hwIn.sampleRate > 0, hwIn.channelCount > 0,
              let captureFormat = AVAudioFormat(standardFormatWithSampleRate: hwIn.sampleRate,
                                                channels: hwIn.channelCount),
              let stereo = AVAudioFormat(standardFormatWithSampleRate: hwIn.sampleRate, channels: 2) else {
            throw SetupError("\(input.name) reported an unusable audio format")
        }

        let ring = RingBuffer(channels: 2, capacity: Int(hwIn.sampleRate))   // 1 s
        let sink = AVAudioSinkNode { _, frames, list in
            ring.write(UnsafeMutableAudioBufferListPointer(UnsafeMutablePointer(mutating: list)),
                       frames: Int(frames))
            return noErr
        }
        inEngine.attach(sink)
        inEngine.connect(inEngine.inputNode, to: sink, format: captureFormat)

        // Playback side: ring buffer -> EQ -> mixer -> speakers
        let outEngine = AVAudioEngine()
        guard let outUnit = outEngine.outputNode.audioUnit,
              AudioDevices.bind(outUnit, to: output.id) == noErr else {
            throw SetupError("Couldn't open \(output.name)")
        }
        let target = Int(hwIn.sampleRate * 0.03)   // ~30 ms cushion
        let source = AVAudioSourceNode(format: stereo) { _, _, frames, list in
            ring.read(into: UnsafeMutableAudioBufferListPointer(list), frames: Int(frames), target: target)
            return noErr
        }
        let eq = AVAudioUnitEQ(numberOfBands: Self.frequencies.count)
        for (i, band) in eq.bands.enumerated() {
            band.filterType = i == 0 ? .lowShelf : (i == Self.frequencies.count - 1 ? .highShelf : .parametric)
            band.frequency = Self.frequencies[i]
            band.bandwidth = 1.0   // octaves
            band.bypass = false
        }
        outEngine.attach(source)
        outEngine.attach(eq)
        outEngine.connect(source, to: eq, format: stereo)
        outEngine.connect(eq, to: outEngine.mainMixerNode, format: stereo)
        let hwOut = outEngine.outputNode.outputFormat(forBus: 0)
        if hwOut.sampleRate > 0, hwOut.channelCount > 0 {
            outEngine.connect(outEngine.mainMixerNode, to: outEngine.outputNode,
                              format: AVAudioFormat(standardFormatWithSampleRate: hwOut.sampleRate,
                                                    channels: hwOut.channelCount))
        }

        self.eq = eq
        self.inputEngine = inEngine
        self.outputEngine = outEngine
        applySettings()

        outEngine.prepare()
        inEngine.prepare()
        try outEngine.start()
        try inEngine.start()

        // Devices unplugged / sample rate changed -> rebuild the graph.
        for engine in [inEngine, outEngine] {
            observers.append(NotificationCenter.default.addObserver(
                forName: .AVAudioEngineConfigurationChange, object: engine, queue: .main
            ) { [weak self] _ in self?.restartIfRunning() })
        }
    }

    private func teardownEngines() {
        observers.forEach { NotificationCenter.default.removeObserver($0) }
        observers.removeAll()
        inputEngine?.stop()
        outputEngine?.stop()
        inputEngine = nil
        outputEngine = nil
        eq = nil
    }

    private func restartIfRunning() {
        guard isRunning, !restartScheduled else { return }
        restartScheduled = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
            self.restartScheduled = false
            guard self.isRunning else { return }
            self.refreshDevices()
            self.teardownEngines()
            do { try self.startEngines() } catch { self.stop(); self.status = error.localizedDescription }
        }
    }

    private func applySettings() {
        guard let eq else { return }
        for (i, band) in eq.bands.enumerated() { band.gain = gains[i] }
        eq.globalGain = preamp
        eq.bypass = bypass
        outputEngine?.mainMixerNode.outputVolume = volume
    }

    private func save() {
        defaults.set(gains, forKey: "gains")
        defaults.set(preamp, forKey: "preamp")
        defaults.set(volume, forKey: "volume")
        defaults.set(bypass, forKey: "bypass")
        defaults.set(inputUID, forKey: "inputUID")
        defaults.set(outputUID, forKey: "outputUID")
    }
}
