struct Preset: Identifiable, Hashable {
    let name: String
    let gains: [Float]   // dB for 31, 62, 125, 250, 500, 1k, 2k, 4k, 8k, 16k Hz
    var id: String { name }

    static let all: [Preset] = [
        Preset(name: "Flat",            gains: [  0,   0,  0,  0, 0, 0, 0, 0, 0,  0]),
        Preset(name: "Less Bass",       gains: [ -8,  -7, -5, -2, 0, 0, 0, 0, 0,  0]),
        Preset(name: "Balanced Music",  gains: [ -6,  -5, -3, -1, 0, 0, 1, 2, 2,  2]),
        Preset(name: "Clear Vocals",    gains: [ -8,  -6, -4, -2, 0, 1, 2, 3, 2,  1]),
        Preset(name: "Movie Dialogue",  gains: [-10,  -8, -6, -3, 0, 2, 3, 3, 1,  0]),
        Preset(name: "Night Mode",      gains: [-12, -10, -7, -3, 0, 1, 2, 2, 0, -1]),
    ]
}
