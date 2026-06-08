import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';
import Header from '../../components/Header';
import { useAuth } from '../../contexts/AuthContext';
import { COLORS, TYPOGRAPHY, RADIUS, PLACEHOLDER_IMAGE, getImageUrl } from '../../utils/constants';

type TabKey = 'feed' | 'explore' | 'following';

const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: 'feed', label: 'Feed', icon: 'dynamic-feed' },
  { key: 'explore', label: 'Explorar', icon: 'search' },
  { key: 'following', label: 'Siguiendo', icon: 'group' },
];

function UserCard({ user, onFollow, onUnfollow, isFollowing }: {
  user: any; onFollow?: () => void; onUnfollow?: () => void; isFollowing?: boolean;
}) {
  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/(tabs)/profile?userId=${user.id_user}` as any)}
      activeOpacity={0.7}
    >
      <Image
        source={{ uri: getImageUrl(user.photo_url || user.profile?.photo_url) || PLACEHOLDER_IMAGE }}
        style={styles.cardAvatar}
      />
      <View style={styles.cardBody}>
        <Text style={styles.cardName}>{user.username}</Text>
        <Text style={styles.cardDesc} numberOfLines={2}>
          {user.description || `${user.followers_count || 0} seguidores`}
        </Text>
      </View>
      {isFollowing !== undefined && (
        <TouchableOpacity
          style={[styles.followBtn, isFollowing && styles.followBtnActive]}
          onPress={isFollowing ? onUnfollow : onFollow}
          activeOpacity={0.7}
        >
          <Text style={[styles.followBtnText, isFollowing && styles.followBtnTextActive]}>
            {isFollowing ? 'Siguiendo' : 'Seguir'}
          </Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

function OrganizerCard({ organizer, onFollow, onUnfollow, isFollowing }: {
  organizer: any; onFollow?: () => void; onUnfollow?: () => void; isFollowing?: boolean;
}) {
  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.7}
    >
      <Image
        source={{ uri: getImageUrl(organizer.logo_url) || PLACEHOLDER_IMAGE }}
        style={styles.cardAvatar}
      />
      <View style={styles.cardBody}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text style={styles.cardName}>{organizer.name}</Text>
          {organizer.verified && (
            <MaterialIcons name="verified" size={14} color={COLORS.primary} />
          )}
        </View>
        <Text style={styles.cardDesc} numberOfLines={2}>
          {organizer.description || `${organizer.events_count || 0} eventos`}
        </Text>
      </View>
      {isFollowing !== undefined && (
        <TouchableOpacity
          style={[styles.followBtn, isFollowing && styles.followBtnActive]}
          onPress={isFollowing ? onUnfollow : onFollow}
          activeOpacity={0.7}
        >
          <Text style={[styles.followBtnText, isFollowing && styles.followBtnTextActive]}>
            {isFollowing ? 'Siguiendo' : 'Seguir'}
          </Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

function FeedTab() {
  const { isAuthenticated } = useAuth();
  const { data: posts, isLoading } = useQuery<any[]>({
    queryKey: ['community-social-feed'],
    queryFn: () => api.getSocialFeed().catch(() => []) as any,
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) {
    return (
      <View style={styles.centerWrapper}>
        <MaterialIcons name="lock-outline" size={48} color={COLORS.outline} />
        <Text style={styles.emptyTitle}>Iniciá sesión</Text>
        <Text style={styles.emptyDesc}>Necesitás iniciar sesión para ver el feed social.</Text>
        <TouchableOpacity
          style={styles.authButton}
          onPress={() => {
            const prefix = Platform.OS === 'web' ? '/(auth)' : '/(tabs)';
            router.push(`${prefix}/login` as any);
          }}
          activeOpacity={0.8}
        >
          <Text style={styles.authButtonText}>Iniciar Sesión</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.centerWrapper}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  const feedItems = Array.isArray(posts) ? posts : [];

  if (feedItems.length === 0) {
    return (
      <View style={styles.centerWrapper}>
        <MaterialCommunityIcons name="post" size={64} color={COLORS.outline} />
        <Text style={styles.emptyTitle}>Sin actividad reciente</Text>
        <Text style={styles.emptyDesc}>
          Seguí a personas y organizaciones o guardá eventos para ver su actividad acá.
        </Text>
        <Text style={styles.emptyHint}>Usá la pestaña Explorar para empezar</Text>
      </View>
    );
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
  };

  return (
    <ScrollView contentContainerStyle={styles.tabContent}>
      {feedItems.map((post: any, idx: number) => (
        <View key={post.id_post || idx} style={styles.feedPostCard}>
          <View style={styles.postHeader}>
            <Image 
              source={{ uri: getImageUrl(post.author_photo_url) || PLACEHOLDER_IMAGE }} 
              style={styles.postAvatar} 
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.postAuthorName}>{post.author}</Text>
              <Text style={styles.postDate}>{formatDate(post.created_at)} en {post.wall_type === 'event' ? 'un evento' : 'su muro'}</Text>
            </View>
          </View>
          <Text style={styles.postContent}>{post.content}</Text>
          <View style={styles.postActions}>
            <View style={styles.postAction}>
              <MaterialIcons name="favorite-border" size={20} color={COLORS.onSurfaceVariant} />
              <Text style={styles.postActionText}>{post.reactions?.like || 0}</Text>
            </View>
            <View style={styles.postAction}>
              <MaterialIcons name="chat-bubble-outline" size={20} color={COLORS.onSurfaceVariant} />
              <Text style={styles.postActionText}>{post.comments?.length || 0}</Text>
            </View>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

function ExploreTab() {
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const { isAuthenticated } = useAuth();

  const handleSearch = useCallback((text: string) => {
    setSearchQuery(text);
    const timer = setTimeout(() => setDebouncedQuery(text), 400);
    return () => clearTimeout(timer);
  }, []);

  type SearchResults = { users: any[]; organizers: any[] };
  const { data: results, isLoading } = useQuery<SearchResults>({
    queryKey: ['community-search', debouncedQuery],
    queryFn: () => api.searchCommunity(debouncedQuery || '_').catch(() => ({ users: [], organizers: [] })) as any,
    enabled: debouncedQuery.length >= 2,
  });
  const fallbackResults: SearchResults = { users: [], organizers: [] };
  const { users, organizers } = (results || fallbackResults);

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.searchContainer}>
        <MaterialIcons name="search" size={20} color={COLORS.outline} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar usuarios y organizaciones..."
          placeholderTextColor={COLORS.outline}
          value={searchQuery}
          onChangeText={handleSearch}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => { setSearchQuery(''); setDebouncedQuery(''); }}>
            <MaterialIcons name="close" size={20} color={COLORS.outline} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.tabContent}>
        {debouncedQuery.length < 2 ? (
          <View style={styles.centerWrapper}>
            <MaterialIcons name="search" size={64} color={COLORS.outline} />
            <Text style={styles.emptyDesc}>
              Buscá usuarios y organizaciones por nombre
            </Text>
          </View>
        ) : isLoading ? (
          <View style={styles.centerWrapper}>
            <ActivityIndicator color={COLORS.primary} size="large" />
          </View>
        ) : users.length === 0 && organizers.length === 0 ? (
          <View style={styles.centerWrapper}>
            <MaterialIcons name="search-off" size={64} color={COLORS.outline} />
            <Text style={styles.emptyTitle}>Sin resultados</Text>
            <Text style={styles.emptyDesc}>No encontramos nada para "{debouncedQuery}"</Text>
          </View>
        ) : (
          <>
            {users.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Usuarios</Text>
                {users.map((u: any) => (
                  <UserCard key={u.id_user} user={u} />
                ))}
              </>
            )}
            {organizers.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Organizaciones</Text>
                {organizers.map((o: any) => (
                  <OrganizerCard key={o.id_organizer} organizer={o} />
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function FollowingTab() {
  const { user } = useAuth();

  const { data: following, isLoading } = useQuery<any[]>({
    queryKey: ['community-following', user?.uid],
    queryFn: () => api.getUserFollowing(user?.uid || '').catch(() => []) as any,
    enabled: !!user,
  });

  if (isLoading) {
    return (
      <View style={styles.centerWrapper}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  const items = following || [];

  if (items.length === 0) {
    return (
      <View style={styles.centerWrapper}>
        <MaterialCommunityIcons name="account-group" size={64} color={COLORS.outline} />
        <Text style={styles.emptyTitle}>No seguís a nadie</Text>
        <Text style={styles.emptyDesc}>
          Seguí usuarios y organizaciones para ver su actividad aquí.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.tabContent}>
      {items.map((f: any) => (
        <TouchableOpacity key={f.id_user} style={styles.card} activeOpacity={0.7}>
          <Image
            source={{ uri: getImageUrl(f.photo_url) || PLACEHOLDER_IMAGE }}
            style={styles.cardAvatar}
          />
          <View style={styles.cardBody}>
            <Text style={styles.cardName}>{f.username}</Text>
            <Text style={styles.cardDesc} numberOfLines={1}>
              {f.description || `Siguiendo desde ${new Date(f.followed_at).toLocaleDateString()}`}
            </Text>
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

export default function CommunityScreen() {
  const [activeTab, setActiveTab] = useState<TabKey>('feed');
  const { isAuthenticated } = useAuth();

  const renderTab = () => {
    switch (activeTab) {
      case 'feed': return <FeedTab />;
      case 'explore': return <ExploreTab />;
      case 'following':
        if (!isAuthenticated) {
          return (
            <View style={styles.centerWrapper}>
              <MaterialIcons name="lock-outline" size={48} color={COLORS.outline} />
              <Text style={styles.emptyTitle}>Iniciá sesión</Text>
              <Text style={styles.emptyDesc}>Necesitás iniciar sesión para ver a quién seguís.</Text>
              <TouchableOpacity
                style={styles.authButton}
                onPress={() => {
                  const prefix = Platform.OS === 'web' ? '/(auth)' : '/(tabs)';
                  router.push(`${prefix}/login` as any);
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.authButtonText}>Iniciar Sesión</Text>
              </TouchableOpacity>
            </View>
          );
        }
        return <FollowingTab />;
    }
  };

  return (
    <View style={styles.container}>
      <Header />
      <View style={styles.tabsRow}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}
            activeOpacity={0.7}
          >
            <MaterialIcons
              name={tab.icon as any}
              size={18}
              color={activeTab === tab.key ? COLORS.primary : COLORS.onSurfaceVariant}
            />
            <Text style={[styles.tabLabel, activeTab === tab.key && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {renderTab()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceContainerLow,
  },
  tabActive: {
    backgroundColor: COLORS.primaryContainer,
  },
  tabLabel: {
    fontFamily: 'Sora_600',
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
  },
  tabLabelActive: {
    color: COLORS.onPrimaryContainer,
  },
  tabContent: {
    padding: 16,
    paddingBottom: 32,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: RADIUS.lg,
    paddingHorizontal: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: 'Sora',
    color: COLORS.onSurface,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: RADIUS.lg,
    padding: 12,
    marginBottom: 8,
  },
  cardAvatar: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceContainerHigh,
  },
  cardBody: {
    flex: 1,
  },
  cardName: {
    fontFamily: 'Sora_600',
    fontSize: 15,
    color: COLORS.onSurface,
  },
  cardDesc: {
    fontFamily: 'Sora',
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    marginTop: 2,
  },
  followBtn: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  followBtnActive: {
    backgroundColor: COLORS.primaryContainer,
    borderColor: COLORS.primaryContainer,
  },
  followBtnText: {
    fontFamily: 'Sora_600',
    fontSize: 13,
    color: COLORS.primary,
  },
  followBtnTextActive: {
    color: COLORS.onPrimaryContainer,
  },
  sectionTitle: {
    fontFamily: 'Sora_700',
    fontSize: 18,
    color: COLORS.onSurface,
    marginBottom: 12,
    marginTop: 8,
  },
  centerWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    gap: 12,
  },
  emptyTitle: {
    fontFamily: 'Sora_700',
    fontSize: 20,
    color: COLORS.onSurface,
    textAlign: 'center',
  },
  emptyDesc: {
    fontFamily: 'Sora',
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyHint: {
    fontFamily: 'Sora_600',
    fontSize: 13,
    color: COLORS.primary,
    marginTop: 8,
  },
  authButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: RADIUS.lg,
    marginTop: 8,
  },
  authButtonText: {
    fontFamily: 'Sora_700',
    fontSize: 14,
    color: COLORS.onPrimary,
  },
  feedPostCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    padding: 16,
    borderRadius: RADIUS.lg,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  postAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceContainerHigh,
  },
  postAuthorName: {
    fontFamily: 'Sora_700',
    fontSize: 14,
    color: COLORS.onSurface,
  },
  postDate: {
    fontFamily: 'Sora',
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  postContent: {
    fontFamily: 'Sora',
    fontSize: 14,
    color: COLORS.onSurface,
    lineHeight: 20,
    marginBottom: 16,
  },
  postActions: {
    flexDirection: 'row',
    gap: 24,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
    paddingTop: 12,
  },
  postAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  postActionText: {
    fontFamily: 'Sora_600',
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
  },
});
