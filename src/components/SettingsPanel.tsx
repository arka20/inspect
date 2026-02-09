import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
} from 'react-native';
import { VisualizerSettings } from '../types';

interface Props {
  settings: VisualizerSettings;
  onChange: (partial: Partial<VisualizerSettings>) => void;
  visible: boolean;
}

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}

/**
 * Simple slider implemented with touchable +/- buttons since
 * @react-native-community/slider adds a native dependency.
 */
function SliderRow({ label, value, min, max, step, onChange }: SliderRowProps) {
  const decrease = () => onChange(Math.max(min, +(value - step).toFixed(2)));
  const increase = () => onChange(Math.min(max, +(value + step).toFixed(2)));
  const percent = ((value - min) / (max - min)) * 100;

  return (
    <View style={styles.sliderRow}>
      <Text style={styles.sliderLabel}>{label}</Text>
      <View style={styles.sliderControls}>
        <Text style={styles.sliderButton} onPress={decrease}>
          −
        </Text>
        <View style={styles.sliderTrack}>
          <View style={[styles.sliderFill, { width: `${percent}%` }]} />
        </View>
        <Text style={styles.sliderButton} onPress={increase}>
          +
        </Text>
        <Text style={styles.sliderValue}>{value.toFixed(1)}</Text>
      </View>
    </View>
  );
}

export function SettingsPanel({ settings, onChange, visible }: Props) {
  if (!visible) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Settings</Text>

      <SliderRow
        label="Sensitivity"
        value={settings.sensitivity}
        min={0.1}
        max={3.0}
        step={0.1}
        onChange={(v) => onChange({ sensitivity: v })}
      />

      <SliderRow
        label="Color Intensity"
        value={settings.colorIntensity}
        min={0.5}
        max={2.0}
        step={0.1}
        onChange={(v) => onChange({ colorIntensity: v })}
      />

      <SliderRow
        label="Speed"
        value={settings.speed}
        min={0.1}
        max={3.0}
        step={0.1}
        onChange={(v) => onChange({ speed: v })}
      />

      <View style={styles.switchRow}>
        <Text style={styles.sliderLabel}>Mirror</Text>
        <Switch
          value={settings.mirror}
          onValueChange={(v) => onChange({ mirror: v })}
          trackColor={{ false: 'rgba(255,255,255,0.2)', true: 'rgba(120,120,255,0.5)' }}
          thumbColor={settings.mirror ? '#8888ff' : '#666'}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  title: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 14,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    opacity: 0.7,
  },
  sliderRow: {
    marginBottom: 16,
  },
  sliderLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13,
    marginBottom: 6,
  },
  sliderControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sliderButton: {
    color: '#ffffff',
    fontSize: 22,
    width: 36,
    textAlign: 'center',
    lineHeight: 28,
  },
  sliderTrack: {
    flex: 1,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 2,
    marginHorizontal: 6,
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    backgroundColor: 'rgba(150,150,255,0.7)',
    borderRadius: 2,
  },
  sliderValue: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    width: 32,
    textAlign: 'right',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
});
