import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { PRESETS } from '../visuals/presets';

interface Props {
  activePresetId: string;
  onSelect: (presetId: string) => void;
  visible: boolean;
}

export function PresetPicker({ activePresetId, onSelect, visible }: Props) {
  if (!visible) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Visuals</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {PRESETS.map((preset) => {
          const isActive = preset.id === activePresetId;
          return (
            <TouchableOpacity
              key={preset.id}
              style={[styles.card, isActive && styles.cardActive]}
              onPress={() => onSelect(preset.id)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.colorDot,
                  {
                    backgroundColor: preset.palette
                      ? `rgb(${preset.palette[0].map((c) => Math.round(c * 255)).join(',')})`
                      : '#fff',
                  },
                ]}
              />
              <Text style={[styles.name, isActive && styles.nameActive]}>
                {preset.name}
              </Text>
              <Text style={styles.description} numberOfLines={1}>
                {preset.description}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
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
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    opacity: 0.7,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 14,
    marginRight: 10,
    width: 140,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  cardActive: {
    borderColor: 'rgba(255,255,255,0.5)',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  colorDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginBottom: 8,
  },
  name: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  nameActive: {
    color: '#ffffff',
  },
  description: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
  },
});
