# Pegilagi — Agent Onboarding

Everything a new agent needs to pick up this project cold.

---

## What this is

**Pegilagi** is an Indonesian super-app (ride-hailing, food delivery, parcel send) built with **Expo SDK 54 + React Native ~0.76 + TypeScript**. The design language is strictly **Red (#ED1C24) / White (#FFFFFF)** — Indonesian nationalistic. All UI strings are in Bahasa Indonesia.

The app is a functional prototype, not connected to real backends for booking/payment yet. The voice AI (Pegi-AI) is the flagship UX — users speak to order rides, food, or send packages.

---

## Repo layout

```
claudepegivoice/
├── pegilagi/          ← Expo app (the frontend)
│   ├── src/
│   │   ├── components/
│   │   │   ├── ai/        AIChatSheet, ConfirmationCard, ListeningWave, TypingBubble
│   │   │   ├── common/    BottomNav, SOSButton
│   │   │   ├── home/      BatikHeader, PegiAIFAB, ServiceGrid, TopBar
│   │   │   └── sos/       CircularCountdown, SOSModal
│   │   ├── design/
│   │   │   └── tokens.ts  ← single source of truth for all colors, fonts, spacing
│   │   ├── hooks/
│   │   │   └── useSpeechToText.ts
│   │   ├── navigation/
│   │   │   └── AppNavigator.tsx
│   │   ├── screens/
│   │   │   ├── HomeScreen.tsx
│   │   │   ├── ActivityScreen.tsx
│   │   │   ├── MessagesScreen.tsx
│   │   │   ├── ProfileScreen.tsx
│   │   │   ├── FoodScreen.tsx
│   │   │   ├── DeliveryScreen.tsx
│   │   │   ├── RideLocationScreen.tsx
│   │   │   ├── RideConfirmScreen.tsx
│   │   │   ├── LocationPickerScreen.tsx
│   │   │   └── ActiveTripScreen.tsx
│   │   └── config.ts      ← WS_URL (auto-detects dev machine IP)
│   ├── assets/            ← icon.png, splash-icon.png, adaptive-icon.png, favicon.png
│   └── app.json
├── backend/           ← Node.js + TypeScript WebSocket server
│   ├── src/server.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
├── scripts/
│   └── generate-assets.js  ← regenerates all PNG assets via jimp
└── progress.md             ← session-by-session build log
```

---

## Design tokens (read this before touching any style)

`src/design/tokens.ts` is the single source of truth. Never use raw hex values elsewhere.

```ts
Colors.primaryRed     = '#ED1C24'   // brand red — buttons, active states, FAB
Colors.emergencyRed   = '#D32F2F'   // SOS only — do NOT reuse decoratively
Colors.primaryWhite   = '#FFFFFF'
Colors.surfaceOffWhite = '#F9F9F9'  // screen backgrounds, card insets
Colors.textDark       = '#1A1A1A'
Colors.textMuted      = '#757575'

FontFamily: PlusJakartaSans (regular/medium/semiBold/bold)
FontSize: xs=12, sm=14, md=16, lg=18, xl=22, xxl=28
Spacing:  xs=4, sm=8, md=16, lg=24, xl=32
Radius:   sm=8, md=12, lg=16, xl=24, full=9999
MIN_TAP = 48          // minimum touch target — enforced everywhere
BOTTOM_NAV_HEIGHT = 64
```

---

## Navigation

**Lightweight state-based router** in `AppNavigator.tsx` — no React Navigation.

```ts
type Screen = 'home' | 'food' | 'delivery' | 'activeTrip' | 'ridePick' | 'rideConfirm' | 'locationPick'
```

`SOSModal` is mounted at the navigator root so it overlays every screen.

**Tab navigation** (Beranda / Aktivitas / Pesan / Profil) is handled inside `HomeScreen.tsx` via a local `activeTab` state — `ActivityScreen`, `MessagesScreen`, `ProfileScreen` render as conditional children of a `flex: 1` content View. `BottomNav` is a sibling of that View, rendered below it.

### Ride flow
```
home
 └─ ridePick (RideLocationScreen)
     ├─ locationPick (LocationPickerScreen) → back to ridePick
     └─ rideConfirm (RideConfirmScreen)
         └─ activeTrip (ActiveTripScreen)
```

Pickup/destination strings are lifted into `AppNavigator` state and passed as props.

---

## Key components

### PegiAIFAB
- `position: absolute, bottom: Spacing.md` — sits just above BottomNav
- Only rendered when `activeTab === 'home'`
- Pulse ring + bob animation when `state === 'idle'`
- Tapping opens `AIChatSheet`

### AIChatSheet
- Bottom sheet with backdrop; spring slide-up animation
- On open: starts real audio recording via `useSpeechToText`
- "Ketuk untuk berhenti" button stops recording and sends audio to backend
- State machine: `listening → processing → responding`
- Shows `TypingBubble` for AI reply, then `ConfirmationCard` for swipe-to-confirm
- Error state: shows reason + "🎙️ Coba Lagi" retry button

### SOSButton
- Two variants: `pill` (TopBar) and `fab` (ActiveTripScreen map overlay)
- Tapping opens `SOSModal` (mounted at navigator root)

### SOSModal
- `SOSState: 'armed' | 'active'` — no intermediate countdown state (removed per user feedback)
- Both slide-to-activate and hold-3s go directly to `active`

### BatikHeader
- SVG parang diamond + kawung motif at `opacity: 0.07`
- Must live inside a `overflow: hidden` View alongside `TopBar` (which has `backgroundColor: 'transparent'`)

---

## Voice STT pipeline

```
User taps FAB
 → AIChatSheet opens
 → useSpeechToText.startRecording() (expo-av HIGH_QUALITY)
 → user speaks
 → user taps "Ketuk untuk berhenti"
 → stopAndTranscribe():
     reads M4A as base64 (expo-file-system)
     → WebSocket connect to WS_URL
     → sends { type: 'transcribe', audio: base64, format: 'm4a', lang: 'id' }
     → backend: temp file → OpenAI Whisper → { type: 'transcript', text }
     → transcript shown as user bubble
     → demo AI response shown (Phase 2: replace with real Chat Completion)
     → ConfirmationCard swipe-to-confirm
```

**WS_URL resolution** (`src/config.ts`):
1. `EXPO_PUBLIC_WS_URL` env var (override for CI/prod)
2. `Constants.expoConfig.hostUri` → strips port, appends `:3001` (auto-works on physical devices via Expo Go)
3. Falls back to `ws://localhost:3001`

---

## Backend

`backend/src/server.ts` — WebSocket server on port 3001.

### Protocol
| Direction | Message |
|---|---|
| Client → Server | `{ type: 'transcribe', audio: string (base64), format: string, lang: string }` |
| Server → Client | `{ type: 'transcript', text: string }` |
| Server → Client | `{ type: 'error', message: string }` |

### Running
```bash
cd backend
cp .env.example .env     # add OPENAI_API_KEY
npm install
npm run dev              # tsx watch — hot reload
```

### Extending
Add new `type` handlers in the `ws.on('message')` block. The handler pattern is `async function handleXxx(ws, req)`. See `handleTranscribe` as the reference.

---

## Known issues / tech debt

| Item | File | Notes |
|---|---|---|
| `CircularCountdown` mode `'countdown'` | `src/components/sos/CircularCountdown.tsx` | Unused since SOSModal `'counting'` state was removed. Safe to delete. |
| Demo AI response | `AIChatSheet.tsx` | `DEMO_RESPONSE` is a hardcoded string. Phase 2: call backend with transcript for real Chat Completion. |
| Mock reverse geocode | `LocationPickerScreen.tsx` | `MOCK_ADDRESSES` rotates 5 strings. Replace `handleRegionChangeComplete` with a real geocoding API call. |
| Demo order data | `ActivityScreen.tsx`, `MessagesScreen.tsx` | All stubs — wire to backend REST API when ready. |
| Profile data | `ProfileScreen.tsx` | Hardcoded "Budi Santoso". Wire to auth/user endpoint. |
| ConfirmationCard swipe | `AIChatSheet.tsx` | `onConfirm` only logs. Phase 3: trigger actual ride booking via backend. |

---

## Accessibility rules (do not break)

- All `TouchableOpacity` must have `accessibilityRole`, `accessibilityLabel`
- `accessibilityRole` on `View`/`Animated.View` must be from the native set — `"text"` and `"tabbar"` crash RCTView on Android. Use `accessible + accessibilityLabel` on Views instead.
- `BottomNav` uses `accessibilityRole="tablist"` (NOT `"tabbar"`)
- Decorative elements: `accessibilityElementsHidden`, `importantForAccessibility="no"`
- Font size: always multiply by `Math.min(useWindowDimensions().fontScale, 1.4)`
- Minimum touch target: `minHeight: MIN_TAP` (48px) on all interactive elements

---

## What to build next

Priority order based on last conversation:

1. **Backend Phase 2** — after transcription, call OpenAI Chat Completion with the transcript and return a structured action response (ride booking, food order, etc.). Return a `{ type: 'action', ... }` message the client can parse.

2. **Real booking flow** — wire `ConfirmationCard.onConfirm` to POST a booking request to the backend. Backend creates the order and returns order ID + driver info.

3. **Auth screens** — Login + Register screens. JWT-based. `AppNavigator` should check auth state on launch and redirect accordingly.

4. **REST API** — backend endpoints for: orders (GET /orders), user profile (GET /me, PATCH /me), payment (POST /topup).

5. **Real geocoding** — replace `MOCK_ADDRESSES` in `LocationPickerScreen` with a call to Google Maps Geocoding API or OpenStreetMap Nominatim on the backend (avoid exposing API keys in the client).

6. **Push notifications** — `expo-notifications` for driver arrival, order status updates.

7. **Cleanup** — delete unused `CircularCountdown 'countdown'` mode.
