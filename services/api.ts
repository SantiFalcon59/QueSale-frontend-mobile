import { API_URL } from '../utils/constants';
import { storage } from '../utils/storage';

interface RequestOptions {
  method?: string;
  body?: unknown;
  auth?: boolean;
}

const buildHeaders = async (useAuth: boolean): Promise<HeadersInit> => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (useAuth) {
    const token = await storage.getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  return headers;
};

export const apiRequest = async <T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> => {
  const { method = 'GET', body, auth: useAuth = false } = options;
  const headers = await buildHeaders(useAuth);

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let payload: any = null;
  try {
    payload = await response.json();
  } catch {
    const error: any = new Error('Error de conexión con el servidor');
    error.status = response.status || 502;
    throw error;
  }

  if (!response.ok) {
    const message = payload?.error?.message || response.statusText;
    const error: any = new Error(message);
    error.status = response.status;
    throw error;
  }

  return (payload?.data ?? payload) as T;
};

export const uploadProfilePhoto = async (photoUri: string): Promise<{ photo_url: string }> => {
  const token = await storage.getToken();
  const formData = new FormData();
  const filename = `profile_${Date.now()}.jpg`;
  formData.append('photo', {
    uri: photoUri,
    type: 'image/jpeg',
    name: filename,
  } as any);

  const response = await fetch(`${API_URL}/api/uploads`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  const payload: any = await response.json();
  if (!response.ok) {
    const message = payload?.error?.message || response.statusText;
    const error: any = new Error(message);
    error.status = response.status;
    throw error;
  }
  return payload?.data ?? payload;
};

export const api = {
  loginWithFirebase: (idToken: string, photoURL?: string | null) =>
    apiRequest('/api/auth/login-firebase', {
      method: 'POST',
      body: { idToken, photoURL },
    }),

  registerWithEmail: (email: string, password: string, username: string, photoURL?: string) =>
    apiRequest('/api/auth/register', {
      method: 'POST',
      body: { email, password, username, photoURL },
    }),

  loginWithEmail: (email: string, password: string) =>
    apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    }),

  getProfile: () =>
    apiRequest('/api/users/profile', { auth: true }),

  updateProfile: async (data: { username?: string; description?: string; instagram?: string; photoUri?: string }) => {
    let photo_url = undefined;
    if (data.photoUri) {
      try {
        const uploadResult = await uploadProfilePhoto(data.photoUri);
        photo_url = uploadResult.photo_url;
      } catch (err) {
        console.warn('Photo upload failed during profile update:', err);
      }
    }
    return apiRequest('/api/users/profile', {
      method: 'PUT',
      body: {
        username: data.username,
        description: data.description,
        instagram: data.instagram,
        photo_url,
      },
      auth: true,
    });
  },

  setInterests: (interestIds: number[]) =>
    apiRequest('/api/users/interests', {
      method: 'POST',
      body: { interestIds },
      auth: true,
    }),

  getEvents: (page = 1, limit = 50) =>
    apiRequest(`/api/events?page=${page}&limit=${limit}`, { auth: true }),

  getEventsWithFilters: (queryString: string) =>
    apiRequest(`/api/events?${queryString}`, { auth: true }),

  getEventDetails: (eventId: string) =>
    apiRequest(`/api/events/${encodeURIComponent(eventId)}`),

  getCategories: () =>
    apiRequest('/api/categories'),

  saveEvent: (eventId: string) =>
    apiRequest(`/api/users/saved-events/${encodeURIComponent(eventId)}`, {
      method: 'POST',
      auth: true,
    }),

  unsaveEvent: (eventId: string) =>
    apiRequest(`/api/users/saved-events/${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
      auth: true,
    }),

  getSavedEvents: () =>
    apiRequest('/api/users/saved-events', { auth: true }),

  getAdminOrganizations: () =>
    apiRequest('/api/users/admin-organizations', { auth: true }),

  getMyTickets: () =>
    apiRequest('/api/tickets/my-tickets', { auth: true }),

  purchaseTicket: (eventId: string) =>
    apiRequest('/api/tickets/purchase', {
      method: 'POST',
      body: { eventId },
      auth: true,
    }),

  validateTicket: (ticketUuid: string) =>
    apiRequest(`/api/tickets/${encodeURIComponent(ticketUuid)}/validate`, {
      method: 'POST',
      auth: true,
    }),

  getNotifications: () =>
    apiRequest('/api/notifications', { auth: true }),

  markNotificationRead: (notificationId: string) =>
    apiRequest(`/api/notifications/${notificationId}/read`, {
      method: 'PUT',
      auth: true,
    }),

  markAllNotificationsRead: () =>
    apiRequest('/api/notifications/mark-all-read', {
      method: 'PUT',
      auth: true,
    }),

  getEventPosts: (eventId: string, type?: string) => {
    const typeQuery = type ? `&type=${encodeURIComponent(type)}` : '';
    return apiRequest(`/api/events/${encodeURIComponent(eventId)}/posts?page=1&limit=50${typeQuery}`);
  },

  createEventPost: (eventId: string, content: string, type?: string) =>
    apiRequest(`/api/events/${encodeURIComponent(eventId)}/posts`, {
      method: 'POST',
      body: { content, type },
      auth: true,
    }),

  deleteEventPost: (postId: string) =>
    apiRequest(`/api/events/posts/${encodeURIComponent(postId)}`, {
      method: 'DELETE',
      auth: true,
    }),

  getModeratorStatus: (eventId: string) =>
    apiRequest(`/api/events/${encodeURIComponent(eventId)}/moderator-status`, { auth: true }),

  blockUserFromEvent: (eventId: string, userId: string, reason?: string) =>
    apiRequest(`/api/events/${encodeURIComponent(eventId)}/block`, {
      method: 'POST',
      body: { userId, reason },
      auth: true,
    }),

  unblockUserFromEvent: (eventId: string, userId: string) =>
    apiRequest(`/api/events/${encodeURIComponent(eventId)}/block/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      auth: true,
    }),

  getBlockedUsers: (eventId: string) =>
    apiRequest(`/api/events/${encodeURIComponent(eventId)}/blocked-users`, { auth: true }),

  // Unified wall API
  getWallPosts: (wallType: string, wallId: string, page = 1, limit = 20, typeFilter?: string) =>
    apiRequest(`/api/wall/${encodeURIComponent(wallType)}/${encodeURIComponent(wallId)}?page=${page}&limit=${limit}${typeFilter ? `&type=${typeFilter}` : ''}`),

  createWallPost: (wallType: string, wallId: string, content: string, type?: string) =>
    apiRequest(`/api/wall/${encodeURIComponent(wallType)}/${encodeURIComponent(wallId)}`, {
      method: 'POST',
      body: { content, type: type || 'comment' },
      auth: true,
    }),

  createWallPost_new: (wallType: string, wallId: string, content: string, type?: string) =>
    apiRequest(`/api/wall/${encodeURIComponent(wallType)}/${encodeURIComponent(wallId)}`, {
      method: 'POST',
      body: { content, type: type || 'comment' },
      auth: true,
    }),

  deleteWallPost_new: (postId: number) =>
    apiRequest(`/api/wall/post/${postId}`, { method: 'DELETE', auth: true }),

  createWallComment_new: (postId: number, content: string) =>
    apiRequest(`/api/wall/post/${postId}/comments`, {
      method: 'POST',
      body: { content },
      auth: true,
    }),

  toggleReaction: (postId: number, type: string) =>
    apiRequest(`/api/wall/post/${postId}/reaction`, {
      method: 'POST',
      body: { type },
      auth: true,
    }),

  deleteWallComment_new: (commentId: number) =>
    apiRequest(`/api/wall/post/0/comments/${commentId}`, {
      method: 'DELETE',
      auth: true,
    }),

  // Community
  getSocialFeed: () =>
    apiRequest('/api/community/feed', { auth: true }),

  searchCommunity: (query: string, type = 'all') =>
    apiRequest(`/api/community/search?q=${encodeURIComponent(query)}&type=${type}`),

  followUser: (userId: string) =>
    apiRequest(`/api/community/users/${userId}/follow`, { method: 'POST', auth: true }),

  unfollowUser: (userId: string) =>
    apiRequest(`/api/community/users/${userId}/follow`, { method: 'DELETE', auth: true }),

  getUserFollowers: (userId: string) =>
    apiRequest(`/api/community/users/${userId}/followers`),

  getUserFollowing: (userId: string) =>
    apiRequest(`/api/community/users/${userId}/following`),

  checkIsFollowing: (userId: string) =>
    apiRequest(`/api/community/users/${userId}/is-following`, { auth: true }),

  getAIRecommendations: (limit = 10) =>
    apiRequest(`/api/recommendations?limit=${limit}`, { auth: true }),

  getTrendingEvents: (limit = 10) =>
    apiRequest(`/api/recommendations/trending?limit=${limit}`),

  getRecommendations: () =>
    apiRequest('/api/community/recommendations', { auth: true }),

  getOrganizers: () =>
    apiRequest('/api/organizers'),

  getOrganizerEvents: (organizerId: string) =>
    apiRequest(`/api/organizers/${encodeURIComponent(organizerId)}/events`),

  getOrganizerDetails: (organizerId: string) =>
    apiRequest(`/api/organizers/${encodeURIComponent(organizerId)}`),

  followOrganizer: (organizerId: string) =>
    apiRequest(`/api/organizers/${encodeURIComponent(organizerId)}/follow`, { method: 'POST', auth: true }),

  unfollowOrganizer: (organizerId: string) =>
    apiRequest(`/api/organizers/${encodeURIComponent(organizerId)}/follow`, { method: 'DELETE', auth: true }),
};
