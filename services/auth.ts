import { Platform } from 'react-native';
import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  sendEmailVerification,
  User,
} from 'firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { api, uploadProfilePhoto } from './api';
import { storage } from '../utils/storage';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || 'AIzaSyDummy',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || 'quesale-474c5.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'quesale-474c5',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || 'quesale-474c5.appspot.com',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '123456789',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '1:123456789:web:abc123',
};

if (getApps().length === 0) {
  initializeApp(firebaseConfig);
}

const auth = getAuth();

// Configure Google Sign-In
if (!process.env.EXPO_PUBLIC_WEB_CLIENT_ID) {
  console.warn('[AUTH] Warning: EXPO_PUBLIC_WEB_CLIENT_ID is not defined in .env');
}

GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_WEB_CLIENT_ID,
  offlineAccess: true,
  forceCodeForRefreshToken: true,
});

export const authService = {
  async loginWithEmail(email: string, password: string) {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    const idToken = await credential.user.getIdToken();
    const response: any = await api.loginWithFirebase(idToken);
    await storage.setToken(idToken);
    await storage.setUser(response);
    return response;
  },

  async registerWithEmail(email: string, password: string, username: string, photoUri?: string) {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await sendEmailVerification(credential.user);
    const idToken = await credential.user.getIdToken();
    const response: any = await api.loginWithFirebase(idToken);
    await storage.setToken(idToken);
    await storage.setUser(response);

    if (photoUri) {
      try {
        const uploadResult = await uploadProfilePhoto(photoUri);
        response.photo_url = uploadResult.photo_url;
        await storage.setUser(response);
      } catch (error) {
        console.error('Profile photo upload failed (non-fatal):', error);
      }
    }

    return response;
  },

  async loginWithGoogle(idToken: string) {
    const credential = GoogleAuthProvider.credential(idToken);
    const result = await signInWithCredential(auth, credential);
    const firebaseToken = await result.user.getIdToken();
    const response: any = await api.loginWithFirebase(firebaseToken, result.user.photoURL);
    await storage.setToken(firebaseToken);
    await storage.setUser(response);
    return response;
  },

  async signInWithGoogleNative() {
    try {
      await GoogleSignin.hasPlayServices();
      const userInfo = await GoogleSignin.signIn();
      const idToken = userInfo.data?.idToken;
      
      if (!idToken) {
        throw new Error('No se pudo obtener el ID Token de Google');
      }

      return this.loginWithGoogle(idToken);
    } catch (error: any) {
      console.error('[AUTH] Native Google Sign-In Error:', error);
      throw error;
    }
  },

  async signOut() {
    try {
      await GoogleSignin.signOut();
    } catch {}
    await firebaseSignOut(auth);
    await storage.clearAll();
  },

  async refreshToken(): Promise<string | null> {
    const user = auth.currentUser;
    if (user) {
      const token = await user.getIdToken(true);
      await storage.setToken(token);
      return token;
    }
    return null;
  },

  onAuthChange(callback: (user: User | null) => void) {
    return onAuthStateChanged(auth, callback);
  },

  getCurrentUser(): User | null {
    return auth.currentUser;
  },
};
