import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ActivityIndicator, Alert, Dimensions } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Stack, router } from 'expo-router';
import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { api } from '../services/api';
import { COLORS, TYPOGRAPHY } from '../utils/constants';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function QRReaderScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!permission) {
    // Camera permissions are still loading
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    // Camera permissions are not granted yet
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: 'Escáner QR', headerShown: true }} />
        <View style={styles.center}>
          <MaterialCommunityIcons name="camera-off" size={64} color={COLORS.outline} />
          <Text style={styles.permissionText}>Necesitamos acceso a la cámara para escanear entradas.</Text>
          <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
            <Text style={styles.permissionBtnText}>Conceder Permiso</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const handleBarcodeScanned = async ({ data }: { data: string }) => {
    if (scanned || loading) return;
    
    setScanned(true);
    setLoading(true);
    
    try {
      const response: any = await api.validateTicket(data);
      Alert.alert(
        '¡Entrada Válida!',
        `Evento: ${response.event_title}\nUsuario: ${response.user_id}\n\nLa entrada ha sido marcada como usada.`,
        [{ text: 'Siguiente', onPress: () => { setScanned(false); setLoading(false); } }]
      );
    } catch (error: any) {
      Alert.alert(
        'Error de Validación',
        error.message || 'No se pudo validar la entrada.',
        [{ text: 'Reintentar', onPress: () => { setScanned(false); setLoading(false); } }]
      );
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Lector de Entradas', headerShown: true }} />
      
      <CameraView
        style={StyleSheet.absoluteFillObject}
        onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ['qr'],
        }}
      >
        <View style={styles.overlay}>
          <View style={styles.unfocusedContainer} />
          <View style={styles.middleContainer}>
            <View style={styles.unfocusedContainer} />
            <View style={styles.focusedContainer}>
                <View style={[styles.corner, styles.topLeft]} />
                <View style={[styles.corner, styles.topRight]} />
                <View style={[styles.corner, styles.bottomLeft]} />
                <View style={[styles.corner, styles.bottomRight]} />
            </View>
            <View style={styles.unfocusedContainer} />
          </View>
          <View style={styles.unfocusedContainer}>
            <Text style={styles.hintText}>Coloca el código QR dentro del recuadro</Text>
            {loading && <ActivityIndicator size="large" color="white" style={{ marginTop: 20 }} />}
          </View>
        </View>
      </CameraView>

      <TouchableOpacity 
        style={styles.closeBtn}
        onPress={() => router.back()}
      >
        <MaterialIcons name="arrow-back" size={24} color="white" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: COLORS.background,
  },
  permissionText: {
    fontFamily: 'Sora',
    fontSize: 16,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 30,
  },
  permissionBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 12,
  },
  permissionBtnText: {
    fontFamily: 'Sora_700',
    color: 'white',
    fontSize: 16,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  unfocusedContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  middleContainer: {
    flexDirection: 'row',
    height: SCREEN_WIDTH * 0.7,
  },
  focusedContainer: {
    width: SCREEN_WIDTH * 0.7,
    height: SCREEN_WIDTH * 0.7,
    backgroundColor: 'transparent',
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: COLORS.secondary,
    borderWidth: 4,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  topRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  hintText: {
    fontFamily: 'Sora_600',
    color: 'white',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 20,
  },
  closeBtn: {
    position: 'absolute',
    top: 50,
    left: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
