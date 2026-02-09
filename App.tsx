import React, { useState } from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import { activateKeepAwakeAsync } from 'expo-keep-awake';
import { VisualizerCanvas } from './src/components/VisualizerCanvas';
import { ControlBar } from './src/components/ControlBar';
import { PresetPicker } from './src/components/PresetPicker';
import { SettingsPanel } from './src/components/SettingsPanel';
import { useVisualizer } from './src/hooks/useVisualizer';

activateKeepAwakeAsync();

export default function App() {
  const {
    isActive,
    settings,
    hasPermission,
    onGLContextCreate,
    toggleAudio,
    updateSettings,
  } = useVisualizer();

  const [showPresets, setShowPresets] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const togglePresets = () => {
    setShowPresets((v) => !v);
    if (!showPresets) setShowSettings(false);
  };

  const toggleSettings = () => {
    setShowSettings((v) => !v);
    if (!showSettings) setShowPresets(false);
  };

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      {/* Full-screen shader canvas */}
      <VisualizerCanvas onContextCreate={onGLContextCreate} />

      {/* Overlay UI */}
      <View style={styles.overlay} pointerEvents="box-none">
        {/* Top area: app title + status */}
        <View style={styles.header}>
          <Text style={styles.appTitle}>AI Music Visualizer</Text>
          {isActive && (
            <View style={styles.liveIndicator}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LISTENING</Text>
            </View>
          )}
          {hasPermission === false && (
            <Text style={styles.errorText}>
              Microphone access required. Please enable in Settings.
            </Text>
          )}
        </View>

        {/* Spacer pushes controls to bottom */}
        <View style={styles.spacer} />

        {/* Panels */}
        <PresetPicker
          activePresetId={settings.presetId}
          onSelect={(presetId) => updateSettings({ presetId })}
          visible={showPresets}
        />

        <SettingsPanel
          settings={settings}
          onChange={updateSettings}
          visible={showSettings}
        />

        {/* Bottom controls */}
        <View style={styles.bottomSafe}>
          <ControlBar
            isActive={isActive}
            showPresets={showPresets}
            showSettings={showSettings}
            onToggleAudio={toggleAudio}
            onTogglePresets={togglePresets}
            onToggleSettings={toggleSettings}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-start',
  },
  header: {
    paddingTop: 56,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  appTitle: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 16,
    fontWeight: '300',
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(255,50,50,0.2)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ff4444',
    marginRight: 6,
  },
  liveText: {
    color: '#ff6666',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
  },
  errorText: {
    color: '#ff6666',
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  spacer: {
    flex: 1,
  },
  bottomSafe: {
    paddingBottom: 34,
  },
});
