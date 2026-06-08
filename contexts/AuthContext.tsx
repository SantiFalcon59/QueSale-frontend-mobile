import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { authService } from '../services/auth';
import { storage } from '../utils/storage';

interface AuthContextType {
  user: User | null;
  profile: any | null;
  loading: boolean;
  isAuthenticated: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string, username: string, photoUri?: string) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  loginWithGoogleNative: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = authService.onAuthChange(async (firebaseUser) => {
      setUser(firebaseUser);
      
      if (firebaseUser) {
        try {
          const token = await firebaseUser.getIdToken();
          await storage.setToken(token);
          const storedProfile = await storage.getUser();
          if (storedProfile) {
            setProfile(storedProfile);
          }
        } catch (error) {
          console.error('Error getting token:', error);
        }
      } else {
        setProfile(null);
        await storage.clearAll();
      }
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithEmail = async (email: string, password: string) => {
    const response = await authService.loginWithEmail(email, password);
    setProfile(response);
  };

  const registerWithEmail = async (email: string, password: string, username: string, photoUri?: string) => {
    const response = await authService.registerWithEmail(email, password, username, photoUri);
    setProfile(response);
    await refreshProfile();
  };

  const loginWithGoogle = async (idToken: string) => {
    const response = await authService.loginWithGoogle(idToken);
    setProfile(response);
    await refreshProfile();
  };

  const loginWithGoogleNative = async () => {
    const response = await authService.signInWithGoogleNative();
    setProfile(response);
    await refreshProfile();
  };

  const signOut = async () => {
    await authService.signOut();
    setUser(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    try {
      const { api } = await import('../services/api');
      const profileData = await api.getProfile();
      setProfile(profileData);
      await storage.setUser(profileData);
    } catch (error) {
      console.error('Error refreshing profile:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAuthenticated: !!user,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        loginWithGoogleNative,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
