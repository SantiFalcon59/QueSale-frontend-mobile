# QueSale Mobile

Aplicación móvil de QueSale desarrollada con React Native (Expo).

## Requisitos

- Node.js 18+
- npm o yarn
- Expo CLI (`npm install -g expo-cli`)
- Para desarrollo en dispositivo físico: Expo Go app (iOS/Android)
- Para desarrollo en emulador: Android Studio o Xcode

## Instalación

```bash
cd mobile
npm install
```

## Configuración

1. Copia el archivo `.env` y completa las variables de Firebase:

```bash
cp .env .env.local
```

2. Edita `.env.local` con tus credenciales de Firebase:

```
EXPO_PUBLIC_FIREBASE_API_KEY=tu_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=tu_auth_domain
EXPO_PUBLIC_FIREBASE_PROJECT_ID=tu_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=tu_storage_bucket
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=tu_app_id
```

## Desarrollo

### Iniciar el servidor de desarrollo

```bash
npm start
```

Esto abrirá el Metro bundler. Desde ahí podés:

- Presionar `a` para abrir en Android
- Presionar `i` para abrir en iOS
- Presionar `w` para abrir en web
- Escanear el código QR con Expo Go en tu dispositivo

### Comandos específicos

```bash
# Android
npm run android

# iOS
npm run ios

# Web
npm run web
```

## Estructura del Proyecto

```
mobile/
├── app/                    # Rutas de Expo Router
│   ├── (auth)/            # Pantallas de autenticación
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── verify-email.tsx
│   ├── (tabs)/            # Navegación principal con tabs
│   │   ├── index.tsx      # Feed
│   │   ├── explore.tsx    # Explorar/Mapa
│   │   ├── tickets.tsx    # Mis entradas
│   │   └── profile.tsx    # Perfil
│   ├── event/
│   │   └── [id].tsx       # Detalle de evento
│   └── _layout.tsx        # Layout raíz
├── components/            # Componentes reutilizables
├── contexts/              # Contextos de React
│   └── AuthContext.tsx
├── services/              # Servicios de API
│   ├── api.ts
│   └── auth.ts
├── utils/                 # Utilidades
│   ├── constants.ts
│   ├── storage.ts
│   └── formatters.ts
└── assets/                # Imágenes, fuentes, etc.
```

## Funcionalidades Implementadas

### Fase 1 - Autenticación
- ✅ Login con email/password
- ✅ Registro de usuarios
- ✅ Verificación de email
- ✅ Persistencia de sesión
- ✅ Cierre de sesión

### Fase 2 - Navegación y Feed
- ✅ Navegación por tabs
- ✅ Feed de eventos con scroll
- ✅ Tarjetas de eventos
- ✅ Pull-to-refresh

### Fase 3 - Explorar y Filtros
- ✅ Búsqueda de eventos
- ✅ Filtros por categoría
- ✅ Lista de eventos filtrados

### Fase 4 - Detalle de Evento
- ✅ Vista completa del evento
- ✅ Información de fecha, ubicación, asistentes
- ✅ Botón de guardar evento
- ✅ Compra de entradas

### Fase 5 - Tickets
- ✅ Lista de entradas compradas
- ✅ Información del ticket
- ✅ Botón para ver QR (pendiente de implementación)

### Fase 6 - Perfil
- ✅ Vista de perfil de usuario
- ✅ Estadísticas básicas
- ✅ Menú de opciones
- ✅ Cierre de sesión

## Próximos Pasos

- [ ] Integración de mapa interactivo
- [ ] Chat en tiempo real con Socket.io
- [ ] Escaneo de QR con cámara
- [ ] Notificaciones push
- [ ] Compartir eventos
- [ ] Creación simplificada de eventos
- [ ] Reviews y comentarios
- [ ] Selección de intereses

## Backend

Esta aplicación se conecta al backend de QueSale que debe estar corriendo en:
- Desarrollo: `http://localhost:3000`
- Producción: Configurar en `utils/constants.ts`

## Licencia

Propiedad de QueSale
