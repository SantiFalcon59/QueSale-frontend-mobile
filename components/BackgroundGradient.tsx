import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export default function BackgroundGradient({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.container}>
      <View style={styles.base} />
      <LinearGradient
        colors={['rgba(115,46,228,0.08)', 'rgba(115,46,228,0.02)', 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.mesh}
      />
      <LinearGradient
        colors={['rgba(115,46,228,0.2)', 'rgba(115,46,228,0.05)', 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.5, y: 0.5 }}
        style={[styles.corner, styles.topLeft]}
      />
      <LinearGradient
        colors={['rgba(0,219,231,0.12)', 'rgba(0,219,231,0.03)', 'transparent']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.5, y: 0.5 }}
        style={[styles.corner, styles.topRight]}
      />
      <LinearGradient
        colors={['rgba(255,172,232,0.14)', 'rgba(255,172,232,0.04)', 'transparent']}
        start={{ x: 1, y: 1 }}
        end={{ x: 0.5, y: 0.5 }}
        style={[styles.corner, styles.bottomRight]}
      />
      <LinearGradient
        colors={['rgba(124,58,237,0.12)', 'rgba(124,58,237,0.03)', 'transparent']}
        start={{ x: 0, y: 1 }}
        end={{ x: 0.5, y: 0.5 }}
        style={[styles.corner, styles.bottomLeft]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  base: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#fdf8ff',
  },
  mesh: {
    ...StyleSheet.absoluteFill,
  },
  corner: {
    position: 'absolute',
    width: '80%',
    height: '80%',
  },
  topLeft: {
    top: '-30%',
    left: '-30%',
  },
  topRight: {
    top: '-25%',
    right: '-30%',
  },
  bottomRight: {
    bottom: '-30%',
    right: '-25%',
  },
  bottomLeft: {
    bottom: '-30%',
    left: '-25%',
  },
});
