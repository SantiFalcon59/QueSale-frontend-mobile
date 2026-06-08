import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Modal, Dimensions } from 'react-native';
import { Stack, router } from 'expo-router';
import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { api } from '../services/api';
import { COLORS, TYPOGRAPHY } from '../utils/constants';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Ticket {
  id_ticket: string;
  uuid: string;
  id_event: string;
  state: number;
  buy_date: string;
  title: string;
  date: string;
  ubication: string;
}

export default function TicketsScreen() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const response: any = await api.getMyTickets();
      setTickets(response.tickets || []);
    } catch (error) {
      console.error('Error fetching tickets:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchTickets();
  };

  const renderTicketItem = ({ item }: { item: Ticket }) => (
    <TouchableOpacity 
      style={styles.ticketCard}
      onPress={() => setSelectedTicket(item)}
    >
      <View style={styles.ticketInfo}>
        <View style={styles.ticketHeader}>
          <View style={[styles.statusBadge, { 
            backgroundColor: item.state === 1 ? 'rgba(76, 175, 80, 0.1)' : 
                            item.state === 2 ? 'rgba(255, 255, 255, 0.1)' : 'rgba(244, 67, 54, 0.1)' 
          }]}>
            <Text style={[styles.statusText, { 
              color: item.state === 1 ? '#4CAF50' : 
                     item.state === 2 ? '#9E9E9E' : '#F44336' 
            }]}>
              {item.state === 1 ? 'ACTIVA' : item.state === 2 ? 'USADA' : 'CANCELADA'}
            </Text>
          </View>
          <Text style={styles.ticketId}>#{item.uuid.slice(0, 8)}</Text>
        </View>
        
        <Text style={styles.eventTitle} numberOfLines={1}>{item.title}</Text>
        
        <View style={styles.detailsRow}>
          <MaterialIcons name="calendar-today" size={16} color={COLORS.onSurfaceVariant} />
          <Text style={styles.detailsText}>
            {format(new Date(item.date), "EEEE d 'de' MMMM", { locale: es })}
          </Text>
        </View>
        
        <View style={styles.detailsRow}>
          <MaterialIcons name="location-on" size={16} color={COLORS.onSurfaceVariant} />
          <Text style={styles.detailsText} numberOfLines={1}>{item.ubication}</Text>
        </View>
      </View>
      
      <View style={styles.ticketAction}>
        <MaterialCommunityIcons name="qrcode" size={32} color={COLORS.primary} />
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Mis Entradas', headerShown: true }} />
      
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={tickets}
          renderItem={renderTicketItem}
          keyExtractor={(item) => item.id_ticket}
          contentContainerStyle={styles.listContent}
          onRefresh={onRefresh}
          refreshing={refreshing}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons name="ticket-outline" size={80} color={COLORS.outline} />
              <Text style={styles.emptyTitle}>No tienes entradas</Text>
              <Text style={styles.emptySubtitle}>Cuando adquieras una entrada para un evento, aparecerá aquí.</Text>
              <TouchableOpacity 
                style={styles.exploreBtn}
                onPress={() => router.push('/(tabs)')}
              >
                <Text style={styles.exploreBtnText}>Explorar Eventos</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      <Modal
        visible={!!selectedTicket}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setSelectedTicket(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { marginBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Entrada Digital</Text>
              <TouchableOpacity onPress={() => setSelectedTicket(null)}>
                <MaterialIcons name="close" size={24} color={COLORS.onSurface} />
              </TouchableOpacity>
            </View>

            {selectedTicket && (
              <View style={styles.modalBody}>
                <Text style={styles.modalEventTitle}>{selectedTicket.title}</Text>
                
                <View style={styles.qrContainer}>
                  <QRCode
                    value={selectedTicket.uuid}
                    size={220}
                    color="black"
                    backgroundColor="white"
                  />
                </View>

                <View style={styles.ticketDetails}>
                  <View style={styles.modalDetailRow}>
                    <Text style={styles.detailLabel}>Fecha y Hora</Text>
                    <Text style={styles.detailValue}>
                      {format(new Date(selectedTicket.date), "d 'de' MMMM, HH:mm", { locale: es })}
                    </Text>
                  </View>
                  
                  <View style={styles.modalDetailRow}>
                    <Text style={styles.detailLabel}>Lugar</Text>
                    <Text style={styles.detailValue}>{selectedTicket.ubication}</Text>
                  </View>
                  
                  <View style={styles.modalDetailRow}>
                    <Text style={styles.detailLabel}>Código</Text>
                    <Text style={[styles.detailValue, { fontFamily: 'SpaceMono' }]}>{selectedTicket.uuid}</Text>
                  </View>
                </View>
                
                <Text style={styles.qrHint}>Muestra este código al personal del evento para ingresar.</Text>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
    flexGrow: 1,
  },
  ticketCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  ticketInfo: {
    flex: 1,
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusText: {
    fontFamily: 'Sora_700',
    fontSize: 10,
  },
  ticketId: {
    fontFamily: 'Sora',
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    opacity: 0.5,
  },
  eventTitle: {
    fontFamily: 'Sora_700',
    fontSize: 18,
    color: COLORS.onSurface,
    marginBottom: 12,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  detailsText: {
    fontFamily: 'Sora',
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
  },
  ticketAction: {
    marginLeft: 16,
    padding: 12,
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontFamily: 'Sora_700',
    fontSize: 20,
    color: COLORS.onSurface,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily: 'Sora',
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    marginBottom: 24,
  },
  exploreBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  exploreBtnText: {
    fontFamily: 'Sora_700',
    color: 'white',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontFamily: 'Sora_700',
    fontSize: 20,
    color: COLORS.onSurface,
  },
  modalBody: {
    alignItems: 'center',
  },
  modalEventTitle: {
    fontFamily: 'Sora_700',
    fontSize: 22,
    color: COLORS.onSurface,
    textAlign: 'center',
    marginBottom: 24,
  },
  qrContainer: {
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 5,
  },
  ticketDetails: {
    width: '100%',
    padding: 20,
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: 16,
    marginBottom: 24,
  },
  modalDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  detailLabel: {
    fontFamily: 'Sora',
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  detailValue: {
    fontFamily: 'Sora_600',
    fontSize: 14,
    color: COLORS.onSurface,
    textAlign: 'right',
    flex: 1,
    marginLeft: 20,
  },
  qrHint: {
    fontFamily: 'Sora',
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    marginBottom: 24,
    fontStyle: 'italic',
  },
});
