# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v56.0.0/ before writing any code.

# Known Issues

## API URL � no trailing `/api`
All routes in `services/api.ts` start with `/api/` (e.g. `/api/events`). The `API_URL` must NOT include `/api` or you get `https://host.com/api/api/events`.

`.env`:
- Dev: `EXPO_PUBLIC_API_URL=http://localhost:3000`
- Prod: `EXPO_PUBLIC_API_URL=https://quesale.splindux.com`

Fallback in `utils/constants.ts` follows the same pattern.

## Auth screens are modal overlays
Auth screens (login, register, verify-email) are presented as modals over the tab bar. The tab bar remains visible underneath. Close via the ? button in the modal header or `router.back()`.

- `router.push('/(auth)/login')` � opens the auth modal
- `router.back()` � dismisses the modal after successful auth

## Google Sign-In on web
Uses `signInWithPopup` from Firebase Auth Web SDK. Best tested on `http://localhost:8081` with the local backend running. The button shows a Google favicon icon.

## CORS
Backend CORS is configured in `backend/src/config/index.js` to allow `http://localhost:5082`, `https://quesale.splindux.com`, plus any origins in `.env` `CORS_ORIGIN`. The server must be restarted after config changes.

## API URL
- `.env`: `EXPO_PUBLIC_API_URL=https://quesale.splindux.com`
- `constants.ts` fallback (prod): `https://quesale.splindux.com`
- `constants.ts` fallback (dev): `http://localhost:3000`

`.env` changes require `npx expo start --web --clear` to pick up.

## Mobile auth inside tabs (mobile only)
On mobile, auth screens (login, register, verify-email) are rendered INSIDE the tab navigator via re-exports in `app/(tabs)/*.tsx`. This keeps the tab bar visible while on auth screens.
- Web: auth screens use `presentation: 'modal'` over tabs
- Mobile: auth screens push within tabs using `router.push('/(tabs)/login')` etc.
- Navigation links in auth screens use a platform-aware `AUTH_PREFIX` constant.

## ExpoSecureStore on web
`storage.ts` now has a `Platform.OS === 'web'` fallback to AsyncStorage. This prevents the `expo-secure-store` "is not a function" error on web.

## TypeScript check
`npx tsc --noEmit` � run this before committing.

## Profile redirect
When not authenticated, the Profile tab pushes `/(auth)/login` as a modal via `useEffect` in `profile.tsx`.

## Community feature
- Backend: `GET /api/community/search?q=&type=all` � public search users + organizers
- Backend: `POST /api/community/users/:userId/follow` � follow user
- Backend: `DELETE /api/community/users/:userId/follow` � unfollow user
- Backend: `GET /api/community/users/:userId/followers` � get followers
- Backend: `GET /api/community/users/:userId/following` � get following
- Backend: `GET /api/community/recommendations` � get recommendations
- Prisma: `UserFollower` model added � run `npx prisma db push` before using
- Mobile: New `(tabs)/community.tsx` screen with Feed / Explorar / Siguiendo tabs
- Mobile: `TAB_CONFIG` in `_layout.tsx` updated with "Comunidad" tab between Mapa and Perfil
- Mobile: `api.ts` has community methods (search, follow, etc.)
- Web: `Sidebar.tsx` updated with "Comunidad" nav link to `/communities`
- Web: `Communities.tsx` rewritten with search + user/organizer cards

## Android Google Maps
`app.json` now has `expo-build-properties` plugin with `ANDROID_MAPS_API_KEY` for Google Maps on Android. Run `npx expo prebuild --clean` before native builds.

## Web-style italics
`TYPOGRAPHY['headline-xl']` and `TYPOGRAPHY['headline-lg']` now have `fontStyle: 'italic'` to match the web frontend's italic titles.

## Shadow constants
`SHADOWS` object in `constants.ts` with `sm`, `md`, `lg` � uses purple-tinted shadow colors (matching web's `shadow-primary` utility classes). Uses `Platform.select` with `boxShadow` on web, `shadow*` on native.

## Shadow* deprecation on web
`shadowColor`/`shadowOffset`/`shadowOpacity`/`shadowRadius` are deprecated on web in favor of `boxShadow`. Always use `Platform.select` when using shadow props in new code:
```ts
Platform.select({
  web: { boxShadow: '0 4px 16px rgba(115,46,228,0.15)' },
  default: { shadowColor: '...', shadowOffset: {...}, shadowOpacity: 1, shadowRadius: 16, elevation: 6 },
})
```

## .env changes require dev server restart
`EXPO_PUBLIC_*` env vars are bundled at build time via Metro. After editing `.env`, run `npx expo start --web --clear` to pick up changes.

## Image URLs (getImageUrl)
API often returns relative image paths (`/uploads/...`). Use `getImageUrl(path)` from `utils/constants.ts`:
- If path starts with `/`, prepends `API_URL`
- Otherwise returns path as-is
- Returns `null` for null/undefined input
