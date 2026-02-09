import React from 'react';
import { StyleSheet } from 'react-native';
import { GLView, ExpoWebGLRenderingContext } from 'expo-gl';

interface Props {
  onContextCreate: (gl: ExpoWebGLRenderingContext) => void;
}

/**
 * Full-screen WebGL canvas that renders the visualizer shaders.
 */
export function VisualizerCanvas({ onContextCreate }: Props) {
  return (
    <GLView
      style={StyleSheet.absoluteFill}
      onContextCreate={onContextCreate}
      msaaSamples={0}
    />
  );
}
