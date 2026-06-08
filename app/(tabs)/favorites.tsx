import React from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { api } from '../../services/api';
import { COLORS } from '../../utils/constants';
import { useAuth } from '../../contexts/AuthContext';
import { LoginPromptModal } from '../../components/LoginPromptModal';

export default function FavoritesScreen() {
  const { isAuthenticated } = useAuth();
  const [showLoginPrompt, setShowLoginPrompt] = React.useState(false);

  const { data: events, isLoading } = useQuery({
    queryKey: ['saved-events'],
    queryFn: () => api.getSavedEvents(),
    enabled: isAuthenticated,
  });

  const eventsList = Array.isArray(events) ? events : [];

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-AR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatPrice = (price: any) => {
    const numPrice = Number(price);
    if (!numPrice || numPrice === 0) return 'Gratis';
    return `$${numPrice.toLocaleString('es-AR')}`;
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <LoginPromptModal
          visible={showLoginPrompt}
          onClose={() => setShowLoginPrompt(false)}
        />
        <View style={styles.authPrompt}>
          <Text style={styles.authIcon}>❤️</Text>
          <Text style={styles.authTitle}>Eventos Guardados</Text>
          <Text style={styles.authDescription}>
            Iniciá sesión para ver tus eventos guardados y acceder a ellos rápidamente.
          </Text>
          <TouchableOpacity
            style={styles.authButton}
            onPress={() => setShowLoginPrompt(true)}
          >
            <Text style={styles.authButtonText}>Iniciar Sesión</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const renderEventCard = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/event/${item.id_event}`)}
      activeOpacity={0.9}
    >
      <Image
        source={{
          uri: item.thumbnail_url || 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800',
        }}
        style={styles.cardImage}
      />
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.cardDate}>📅 {formatDate(item.date)}</Text>
        <Text style={styles.cardLocation} numberOfLines={1}>
          📍 {item.ubication || 'Ubicación por confirmar'}
        </Text>
        <Text style={styles.cardPrice}>
          {formatPrice(item.price)}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Eventos Guardados</Text>
        <Text style={styles.subtitle}>
          {eventsList.length} {eventsList.length === 1 ? 'evento' : 'eventos'}
        </Text>
      </View>

      <FlatList
        data={eventsList}
        renderItem={renderEventCard}
        keyExtractor={(item) => item.id_event}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>❤️</Text>
            <Text style={styles.emptyTitle}>Sin eventos guardados</Text>
            <Text style={styles.emptyText}>
              Cuando guardes eventos, aparecerán acá para acceder rápidamente
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  authPrompt: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    gap: 16,
  },
  authIcon: {
    fontSize: 64,
    marginBottom: 8,
  },
  authTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.onSurface,
  },
  authDescription: {
    fontSize: 15,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 22,
  },
  authButton: {
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    marginTop: 8,
  },
  authButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  header: {
    padding: 20,
    paddingTop: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.onSurface,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  cardImage: {
    width: '100%',
    height: 180,
  },
  cardContent: {
    padding: 16,
    gap: 8,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.onSurface,
    lineHeight: 24,
  },
  cardDate: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
  },
  cardLocation: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
  },
  cardPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 4,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.onSurface,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    maxWidth: 280,
  },
});
