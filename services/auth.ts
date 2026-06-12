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
import { api, uploadProfilePhoto } from './api';
import { storage } from '../utils/storage';
import Constants from 'expo-constants';

let GoogleSignin: any;

try {
  if (Platform.OS !== 'web' && Constants.appOwnership !== 'expo') {
    GoogleSignin = require('@react-native-google-signin/google-signin').GoogleSignin;
  }
} catch (error) {
  console.warn('[AUTH] GoogleSignin native module not found, probably running in Expo Go.');
}

const firebaseConfig = {
  apiKey: Constants.expoConfig?.extra?.firebaseApiKey || process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: Constants.expoConfig?.extra?.firebaseAuthDomain || process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || 'quesale-474c5.firebaseapp.com',
  projectId: Constants.expoConfig?.extra?.firebaseProjectId || process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'quesale-474c5',
  storageBucket: Constants.expoConfig?.extra?.firebaseStorageBucket || process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || 'quesale-474c5.appspot.com',
  messagingSenderId: Constants.expoConfig?.extra?.firebaseMessagingSenderId || process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '388984905641',
  appId: Constants.expoConfig?.extra?.firebaseAppId || process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

console.log("DEBUG: Full Expo Constants Extra:", JSON.stringify(Constants.expoConfig?.extra, null, 2));
console.log("DEBUG: EXPO_PUBLIC_FIREBASE_API_KEY from process.env:", process.env.EXPO_PUBLIC_FIREBASE_API_KEY);
console.log("DEBUG: Final firebaseConfig:", JSON.stringify(firebaseConfig, null, 2));

if (getApps().length === 0) {
  try {
    console.log("DEBUG: Initializing Firebase...");
    initializeApp(firebaseConfig);
    console.log("DEBUG: Firebase initialized successfully.");
  } catch (e: any) {
    console.error("DEBUG: Firebase init CRASH:", e);
    console.error("DEBUG: Stack Trace:", e.stack);
  }
}

const auth = getAuth();

// Configure Google Sign-In
if (GoogleSignin) {
  const webClientId = process.env.EXPO_PUBLIC_WEB_CLIENT_ID;
  if (webClientId) {
    try {
      GoogleSignin.configure({
        webClientId,
        offlineAccess: true,
        forceCodeForRefreshToken: true,
      });
    } catch (error) {
      console.error('[AUTH] GoogleSignin.configure error:', error);
    }
  } else {
    console.warn('[AUTH] Warning: EXPO_PUBLIC_WEB_CLIENT_ID is not defined. Google Sign-In will not work natively.');
  }
}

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
