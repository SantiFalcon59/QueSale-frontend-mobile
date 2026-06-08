import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDrawer } from './DrawerProvider';
import { COLORS, TYPOGRAPHY } from '../utils/constants';

interface HeaderProps {
  onMenuPress?: () => void;
}

export default function Header({ onMenuPress }: HeaderProps) {
  const insets = useSafeAreaInsets();
  const { openDrawer } = useDrawer();
  
  return (
    <View style={[styles.header, { paddingTop: Platform.OS === 'web' ? 0 : insets.top, height: (Platform.OS === 'web' ? 64 : 64 + insets.top) }]}>
      <View style={styles.leftContainer}>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={onMenuPress || openDrawer}
          activeOpacity={0.7}
        >
          <MaterialIcons name="menu" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.iconButton, { marginLeft: 4 }]}
          onPress={() => router.push('/explore')}
          activeOpacity={0.7}
        >
          <MaterialIcons name="search" size={24} color={COLORS.primary} />
        </TouchableOpacity>
      </View>
      <Text style={styles.title}>QueSale</Text>
      <TouchableOpacity
        style={styles.iconButton}
        onPress={() => router.push('/notifications')}
        activeOpacity={0.7}
      >
        <MaterialIcons name="notifications" size={24} color={COLORS.primary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: 'rgba(250, 248, 255, 0.95)',
    borderBottomWidth: 0,
    ...Platform.select({
      web: {
        boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
      },
      default: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
      },
    }),
  },
  leftContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontFamily: 'Sora_700',
    fontSize: TYPOGRAPHY['headline-md'].fontSize,
    color: COLORS.primary,
  },
  iconButton: {
    padding: 8,
    borderRadius: 999,
  },
});
