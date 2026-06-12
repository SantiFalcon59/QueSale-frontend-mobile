import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  Platform,
  TextInput,
} from 'react-native';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import Header from '../../components/Header';
import { COLORS, TYPOGRAPHY, RADIUS } from '../../utils/constants';
import { EditProfileModal } from '../../components/EditProfileModal';
import { PremiumModal } from '../../components/PremiumModal';

function formatCount(n: number): string {
  if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace('.', ',') + 'k';
  return String(n);
}
export default function ProfileScreen() {
  const { user, profile, signOut, isAuthenticated, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('WALL');
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [premiumModalVisible, setPremiumModalVisible] = useState(false);
  const [newPost, setNewPost] = useState('');
  const [posting, setPosting] = useState(false);
  const queryClient = useQueryClient();

...

  const isPremium = profileData?.is_premium || profile?.is_premium || profileData?.global_role === 'admin';
  const { data: profileData, isLoading: profileLoading, error: profileError, refetch: refetchProfile } = useQuery({
    queryKey: ['profile'],
    queryFn: () => api.getProfile(),
    enabled: isAuthenticated,
  });

  const combinedProfile = profileData || profile;

  const createPostMutation = useMutation({
    mutationFn: (content: string) => api.createWallPost('user_profile', combinedProfile.id, content),
    onSuccess: () => {
      setNewPost('');
      queryClient.invalidateQueries({ queryKey: ['wallPosts', combinedProfile?.id] });
    },
    onError: (err: any) => {
      Alert.alert('Error', err.message || 'No se pudo crear la publicación');
    },
    onSettled: () => setPosting(false),
  });

  const handleCreatePost = () => {
    if (!newPost.trim()) return;
    setPosting(true);
    createPostMutation.mutate(newPost.trim());
  };

  const handleSignOut = () => {
    Alert.alert(
      'Cerrar Sesión',
      '¿Estás seguro que querés cerrar sesión?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar Sesión',
          style: 'destructive',
          onPress: async () => {
            await signOut();
          },
        },
      ]
    );
  };

  useEffect(() => {
    if (!isAuthenticated && !loading) {
      if (Platform.OS === 'web') {
        router.push('/(auth)/login');
      } else {
        router.push('/(tabs)/login');
      }
    }
  }, [isAuthenticated, loading]);

  if (!isAuthenticated || loading) {
    return null;
  }

  const displayName = combinedProfile?.username || user?.displayName || 'Usuario';
  const username = combinedProfile?.username ? `@${combinedProfile.username}` : '@usuario';
  const photoURL = combinedProfile?.photo_url || combinedProfile?.photoURL || user?.photoURL;
  const bannerURL = combinedProfile?.bannerURL;
  const eventCount = combinedProfile?.eventCount ?? combinedProfile?.eventsCount ?? (combinedProfile?.events ? combinedProfile.events.length : 0);
  const followerCount = combinedProfile?.followerCount ?? combinedProfile?.followersCount ?? 0;
  const followingCount = combinedProfile?.followingCount ?? 0;
  const rating = combinedProfile?.rating ?? combinedProfile?.averageRating ?? 0;
  const badges = combinedProfile?.badges ?? [];

  const { data: savedEventsData, isLoading: savedLoading } = useQuery({
    queryKey: ['savedEvents'],
    queryFn: () => api.getSavedEvents(),
    enabled: isAuthenticated && activeTab === 'FAVORITES',
  });

  const { data: wallPostsData, isLoading: wallLoading } = useQuery({
    queryKey: ['wallPosts', combinedProfile?.id],
    queryFn: () => api.getWallPosts('user_profile', combinedProfile.id, 1, 50),
    enabled: !!combinedProfile?.id && activeTab === 'WALL',
  });

  const savedEvents = Array.isArray(savedEventsData) ? savedEventsData : [];
  const wallPosts = Array.isArray(wallPostsData) ? wallPostsData : [];
  const recentEvents = combinedProfile?.recentEvents || [];

  return (
    <View style={styles.container}>
      <Header />
      <PremiumModal visible={premiumModalVisible} onClose={() => setPremiumModalVisible(false)} />
      {profileLoading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator color={COLORS.primary} size="large" />
        </View>
      ) : profileError ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <MaterialIcons name="error-outline" size={48} color={COLORS.outline} />
          <Text style={{ fontFamily: 'Sora', fontSize: 16, color: COLORS.onSurface, marginTop: 16, textAlign: 'center' }}>
            No se pudo cargar el perfil
          </Text>
          <TouchableOpacity
            style={{ marginTop: 16, paddingVertical: 12, paddingHorizontal: 24, backgroundColor: COLORS.primary, borderRadius: 12 }}
            onPress={() => refetchProfile()}
            activeOpacity={0.8}
          >
            <Text style={{ fontFamily: 'Sora_600', fontSize: 14, color: COLORS.onPrimary }}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : (
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Banner */}
        <View style={styles.banner}>
          {bannerURL ? (
            <Image source={{ uri: bannerURL }} style={styles.bannerImage} />
          ) : (
            <View style={[styles.bannerImage, { backgroundColor: COLORS.primaryContainer }]} />
          )}
          <View style={styles.avatarWrap}>
            {photoURL ? (
              <Image source={{ uri: photoURL }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <Text style={styles.avatarLetter}>{displayName[0].toUpperCase()}</Text>
              </View>
            )}
            <View style={styles.verifiedBadge}>
              <MaterialIcons name="verified" size={14} color="#fff" />
            </View>
          </View>
        </View>
        {/* Profile Info */}
        <View style={styles.profileInfo}>
          <View style={styles.profileHeader}>
            <View style={{ flex: 1, paddingRight: 16 }}>
              <Text style={styles.profileName}>{displayName}</Text>
              <Text style={styles.profileUsername}>{username}</Text>
              {combinedProfile?.description ? (
                <Text style={{ fontFamily: 'Sora', fontSize: 13, color: COLORS.onSurfaceVariant, marginTop: 8 }}>{combinedProfile.description}</Text>
              ) : null}
              {badges.length > 0 && (
                <View style={styles.profileBadges}>
                  {badges.slice(0, 3).map((badge: string, i: number) => (
                    <View key={i} style={[styles.badge, i > 0 && styles.badgeSecondary]}>
                      <Text style={[styles.badgeText, i > 0 && styles.badgeTextSecondary]}>{badge}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
            <TouchableOpacity 
              style={styles.editButton} 
              activeOpacity={0.8}
              onPress={() => setEditModalVisible(true)}
            >
              <Text style={styles.editButtonText}>Editar</Text>
            </TouchableOpacity>
          </View>
          {/* Stats */}
          <View style={styles.statsRow}>
            {[
              { value: formatCount(eventCount), label: 'Eventos' },
              { value: formatCount(followerCount), label: 'Seguidores' },
              { value: formatCount(followingCount), label: 'Siguiendo' },
              { value: rating ? rating.toFixed(1) : '—', label: 'Rating' },
            ].map((stat, i) => (
              <View key={stat.label} style={[styles.statItem, i > 0 && styles.statItemBordered]}>
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Custom Tabs */}
        <View style={styles.tabsContainer}>
          {['WALL', 'ACTIVITY', 'FAVORITES'].map((tab) => (
            <TouchableOpacity 
              key={tab} 
              style={[styles.tabButton, activeTab === tab && styles.tabButtonActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                {tab === 'WALL' ? 'MURO' : tab === 'ACTIVITY' ? 'ACTIVIDAD' : 'FAVORITOS'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.tabContent}>
          {activeTab === 'WALL' && (
            <View>
              {isAuthenticated && combinedProfile?.id === profile?.id && (
                <View style={styles.createPostCard}>
                  <TextInput
                    style={styles.postInput}
                    placeholder="Escribe algo en tu muro..."
                    placeholderTextColor={COLORS.outline}
                    value={newPost}
                    onChangeText={setNewPost}
                    multiline
                  />
                  <TouchableOpacity 
                    style={[styles.postButton, (!newPost.trim() || posting) && styles.postButtonDisabled]}
                    onPress={handleCreatePost}
                    disabled={!newPost.trim() || posting}
                  >
                    {posting ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <Text style={styles.postButtonText}>Publicar</Text>
                    )}
                  </TouchableOpacity>
                </View>
              )}
              {wallLoading ? (
                <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 24 }} />
              ) : wallPosts.length > 0 ? (
                wallPosts.map((post: any, idx: number) => (
                  <View key={post.id_post || idx} style={styles.postCard}>
                    <View style={styles.postHeader}>
                      <Text style={styles.postAuthor}>{post.author_username || 'Usuario'}</Text>
                    </View>
                    <Text style={styles.postContent}>{post.content}</Text>
                  </View>
                ))
              ) : (
                <View style={styles.emptyState}>
                  <MaterialIcons name="chat-bubble-outline" size={48} color={COLORS.outlineVariant} />
                  <Text style={styles.emptyStateText}>No hay publicaciones en el muro.</Text>
                </View>
              )}
            </View>
          )}
          {activeTab === 'ACTIVITY' && (
            <View>
              {recentEvents.length > 0 ? (
                recentEvents.map((event: any, idx: number) => (
                  <TouchableOpacity 
                    key={event.id_event || idx} 
                    style={styles.activityItem}
                    onPress={() => event.id_event && router.push(`/event/${event.id_event}`)}
                  >
                    <Image source={{ uri: event.thumbnail_url || 'https://via.placeholder.com/100' }} style={styles.activityItemImage} />
                    <View style={styles.activityItemInfo}>
                      <Text style={styles.activityItemTitle} numberOfLines={2}>{event.title}</Text>
                      <Text style={styles.activityItemLocation} numberOfLines={1}>{event.ubication}</Text>
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <View style={styles.emptyState}>
                  <MaterialIcons name="local-activity" size={48} color={COLORS.outlineVariant} />
                  <Text style={styles.emptyStateText}>No hay actividad reciente.</Text>
                </View>
              )}
            </View>
          )}
          {activeTab === 'FAVORITES' && (
            <View>
              {savedLoading ? (
                <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 24 }} />
              ) : savedEvents.length > 0 ? (
                savedEvents.map((event: any, idx: number) => (
                  <TouchableOpacity 
                    key={event.id_event || event.id || idx} 
                    style={styles.activityItem}
                    onPress={() => {
                      const eventId = event.id_event || event.id;
                      if (eventId) router.push(`/event/${eventId}`);
                    }}
                  >
                    <Image source={{ uri: event.thumbnail_url || event.image || 'https://via.placeholder.com/100' }} style={styles.activityItemImage} />
                    <View style={styles.activityItemInfo}>
                      <Text style={styles.activityItemTitle} numberOfLines={2}>{event.title}</Text>
                      <Text style={styles.activityItemLocation} numberOfLines={1}>{event.ubication || 'Sin ubicación'}</Text>
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <View style={styles.emptyState}>
                  <MaterialIcons name="favorite-border" size={48} color={COLORS.outlineVariant} />
                  <Text style={styles.emptyStateText}>No hay eventos favoritos guardados.</Text>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleSignOut} activeOpacity={0.7}>
          <Text style={styles.logoutText}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </ScrollView>
      )}

      <EditProfileModal 
        visible={editModalVisible} 
        onClose={() => setEditModalVisible(false)} 
        profile={combinedProfile} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    paddingBottom: 32,
  },
  banner: {
    height: 256,
    position: 'relative',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  avatarWrap: {
    position: 'absolute',
    bottom: -48,
    left: 16,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 999,
    borderWidth: 4,
    borderColor: COLORS.background,
  },
  avatarPlaceholder: {
    backgroundColor: COLORS.primaryContainer,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarLetter: {
    fontFamily: 'Sora_700',
    fontSize: 40,
    color: COLORS.onPrimaryContainer,
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    padding: 2,
    borderWidth: 2,
    borderColor: COLORS.background,
  },
  profileInfo: {
    paddingHorizontal: 16,
    marginTop: 56,
  },
  profileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  profileName: {
    fontFamily: 'Sora_700',
    fontSize: TYPOGRAPHY['headline-lg-mobile'].fontSize,
    color: COLORS.onSurface,
  },
  profileUsername: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['label-md'].fontSize,
    color: COLORS.onSurfaceVariant,
  },
  profileBadges: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(124, 58, 237, 0.2)',
  },
  badgeSecondary: {
    backgroundColor: 'rgba(57, 184, 253, 0.2)',
  },
  badgeText: {
    fontFamily: 'Sora_600',
    fontSize: 12,
    color: COLORS.primary,
  },
  badgeTextSecondary: {
    color: COLORS.secondary,
  },
  editButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 12,
  },
  editButtonText: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['label-md'].fontSize,
    color: COLORS.onPrimary,
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: 16,
    padding: 16,
    marginTop: 24,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statItemBordered: {
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(204, 195, 216, 0.3)',
  },
  statValue: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['headline-md'].fontSize,
    color: COLORS.primary,
  },
  statLabel: {
    fontFamily: 'Sora_600',
    fontSize: 10,
    color: COLORS.outline,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  activitySection: {
    padding: 16,
    marginTop: 16,
    gap: 16,
  },
  activityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  activityTitle: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['headline-md'].fontSize,
    color: COLORS.onSurface,
  },
  activityCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: 16,
    overflow: 'hidden',
  },
  activityCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  activityAvatar: {
    width: 48,
    height: 48,
    borderRadius: 12,
  },
  activityCardTitle: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['label-md'].fontSize,
    color: COLORS.onSurface,
  },
  activityCardMeta: {
    fontFamily: 'Sora_600',
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  activityCardBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  activityCardDesc: {
    fontFamily: 'Sora',
    fontSize: TYPOGRAPHY['body-md'].fontSize,
    fontWeight: '400',
    color: COLORS.onSurfaceVariant,
    marginBottom: 16,
  },
  activityImage: {
    width: '100%',
    height: 192,
    borderRadius: 12,
    marginBottom: 16,
  },
  activityActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingTop: 12,
  },
  activityActionsLeft: {
    flexDirection: 'row',
    gap: 16,
  },
  activityAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  activityActionText: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
  },
  upcomingEvent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: COLORS.surfaceContainerLow,
    padding: 12,
    borderRadius: 12,
  },
  upcomingDate: {
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 50,
  },
  upcomingDateDay: {
    fontFamily: 'Sora_700',
    fontSize: 18,
    color: COLORS.onPrimaryContainer,
  },
  upcomingDateMonth: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.onPrimaryContainer,
    textTransform: 'uppercase',
  },
  upcomingTitle: {
    fontFamily: 'Sora_600',
    fontSize: TYPOGRAPHY['label-md'].fontSize,
    color: COLORS.onSurface,
  },
  upcomingTickets: {
    fontSize: 12,
    color: COLORS.outline,
  },
  logoutButton: {
    marginHorizontal: 16,
    marginTop: 24,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.error,
    alignItems: 'center',
  },
  logoutText: {
    fontFamily: 'Sora_700',
    fontSize: 15,
    color: COLORS.error,
  },
  tabsContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
    marginTop: 24,
    paddingHorizontal: 16,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabButtonActive: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontFamily: 'Sora_700',
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    letterSpacing: 1,
  },
  tabTextActive: {
    color: COLORS.primary,
  },
  tabContent: {
    padding: 16,
  },
  createPostCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    gap: 12,
  },
  postInput: {
    fontFamily: 'Sora',
    fontSize: 14,
    color: COLORS.onSurface,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  postButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignSelf: 'flex-end',
    minWidth: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  postButtonDisabled: {
    opacity: 0.5,
  },
  postButtonText: {
    fontFamily: 'Sora_700',
    fontSize: 14,
    color: COLORS.onPrimary,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    borderWidth: 2,
    borderColor: COLORS.outlineVariant,
    borderStyle: 'dashed',
    borderRadius: 24,
  },
  emptyStateText: {
    fontFamily: 'Sora',
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    marginTop: 12,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  postCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  postHeader: {
    marginBottom: 8,
  },
  postAuthor: {
    fontFamily: 'Sora_700',
    fontSize: 14,
    color: COLORS.onSurface,
  },
  postContent: {
    fontFamily: 'Sora',
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
  },
  activityItem: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  activityItemImage: {
    width: 80,
    height: 80,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  activityItemInfo: {
    flex: 1,
    padding: 12,
    justifyContent: 'center',
  },
  activityItemTitle: {
    fontFamily: 'Sora_600',
    fontSize: 14,
    color: COLORS.onSurface,
    marginBottom: 4,
  },
  activityItemLocation: {
    fontFamily: 'Sora',
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
});
