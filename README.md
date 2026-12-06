# AI Music Visualizer

A mobile app that turns your screen into real-time AI-generated visuals, reactive to music playing on your phone.

## How It Works

1. **Audio Capture**: Uses your device microphone to pick up whatever music is playing (from speakers, headphones bleed, or ambient sound)
2. **Frequency Analysis**: Extracts bass, mid, treble energy levels and detects beats in real-time
3. **Shader Rendering**: Feeds audio data into GPU fragment shaders via WebGL for smooth 60fps visuals
4. **Presets**: Multiple visual styles — each a unique GLSL shader that responds differently to audio features

## Visual Presets

| Preset | Description |
|--------|-------------|
| **Cosmic Nebula** | Flowing cosmic gas clouds that pulse and swirl |
| **Waveform Terrain** | Neon waveform lines with glow effects |
| **Particle Galaxy** | Swirling particle field reacting to beats |
| **Spectrum Flux** | Stylized frequency bars with reflection |
| **Kaleidoscope** | Psychedelic mirrored patterns |
| **Liquid Metal** | Organic metallic fluid simulation |

## Controls

- **Play/Stop** — Start or stop listening to audio
- **Visuals** — Browse and switch between visual presets
- **Settings** — Adjust sensitivity, color intensity, animation speed, and mirror mode

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server
npx expo start

# Run on device
npx expo start --android   # or --ios
```

## Tech Stack

- **React Native** + **Expo** — Cross-platform mobile framework
- **expo-gl** — WebGL rendering context for GPU shaders
- **expo-av** — Microphone audio capture with metering
- **GLSL Fragment Shaders** — All visuals are GPU-rendered shader programs

## Architecture

```
src/
├── audio/
│   └── AudioAnalyzer.ts      # Mic capture + frequency analysis + beat detection
├── engine/
│   └── ShaderRenderer.ts      # WebGL program management + render loop
├── visuals/
│   └── presets.ts             # GLSL shader presets with color palettes
├── components/
│   ├── VisualizerCanvas.tsx   # Full-screen GLView
│   ├── ControlBar.tsx         # Bottom play/stop + panel toggles
│   ├── PresetPicker.tsx       # Horizontal preset selector
│   └── SettingsPanel.tsx      # Sensitivity, speed, color sliders
├── hooks/
│   └── useVisualizer.ts       # Wires audio → renderer → UI state
└── types/
    └── index.ts               # TypeScript interfaces
```

## Requirements

- iOS 13+ or Android 8+
- Microphone permission (for audio reactivity)

## Also in this repo

- [`mac-eq/`](mac-eq/): **Bass Tamer**, a macOS system-wide equalizer for taming bass-heavy speakers.
