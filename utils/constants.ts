export const API_URL = process.env.EXPO_PUBLIC_API_URL || (__DEV__
  ? 'http://localhost:3000'
  : 'https://quesale.splindux.com');

export const WS_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/^http/, 'ws') || (__DEV__
  ? 'ws://localhost:3000'
  : 'wss://quesale.splindux.com');

const RELATIVE_PATH_RE = /^\/(?!\/)/;

export function getImageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (RELATIVE_PATH_RE.test(path)) return `${API_URL}${path}`;
  return path;
}

export const COLORS = {
  primary: '#732ee4',
  onPrimary: '#ffffff',
  primaryContainer: '#7c3aed',
  onPrimaryContainer: '#ede0ff',
  primaryFixed: '#eaddff',
  primaryFixedDim: '#d2bbff',
  onPrimaryFixed: '#25005a',
  onPrimaryFixedVariant: '#5a00c6',
  secondary: '#00dbe7',
  onSecondary: '#003640',
  secondaryContainer: '#5df1ff',
  onSecondaryContainer: '#002026',
  secondaryFixed: '#b3f5ff',
  secondaryFixedDim: '#5df1ff',
  onSecondaryFixed: '#002026',
  onSecondaryFixedVariant: '#004f58',
  tertiary: '#fface8',
  onTertiary: '#5a004e',
  tertiaryContainer: '#ffb1ea',
  onTertiaryContainer: '#49003f',
  tertiaryFixed: '#ffd6fd',
  tertiaryFixedDim: '#fbabff',
  onTertiaryFixed: '#36003e',
  onTertiaryFixedVariant: '#7c008e',
  background: '#fdf8ff',
  onBackground: '#1b1b1e',
  surface: '#fdf8ff',
  onSurface: '#1b1b1e',
  surfaceDim: '#d2d9f4',
  surfaceBright: '#fdf8ff',
  surfaceContainerLowest: '#ffffff',
  surfaceContainerLow: '#f6f2f7',
  surfaceContainer: '#f0edf1',
  surfaceContainerHigh: '#eae7ec',
  surfaceContainerHighest: '#e4e1e6',
  surfaceVariant: '#eaddff',
  onSurfaceVariant: '#4a4455',
  outline: '#7a7585',
  outlineVariant: '#ccc3d8',
  surfaceTint: '#732ee4',
  inverseSurface: '#283044',
  inverseOnSurface: '#eef0ff',
  inversePrimary: '#d2bbff',
  success: '#2E7D32',
  error: '#ba1a1a',
  onError: '#ffffff',
  errorContainer: '#ffdad6',
  onErrorContainer: '#93000a',
};

export const TYPOGRAPHY = {
  'headline-xl': { fontFamily: 'Sora_700', fontSize: 48, lineHeight: 56, fontWeight: '700' as const, letterSpacing: -0.02, fontStyle: 'italic' as const },
  'headline-lg': { fontFamily: 'Sora_700', fontSize: 32, lineHeight: 40, fontWeight: '700' as const, letterSpacing: -0.01, fontStyle: 'italic' as const },
  'headline-lg-mobile': { fontFamily: 'Sora_700', fontSize: 24, lineHeight: 32, fontWeight: '700' as const },
  'headline-md': { fontFamily: 'Sora_600', fontSize: 24, lineHeight: 32, fontWeight: '600' as const },
  'body-lg': { fontFamily: 'Sora', fontSize: 18, lineHeight: 28, fontWeight: '400' as const },
  'body-md': { fontFamily: 'Sora', fontSize: 16, lineHeight: 24, fontWeight: '400' as const },
  'label-md': { fontFamily: 'Sora_600', fontSize: 14, lineHeight: 20, fontWeight: '600' as const, letterSpacing: 0.02 },
  'code-sm': { fontFamily: 'Sora', fontSize: 13, lineHeight: 18, fontWeight: '400' as const },
};

import { Platform } from 'react-native';

export const SHADOWS = {
  sm: Platform.select({
    web: { boxShadow: '0 2px 8px rgba(115, 46, 228, 0.1)' },
    default: { shadowColor: 'rgba(115, 46, 228, 0.1)', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 3 },
  }),
  md: Platform.select({
    web: { boxShadow: '0 4px 16px rgba(115, 46, 228, 0.15)' },
    default: { shadowColor: 'rgba(115, 46, 228, 0.15)', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 16, elevation: 6 },
  }),
  lg: Platform.select({
    web: { boxShadow: '0 8px 24px rgba(115, 46, 228, 0.2)' },
    default: { shadowColor: 'rgba(115, 46, 228, 0.2)', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 1, shadowRadius: 24, elevation: 10 },
  }),
};

export const SPACING = {
  xs: 4,
  base: 8,
  sm: 12,
  md: 24,
  gutter: 24,
  margin: 32,
  lg: 40,
  xl: 64,
};

export const RADIUS = {
  sm: 4,
  DEFAULT: 8,
  lg: 12,
  xl: 16,
  '2xl': 24,
  '3xl': 40,
  full: 9999,
};

export const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800';

export const TAB_ICONS: Record<string, { active: string; inactive: string }> = {
  index: { active: 'home', inactive: 'home' },
  feed: { active: 'rss-feed', inactive: 'rss-feed' },
  explore: { active: 'explore', inactive: 'explore' },
  map: { active: 'map', inactive: 'map' },
  community: { active: 'groups', inactive: 'groups' },
  profile: { active: 'person', inactive: 'person' },
};
