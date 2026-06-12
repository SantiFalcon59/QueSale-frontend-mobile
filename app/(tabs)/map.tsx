import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Platform,
  ActivityIndicator,
  Alert,
 } from 'react-native';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';
import Header from '../../components/Header';
import { COLORS, TYPOGRAPHY, RADIUS } from '../../utils/constants';
import { formatEventDateShort, getEventCategory, getEventId, getEventImage } from '../../utils/events';
import { AdBanner } from '../../components/AdBanner';
import { BannerAdSize } from 'react-native-google-mobile-ads';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface EventMarker {
  id: string;
  title: string;
  image: string;
  latitude: number;
  longitude: number;
  date: string;
  category: string;
}

// Lazy-load react-native-maps only on native platforms
let MapViewComponent: any = null;
let MarkerComponent: any = null;
let PROVIDER_GOOGLE: any = null;
if (Platform.OS !== 'web') {
  try {
    const Maps = require('react-native-maps');
    MapViewComponent = Maps.default;
    MarkerComponent = Maps.Marker;
    PROVIDER_GOOGLE = Maps.PROVIDER_GOOGLE;
    console.log('[MAP] react-native-maps loaded, MapViewComponent:', !!MapViewComponent, 'PROVIDER_GOOGLE:', !!PROVIDER_GOOGLE);
  } catch (err) {
    console.error('[MAP] Failed to load react-native-maps:', err);
  }
}
console.log('[MAP] Platform:', Platform.OS, '| MapViewComponent:', !!MapViewComponent);

