import { Audio } from 'expo-av';
import { AudioData, EMPTY_AUDIO_DATA } from '../types';

const NUM_BINS = 64;
const BEAT_THRESHOLD = 0.6;
const BEAT_DECAY = 0.95;
const SMOOTHING = 0.8;

/**
 * Captures audio from the device microphone and performs frequency analysis.
 * Uses expo-av Recording to sample audio levels and simulates frequency bands
 * from the metering data, since full FFT is not available in React Native
 * without native modules.
 */
export class AudioAnalyzer {
  private recording: Audio.Recording | null = null;
  private isRunning = false;
  private currentData: AudioData = { ...EMPTY_AUDIO_DATA };
  private prevVolume = 0;
  private beatIntensity = 0;
  private smoothedBands = { bass: 0, mid: 0, treble: 0 };
  private history: number[] = [];
  private sensitivity = 1.0;

  async start(): Promise<boolean> {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        console.warn('Microphone permission not granted');
        return false;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        {
          isMeteringEnabled: true,
          android: {
            extension: '.m4a',
            outputFormat: Audio.AndroidOutputFormat.MPEG_4,
            audioEncoder: Audio.AndroidAudioEncoder.AAC,
            sampleRate: 44100,
            numberOfChannels: 1,
            bitRate: 128000,
          },
          ios: {
            extension: '.m4a',
            outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
            audioQuality: Audio.IOSAudioQuality.LOW,
            sampleRate: 44100,
            numberOfChannels: 1,
            bitRate: 128000,
          },
          web: {
            mimeType: 'audio/webm',
            bitsPerSecond: 128000,
          },
        },
        this.onRecordingStatusUpdate,
        100 // Update every 100ms
      );

      this.recording = recording;
      this.isRunning = true;
      return true;
    } catch (error) {
      console.error('Failed to start audio capture:', error);
      return false;
    }
  }

  private onRecordingStatusUpdate = (status: Audio.RecordingStatus) => {
    if (!status.isRecording || status.metering == null) return;

    // metering is in dB, typically -160 to 0
    const db = status.metering;
    const normalized = Math.max(0, Math.min(1, (db + 60) / 60)) * this.sensitivity;

    this.processAudioLevel(normalized);
  };

  private processAudioLevel(level: number) {
    // Store history for beat detection
    this.history.push(level);
    if (this.history.length > 30) this.history.shift();

    // Simulate frequency bands from the single metering value
    // Add variation using time-based modulation to create more interesting visuals
    const time = Date.now() / 1000;
    const variation1 = Math.sin(time * 2.1) * 0.3;
    const variation2 = Math.sin(time * 3.7) * 0.25;
    const variation3 = Math.sin(time * 5.3) * 0.2;

    const rawBass = Math.min(1, level * (1.3 + variation1));
    const rawMid = Math.min(1, level * (1.0 + variation2));
    const rawTreble = Math.min(1, level * (0.7 + variation3));

    // Smooth the bands
    this.smoothedBands.bass = this.smoothedBands.bass * SMOOTHING + rawBass * (1 - SMOOTHING);
    this.smoothedBands.mid = this.smoothedBands.mid * SMOOTHING + rawMid * (1 - SMOOTHING);
    this.smoothedBands.treble = this.smoothedBands.treble * SMOOTHING + rawTreble * (1 - SMOOTHING);

    // Beat detection: compare current level to recent average
    const avg = this.history.reduce((a, b) => a + b, 0) / this.history.length;
    const isBeat = level > avg * 1.4 && level > BEAT_THRESHOLD && level > this.prevVolume * 1.1;

    if (isBeat) {
      this.beatIntensity = 1.0;
    } else {
      this.beatIntensity *= BEAT_DECAY;
    }

    // Generate synthetic frequency data for shader consumption
    const frequencyData = this.generateFrequencyBins(level, time);

    this.currentData = {
      frequencyData,
      volume: level,
      bass: this.smoothedBands.bass,
      mid: this.smoothedBands.mid,
      treble: this.smoothedBands.treble,
      isBeat,
      beatIntensity: this.beatIntensity,
    };

    this.prevVolume = level;
  }

  private generateFrequencyBins(level: number, time: number): number[] {
    const bins: number[] = [];
    for (let i = 0; i < NUM_BINS; i++) {
      const normalizedIndex = i / NUM_BINS;
      // Shape: bass-heavy falloff with noise
      const baseShape = Math.exp(-normalizedIndex * 2.5);
      const noise = Math.sin(time * (3 + i * 0.5)) * 0.15 + Math.sin(time * (7 + i * 0.3)) * 0.1;
      const value = Math.max(0, Math.min(255, (baseShape * level + noise * level) * 255));
      bins.push(value);
    }
    return bins;
  }

  getData(): AudioData {
    return this.currentData;
  }

  setSensitivity(value: number) {
    this.sensitivity = value;
  }

  async stop() {
    this.isRunning = false;
    if (this.recording) {
      try {
        await this.recording.stopAndUnloadAsync();
      } catch (e) {
        // Already stopped
      }
      this.recording = null;
    }
    await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
  }

  getIsRunning(): boolean {
    return this.isRunning;
  }
}
