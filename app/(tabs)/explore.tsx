import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';
import Header from '../../components/Header';
import { COLORS, TYPOGRAPHY, RADIUS } from '../../utils/constants';
import FilterSheet, { FilterState } from '../../components/FilterSheet';
import {
  formatEventDateShort,
  formatEventPrice,
  getEventId,
  getEventImage,
  getEventLocation,
} from '../../utils/events';
import { AdBanner } from '../../components/AdBanner';
import { BannerAdSize } from 'react-native-google-mobile-ads';

const FALLBACK_CATEGORIES = ['Para ti', 'Anime', 'Cosplay', 'Gaming', 'K-Pop', 'Tech', 'Cultura Pop', 'Arte'];

function EventCard({ event }: { event: any }) {
  const eventId = getEventId(event);
  const image = getEventImage(event);

  return (
    <TouchableOpacity
      style={styles.eventCard}
      onPress={() => eventId && router.push(`/event/${eventId}`)}
      activeOpacity={0.9}
    >
      <View style={styles.eventCardImageWrap}>
        <Image source={{ uri: image }} style={styles.eventCardImage} />
        <View style={styles.priceBadge}>
          <Text style={styles.priceText}>{formatEventPrice(event.price)}</Text>
        </View>
      </View>
      <View style={styles.eventCardBody}>
        <View style={styles.eventCardHeader}>
          <Text style={styles.eventCardTitle}>{event.title || 'Evento'}</Text>
          <MaterialIcons name="chevron-right" size={22} color={COLORS.outline} />
        </View>
        <View style={styles.eventCardDetail}>
          <MaterialIcons name="calendar-today" size={16} color={COLORS.primary} />
          <Text style={styles.eventCardDetailText}>{formatEventDateShort(event.date)}</Text>
        </View>
        <View style={styles.eventCardLocation}>
          <MaterialIcons name="location-on" size={14} color={COLORS.onSurfaceVariant} />
          <Text style={styles.eventCardLocationText}>{getEventLocation(event)}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function ExploreScreen() {
  const [activeCategory, setActiveCategory] = useState('Para ti');
  const [filterVisible, setFilterVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedSearch(searchQuery), 400);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [searchQuery]);

  const [appliedFilters, setAppliedFilters] = useState<FilterState>({
    categories: [],
    price: 'Todos',
    date: '',
    priceMin: 0,
    priceMax: 60000,
    tags: [],
  });

  const { data: apiCategories } = useQuery({
    queryKey: ['explore-categories'],
    queryFn: () => api.getCategories(),
  });

  const { data: eventsRes, isLoading } = useQuery({
    queryKey: ['explore-events', activeCategory, debouncedSearch, appliedFilters, user?.uid],
    queryFn: () => {
      const params = new URLSearchParams({ page: '1', limit: '50' });
      const category = appliedFilters.categories[0] || (activeCategory !== 'Para ti' ? activeCategory : '');
      if (category) params.set('category', category);
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
      if (appliedFilters.price === 'Gratis') params.set('price', 'free');
      if (appliedFilters.price === 'Pago') {
        params.set('price', 'paid');
        params.set('priceMin', String(appliedFilters.priceMin));
        params.set('priceMax', String(appliedFilters.priceMax));
      }
      if (appliedFilters.date) {
        params.set('dateFrom', `${appliedFilters.date}T00:00:00.000Z`);
        params.set('dateTo', `${appliedFilters.date}T23:59:59.999Z`);
      }
      if (appliedFilters.tags.length > 0) {
        params.set('tags', appliedFilters.tags.join(','));
      }
      return api.getEventsWithFilters(params.toString());
    },
  });

  const eventsList = (eventsRes as any)?.events || (eventsRes as any)?.data || (Array.isArray(eventsRes) ? eventsRes : []);
  const totalMatches = (eventsRes as any)?.total || eventsList.length;
  const totalActive = (eventsRes as any)?.totalActive || totalMatches;
  const categoriesList = Array.isArray(apiCategories)
    ? apiCategories.map((c: any) => typeof c === 'string' ? c : c.name || c.label || '').filter(Boolean)
    : [];
  const uniqueCategories = [...new Set(['Para ti', ...categoriesList, ...FALLBACK_CATEGORIES.filter(c => c !== 'Para ti')])];

  const allTags = [...new Set(eventsList.flatMap((e: any) => e.tags || []))].slice(0, 30);

  return (
    <View style={styles.container}>
      <Header />
      <FilterSheet
        visible={filterVisible}
        onClose={() => setFilterVisible(false)}
        onApply={setAppliedFilters}
        categories={categoriesList}
        allTags={allTags}
      />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.searchSection}>
          <View style={styles.searchInputWrap}>
            <MaterialIcons name="search" size={20} color={COLORS.outline} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar eventos, artistas o lugares..."
              placeholderTextColor={COLORS.outlineVariant}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              returnKeyType="search"
            />
          </View>
        </View>

        <View style={styles.categoriesSection}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesScroll}>
            {uniqueCategories.map((cat: string) => (
              <TouchableOpacity
                key={cat}
                style={[styles.categoryChip, activeCategory === cat && styles.categoryChipActive]}
                onPress={() => setActiveCategory(cat)}
                activeOpacity={0.7}
              >
                <Text style={[styles.categoryText, activeCategory === cat && styles.categoryTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          </View>

          <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
            <AdBanner size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />
          </View>

          <View style={styles.resultsHeader}>
             <Text style={styles.resultsCount}>{eventsList.length} Eventos encontrados</Text>
             <Text style={styles.totalStats}>{totalActive} Activos en QueSale</Text>
          </View>

          <View style={styles.resultsSection}>
          {isLoading ? (
            <View style={styles.centerState}>
              <ActivityIndicator color={COLORS.primary} />
              <Text style={styles.centerText}>Cargando eventos...</Text>
            </View>
          ) : eventsList.length > 0 ? (
            eventsList.map((event: any) => <EventCard key={getEventId(event)} event={event} />)
          ) : (
            <View style={styles.centerState}>
              <Text style={styles.centerText}>No se encontraron eventos</Text>
            </View>
          )}
        </View>
      </ScrollView>
      <TouchableOpacity style={styles.filterFab} activeOpacity={0.8} onPress={() => setFilterVisible(true)}>
        <MaterialIcons name="tune" size={24} color={COLORS.onPrimary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { paddingBottom: 80 },
  searchSection: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  searchInputWrap: { position: 'relative' },
  searchIcon: { position: 'absolute', left: 16, top: 18, zIndex: 1 },
  searchInput: {
    height: 56,
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: RADIUS.lg,
    paddingLeft: 48,
    paddingRight: 16,
    fontFamily: 'Sora',
    fontSize: TYPOGRAPHY['body-md'].fontSize,
    color: COLORS.onSurfaceVariant,
  },
  categoriesSection: { paddingVertical: 8 },
  categoriesScroll: { paddingHorizontal: 16, gap: 12 },
  categoryChip: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceVariant,
  },
  categoryChipActive: { backgroundColor: COLORS.primary },
  categoryText: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['label-md'].fontSize,
    color: COLORS.onSurfaceVariant,
  },
  categoryTextActive: { color: COLORS.onPrimary },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  resultsCount: {
    fontFamily: 'Sora_700',
    fontSize: 10,
    color: COLORS.onSurface,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  totalStats: {
    fontFamily: 'Sora_600',
    fontSize: 9,
    color: COLORS.onSurfaceVariant,
    opacity: 0.5,
    textTransform: 'uppercase',
  },
  eventsSection: { paddingHorizontal: 16, gap: 20, paddingTop: 16 },
  eventCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADIUS['2xl'],
    borderWidth: 1,
    borderColor: 'rgba(204, 195, 216, 0.3)',
    overflow: 'hidden',
  },
  eventCardImageWrap: { height: 192, position: 'relative', overflow: 'hidden' },
  eventCardImage: { width: '100%', height: '100%' },
  priceBadge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(250, 248, 255, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  priceText: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['label-md'].fontSize,
    color: COLORS.primary,
  },
  eventCardBody: { padding: 16 },
  eventCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  eventCardTitle: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['headline-md'].fontSize,
    color: COLORS.onSurface,
    flex: 1,
  },
  eventCardDetail: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eventCardDetailText: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['label-md'].fontSize,
    color: COLORS.onSurfaceVariant,
  },
  eventCardLocation: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8, opacity: 0.75 },
  eventCardLocationText: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['label-md'].fontSize,
    color: COLORS.onSurfaceVariant,
  },
  centerState: { padding: 24, alignItems: 'center' },
  centerText: { fontFamily: 'Sora', fontSize: 14, color: COLORS.onSurfaceVariant, marginTop: 12 },
  filterFab: {
    position: 'absolute',
    bottom: 80,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
  },
});
