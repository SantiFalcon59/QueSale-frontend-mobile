import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { Link, router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import { COLORS, PLACEHOLDER_IMAGE } from '../../utils/constants';

const AUTH_PREFIX = Platform.OS === 'web' ? '/(auth)' : '/(tabs)';

export default function RegisterScreen() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { registerWithEmail, loginWithGoogleNative } = useAuth();

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    try {
      await loginWithGoogleNative();
      router.back();
    } catch (error: any) {
      if (error?.code === 'SIGN_IN_CANCELLED') return;
      const message = error?.message || 'Error al iniciar sesión con Google.';
      Alert.alert('Error', message);
    } finally {
      setGoogleLoading(false);
    }
  };

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permiso requerido', 'Necesitamos acceso a tu galería para seleccionar una foto.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleRegister = async () => {
    if (!username.trim() || !email.trim() || !password.trim() || !confirmPassword.trim()) {
      Alert.alert('Error', 'Por favor completa todos los campos');
      return;
    }

    if (username.length < 3 || username.length > 20) {
      Alert.alert('Error', 'El nombre de usuario debe tener entre 3 y 20 caracteres');
      return;
    }

    if (password.length < 8) {
      Alert.alert('Error', 'La contraseña debe tener al menos 8 caracteres');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Las contraseñas no coinciden');
      return;
    }

    setLoading(true);
    try {
      await registerWithEmail(email.trim(), password, username.trim(), photoUri || undefined);
      router.push(`${AUTH_PREFIX}/verify-email`);
    } catch (error: any) {
      const message = error?.message || 'Error al registrar. Intenta de nuevo.';
      Alert.alert('Error', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <LinearGradient colors={['#732ee4', '#9b5cff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.logoBackground}>
            <Text style={styles.logo}>+</Text>
          </LinearGradient>
          <Text style={styles.title}>Crear cuenta</Text>
          <Text style={styles.subtitle}>Unite a la comunidad QueSale</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.avatarContainer}>
            <TouchableOpacity onPress={pickImage} style={styles.avatarWrapper}>
              <Image source={{ uri: photoUri || PLACEHOLDER_IMAGE }} style={styles.avatar} />
              <View style={styles.avatarBadge}>
                <Text style={styles.avatarBadgeText}>+</Text>
              </View>
            </TouchableOpacity>
            <Text style={styles.avatarHint}>Agrega una foto de perfil (opcional)</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nombre de usuario</Text>
              <TextInput style={styles.input} placeholder="tu_usuario" placeholderTextColor={COLORS.outline} value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} maxLength={20} />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput style={styles.input} placeholder="tu@email.com" placeholderTextColor={COLORS.outline} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Contraseña</Text>
              <TextInput style={styles.input} placeholder="Minimo 8 caracteres" placeholderTextColor={COLORS.outline} value={password} onChangeText={setPassword} secureTextEntry />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Confirmar contraseña</Text>
              <TextInput style={styles.input} placeholder="Repetí tu contraseña" placeholderTextColor={COLORS.outline} value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
            </View>

            <TouchableOpacity activeOpacity={0.8} onPress={handleRegister} disabled={loading}>
              <LinearGradient colors={['#732ee4', '#5a00c6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.button, loading && styles.buttonDisabled]}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Crear cuenta</Text>}
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>o</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity style={[styles.googleButton, googleLoading && styles.buttonDisabled]} onPress={handleGoogleSignIn} disabled={googleLoading}>
              {googleLoading ? (
                <ActivityIndicator color={COLORS.onSurface} />
              ) : (
                <View style={styles.googleButtonContent}>
                  <Image source={{ uri: 'https://www.google.com/favicon.ico' }} style={styles.googleIcon} />
                  <Text style={styles.googleButtonText}>Continuar con Google</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Ya tenés cuenta?</Text>
          <Link href={`${AUTH_PREFIX}/login`} asChild>
            <TouchableOpacity>
              <Text style={styles.linkText}>Iniciar sesión</Text>
            </TouchableOpacity>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  header: { alignItems: 'center', marginBottom: 24 },
  logoBackground: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  logo: { fontSize: 28, fontWeight: '900', color: '#fff', fontStyle: 'italic' },
  title: { fontSize: 28, fontWeight: '900', color: COLORS.primary, letterSpacing: -1, fontStyle: 'italic' },
  subtitle: { fontSize: 16, color: COLORS.onSurfaceVariant, marginTop: 8 },
  card: { backgroundColor: 'rgba(255, 255, 255, 0.85)', borderRadius: 24, padding: 24, borderWidth: 1, borderColor: 'rgba(115, 46, 228, 0.1)' },
  avatarContainer: { alignItems: 'center', marginBottom: 20 },
  avatarWrapper: { position: 'relative' },
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: COLORS.surfaceContainerHigh, borderWidth: 2, borderColor: COLORS.outlineVariant },
  avatarBadge: { position: 'absolute', bottom: 0, right: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  avatarBadgeText: { color: '#fff', fontSize: 16, fontWeight: '700', lineHeight: 18 },
  avatarHint: { fontSize: 12, color: COLORS.outline, marginTop: 8 },
  form: { gap: 16 },
  inputGroup: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.onSurface },
  input: { backgroundColor: COLORS.surfaceContainerLow, borderWidth: 1, borderColor: COLORS.outlineVariant, borderRadius: 14, padding: 16, fontSize: 16, color: COLORS.onSurface },
  button: { padding: 16, borderRadius: 14, alignItems: 'center', marginTop: 8 },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 8 },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.outlineVariant },
  dividerText: { marginHorizontal: 16, color: COLORS.outline, fontSize: 14 },
  googleButton: { backgroundColor: COLORS.surfaceContainerLow, borderWidth: 1, borderColor: COLORS.outlineVariant, padding: 16, borderRadius: 14, alignItems: 'center' },
  googleButtonContent: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  googleIcon: { width: 20, height: 20 },
  googleButtonText: { color: COLORS.onSurface, fontSize: 16, fontWeight: '600' },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 32, gap: 8 },
  footerText: { color: COLORS.onSurfaceVariant, fontSize: 14 },
  linkText: { color: COLORS.primary, fontSize: 14, fontWeight: '700' },
});
