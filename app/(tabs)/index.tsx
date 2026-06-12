import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
  Animated,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';
import Header from '../../components/Header';
import AnimatedPress from '../../components/AnimatedPress';
import { COLORS, TYPOGRAPHY } from '../../utils/constants';
import { formatEventDateShort, getEventId, getEventImage, getEventLocation } from '../../utils/events';
import { AdBanner } from '../../components/AdBanner';
import { BannerAdSize } from 'react-native-google-mobile-ads';

const { width } = Dimensions.get('window');

const CATEGORY_META: Record<string, { icon: string; bg: string }> = {
  Anime: { icon: 'rocket-launch', bg: COLORS.secondaryContainer },
  Gaming: { icon: 'sports-esports', bg: COLORS.primaryFixed },
  Cómics: { icon: 'chat', bg: COLORS.tertiaryFixed },
  Tech: { icon: 'memory', bg: COLORS.surfaceContainerHighest },
  Cosplay: { icon: 'auto-fix-high', bg: COLORS.secondaryFixedDim },
  Música: { icon: 'music-note', bg: COLORS.secondaryContainer },
  Gastronomía: { icon: 'restaurant', bg: COLORS.tertiaryFixed },
  Arte: { icon: 'palette', bg: COLORS.surfaceContainerHighest },
};

function EventCard({ event, index }: { event: any; index: number }) {
  const image = getEventImage(event);
  const eventId = getEventId(event);
  const likes = event.likes || event.likeCount || '0';
  const comments = event.comments || event.commentCount || '0';

  return (
    <AnimatedPress
      key={eventId || index}
      onPress={() => eventId && router.push(`/event/${eventId}`)}
      scaleTo={0.97}
      style={styles.feedCard}
    >
      <View style={styles.feedCardImageWrap}>
        {image && <Image source={{ uri: image }} style={styles.feedCardImage} />}
        <View style={[styles.feedCardBadge, { backgroundColor: 'rgba(250, 248, 255, 0.8)' }]}>
          <Text style={[styles.feedCardBadgeText, { color: COLORS.primary }]}>
            {formatEventDateShort(event.date).toUpperCase()}
          </Text>
        </View>
      </View>
      <View style={styles.feedCardBody}>
        <Text style={styles.feedCardTitle}>{event.title || 'Evento'}</Text>
        <Text style={styles.feedCardDesc} numberOfLines={2}>
          {event.description || getEventLocation(event)}
        </Text>
        <View style={styles.feedCardMeta}>
          <View style={styles.feedCardMetaItem}>
            <MaterialIcons name="favorite" size={14} color={COLORS.onSurfaceVariant} />
            <Text style={styles.feedCardMetaText}>{likes}</Text>
          </View>
          <View style={styles.feedCardMetaItem}>
            <MaterialIcons name="comment" size={14} color={COLORS.onSurfaceVariant} />
            <Text style={styles.feedCardMetaText}>{comments}</Text>
          </View>
        </View>
      </View>
    </AnimatedPress>
  );
}

