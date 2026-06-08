import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { COLORS, TYPOGRAPHY } from '../utils/constants';

export default function Header() {
  return (
    <View style={styles.header}>
      <TouchableOpacity
        style={styles.iconButton}
        onPress={() => router.push('/explore')}
        activeOpacity={0.7}
      >
        <MaterialIcons name="search" size={24} color={COLORS.primary} />
      </TouchableOpacity>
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
    height: 64,
    backgroundColor: 'rgba(250, 248, 255, 0.7)',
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
