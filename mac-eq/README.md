# Bass Tamer: system-wide EQ for Mac and the Sony SA-D40

Bass Tamer is a small native macOS app. It runs everything your Mac plays through a
10-band equalizer before the sound reaches your speakers, so you can turn down the bass
on a heavy system like the Sony SA-D40.

```
Spotify / YouTube / Netflix / anything
        │  (Mac output set to BlackHole)
        ▼
   BlackHole 2ch  ──►  Bass Tamer: 10-band EQ + preamp + volume  ──►  Sony SA-D40
```

macOS doesn't let an app change system audio directly, so Bass Tamer uses the free,
open-source **BlackHole** virtual audio device to capture the sound.

## Setup (one time)

1. **Install the build tools** if you don't have Xcode:
   ```bash
   xcode-select --install
   ```
2. **Install BlackHole 2ch.** Use [Homebrew](https://brew.sh), or get the installer from
   https://existential.audio/blackhole/:
   ```bash
   brew install blackhole-2ch
   ```
   Then restart your Mac (or log out and back in).
3. **Build the app:**
   ```bash
   cd mac-eq && ./build-app.sh
   ```
4. Open `build/Bass Tamer.app` (or drag it into Applications). The first time, macOS may ask:
   - **"Unidentified developer"**: right-click the app, choose **Open**, then **Open** again.
   - **Microphone access**: click **Allow**. This lets the app read audio from BlackHole.
     It doesn't use your real microphone.

## Using it

1. Set **Capture** to `BlackHole 2ch`, and **Speakers** to the output your SA-D40 is
   connected to. That's `External Headphones` for the 3.5 mm/AUX cable, the Sony's
   Bluetooth name, or your HDMI or USB device.
2. Turn on the switch at the top right. The app sets the Mac's sound output to BlackHole
   on its own, and sets it back when you turn the switch off or quit.
3. Choose a preset, then adjust:

| Preset | What it does |
|---|---|
| Less Bass | Cuts 31–125 Hz by 5–8 dB, leaves the rest alone |
| Balanced Music | Bass cut plus a light lift in the treble |
| Clear Vocals | Bass cut plus a boost at 1–4 kHz |
| Movie Dialogue | Larger bass cut and more speech clarity |
| Night Mode | Largest low-end cut, for late nights and neighbours |

- **Orange sliders** are the bass bands (31–250 Hz). For boominess, start with
  **62 Hz and 125 Hz**. A muddy or boxy sound usually lives around **250 Hz**.
- **Double-click** a slider to reset it to 0.
- Check **Bypass EQ** to hear before and after.
- **Volume** sets the level in the app. The Mac's volume keys may not work while
  output goes to BlackHole.
- If you boost any band, lower the **Preamp** by the same amount to avoid distortion.

Your settings are saved between launches.

## Tips for the SA-D40

- Try the hardware first. Set any bass, subwoofer level or sound-field options on the
  SA-D40 itself (unit and remote) to neutral or low. Then do the fine tuning in this app.
- **Speaker placement matters a lot.** A subwoofer in a corner or against a wall can sound
  10 dB or more louder in the bass. Moving it 30–50 cm out can fix a lot of boom.

## Troubleshooting

- **No sound after a crash:** open System Settings › Sound › Output and choose your
  speakers again. On a normal quit, the app does this itself.
- **Crackles or dropouts:** in *Audio MIDI Setup*, set BlackHole and your output device to
  the same sample rate (for example 48,000 Hz).
- **Lip-sync:** the app adds about 30–50 ms of delay. That's fine for music and usually
  not noticeable in video.
