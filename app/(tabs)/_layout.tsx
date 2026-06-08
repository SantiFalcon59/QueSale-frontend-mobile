import { Tabs, useSegments, router } from 'expo-router';
import { View, Text, TouchableOpacity, StyleSheet, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY } from '../../utils/constants';

const TAB_CONFIG = [
  { name: 'index', label: 'Inicio', icon: 'home' as const },
  { name: 'feed', label: 'Feed', icon: 'rss' as const, iconSet: 'MaterialCommunityIcons' as const },
  { name: 'explore', label: 'Explorar', icon: 'explore' as const },
  { name: 'map', label: 'Mapa', icon: 'map' as const },
  { name: 'community', label: 'Social', icon: 'account-group' as const, iconSet: 'MaterialCommunityIcons' as const },
  { name: 'profile', label: 'Perfil', icon: 'person' as const },
];

function TabIcon({ name, isActive }: { name: string; isActive: boolean }) {
  const config = TAB_CONFIG.find(t => t.name === name);
  if (!config) return null;
  const color = isActive ? COLORS.onPrimaryContainer : 'rgba(255,255,255,0.6)';
  if (config.iconSet === 'MaterialCommunityIcons') {
    return <MaterialCommunityIcons name={config.icon as any} size={24} color={color} />;
  }
  return <MaterialIcons name={config.icon as any} size={24} color={color} />;
}

function CustomTabBar() {
  const segments = useSegments();
  const currentTab = segments[1] || 'index';
  const insets = useSafeAreaInsets();

  const Wrapper = Platform.OS === 'web' ? ScrollView : View;

  return (
    <View style={[styles.tabBar, { paddingBottom: Platform.OS === 'web' ? 8 : Math.max(insets.bottom, 8) }]}>
      <Wrapper
        horizontal={Platform.OS === 'web'}
        showsHorizontalScrollIndicator={false}
        style={Platform.OS !== 'web' ? styles.tabBarInner : undefined}
        contentContainerStyle={Platform.OS === 'web' ? styles.tabBarScroll : undefined}
      >
        {TAB_CONFIG.map((tab) => {
          const isActive = currentTab === tab.name;
          return (
            <TouchableOpacity
              key={tab.name}
              onPress={() => router.push(`/(tabs)/${tab.name === 'index' ? '' : tab.name}` as any)}
              style={[styles.tabItem, isActive && styles.tabItemActive]}
              activeOpacity={0.7}
            >
              <TabIcon name={tab.name} isActive={isActive} />
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {tab.label}
              </Text>
              {isActive && <View style={styles.tabActiveIndicator} />}
            </TouchableOpacity>
          );
        })}
      </Wrapper>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: COLORS.surface,
        },
        headerTitleStyle: {
          fontFamily: 'Sora_700',
          fontSize: TYPOGRAPHY['headline-md'].fontSize,
          color: COLORS.primary,
        },
        headerShown: false,
      }}
      tabBar={() => <CustomTabBar />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="feed" />
      <Tabs.Screen name="explore" />
      <Tabs.Screen name="map" />
      <Tabs.Screen name="community" />
      <Tabs.Screen name="profile" />
      <Tabs.Screen name="event/[id]" options={{ href: null }} />
      <Tabs.Screen name="tickets" options={{ href: null }} />
      <Tabs.Screen name="favorites" options={{ href: null }} />
      {Platform.OS !== 'web' && (
        <>
          <Tabs.Screen name="login" options={{ href: null }} />
          <Tabs.Screen name="register" options={{ href: null }} />
          <Tabs.Screen name="verify-email" options={{ href: null }} />
        </>
      )}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: 'rgba(15, 10, 26, 0.9)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(115, 46, 228, 0.2)',
    ...Platform.select({
      web: {
        boxShadow: '0 -8px 20px rgba(115, 46, 228, 0.15)',
      },
      default: {
        shadowColor: 'rgba(115, 46, 228, 0.15)',
        shadowOffset: { width: 0, height: -8 },
        shadowOpacity: 1,
        shadowRadius: 20,
        elevation: 12,
      },
    }),
  },
  tabBarScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingTop: 8,
  },
  tabBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingTop: 8,
  },
  tabItem: {
    flex: Platform.OS === 'web' ? undefined : 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    position: 'relative',
  },
  tabItemActive: {
    backgroundColor: 'transparent',
  },
  tabActiveIndicator: {
    position: 'absolute',
    bottom: 0,
    width: 20,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: COLORS.onPrimaryContainer,
  },
  tabLabel: {
    fontSize: 10,
    letterSpacing: 0.02,
    fontFamily: 'Sora_600',
    color: 'rgba(255,255,255,0.6)',
    marginTop: 2,
  },
  tabLabelActive: {
    color: COLORS.onPrimaryContainer,
  },
});
