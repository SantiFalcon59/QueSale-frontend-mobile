import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions, Platform, TouchableWithoutFeedback, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { COLORS, TYPOGRAPHY } from '../utils/constants';
import { api } from '../services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = Math.min(SCREEN_WIDTH * 0.8, 320);

interface DrawerContextType {
  openDrawer: () => void;
  closeDrawer: () => void;
}

const DrawerContext = createContext<DrawerContextType>({
  openDrawer: () => {},
  closeDrawer: () => {},
});

export const useDrawer = () => useContext(DrawerContext);

export function DrawerProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isAdminOfSomething, setIsAdminOfSomething] = useState(false);
  const translateX = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const { isAuthenticated, profile, user, signOut } = useAuth();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (isAuthenticated) {
      checkAdminStatus();
    } else {
      setIsAdminOfSomething(false);
    }
  }, [isAuthenticated]);

  const checkAdminStatus = async () => {
    try {
      const orgs: any[] = await api.getAdminOrganizations();
      setIsAdminOfSomething(orgs.length > 0);
    } catch (error) {
      console.warn('Error checking admin status for drawer:', error);
    }
  };

  const openDrawer = () => {
    setIsOpen(true);
    Animated.timing(translateX, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  };

  const closeDrawer = () => {
    Animated.timing(translateX, {
      toValue: -DRAWER_WIDTH,
      duration: 250,
      useNativeDriver: true,
    }).start(() => setIsOpen(false));
  };

  const handleNavigate = (path: string) => {
    closeDrawer();
    router.push(path as any);
  };

  const displayName = profile?.username || user?.displayName || 'Usuario';
  const username = profile?.username ? `@${profile.username}` : '@usuario';

  return (
    <DrawerContext.Provider value={{ openDrawer, closeDrawer }}>
      <View style={styles.container}>
        {children}
        
        {isOpen && (
          <TouchableWithoutFeedback onPress={closeDrawer}>
            <View style={styles.overlay}>
              <Animated.View style={[styles.overlayBg, { opacity: translateX.interpolate({
                inputRange: [-DRAWER_WIDTH, 0],
                outputRange: [0, 1]
              }) }]} />
            </View>
          </TouchableWithoutFeedback>
        )}

        <Animated.View 
          style={[
            styles.drawer, 
            { 
              transform: [{ translateX }],
              paddingTop: Platform.OS === 'web' ? 24 : insets.top + 24,
              paddingBottom: Math.max(insets.bottom, 24)
            }
          ]}
        >
          {isAuthenticated ? (
            <View style={styles.profileSection}>
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>{displayName[0].toUpperCase()}</Text>
              </View>
              <Text style={styles.displayName}>{displayName}</Text>
              <Text style={styles.username}>{username}</Text>
            </View>
          ) : (
            <View style={styles.profileSection}>
              <View style={styles.avatarPlaceholder}>
                <MaterialIcons name="person" size={40} color={COLORS.onPrimaryContainer} />
              </View>
              <Text style={styles.displayName}>Invitado</Text>
              <Text style={styles.username}>Inicia sesión para más</Text>
              <TouchableOpacity 
                style={styles.loginBtn}
                onPress={() => handleNavigate(Platform.OS === 'web' ? '/(auth)/login' : '/(tabs)/login')}
              >
                <Text style={styles.loginBtnText}>Iniciar Sesión</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.menuItems}>
            <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('/(tabs)/profile')}>
              <MaterialIcons name="person" size={24} color={COLORS.onSurfaceVariant} />
              <Text style={styles.menuText}>Perfil</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('/(tabs)/favorites')}>
              <MaterialIcons name="favorite" size={24} color={COLORS.onSurfaceVariant} />
              <Text style={styles.menuText}>Guardados</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('/(tabs)/community')}>
              <MaterialIcons name="groups" size={24} color={COLORS.onSurfaceVariant} />
              <Text style={styles.menuText}>Mis Organizaciones</Text>
            </TouchableOpacity>

            {isAuthenticated && (
              <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('/tickets')}>
                <MaterialCommunityIcons name="ticket-confirmation" size={24} color={COLORS.onSurfaceVariant} />
                <Text style={styles.menuText}>Mis Entradas</Text>
              </TouchableOpacity>
            )}

            {isAdminOfSomething && (
              <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('/qr-reader')}>
                <MaterialCommunityIcons name="qrcode-scan" size={24} color={COLORS.secondary} />
                <Text style={[styles.menuText, { color: COLORS.secondary }]}>Lector QR</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('/(tabs)/community')}>
              <MaterialIcons name="public" size={24} color={COLORS.onSurfaceVariant} />
              <Text style={styles.menuText}>Social</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            {isAuthenticated && (
              <TouchableOpacity 
                style={styles.logoutBtn}
                onPress={() => {
                  closeDrawer();
                  signOut();
                }}
              >
                <MaterialIcons name="logout" size={24} color={COLORS.error} />
                <Text style={styles.logoutText}>Cerrar sesión</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </View>
    </DrawerContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
  },
  overlayBg: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  drawer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: DRAWER_WIDTH,
    backgroundColor: COLORS.surface,
    zIndex: 101,
    borderRightWidth: 1,
    borderRightColor: COLORS.outlineVariant,
    ...Platform.select({
      default: { elevation: 16 },
      web: { boxShadow: '4px 0 24px rgba(0,0,0,0.1)' }
    }),
  },
  profileSection: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  avatarPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primaryContainer,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontFamily: 'Sora_700',
    fontSize: 28,
    color: COLORS.onPrimaryContainer,
  },
  displayName: {
    fontFamily: 'Sora_700',
    fontSize: 20,
    color: COLORS.onSurface,
  },
  username: {
    fontFamily: 'Sora',
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    marginTop: 4,
  },
  loginBtn: {
    marginTop: 16,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  loginBtnText: {
    fontFamily: 'Sora_700',
    color: '#fff',
    fontSize: 14,
  },
  menuItems: {
    paddingTop: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    gap: 16,
  },
  menuText: {
    fontFamily: 'Sora_600',
    fontSize: 16,
    color: COLORS.onSurface,
  },
  footer: {
    marginTop: 'auto',
    padding: 24,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoutText: {
    fontFamily: 'Sora_600',
    fontSize: 16,
    color: COLORS.error,
  },
});