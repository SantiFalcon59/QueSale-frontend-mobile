import React from 'react';
import { View, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import { COLORS } from '../../utils/constants';

function ModalHeader() {
  return (
    <View style={styles.headerContainer}>
      <View style={styles.dragIndicator} />
      <TouchableOpacity style={styles.closeButton} onPress={() => router.back()}>
        <MaterialIcons name="close" size={20} color={COLORS.onSurface} />
      </TouchableOpacity>
    </View>
  );
}

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        header: () => <ModalHeader />,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="verify-email" />
    </Stack>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    paddingTop: Platform.OS === 'ios' ? 10 : 14,
    paddingBottom: 4,
    alignItems: 'center',
    backgroundColor: 'transparent',
    position: 'relative',
  },
  dragIndicator: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(0,0,0,0.12)',
    marginBottom: 8,
  },
  closeButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 6 : 10,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 16,
    color: COLORS.onSurface,
    fontWeight: '600',
  },
});
