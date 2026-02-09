import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface Props {
  isActive: boolean;
  showPresets: boolean;
  showSettings: boolean;
  onToggleAudio: () => void;
  onTogglePresets: () => void;
  onToggleSettings: () => void;
}

export function ControlBar({
  isActive,
  showPresets,
  showSettings,
  onToggleAudio,
  onTogglePresets,
  onToggleSettings,
}: Props) {
  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.button, showPresets && styles.buttonActive]}
        onPress={onTogglePresets}
        activeOpacity={0.7}
      >
        <Text style={styles.buttonIcon}>◆</Text>
        <Text style={styles.buttonText}>Visuals</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.mainButton, isActive && styles.mainButtonActive]}
        onPress={onToggleAudio}
        activeOpacity={0.7}
      >
        <Text style={styles.mainButtonIcon}>{isActive ? '■' : '▶'}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, showSettings && styles.buttonActive]}
        onPress={onToggleSettings}
        activeOpacity={0.7}
      >
        <Text style={styles.buttonIcon}>⚙</Text>
        <Text style={styles.buttonText}>Settings</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    gap: 20,
  },
  button: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  buttonActive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  buttonIcon: {
    color: '#ffffff',
    fontSize: 18,
    marginBottom: 2,
  },
  buttonText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  mainButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  mainButtonActive: {
    backgroundColor: 'rgba(255,100,100,0.3)',
    borderColor: 'rgba(255,100,100,0.6)',
  },
  mainButtonIcon: {
    color: '#ffffff',
    fontSize: 24,
  },
});
