import React from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { api } from '../../services/api';
import { COLORS } from '../../utils/constants';
import { useAuth } from '../../contexts/AuthContext';
import { LoginPromptModal } from '../../components/LoginPromptModal';

export default function TicketsScreen() {
  const { isAuthenticated } = useAuth();
  const [showLoginPrompt, setShowLoginPrompt] = React.useState(false);

  const { data: tickets, isLoading } = useQuery({
    queryKey: ['tickets'],
    queryFn: () => api.getMyTickets(),
    enabled: isAuthenticated,
  });

  const ticketsList = Array.isArray(tickets) ? tickets : [];

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-AR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <LoginPromptModal
          visible={showLoginPrompt}
          onClose={() => setShowLoginPrompt(false)}
        />
        <View style={styles.authPrompt}>
          <Text style={styles.authIcon}>🎫</Text>
          <Text style={styles.authTitle}>Mis Entradas</Text>
          <Text style={styles.authDescription}>
            Iniciá sesión para ver tus entradas compradas y acceder a tus códigos QR.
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

  const renderTicketCard = ({ item }: { item: any }) => (
    <TouchableOpacity style={styles.ticketCard} activeOpacity={0.9}>
      <View style={styles.ticketHeader}>
        <Text style={styles.ticketTitle} numberOfLines={2}>
          {item.event?.title || 'Evento'}
        </Text>
        <View style={styles.ticketBadge}>
          <Text style={styles.ticketBadgeText}>
            {item.state === 1 ? 'Válido' : 'Usado'}
          </Text>
        </View>
      </View>

      <View style={styles.ticketInfo}>
        <View style={styles.ticketInfoRow}>
          <Text style={styles.ticketInfoLabel}>📅 Fecha</Text>
          <Text style={styles.ticketInfoValue}>
            {item.event?.date ? formatDate(item.event.date) : 'Por confirmar'}
          </Text>
        </View>
        <View style={styles.ticketInfoRow}>
          <Text style={styles.ticketInfoLabel}>📍 Lugar</Text>
          <Text style={styles.ticketInfoValue} numberOfLines={1}>
            {item.event?.ubication || 'Por confirmar'}
          </Text>
        </View>
        <View style={styles.ticketInfoRow}>
          <Text style={styles.ticketInfoLabel}>🎫 Código</Text>
          <Text style={styles.ticketInfoValue}>{item.uuid}</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.qrButton}>
        <Text style={styles.qrButtonText}>Ver Código QR</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Mis Entradas</Text>
        <Text style={styles.subtitle}>
          {ticketsList.length} {ticketsList.length === 1 ? 'entrada' : 'entradas'}
        </Text>
      </View>

      <FlatList
        data={ticketsList}
        renderItem={renderTicketCard}
        keyExtractor={(item) => item.id_ticket}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🎫</Text>
            <Text style={styles.emptyTitle}>Sin entradas</Text>
            <Text style={styles.emptyText}>
              Cuando compres entradas para eventos, aparecerán acá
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
  ticketCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  ticketTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.onSurface,
    flex: 1,
    marginRight: 12,
  },
  ticketBadge: {
    backgroundColor: COLORS.success,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  ticketBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  ticketInfo: {
    gap: 10,
    marginBottom: 16,
  },
  ticketInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ticketInfoLabel: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
  },
  ticketInfoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.onSurface,
    flex: 1,
    textAlign: 'right',
    marginLeft: 12,
  },
  qrButton: {
    backgroundColor: COLORS.primary,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  qrButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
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
