import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Dimensions,
  Linking,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MaterialIcons } from '@expo/vector-icons';
import { api } from '../../../services/api';
import { COLORS, TYPOGRAPHY, PLACEHOLDER_IMAGE, getImageUrl } from '../../../utils/constants';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [isSaved, setIsSaved] = useState(false);
  const [isMod, setIsMod] = useState(false);
  const [isOrg, setIsOrg] = useState(false);

  const { data: event, isLoading, isError, error } = useQuery<any>({
    queryKey: ['event', id],
    queryFn: () => api.getEventDetails(id),
    enabled: !!id,
    retry: 1,
  });

  const { data: organizerEvents } = useQuery<any[]>({
    queryKey: ['organizerEvents', event?.id_organizer],
    queryFn: () => api.getOrganizerEvents(event?.id_organizer) as Promise<any[]>,
    enabled: !!event?.id_organizer,
  });

  const otherEvents = (organizerEvents || []).filter((e: any) => e.id_event !== id).slice(0, 4);

  useEffect(() => {
    if (event?.isFavorited !== undefined) setIsSaved(Boolean(event.isFavorited));
  }, [event?.isFavorited]);

  useEffect(() => {
    if (!id) return;
    api.getModeratorStatus(id)
      .then((status: any) => {
        setIsMod(status?.isModerator || false);
        setIsOrg(status?.isOrganizer || false);
      })
      .catch(() => {});
  }, [id]);

  const galleryImages = event?.images && Array.isArray(event.images)
    ? event.images.filter(Boolean).map((img: string) => getImageUrl(img))
    : [];
  
  const allImages = [
    getImageUrl(event?.thumbnail_url) || PLACEHOLDER_IMAGE,
    ...galleryImages
  ].filter(Boolean);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const galleryRef = useRef<ScrollView>(null);

  const saveMutation = useMutation({
    mutationFn: () => api.saveEvent(id),
    onMutate: () => {
      setIsSaved(true);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['savedEvents'] });
    },
    onError: (err: any) => {
      setIsSaved(false);
      console.warn('Save event error:', err);
      Alert.alert('Error', err?.message || 'No se pudo guardar el evento');
    },
  });

  const unsaveMutation = useMutation({
    mutationFn: () => api.unsaveEvent(id),
    onMutate: () => {
      setIsSaved(false);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['savedEvents'] });
    },
    onError: (err: any) => {
      setIsSaved(true);
      console.warn('Unsave event error:', err);
    }
  });

  const purchaseMutation = useMutation({
    mutationFn: () => api.purchaseTicket(id),
    onSuccess: (data: any) => {
      if (data.payment_required && data.init_point) {
        Linking.openURL(data.init_point);
        return;
      }
      Alert.alert('¡Éxito!', 'Entrada adquirida correctamente');
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
    onError: (error: any) => {
      Alert.alert('Error', error?.message || 'No se pudo comprar la entrada');
    },
  });

  const handleSaveToggle = () => {
    if (isSaved) {
      unsaveMutation.mutate();
    } else {
      saveMutation.mutate();
    }
  };

  const handlePurchase = () => {
    const isQR = event?.qr_enabled;
    const isFree = !event?.price || Number(event.price) === 0;

    Alert.alert(
      isQR ? 'Obtener Entrada QR' : (isFree ? 'Obtener Entrada Gratis' : 'Comprar Entrada'),
      isQR || isFree
        ? `¿Querés obtener tu entrada digital para ${event?.title}? La verás en "Mis Entradas".`
        : `¿Querés comprar una entrada para ${event?.title}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: isQR || isFree ? 'Obtener' : 'Comprar',
          onPress: () => purchaseMutation.mutate(),
        },
      ]
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-AR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatPrice = (price: any) => {
    const numPrice = Number(price);
    if (!numPrice || numPrice === 0) return 'Gratis';
    return `$${numPrice.toLocaleString('es-AR')}`;
  };

  if (isLoading || !id) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (isError) {
    const errMsg = (error as any)?.message || '';
    const is404 = (error as any)?.status === 404 || errMsg.includes('not found');
    return (
      <View style={styles.errorContainer}>
        <MaterialIcons name={is404 ? 'search-off' : 'wifi-off'} size={48} color={COLORS.outline} />
        <Text style={[styles.errorText, { marginTop: 16, fontSize: 18 }]}>
          {is404 ? 'Evento no encontrado' : 'Error de conexion'}
        </Text>
        <Text style={[styles.errorText, { fontSize: 13, color: COLORS.outline, marginTop: 8, textAlign: 'center', paddingHorizontal: 32 }]}>
          {is404 ? 'El evento al que queres acceder no existe o fue eliminado.' : 'Revisa tu conexion e intenta de nuevo.'}
        </Text>
        <TouchableOpacity style={{ marginTop: 24, backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 }} onPress={() => router.back()}>
          <Text style={{ fontFamily: 'Sora_600', color: '#fff' }}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.errorContainer}>
        <MaterialIcons name="search-off" size={48} color={COLORS.outline} />
        <Text style={[styles.errorText, { marginTop: 16, fontSize: 18 }]}>Evento no encontrado</Text>
      </View>
    );
  }

  const categoryName = event.interests?.[0]?.name || 'Evento';
  const categoryColor = event.interests?.[0]?.color || COLORS.primary;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.imageContainer}>
        {allImages.length > 1 ? (
          <ScrollView
            ref={galleryRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
              setActiveImageIndex(idx);
            }}
          >
            {allImages.map((imgUri: string, idx: number) => (
              <Image key={`img-${idx}`} source={{ uri: imgUri }} style={[styles.image, { width: SCREEN_WIDTH }]} />
            ))}
          </ScrollView>
        ) : (
          <Image
            source={{ uri: allImages[0] }}
            style={styles.image}
          />
        )}
        
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        {allImages.length > 1 && (
          <View style={styles.galleryDots}>
            {allImages.map((_: string, idx: number) => (
              <View key={`dot-${idx}`} style={[styles.dot, idx === activeImageIndex && styles.dotActive]} />
            ))}
          </View>
        )}
      </View>

      <View style={styles.content}>
        <View style={[styles.categoryBadge, { backgroundColor: categoryColor }]}>
          <Text style={styles.categoryText}>{categoryName}</Text>
        </View>

        <Text style={styles.title}>{event.title}</Text>

        <View style={styles.infoContainer}>
          <View style={styles.infoRow}>
            <MaterialIcons name="calendar-today" size={18} color={COLORS.primary} />
            <Text style={styles.infoText}>{formatDate(event.date)}</Text>
          </View>
          <View style={styles.infoRow}>
            <MaterialIcons name="location-on" size={18} color={COLORS.primary} />
            <Text style={styles.infoText}>{event.ubication}</Text>
          </View>
          {event.capacity && (
            <View style={styles.infoRow}>
              <MaterialIcons name="people" size={18} color={COLORS.primary} />
              <Text style={styles.infoText}>
                {event.attendeesCount || 0} / {event.capacity} asistentes
              </Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Descripción</Text>
          <Text style={styles.description}>{event.description}</Text>
        </View>

        {event.tags && event.tags.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tags</Text>
            <View style={styles.tagsContainer}>
              {event.tags.map((tag: string) => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>#{tag}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {(isOrg || isMod) && (
          <View style={styles.moderatorBadge}>
            <MaterialIcons name="shield" size={16} color={COLORS.primary} />
            <Text style={styles.moderatorBadgeText}>{isOrg ? 'Organizador' : 'Moderador'}</Text>
          </View>
        )}

        {otherEvents.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Otros Eventos</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.otherEventsScroll}>
              {otherEvents.map((oe: any) => (
                <TouchableOpacity
                  key={oe.id_event}
                  style={styles.otherEventCard}
                  onPress={() => router.replace(`/event/${oe.id_event}`)}
                  activeOpacity={0.8}
                >
                  <Image
                    source={{ uri: getImageUrl(oe.thumbnail_url) || PLACEHOLDER_IMAGE }}
                    style={styles.otherEventImage}
                  />
                  <View style={styles.otherEventInfo}>
                    <Text style={styles.otherEventTitle} numberOfLines={1}>{oe.title}</Text>
                    <Text style={styles.otherEventDate}>
                      {oe.date ? new Date(oe.date).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }) : ''}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSaveToggle}
          >
            <MaterialIcons
              name={isSaved ? 'favorite' : 'favorite-border'}
              size={24}
              color={isSaved ? COLORS.error : COLORS.primary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.buyButton, purchaseMutation.isPending && styles.buttonDisabled]}
            onPress={handlePurchase}
            disabled={purchaseMutation.isPending}
          >
            {purchaseMutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buyButtonText}>
                {event?.qr_enabled 
                  ? 'Obtener Entrada QR' 
                  : (!event?.price || Number(event.price) === 0 ? 'Obtener Entrada Gratis' : `Comprar Entrada - ${formatPrice(event.price)}`)}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  errorText: {
    fontFamily: 'Sora',
    fontSize: 16,
    color: COLORS.onSurfaceVariant,
  },
  imageContainer: {
    position: 'relative',
    height: 300,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  content: {
    padding: 20,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginBottom: 12,
  },
  categoryText: {
    fontFamily: 'Sora_700',
    color: '#fff',
    fontSize: 12,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: 'Sora_700',
    fontSize: TYPOGRAPHY['headline-lg'].fontSize,
    color: COLORS.onSurface,
    marginBottom: 20,
    lineHeight: 34,
  },
  infoContainer: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoText: {
    fontFamily: 'Sora',
    fontSize: TYPOGRAPHY['body-md'].fontSize,
    color: COLORS.onSurface,
    flex: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontFamily: 'Sora_700',
    fontSize: 18,
    color: COLORS.onSurface,
    marginBottom: 12,
  },
  description: {
    fontFamily: 'Sora',
    fontSize: 15,
    color: COLORS.onSurfaceVariant,
    lineHeight: 22,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  tagText: {
    fontFamily: 'Sora_600',
    fontSize: 12,
    color: COLORS.primary,
  },
  moderatorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 8,
    marginBottom: 4,
    alignSelf: 'flex-start',
  },
  moderatorBadgeText: {
    fontFamily: 'Sora_700',
    fontSize: 13,
    color: COLORS.primary,
    textTransform: 'uppercase',
  },
  otherEventsScroll: {
    gap: 12,
  },
  otherEventCard: {
    width: 160,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  otherEventImage: {
    width: '100%',
    height: 100,
  },
  otherEventInfo: {
    padding: 10,
    gap: 4,
  },
  otherEventTitle: {
    fontFamily: 'Sora_700',
    fontSize: 13,
    color: COLORS.onSurface,
  },
  otherEventDate: {
    fontFamily: 'Sora',
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  saveButton: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  buyButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buyButtonText: {
    fontFamily: 'Sora_700',
    color: '#fff',
    fontSize: 16,
  },
  galleryDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  dotActive: {
    backgroundColor: '#fff',
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