export default function HomeScreen() {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const { user } = useAuth();

  const { data: categories } = useQuery({
    queryKey: ['home-categories'],
    queryFn: () => api.getCategories(),
  });

  const { data: events, isLoading: eventsLoading } = useQuery({
    queryKey: ['home-events'],
    queryFn: () => api.getEvents(1, 10),
  });

  const { data: recommended } = useQuery({
    queryKey: ['home-recommended', user?.uid],
    queryFn: () => api.getAIRecommendations(6),
    enabled: !!user,
  });

  const { data: trending } = useQuery({
    queryKey: ['home-trending'],
    queryFn: () => api.getTrendingEvents(6),
  });

  const categoriesList = Array.isArray(categories) ? categories.slice(0, 8) : [];
  const eventsList = Array.isArray(events) ? events : [];
  const recommendedList = Array.isArray(recommended) ? recommended : [];
  const trendingList = Array.isArray(trending) ? trending : [];

  const featuredEvent = eventsList.find((e: any) => e.featured) || eventsList[0];

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, []);

  return (
    <View style={styles.container}>
      <Header />
      <Animated.ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll} style={{ opacity: fadeAnim }}>
        {/* Hero */}
        <View style={styles.hero}>
          {featuredEvent ? (
            <Image
              source={{ uri: getEventImage(featuredEvent) }}
              style={styles.heroImage}
            />
          ) : (
            <View style={[styles.heroImage, { backgroundColor: COLORS.primaryContainer }]} />
          )}
          <View style={styles.heroOverlay} />
          <View style={styles.heroContent}>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>PRÓXIMOS EVENTOS</Text>
            </View>
            <Text style={styles.heroTitle}>VIVE TU PASIÓN GEEK</Text>
            <View style={styles.heroButtons}>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => router.push('/(tabs)/explore')}
                activeOpacity={0.8}
              >
                <MaterialIcons name="explore" size={18} color={COLORS.onPrimaryContainer} />
                <Text style={styles.primaryButtonText}>DESCUBRIR AHORA</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => router.push('/(tabs)/map')}
                activeOpacity={0.8}
              >
                <MaterialIcons name="map" size={18} color={COLORS.primary} />
                <Text style={styles.secondaryButtonText}>VER MAPA</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
        {/* Category Circles */}
        <View style={styles.categoriesSection}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesScroll}>
            {categoriesList.length > 0 ? categoriesList.map((cat: any) => {
              const name = typeof cat === 'string' ? cat : cat.name || cat.label || '';
              const meta = CATEGORY_META[name] || { icon: 'category', bg: COLORS.surfaceContainerHighest };
              return (
                <TouchableOpacity
                  key={name}
                  style={styles.categoryItem}
                  activeOpacity={0.7}
                  onPress={() => router.push('/(tabs)/explore')}
                >
                  <View style={[styles.categoryCircle, { backgroundColor: meta.bg }]}>
                    <MaterialIcons name={meta.icon as any} size={24} color={COLORS.onSurface} />
                  </View>
                  <Text style={styles.categoryLabel}>{name}</Text>
                </TouchableOpacity>
              );
            }) : (
              <View style={{ padding: 16, alignItems: 'center' }}>
                <ActivityIndicator color={COLORS.primary} />
                <Text style={{ fontFamily: 'Sora', fontSize: 12, color: COLORS.onSurfaceVariant, marginTop: 8 }}>Cargando categorías...</Text>
              </View>
            )}
          </ScrollView>
        </View>
        {/* AI Recommendations */}
        {recommendedList.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <MaterialIcons name="auto-awesome" size={20} color={COLORS.primary} />
                <Text style={styles.sectionTitle}>Para Ti</Text>
              </View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalScroll}>
              {recommendedList.map((event: any, i: number) => (
                <TouchableOpacity 
                  key={event.id_event || i} 
                  style={styles.compactCard}
                  onPress={() => router.push(`/event/${event.id_event}`)}
                  activeOpacity={0.8}
                >
                  <Image source={{ uri: getEventImage(event) }} style={styles.compactCardImage} />
                  <View style={styles.compactCardOverlay} />
                  <Text style={styles.compactCardTitle} numberOfLines={1}>{event.title}</Text>
                  {event.score && (
                    <View style={styles.matchBadge}>
                      <Text style={styles.matchText}>{Math.round(event.score)}% Match</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Ad Banner */}
        <View style={styles.adSection}>
           <AdBanner size={BannerAdSize.BANNER} />
        </View>

        {/* Trending */}
        {trendingList.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <MaterialIcons name="trending-up" size={20} color={COLORS.secondary} />
                <Text style={styles.sectionTitle}>Tendencias</Text>
              </View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalScroll}>
              {trendingList.map((event: any, i: number) => (
                <TouchableOpacity 
                  key={event.id_event || i} 
                  style={styles.compactCard}
                  onPress={() => router.push(`/event/${event.id_event}`)}
                  activeOpacity={0.8}
                >
                  <Image source={{ uri: getEventImage(event) }} style={styles.compactCardImage} />
                  <View style={styles.compactCardOverlay} />
                  <Text style={styles.compactCardTitle} numberOfLines={1}>{event.title}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Feed Personalizado */}
        <View style={styles.feedSection}>
          <View style={styles.feedHeader}>
            <Text style={styles.sectionTitle}>Feed Personalizado</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/feed')}>
              <Text style={styles.seeAll}>Ver todo</Text>
            </TouchableOpacity>
          </View>
          {eventsLoading ? (
            <View style={{ padding: 24, alignItems: 'center' }}>
              <ActivityIndicator color={COLORS.primary} />
              <Text style={{ fontFamily: 'Sora', fontSize: 14, color: COLORS.onSurfaceVariant, marginTop: 12 }}>Cargando eventos...</Text>
            </View>
          ) : eventsList.length > 0 ? (
            eventsList.slice(0, 4).map((event: any, i: number) => (
              <EventCard key={getEventId(event) || i} event={event} index={i} />
            ))
          ) : (
            <View style={{ padding: 24, alignItems: 'center' }}>
              <Text style={{ fontFamily: 'Sora', fontSize: 14, color: COLORS.onSurfaceVariant }}>No hay eventos disponibles</Text>
            </View>
          )}
        </View>
        {/* Mapa de Eventos */}
        <View style={styles.mapSection}>
          <View style={styles.mapSectionHeader}>
            <MaterialIcons name="map" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Mapa de Eventos</Text>
          </View>
          <Text style={styles.mapSectionDesc}>Encuentra puntos de interés y eventos activos cerca de tu ubicación actual.</Text>
          <TouchableOpacity
            style={styles.mapPreview}
            onPress={() => router.push('/(tabs)/map')}
            activeOpacity={0.9}
          >
            <Image
              source={{ uri: `https://api.mapbox.com/styles/v1/mapbox/streets-v11/static/-58.3816,-34.6037,12,0/800x600?access_token=${process.env.EXPO_PUBLIC_MAPBOX_TOKEN}` }}
              style={styles.mapPreviewImage}
              defaultSource={{ uri: 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=800&q=80' }}
            />
            <View style={styles.mapCenter}>
              <View style={styles.mapCenterOuter}>
                <View style={styles.mapCenterInner}>
                  <MaterialIcons name="my-location" size={20} color={COLORS.onPrimary} />
                </View>
              </View>
            </View>
            <View style={styles.mapOpenButton}>
              <Text style={styles.mapOpenText}>ABRIR MAPA FULL</Text>
              <MaterialIcons name="arrow-forward" size={14} color={COLORS.primary} />
            </View>
          </TouchableOpacity>
        </View>
        {/* Comunidad Segura */}
        <View style={styles.communitySection}>
          <View style={styles.communityCard}>
            <View style={styles.communityAccent} />
            <View style={styles.communityHeader}>
              <MaterialIcons name="verified-user" size={28} color={COLORS.onPrimaryContainer} />
              <Text style={styles.communityTitle}>Comunidad Segura</Text>
            </View>
            <Text style={styles.communityDesc}>
              Validamos cada perfil y evento para garantizar que tu experiencia sea auténtica y protegida.
            </Text>
            <View style={styles.communityGrid}>
              <View style={styles.communityGridItem}>
                <MaterialIcons name="shield" size={20} color={COLORS.onPrimaryContainer} />
                <Text style={styles.communityGridLabel}>Perfiles VIP</Text>
              </View>
              <View style={styles.communityGridItem}>
                <MaterialIcons name="support-agent" size={20} color={COLORS.onPrimaryContainer} />
                <Text style={styles.communityGridLabel}>Soporte 24/7</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.communityButton} activeOpacity={0.8}>
              <Text style={styles.communityButtonText}>UNIRSE AHORA</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    paddingBottom: 24,
  },
  hero: {
    height: 400,
    position: 'relative',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  heroImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  heroContent: {
    padding: 16,
    paddingBottom: 48,
    gap: 16,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroBadgeText: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['label-md'].fontSize,
    color: COLORS.onPrimary,
  },
  heroTitle: {
    fontFamily: 'Sora_700',
    fontSize: 42,
    lineHeight: 48,
    color: '#fff',
    textTransform: 'uppercase',
  },
  heroButtons: {
    gap: 8,
  },
  primaryButton: {
    backgroundColor: COLORS.primaryContainer,
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['label-md'].fontSize,
    color: COLORS.onPrimaryContainer,
  },
  secondaryButton: {
    backgroundColor: 'rgba(250, 248, 255, 0.8)',
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(115, 46, 228, 0.2)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryButtonText: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['label-md'].fontSize,
    color: COLORS.primary,
  },
  categoriesSection: {
    paddingVertical: 24,
  },
  categoriesScroll: {
    paddingHorizontal: 16,
    gap: 16,
  },
  categoryItem: {
    alignItems: 'center',
    gap: 8,
  },
  categoryCircle: {
    width: 64,
    height: 64,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryLabel: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['label-md'].fontSize,
    color: COLORS.onSurface,
  },
  feedSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 16,
  },
  feedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  sectionTitle: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['headline-md'].fontSize,
    color: COLORS.onSurface,
  },
  seeAll: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['label-md'].fontSize,
    color: COLORS.primary,
  },
  feedCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    overflow: 'hidden',
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(115, 46, 228, 0.1)',
      },
      default: {
        shadowColor: 'rgba(115, 46, 228, 0.1)',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 1,
        shadowRadius: 24,
        elevation: 4,
      },
    }),
  },
  feedCardImageWrap: {
    height: 192,
    position: 'relative',
  },
  feedCardImage: {
    width: '100%',
    height: '100%',
  },
  feedCardBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  feedCardBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  feedCardBody: {
    padding: 16,
    gap: 8,
  },
  feedCardTitle: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['headline-md'].fontSize,
    color: COLORS.onSurface,
  },
  feedCardDesc: {
    fontFamily: 'Sora',
    fontSize: TYPOGRAPHY['body-md'].fontSize,
    fontWeight: '400',
    color: COLORS.onSurfaceVariant,
    lineHeight: 20,
  },
  feedCardMeta: {
    flexDirection: 'row',
    gap: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(204, 195, 216, 0.3)',
  },
  feedCardMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  feedCardMetaText: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  mapSection: {
    paddingHorizontal: 16,
    paddingVertical: 24,
    gap: 12,
  },
  mapSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mapSectionDesc: {
    fontFamily: 'Sora',
    fontSize: TYPOGRAPHY['body-md'].fontSize,
    color: COLORS.onSurfaceVariant,
  },
  mapPreview: {
    height: 256,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(115, 46, 228, 0.15)',
    shadowColor: 'rgba(115, 46, 228, 0.12)',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 1,
    shadowRadius: 30,
    elevation: 6,
  },
  mapPreviewImage: {
    width: '100%',
    height: '100%',
  },
  mapCenter: {
    position: 'absolute',
    inset: 0,
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none',
  },
  mapCenterOuter: {
    padding: 24,
    borderRadius: 999,
    backgroundColor: 'rgba(115, 46, 228, 0.15)',
  },
  mapCenterInner: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: COLORS.primaryContainer,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  mapOpenButton: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mapOpenText: {
    fontFamily: 'Sora_600',
    fontSize: 12,
    color: COLORS.primary,
  },
  communitySection: {
    padding: 16,
    paddingTop: 32,
    paddingBottom: 48,
  },
  communityCard: {
    backgroundColor: COLORS.primaryContainer,
    padding: 24,
    borderRadius: 24,
    gap: 16,
    position: 'relative',
    overflow: 'hidden',
  },
  communityAccent: {
    position: 'absolute',
    top: -64,
    right: -64,
    width: 128,
    height: 128,
    borderRadius: 999,
    backgroundColor: 'rgba(57, 184, 253, 0.3)',
  },
  communityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  communityTitle: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['headline-md'].fontSize,
    color: COLORS.onPrimaryContainer,
  },
  communityDesc: {
    fontFamily: 'Sora',
    fontSize: TYPOGRAPHY['body-md'].fontSize,
    color: COLORS.onPrimaryContainer,
    opacity: 0.9,
  },
  communityGrid: {
    flexDirection: 'row',
    gap: 16,
  },
  communityGridItem: {
    flex: 1,
    backgroundColor: 'rgba(237, 224, 255, 0.1)',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(237, 224, 255, 0.05)',
  },
  communityGridLabel: {
    fontFamily: 'Sora_600',
    fontSize: 12,
    color: COLORS.onPrimaryContainer,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  communityButton: {
    backgroundColor: COLORS.surface,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  communityButtonText: {
    fontFamily: 'Sora_700',
    fontSize: TYPOGRAPHY['label-md'].fontSize,
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  section: {
    paddingVertical: 16,
    gap: 16,
  },
  sectionHeader: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  horizontalScroll: {
    paddingHorizontal: 16,
    gap: 16,
  },
  compactCard: {
    width: 140,
    height: 180,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#000',
  },
  compactCardImage: {
    width: '100%',
    height: '100%',
    opacity: 0.6,
  },
  compactCardOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  compactCardTitle: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    color: '#fff',
    fontFamily: 'Sora_700',
    fontSize: 10,
    textTransform: 'uppercase',
  },
  matchBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  matchText: {
    color: '#fff',
    fontSize: 8,
    fontFamily: 'Sora_800',
  },
  adSection: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: 'center',
  },
});
