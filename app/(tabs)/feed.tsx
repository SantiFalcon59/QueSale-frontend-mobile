import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  FlatList,
  Animated,
  Platform,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';
import { COLORS, TYPOGRAPHY } from '../../utils/constants';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import { LoginPromptModal } from '../../components/LoginPromptModal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatEventDateFeed, getEventId, getEventImage, getEventLocation } from '../../utils/events';
import { AdBanner } from '../../components/AdBanner';
import { BannerAdSize } from 'react-native-google-mobile-ads';

const HEADER_HEIGHT = 64;

function FeedItem({ item, onLike, onShare, onTickets, onPress }: {
  item: any;
  onLike: () => void;
  onShare: () => void;
  onTickets: () => void;
  onPress: () => void;
}) {
  const [liked, setLiked] = useState(Boolean(item.isFavorited || item.isSaved || false));
  const [likeCount, setLikeCount] = useState(Number(item.likes || item.likeCount || item.savedCount || 0));
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const nativeDriver = Platform.OS !== 'web';
  const { user } = useAuth();
  
  // Update state if backend data changes
  React.useEffect(() => {
    setLiked(Boolean(item.isFavorited || item.isSaved || false));
    setLikeCount(Number(item.likes || item.likeCount || item.savedCount || 0));
  }, [item]);

  const handleLike = () => {
    if (!user) {
      onLike(); // triggers auth prompt
      return;
    }
    
    const wasLiked = liked;
    setLiked(!wasLiked);
    setLikeCount((prev) => wasLiked ? Math.max(0, prev - 1) : prev + 1);
    
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 1.2, duration: 100, useNativeDriver: nativeDriver }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: nativeDriver }),
    ]).start();
    
    // Call API
    const apiCall = wasLiked ? api.unsaveEvent(item.id) : api.saveEvent(item.id);
    apiCall.catch((err) => {
      // Revert optimistic update
      setLiked(wasLiked);
      setLikeCount((prev) => wasLiked ? prev + 1 : Math.max(0, prev - 1));
      console.warn('Failed to toggle like on feed item:', err);
    });
  };

  return (
    <TouchableOpacity activeOpacity={0.95} onPress={onPress} style={styles.feedItem}>
      <Image source={{ uri: item.image }} style={styles.feedImage} resizeMode="cover" />
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.8)', 'rgba(0,0,0,0.95)']}
        locations={[0, 0.6, 1]}
        style={styles.feedOverlay}
      />
      <View pointerEvents="box-none" style={styles.sidebar}>
        <TouchableOpacity onPress={handleLike} style={styles.sidebarButton} activeOpacity={0.7}>
          <Animated.View style={[styles.sidebarButtonInner, { transform: [{ scale: scaleAnim }] }]}>
            <MaterialIcons name="favorite" size={24} color={liked ? COLORS.error : '#fff'} />
          </Animated.View>
          <Text style={styles.sidebarLabel}>{likeCount}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onShare} style={styles.sidebarButton} activeOpacity={0.7}>
          <View style={styles.sidebarButtonInner}>
            <MaterialIcons name="share" size={24} color="#fff" />
          </View>
          <Text style={styles.sidebarLabel}>Share</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onTickets} style={styles.sidebarButton} activeOpacity={0.7}>
          <View style={[styles.sidebarButtonInner, styles.sidebarButtonPrimary]}>
            <MaterialIcons name="confirmation-number" size={24} color="#fff" />
          </View>
          <Text style={styles.sidebarLabel}>Tickets</Text>
        </TouchableOpacity>
      </View>
      <View pointerEvents="none" style={styles.bottomContent}>
        <View style={styles.dateBadge}>
          <MaterialIcons name="event" size={14} color={COLORS.primaryFixedDim} />
          <Text style={styles.dateBadgeText}>{formatEventDateFeed(item.date)}</Text>
        </View>
        <Text style={styles.eventTitle}>{item.title}</Text>
        
        <View style={styles.authorSection}>
           <View style={styles.avatarWrap}>
              <Image 
                source={{ uri: item.creator?.profile?.photo_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${item.id_creator}` }} 
                style={[styles.avatar, item.creator?.is_premium && { borderColor: '#D4AF37', borderWidth: 2 }]} 
              />
              {item.creator?.is_premium && (
                <View style={styles.premiumBadge}>
                  <MaterialIcons name="stars" size={10} color="#fff" />
                </View>
              )}
           </View>
           <View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Text style={[styles.authorName, item.creator?.is_premium && { color: '#D4AF37' }]}>
                  {item.creator?.username || 'Usuario'}
                </Text>
                {item.creator?.is_premium && <MaterialIcons name="auto-awesome" size={12} color="#D4AF37" />}
              </View>
              <Text style={styles.locationTextSmall}>{getEventLocation(item)}</Text>
           </View>
        </View>
      </View>
      <View pointerEvents="none" style={styles.nextTeaser}>
        <View style={styles.nextBar} />
      </View>
    </TouchableOpacity>
  );
}

export default function FeedScreen() {
  const { user } = useAuth();
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const { width, height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const tabBarHeight = Platform.OS === 'web' ? 64 : 64 + insets.bottom;
  const itemHeight = screenHeight - HEADER_HEIGHT - tabBarHeight;

  const { data: events, isLoading, error } = useQuery({
    queryKey: ['feed-events'],
    queryFn: () => api.getEvents(1, 20),
  });

  const eventsList = Array.isArray(events)
    ? events.flatMap((event: any, index: number) => {
        const mapped = {
          ...event,
          id: getEventId(event),
          image: getEventImage(event),
          isAd: false,
        };
        if ((index + 1) % 4 === 0) {
          return [mapped, { id: `ad-${index}`, isAd: true }];
        }
        return [mapped];
      })
    : [];

  const handleRequireAuth = (callback: () => void) => {
    if (!user) {
      setShowLoginPrompt(true);
      return;
    }
    callback();
  };

  const renderItem = useCallback(
    ({ item }: { item: any }) => {
      if (item.isAd) {
        return (
          <View style={{ width, height: itemHeight, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' }}>
            <View style={{ backgroundColor: 'rgba(255,255,255,0.05)', padding: 20, borderRadius: 32, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', width: width - 40, alignItems: 'center' }}>
              <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10, fontFamily: 'Sora_700', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 20 }}>Contenido Patrocinado</Text>
              <AdBanner size={BannerAdSize.MEDIUM_RECTANGLE} />
              <Text style={{ color: 'rgba(255,255,255,0.2)', fontSize: 9, fontFamily: 'Sora', marginTop: 20 }}>Gracias por apoyar a QueSale</Text>
            </View>
          </View>
        );
      }
      return (
        <View style={{ width, height: itemHeight }}>
          <FeedItem
            item={item}
            onPress={() => router.push(`/event/${item.id}`)}
            onLike={() => handleRequireAuth(() => {})}
            onShare={() => handleRequireAuth(() => {})}
            onTickets={() => handleRequireAuth(() => router.push(`/event/${item.id}`))}
          />
        </View>
      );
    },
    [user, width, itemHeight],
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} activeOpacity={0.7}>
          <MaterialIcons name="search" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>QueSale</Text>
        <TouchableOpacity style={styles.headerButton} onPress={() => router.push('/notifications')} activeOpacity={0.7}>
          <MaterialIcons name="notifications" size={24} color={COLORS.primary} />
        </TouchableOpacity>
      </View>
      {isLoading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={COLORS.primary} size="large" />
          <Text style={styles.centerText}>Cargando eventos...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerState}>
          <MaterialIcons name="error-outline" size={48} color={COLORS.outline} />
          <Text style={styles.centerText}>No se pudieron cargar los eventos</Text>
        </View>
      ) : (
        <FlatList
          data={eventsList}
          renderItem={renderItem}
          keyExtractor={(item: any) => item.id}
          snapToInterval={itemHeight}
          snapToAlignment="start"
          decelerationRate="fast"
          disableIntervalMomentum
          showsVerticalScrollIndicator={false}
          getItemLayout={(_, index) => ({ length: itemHeight, offset: itemHeight * index, index })}
        />
      )}
      <LoginPromptModal visible={showLoginPrompt} onClose={() => setShowLoginPrompt(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: HEADER_HEIGHT,
    backgroundColor: 'rgba(250, 248, 255, 0.7)',
  },
  headerTitle: { fontFamily: 'Sora_700', fontSize: TYPOGRAPHY['headline-md'].fontSize, color: COLORS.primary },
  headerButton: { padding: 8, borderRadius: 999 },
  feedItem: { flex: 1, position: 'relative', backgroundColor: '#111' },
  feedImage: { width: '100%', height: '100%' },
  feedOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '50%' },
  sidebar: { position: 'absolute', right: 16, bottom: 140, alignItems: 'center', gap: 24, zIndex: 10 },
  sidebarButton: { alignItems: 'center', gap: 4 },
  sidebarButtonInner: {
    width: 48,
    height: 48,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sidebarButtonPrimary: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  sidebarLabel: { fontFamily: 'Sora_600', fontSize: 12, color: '#fff' },
  bottomContent: { position: 'absolute', left: 24, bottom: 48, right: 96, zIndex: 10, gap: 8 },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(124, 58, 237, 0.22)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(210, 187, 255, 0.3)',
  },
  dateBadgeText: { fontFamily: 'Sora_600', fontSize: 12, color: COLORS.primaryFixedDim },
  eventTitle: { fontFamily: 'Sora_700', fontSize: TYPOGRAPHY['headline-lg-mobile'].fontSize, color: '#fff' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  locationText: { fontFamily: 'Sora', fontSize: TYPOGRAPHY['body-md'].fontSize, color: 'rgba(255,255,255,0.9)' },
  nextTeaser: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 32, justifyContent: 'center', alignItems: 'center' },
  nextBar: { width: 48, height: 4, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 999 },
  centerState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  centerText: { fontFamily: 'Sora', fontSize: 15, color: COLORS.onSurfaceVariant, marginTop: 16, textAlign: 'center' },
  authorSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  premiumBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: '#D4AF37',
    borderRadius: 6,
    padding: 2,
    borderWidth: 1.5,
    borderColor: '#000',
  },
  authorName: {
    fontFamily: 'Sora_700',
    fontSize: 14,
    color: '#fff',
  },
  locationTextSmall: {
    fontFamily: 'Sora',
    fontSize: 11,
    color: 'rgba(255,255,255,0.6)',
  },
});
