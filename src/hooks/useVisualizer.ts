import { useRef, useState, useCallback, useEffect } from 'react';
import { ExpoWebGLRenderingContext } from 'expo-gl';
import { AudioAnalyzer } from '../audio/AudioAnalyzer';
import { ShaderRenderer } from '../engine/ShaderRenderer';
import { PRESET_MAP, PRESETS } from '../visuals/presets';
import { VisualizerSettings, DEFAULT_SETTINGS } from '../types';

/**
 * Main hook that wires together audio capture, shader rendering, and settings.
 */
export function useVisualizer() {
  const analyzerRef = useRef<AudioAnalyzer | null>(null);
  const rendererRef = useRef<ShaderRenderer | null>(null);
  const updateLoopRef = useRef<number | null>(null);

  const [isActive, setIsActive] = useState(false);
  const [settings, setSettings] = useState<VisualizerSettings>(DEFAULT_SETTINGS);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  const onGLContextCreate = useCallback(
    (gl: ExpoWebGLRenderingContext) => {
      const renderer = new ShaderRenderer();
      renderer.initialize(gl);
      renderer.updateSettings(settings);

      const preset = PRESET_MAP[settings.presetId] || PRESETS[0];
      renderer.loadPreset(preset);
      renderer.startRenderLoop();

      rendererRef.current = renderer;
    },
    // Only depend on the initial settings — updates are pushed via ref
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const startAudio = useCallback(async () => {
    if (analyzerRef.current?.getIsRunning()) return;

    const analyzer = new AudioAnalyzer();
    const ok = await analyzer.start();
    setHasPermission(ok);
    if (!ok) return;

    analyzerRef.current = analyzer;
    analyzer.setSensitivity(settings.sensitivity);
    setIsActive(true);

    // Pump audio data into the renderer at ~30fps
    const pump = () => {
      if (analyzerRef.current && rendererRef.current) {
        rendererRef.current.updateAudio(analyzerRef.current.getData());
      }
      updateLoopRef.current = requestAnimationFrame(pump);
    };
    pump();
  }, [settings.sensitivity]);

  const stopAudio = useCallback(async () => {
    if (updateLoopRef.current != null) {
      cancelAnimationFrame(updateLoopRef.current);
      updateLoopRef.current = null;
    }
    await analyzerRef.current?.stop();
    analyzerRef.current = null;
    setIsActive(false);
  }, []);

  const toggleAudio = useCallback(async () => {
    if (isActive) {
      await stopAudio();
    } else {
      await startAudio();
    }
  }, [isActive, startAudio, stopAudio]);

  const updateSettings = useCallback((partial: Partial<VisualizerSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };

      // Apply changes to live instances
      if (rendererRef.current) {
        rendererRef.current.updateSettings(next);
      }
      if (partial.presetId && rendererRef.current) {
        const preset = PRESET_MAP[partial.presetId];
        if (preset) rendererRef.current.loadPreset(preset);
      }
      if (partial.sensitivity != null && analyzerRef.current) {
        analyzerRef.current.setSensitivity(next.sensitivity);
      }

      return next;
    });
  }, []);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (updateLoopRef.current != null) {
        cancelAnimationFrame(updateLoopRef.current);
      }
      analyzerRef.current?.stop();
      rendererRef.current?.destroy();
    };
  }, []);

  return {
    isActive,
    settings,
    hasPermission,
    onGLContextCreate,
    toggleAudio,
    updateSettings,
  };
}