export default function MapScreen() {
  const [selectedMarker, setSelectedMarker] = useState<EventMarker | null>(null);
  const [activeCategory, setActiveCategory] = useState('Para ti');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [tracksViewChanges, setTracksViewChanges] = useState(true);
  const mapRef = useRef<any>(null);

  const { data: eventsRes, isLoading, error: eventsError } = useQuery({
    queryKey: ['map-events', activeCategory],
    queryFn: () => {
      const params = `page=1&limit=100&category=${activeCategory !== 'Para ti' ? encodeURIComponent(activeCategory) : ''}`;
      return api.getEventsWithFilters(params);
    },
  });

  const { data: apiCategories } = useQuery({
    queryKey: ['map-categories'],
    queryFn: () => api.getCategories(),
  });

  const eventsList = (eventsRes as any)?.events || (eventsRes as any)?.data || (Array.isArray(eventsRes) ? eventsRes : []);
  const totalActive = (eventsRes as any)?.totalActive || 0;

  const markers: any[] = eventsList
    .filter((e: any) => e.latitude && e.longitude)
    .slice(0, 100)
    .map((e: any, index: number) => ({
      id: getEventId(e) || `fallback-id-${index}`,
      title: e.title || 'Evento',
      image: getEventImage(e),
      latitude: Number(e.latitude),
      longitude: Number(e.longitude),
      category: getEventCategory(e),
      date: formatEventDateShort(e.date),
      score: e.score,
    }));

  useEffect(() => {
    // Optimization for markers: stop tracking changes after initial load
    const timer = setTimeout(() => {
      setTracksViewChanges(false);
    }, 3000);
    return () => clearTimeout(timer);
  }, [markers.length]);

  const requestLocation = async () => {
    try {
      const Location = require('expo-location');
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        const newLoc = { lat: loc.coords.latitude, lng: loc.coords.longitude };
        setUserLocation(newLoc);
        if (mapRef.current) {
          mapRef.current.animateToRegion({
            latitude: newLoc.lat,
            longitude: newLoc.lng,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          });
        }
      } else {
        Alert.alert('Permiso denegado', 'QueSale necesita tu ubicación para mostrarte eventos cercanos.');
      }
    } catch (err) {
      console.warn('Location request error:', err);
    }
  };

  useEffect(() => {
    if (Platform.OS === 'web') {
      navigator.geolocation?.getCurrentPosition?.(
        (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {},
        { enableHighAccuracy: false, timeout: 10000 }
      );
    } else {
      requestLocation();
    }
  }, []);

  const handleCenterUser = () => {
    if (userLocation && mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: userLocation.lat,
        longitude: userLocation.lng,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      });
    } else {
      requestLocation();
    }
  };

  const categoriesList = Array.isArray(apiCategories)
    ? ['Para ti', ...apiCategories.map((c: any) => c.name || c.label || '').filter(Boolean)]
    : ['Para ti'];

  const defaultLat = userLocation?.lat || -34.6037;
  const defaultLng = userLocation?.lng || -58.3816;

  const handleMarkerPress = (marker: EventMarker) => {
    setSelectedMarker(marker);
  };

  const handleViewEvent = () => {
    if (!selectedMarker) return;
    router.push(`/event/${selectedMarker.id}`);
  };

  const isNative = Platform.OS !== 'web' && MapViewComponent;

  console.log('[MAP] Render branch — isLoading:', isLoading, '| isNative:', isNative, '| markers:', markers.length);

  return (
    <View style={styles.container}>
      <Header />
      <View style={styles.mapContainer}>
        {isLoading ? (
          <View style={[styles.mapFull, { justifyContent: 'center', alignItems: 'center' }]}>
            <ActivityIndicator color={COLORS.primary} size="large" />
          </View>
        ) : eventsError ? (
          <View style={[styles.mapFull, { justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
            <MaterialIcons name="map" size={48} color={COLORS.outline} />
            <Text style={{ fontFamily: 'Sora', fontSize: 16, color: COLORS.onSurfaceVariant, marginTop: 16, textAlign: 'center' }}>
              No se pudieron cargar los eventos
            </Text>
            <Text style={{ fontFamily: 'Sora', fontSize: 13, color: COLORS.outline, marginTop: 8, textAlign: 'center' }}>
              Revisá tu conexión e intentá de nuevo
            </Text>
          </View>
        ) : isNative ? (
          <MapViewComponent
            ref={mapRef}
            style={{ flex: 1 }}
            provider={PROVIDER_GOOGLE}
            customMapStyle={mapStyle}
            mapType="standard"
            showsUserLocation={true}
            initialRegion={{
              latitude: userLocation?.lat || -34.6037,
              longitude: userLocation?.lng || -58.3816,
              latitudeDelta: 0.05,
              longitudeDelta: 0.05,
            }}
            onMapReady={() => console.log('[MAP] READY')}
          >
            {markers.map((marker, idx) => (
              <MarkerComponent
                key={marker.id ?? `marker-${idx}`}
                coordinate={{ latitude: marker.latitude, longitude: marker.longitude }}
                onPress={() => handleMarkerPress(marker)}
                tracksViewChanges={tracksViewChanges}
              >
                <View style={[styles.markerCustom, marker.score ? { borderColor: COLORS.primary } : {}]}>
                  {marker.image ? (
                    <Image source={{ uri: marker.image }} style={styles.markerImage} />
                  ) : (
                    <View style={[styles.markerImage, { backgroundColor: COLORS.primaryContainer, justifyContent: 'center', alignItems: 'center' }]}>
                      <MaterialIcons name="event" size={20} color={COLORS.onPrimaryContainer} />
                    </View>
                  )}
                  {marker.score && (
                    <View style={styles.markerMatchBadge}>
                       <Text style={styles.markerMatchText}>{Math.round(marker.score)}%</Text>
                    </View>
                  )}
                </View>
              </MarkerComponent>
            ))}
          </MapViewComponent>
        ) : (
          <View style={styles.mapFull}>
            <Image
              source={{ uri: 'https://images.unsplash.com/photo-1569336415962-a4bd9f18cdb3?w=800&q=80' }}
              style={styles.mapFull}
              resizeMode="cover"
            />
            <View style={styles.mapMarkersLayer}>
              {markers.slice(0, 10).map((marker) => {
                const idx = markers.indexOf(marker);
                return (
                  <TouchableOpacity
                    key={marker.id}
                    style={[
                      styles.staticMarker,
                      {
                        top: `${15 + (idx % 5) * 15}%`,
                        left: `${10 + (idx % 4) * 22}%`,
                      },
                    ]}
                    onPress={() => handleMarkerPress(marker)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.markerCustom}>
                      {marker.image ? <Image source={{ uri: marker.image }} style={styles.markerImage} /> : (
                        <View style={[styles.markerImage, { backgroundColor: COLORS.primaryContainer, justifyContent: 'center', alignItems: 'center' }]}>
                          <MaterialIcons name="event" size={20} color={COLORS.onPrimaryContainer} />
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
        {/* Top gradient */}
        <View style={styles.mapTopGradient} />
        {/* Category Filters */}
        <View style={styles.categoryRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
            {[...new Set(categoriesList)].map((cat) => (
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
        {/* Zoom Controls */}
        <View style={styles.zoomControls}>
          <TouchableOpacity style={styles.zoomButton} activeOpacity={0.7}>
            <MaterialIcons name="add" size={20} color={COLORS.onSurface} />
          </TouchableOpacity>
          <View style={styles.zoomDivider} />
          <TouchableOpacity style={styles.zoomButton} activeOpacity={0.7}>
            <MaterialIcons name="remove" size={20} color={COLORS.onSurface} />
          </TouchableOpacity>
        </View>

        {/* Floating Stats */}
        <View style={styles.statsFloating}>
           <View style={styles.statsBadge}>
              <View style={styles.statsDot} />
              <Text style={styles.statsText}>{markers.length} Eventos mostrados</Text>
              <View style={styles.statsDivider} />
              <Text style={styles.statsTextSecondary}>{totalActive} Activos</Text>
           </View>
        </View>

        {/* My Location FAB */}
        <TouchableOpacity style={styles.locationFab} onPress={handleCenterUser} activeOpacity={0.7}>
          <MaterialIcons name="my-location" size={22} color={COLORS.primary} />
        </TouchableOpacity>
      </View>
      {/* Bottom Sheet */}
      {selectedMarker && (
        <View style={styles.bottomSheet}>
          <View style={styles.sheetHandle} />

          <View style={styles.sheetAd}>
             <AdBanner size={BannerAdSize.BANNER} />
          </View>

          <View style={styles.sheetContent}>
            <View style={styles.sheetImageWrap}>
              {selectedMarker.image ? (
                <Image source={{ uri: selectedMarker.image }} style={styles.sheetImage} />
              ) : (
                <View style={[styles.sheetImage, { backgroundColor: COLORS.primaryContainer, justifyContent: 'center', alignItems: 'center' }]}>
                  <MaterialIcons name="event" size={32} color={COLORS.onPrimaryContainer} />
                </View>
              )}
            </View>
            <View style={styles.sheetInfo}>
              <Text style={styles.sheetTitle}>{selectedMarker.title}</Text>
              <View style={styles.sheetMeta}>
                <View style={styles.sheetMetaItem}>
                  <MaterialIcons name="schedule" size={14} color={COLORS.outline} />
                  <Text style={styles.sheetMetaText}>{selectedMarker.date}</Text>
                </View>
                <View style={styles.sheetMetaItem}>
                  <MaterialIcons name="near-me" size={14} color={COLORS.outline} />
                  <Text style={styles.sheetMetaText}>{selectedMarker.category}</Text>
                </View>
              </View>
            </View>
          </View>
          <View style={styles.sheetActions}>
            <TouchableOpacity style={styles.viewEventButton} onPress={handleViewEvent} activeOpacity={0.8}>
              <Text style={styles.viewEventText}>Ver Evento</Text>
              <MaterialIcons name="arrow-forward" size={16} color={COLORS.onPrimary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveButton} activeOpacity={0.7}>
              <MaterialIcons name="bookmark" size={20} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.sheetClose}
            onPress={() => setSelectedMarker(null)}
            activeOpacity={0.7}
          >
            <MaterialIcons name="close" size={20} color={COLORS.onSurfaceVariant} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const mapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#f5f0ff' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#4a4455' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#f5f0ff' }] },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#ede0ff' }],
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#d2bbff' }],
  },
  {
    featureType: 'poi',
    elementType: 'geometry',
    stylers: [{ color: '#eaddff' }],
  },
];

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  mapFull: {
    width: '100%',
    height: '100%',
  },
  mapTopGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: 'rgba(253, 248, 255, 0.85)',
  },
  categoryRow: {
    position: 'absolute',
    top: 12,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  categoryScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  categoryChip: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  categoryChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryText: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['label-md'].fontSize,
    color: COLORS.onSurfaceVariant,
  },
  categoryTextActive: {
    color: COLORS.onPrimary,
  },
  // Shared marker styling
  markerCustom: {
    width: 48,
    height: 48,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: COLORS.primaryContainer,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  markerImage: {
    width: '100%',
    height: '100%',
  },
  markerMatchBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#fff',
  },
  markerMatchText: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.onPrimary,
  },
  // Static marker positioning (web fallback)
  mapMarkersLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 10,
  },
  staticMarker: {
    position: 'absolute',
    zIndex: 20,
  },
  zoomControls: {
    position: 'absolute',
    right: 16,
    top: '30%',
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: RADIUS.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  zoomButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  zoomDivider: {
    height: 1,
    backgroundColor: COLORS.outlineVariant,
    marginHorizontal: 8,
  },
  locationFab: {
    position: 'absolute',
    bottom: 24,
    right: 16,
    width: 48,
    height: 48,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    paddingBottom: 24,
    shadowColor: 'rgba(115, 46, 228, 0.12)',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 1,
    shadowRadius: 40,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  sheetHandle: {
    width: 48,
    height: 6,
    backgroundColor: COLORS.outlineVariant,
    borderRadius: 999,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
    opacity: 0.3,
  },
  sheetClose: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetContent: {
    flexDirection: 'row',
    gap: 16,
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  sheetImageWrap: {
    width: 96,
    height: 96,
    borderRadius: 16,
    overflow: 'hidden',
  },
  sheetImage: {
    width: '100%',
    height: '100%',
  },
  sheetInfo: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  sheetTitle: {
    fontFamily: 'Sora_700',
    fontSize: TYPOGRAPHY['headline-md'].fontSize,
    color: COLORS.onSurface,
  },
  sheetMatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  sheetMatch: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['label-md'].fontSize,
    color: COLORS.primary,
  },
  sheetMeta: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 4,
  },
  sheetMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sheetMetaText: {
    fontFamily: 'Sora',
    fontSize: 12,
    color: COLORS.outline,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  viewEventButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: RADIUS.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  viewEventText: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['label-md'].fontSize,
    color: COLORS.onPrimary,
  },
  saveButton: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsFloating: {
    position: 'absolute',
    top: 80,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 5,
  },
  statsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    gap: 8,
  },
  statsDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
  },
  statsText: {
    color: '#fff',
    fontSize: 10,
    fontFamily: 'Sora_700',
    textTransform: 'uppercase',
  },
  statsDivider: {
    width: 1,
    height: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  statsTextSecondary: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 9,
    fontFamily: 'Sora_600',
    textTransform: 'uppercase',
  },
  sheetAd: {
    paddingHorizontal: 24,
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
    marginBottom: 8,
  },
  markerMatchBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  markerMatchText: {
    color: '#fff',
    fontSize: 7,
    fontFamily: 'Sora_800',
  },
});
