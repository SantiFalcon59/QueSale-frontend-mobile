import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, ActivityIndicator, Linking } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, RADIUS } from '../utils/constants';
import { api } from '../services/api';

interface PremiumModalProps {
  visible: boolean;
  onClose: () => void;
}

export const PremiumModal: React.FC<PremiumModalProps> = ({ visible, onClose }) => {
  const [loading, setLoading] = useState(false);

  const handleSubscribe = async () => {
    setLoading(true);
    try {
      const res: any = await api.post('/subscriptions/premium', {});
      if (res.init_point) {
        Linking.openURL(res.init_point);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { name: 'Navegación sin publicidad', premium: true },
    { name: 'Insignia de Suscriptor', premium: true },
    { name: 'Color dorado exclusivo', premium: true },
    { name: 'Fotos de perfil con GIFs', premium: true },
    { name: 'Posts más largos en muros', premium: true },
    { name: 'Soporte prioritario', premium: true },
  ];

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.iconWrap}>
              <MaterialIcons name="crown" size={40} color="#fff" />
            </View>
            <Text style={styles.title}>QueSale Premium</Text>
            <Text style={styles.subtitle}>LA EXPERIENCIA DEFINITIVA</Text>
            
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <MaterialIcons name="close" size={24} color="rgba(255,255,255,0.6)" />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            <View style={styles.featureGrid}>
              {features.map((f, i) => (
                <View key={i} style={styles.featureItem}>
                  <View style={styles.featureIcon}>
                    <MaterialIcons name="check-circle" size={20} color={COLORS.primary} />
                  </View>
                  <Text style={styles.featureText}>{f.name}</Text>
                </View>
              ))}
            </View>

            <View style={styles.footer}>
              <Text style={styles.price}>$4.999 <Text style={styles.period}>/ mes</Text></Text>
              
              <TouchableOpacity 
                style={styles.subscribeBtn} 
                onPress={handleSubscribe}
                disabled={loading}
              >
                {loading ? <ActivityIndicator color="#fff" /> : (
                  <>
                    <MaterialIcons name="bolt" size={20} color="#fff" />
                    <Text style={styles.subscribeText}>SUSCRIBIRME AHORA</Text>
                  </>
                )}
              </TouchableOpacity>
              
              <Text style={styles.legal}>Cancela cuando quieras. Pago seguro vía Mercado Pago.</Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' },
  content: { backgroundColor: COLORS.surface, borderTopLeftRadius: 40, borderTopRightRadius: 40, height: '85%', overflow: 'hidden' },
  header: { backgroundColor: '#D4AF37', padding: 40, alignItems: 'center', position: 'relative' },
  closeBtn: { position: 'absolute', top: 20, right: 20 },
  iconWrap: { width: 80, height: 80, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title: { color: '#fff', fontSize: 28, fontFamily: 'Sora_800', fontStyle: 'italic', textTransform: 'uppercase' },
  subtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 10, fontFamily: 'Sora_700', letterSpacing: 2, marginTop: 4 },
  body: { padding: 32, gap: 32 },
  featureGrid: { gap: 16 },
  featureItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featureIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: COLORS.primaryContainer, alignItems: 'center', justifyContent: 'center' },
  featureText: { fontFamily: 'Sora_600', fontSize: 14, color: COLORS.onSurface },
  footer: { alignItems: 'center', gap: 20, paddingTop: 20 },
  price: { fontSize: 36, fontFamily: 'Sora_800', color: COLORS.onSurface, fontStyle: 'italic' },
  period: { fontSize: 14, fontFamily: 'Sora_600', color: COLORS.onSurfaceVariant, fontStyle: 'normal' },
  subscribeBtn: { width: '100%', height: 64, borderRadius: 20, backgroundColor: '#D4AF37', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, shadowColor: '#D4AF37', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 8 },
  subscribeText: { color: '#fff', fontFamily: 'Sora_800', fontSize: 14, letterSpacing: 1 },
  legal: { fontSize: 10, color: COLORS.onSurfaceVariant, textAlign: 'center', paddingHorizontal: 40, lineHeight: 16 },
});
