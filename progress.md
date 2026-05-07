# Pegilagi — Build Progress

---

## Session 1 — Home Screen Scaffold
**Date:** 2026-05-07

### What was built
- Initialized **Expo + TypeScript** project (`pegilagi/`)
- Installed: `expo-linear-gradient`, `expo-haptics`, `expo-blur`, `expo-font`, `@expo-google-fonts/plus-jakarta-sans`, `react-native-safe-area-context`, `react-native-screens`

#### Design system (`src/design/tokens.ts`)
- Single source of truth for all colors, typography, spacing, border radii
- `Colors.emergencyRed` (`#D32F2F`) isolated — only the SOS button may use it
- `MIN_TAP = 48` constant enforced on every interactive element (WCAG / PRD §5)
- `BOTTOM_NAV_HEIGHT = 64` shared constant keeps FAB and nav in sync

#### Components
| File | Description |
|---|---|
| `src/components/home/TopBar.tsx` | Greeting, location pill (red text + shadow), SOS pill button |
| `src/components/home/ServiceGrid.tsx` | Pegi-Ride / Pegi-Food / Pegi-Send cards with red accent bar |
| `src/components/home/PegiAIFAB.tsx` | Floating red mic button, animated pulse ring (heartbeat, PRD §2.3), bob animation |
| `src/components/common/BottomNav.tsx` | 4-tab bar (Home / Activity / Messages / Profile), active red indicator |
| `src/screens/HomeScreen.tsx` | Assembles all components; ScrollView + fixed nav + floating FAB |
| `App.tsx` | Font loading, `SafeAreaProvider`, `StatusBar` wiring |

#### Accessibility (PRD §5)
- Every `TouchableOpacity` has `accessibilityRole`, `accessibilityLabel`, `accessibilityHint`
- Font size scaled via `useWindowDimensions().fontScale` (capped at 1.4–1.5×)
- Pulse ring and decorative elements marked `accessibilityElementsHidden`
- SOS button has `accessibilityLiveRegion="polite"`

---

## Session 2 — AI Conversation States (Pegi-AI)
**Date:** 2026-05-07

### What was built

#### New components (`src/components/ai/`)
| File | Description |
|---|---|
| `ListeningWave.tsx` | 7-bar animated equalizer; red / semi-transparent bars at staggered phases; stops cleanly when `active=false` |
| `TypingBubble.tsx` | AI message bubble with character-by-character typing effect (28ms/char default), blinking cursor, slide-in spring animation |
| `ConfirmationCard.tsx` | Swipe-to-confirm card (PRD §4 Flow 1); `PanResponder` drag thumb, 65% threshold triggers haptic + confirm callback; left-border red accent |
| `AIChatSheet.tsx` | Full bottom sheet: backdrop blur, spring slide-up, internal state machine (`listening → processing → responding`), auto-scrolling `ScrollView`, skeleton shimmer lines for processing state |

#### State machine flow (matches PRD §3.2 & §4 Flow 1)
```
FAB tap
  → sheet slides up
  → ListeningWave plays (2.2s)
  → User transcript bubble appears
  → Skeleton shimmer (1.4s)
  → TypingBubble renders AI reply
  → ConfirmationCard slides in
  → User swipes thumb → haptic success → confirm callback
```

#### HomeScreen updates
- Replaced local `aiState` toggle with `chatOpen: boolean`
- `AIChatSheet` mounted at root level (above nav) so it overlays everything
- `PegiAIFAB` reflects `listening` state while sheet is open

---

---

## Session 3 — Accessibility / Runtime Bug Fixes
**Date:** 2026-05-07

### Fixes applied (Expo Go QR scan errors)
| File | Problem | Fix |
|---|---|---|
| `BottomNav.tsx` | `accessibilityRole="tabbar"` — invalid RN value, crashed `RCTView` on Android | Changed to `"tablist"` |
| `HomeScreen.tsx` | `accessibilityRole="scrollbar"` on `ScrollView` — wrong semantic | Changed to `"none"` |
| `TypingBubble.tsx` | `accessibilityRole="text"` on `Animated.View` — View rejected it at runtime | Replaced with `accessible` prop only |
| `AIChatSheet.tsx` | Same `"text"` role on a plain `View` (user bubble) | Replaced with `accessible` prop only |
| `AIChatSheet.tsx` | Unused `BlurView` import from `expo-blur` | Removed |
| `AIChatSheet.tsx` | `pointerEvents` as direct prop on `Animated.View` (deprecated) | Moved into `style` object |

**Rule learned:** `accessibilityRole` on `View`/`Animated.View` only accepts the native platform set; `"text"` and `"tabbar"` are not in it. Use `accessible + accessibilityLabel` on Views; `accessibilityRole="text"` is only safe on native `<Text>` elements.

---

---

## Session 4 — SOS Modal, Food Screen, Active Trip Map, Navigation
**Date:** 2026-05-07

### Installed
- `react-native-svg` — circular progress arc for SOS hold/countdown
- `react-native-maps` — trip map with custom styling
- `@react-navigation/native` + `@react-navigation/native-stack` + `react-native-gesture-handler` — navigation (using lightweight state navigator for now)

### New components & screens

| File | Description |
|---|---|
| `src/components/sos/CircularCountdown.tsx` | SVG arc progress ring using `strokeDashoffset` animation; dual mode: `hold` (fills up) and `countdown` (drains) |
| `src/components/sos/SOSModal.tsx` | Full-screen red emergency modal with 3 states: `armed → counting → active`. Both activation paths: slide-to-alert (`PanResponder`) and hold-for-3s (`PanResponder` hold animation). 5-second circular countdown with cancel. Morse-code vibration on activation. |
| `src/screens/FoodScreen.tsx` | Pegi-Food: horizontal filter chips (All / Halal / Promo / Nearby / Top Rated), `FlatList` of restaurant cards with emoji hero, rating, delivery time, halal badge, per-restaurant quantity stepper. Sticky cart bar slides up via `Animated.spring` when cart is non-empty. |
| `src/screens/ActiveTripScreen.tsx` | Pegi-Ride active trip: `react-native-maps` with custom muted map style (white roads so red route pops), animated route `Polyline`, driver/pickup/destination markers, simulated driver movement along route, driver info bottom sheet with message/call/cancel actions, floating SOS FAB. |
| `src/navigation/AppNavigator.tsx` | Lightweight state-based screen router; SOS modal mounted at root so it overlays every screen. |

### Wiring
- `HomeScreen` now accepts `onNavigate` + `onSOSPress` props
- Service grid cards navigate: Pegi-Ride → `activeTrip`, Pegi-Food → `food`
- SOS button in TopBar and ActiveTripScreen both open the root `SOSModal`

---

---

## Session 5 — SOS Simplification, Pegi-Send Wizard, Batik Header
**Date:** 2026-05-07

### SOS fix (user feedback)
Removed the redundant 5-second countdown state. `SOSState` is now just `'armed' | 'active'`. Both slide and hold go directly to active — the activation gesture IS the confirmation. Removed `countdownProgress`, `cancelCountdown`, `COUNTDOWN_SECS`, and the entire `counting` UI block. `CircularCountdown` (mode `'countdown'`) is now unused and can be pruned later.

### New files
| File | Description |
|---|---|
| `src/screens/DeliveryScreen.tsx` | Pegi-Send 3-step wizard (Sender → Recipient → Package). Step progress bar with red active indicators. `Field` component with red focus border and validation. 4-option package size grid (Small/Medium/Large/Extra). Per-size price estimate card. CTA button disabled until required fields filled. |
| `src/components/home/BatikHeader.tsx` | SVG Batik motif (parang diamond grid + kawung concentric circles) rendered at `opacity: 0.04` — decorative only, never distracts. Replaces the LinearGradient placeholder. |

### Wiring
- `HomeScreen`: replaced `LinearGradient` + TODO comment with `BatikHeader`
- `AppNavigator`: added `delivery` route → `DeliveryScreen`
- Pegi-Send card on Home now navigates to the delivery wizard

---

## Session 6 — UI Consistency Fixes (user feedback)
**Date:** 2026-05-07

### Issues resolved

**SOS button inconsistency**
- Created `src/components/common/SOSButton.tsx` — single source of truth with two variants: `pill` (TopBar inline) and `fab` (ActiveTrip map overlay). Same colors, shadow, accessibility labels everywhere.
- `TopBar.tsx` now imports `SOSButton variant="pill"` instead of its own inline implementation.
- `ActiveTripScreen.tsx` now imports `SOSButton variant="fab"` and its dead `sosFAB` styles are removed.

**Batik header invisible**
- Root cause: `BatikHeader` was `position: absolute, zIndex: 0` but `TopBar` had `backgroundColor: white` covering it entirely.
- Fix: `HomeScreen` now wraps `BatikHeader` and `TopBar` in a `<View style={styles.headerZone}>` with `overflow: hidden`. `BatikHeader` fills the zone via `absoluteFillObject`. `TopBar` has `backgroundColor: transparent` so the Batik shows through.
- Opacity bumped from 0.04 → 0.07 for development legibility.

**FAB covered by scroll content / ghostly skeleton cards**
- Root cause: `scroll: { zIndex: 1 }` stacked the ScrollView above the absolute-positioned FAB.
- Fix: removed `zIndex` from scroll style — React Native's natural paint order (FAB is later in the tree) handles stacking correctly.
- Replaced 3 empty `opacity: 0.7` skeleton boxes with real `NEARBY_STUB` content cards (emoji thumbnail, name, subtitle, rating).
- Increased `paddingBottom` from `BOTTOM_NAV_HEIGHT + 96` → `+ 120` to fully clear the FAB.

---

## Session 7 — Full Indonesian Translation + Pegi-Ride 3-Screen Flow
**Date:** 2026-05-07

### All-screen Indonesian translation
Every user-visible English string replaced across the entire app:
| File | Key changes |
|---|---|
| `BottomNav.tsx` | Tab labels: Beranda / Aktivitas / Pesan / Profil |
| `TopBar.tsx` | Greeting: Selamat pagi/siang/malam; location hint: Ketuk untuk atur lokasi |
| `ServiceGrid.tsx` | Section: "Layanan Kami"; sublabels: Transportasi / Pesan Makan / Kirim Paket |
| `PegiAIFAB.tsx` | Label: "Bicara dengan Pegi-AI" |
| `AIChatSheet.tsx` | Demo transcript & response in Indonesian; state labels: Mendengarkan/Memproses/Membalas/Siap |
| `ConfirmationCard.tsx` | "Terkonfirmasi!" / "Geser untuk [label] ›" |
| `SOSModal.tsx` | Darurat / Bantuan Sedang Menuju / Saya Aman — Tutup / Geser Untuk Aktifkan / Tahan 3 Detik |
| `ActiveTripScreen.tsx` | Status: "Driver sedang menuju lokasimu" / "Driver sudah tiba!"; actions: Pesan/Hubungi/Batalkan |
| `FoodScreen.tsx` | All filter chips, cart bar, accessibility labels |
| `DeliveryScreen.tsx` | Steps: Pengirim/Penerima/Paket; package sizes; form labels; CTA |
| `HomeScreen.tsx` | Promo banner; section "Populer di Sekitarmu"; NEARBY_STUB: "Tersedia Sekarang", "3 driver terdekat", "X mnt" |

### New screens — Pegi-Ride 3-step flow
| File | Description |
|---|---|
| `src/screens/RideLocationScreen.tsx` | Step 1: Pickup + destination TextInputs, recent destinations FlatList, "Cari Driver 🔍" CTA (disabled until both fields filled). Passes pickup + destination strings to next screen. |
| `src/screens/RideConfirmScreen.tsx` | Step 2: Route summary card, service type selector (Reguler Rp 15.000 / Ekspres Rp 22.000), payment method (Tunai / Pegi-Pay / QRIS), fare breakdown card (base + app fee + total), "Pesan Sekarang 🏍️" CTA. |

### Navigator wiring
- `AppNavigator.tsx`: Added `'ridePick' | 'rideConfirm'` to `Screen` type; added `ridePickup` / `rideDest` state to pass location strings between screens; full render chain: `ridePick → rideConfirm → activeTrip`.
- `HomeScreen.tsx`: Pegi-Ride card now navigates to `'ridePick'` instead of jumping straight to `'activeTrip'`.

---

---

## Session 8 — Ride Confirm Tweaks + Location Map Picker
**Date:** 2026-05-07

### RideConfirmScreen changes
- Removed "Biaya aplikasi Rp 1.000" row — total now equals base fare directly
- Added `💚 100% ongkos langsung ke driver` note below total row
- CTA bar price now derives from `selected.price` (no hardcoded inflated values)

### LocationPickerScreen (new)
- Full-screen `react-native-maps` with a fixed center crosshair pin (📍 pickup / 🏁 destination)
- Floating white search card: text input + 8-suggestion FlatList (Jakarta landmarks)
- Tapping a suggestion confirms immediately and returns to RideLocationScreen
- "Gunakan titik di peta" shortcut at top of suggestion list
- Bottom sheet shows mock-reverse-geocoded address + "Konfirmasi Lokasi ✓" button
- Dragging the map rotates through 5 mock street addresses (production: replace with real geocoding API)

### RideLocationScreen rewrite
- Replaced `TextInput` fields with tappable `TouchableOpacity` rows → tapping navigates to `LocationPickerScreen`
- Now fully controlled (props: `pickup`, `destination`) — no local state
- New props: `onPickupPress`, `onDestinationPress`, `onRecentSelect`
- Recent destinations still tap-to-select directly (no map needed)

### AppNavigator additions
- Added `'locationPick'` to `Screen` type
- Tracks `locationPickMode: 'pickup' | 'destination'`
- `handleLocationConfirm` routes back to `ridePick` and sets the correct field

---

## Session 9 — Bottom Nav Tabs: Aktivitas, Pesan, Profil
**Date:** 2026-05-07

### New screens
| File | Description |
|---|---|
| `src/screens/ActivityScreen.tsx` | Order history with filter chips (Semua/Pegi-Ride/Pegi-Food/Pegi-Send), 7 stub orders, color-coded status badges (Selesai/Dibatalkan/Aktif), empty state |
| `src/screens/MessagesScreen.tsx` | Thread list (5 conversations) with online dot + unread badge; tapping opens a real chat view with message bubbles, inline text input, and send button — messages persist within session |
| `src/screens/ProfileScreen.tsx` | User card (avatar, name, phone, rating, member since), Pegi-Pay red balance card (Isi Saldo / Transfer), stats row (47 rides / 31 food / 12 send), 5 sectioned menus, Keluar with confirmation alert |

### HomeScreen restructure
- `content: { flex: 1 }` View wraps all tab content above BottomNav
- `BottomNav` rendered as a sibling OUTSIDE the content View — clean separation
- `PegiAIFAB` and `AIChatSheet` only mounted when `activeTab === 'home'`
- Tab switching: `ActivityScreen`, `MessagesScreen`, `ProfileScreen` rendered conditionally

---

## Session 10 — Real STT via WebSocket + Splash/Icon + FAB Fix
**Date:** 2026-05-07

### Speech-to-text via WebSocket
- **`src/hooks/useSpeechToText.ts`**: `expo-av` HIGH_QUALITY recording → base64 encode via `expo-file-system` → WebSocket to backend → Whisper transcript returned
- **`src/config.ts`**: Auto-detects dev machine IP from `Constants.expoConfig.hostUri` — physical devices work without any `.env` config
- **`AIChatSheet.tsx`**: Real recording starts after sheet slide-in animation; "Ketuk untuk berhenti" stop button; error reason surfaced in chat bubble; "🎙️ Coba Lagi" retry button

### Backend (`backend/`)
- Node.js + TypeScript WebSocket server (`ws` library)
- Receives `{ type: 'transcribe', audio: base64, format, lang }` → writes temp file → OpenAI Whisper API (`language: 'id'`) → returns `{ type: 'transcript', text }`
- Dev: `npm run dev` (tsx watch); Prod: `npm run build && npm start`
- Copy `.env.example` → `.env`, add `OPENAI_API_KEY`

### Splash + Icon
- `app.json`: splash `backgroundColor: "#ED1C24"`, Android adaptive icon `backgroundColor: "#ED1C24"`
- `NSMicrophoneUsageDescription` (iOS) + `android.permission.RECORD_AUDIO` added
- `expo-av` plugin added for automatic permission registration
- `scripts/generate-assets.js`: generates all 4 assets (icon/adaptive-icon/splash-icon/favicon) as red/white branded PNGs via `jimp` — already executed, assets in place

### FAB position fix
- Root cause: `bottom: BOTTOM_NAV_HEIGHT + Spacing.md` double-counted the nav height after BottomNav was moved outside the content View
- Fix: `bottom: Spacing.md` (16px) — FAB now sits correctly just above the nav bar
- `ScrollView paddingBottom`: reduced from `BOTTOM_NAV_HEIGHT + 120` to `140`

---

---

## Session 11 — Backend Phase 2: OpenAI Chat Completions & REST APIs
**Date:** 2026-05-07

### What was built
- **OpenAI Chat Completions integration:** Added a prompt in `backend/src/server.ts` to process STT transcripts and generate structured action responses (e.g. `ride` intent, `pickup`, `dropoff`, `price`).
- **REST APIs (Express):** Migrated backend to use Express, serving REST endpoints (`GET /me`, `PATCH /me`, `POST /topup`, `GET /orders`, `POST /orders`) alongside the existing WebSocket STT functionality.
- **Frontend Real Booking:** Wired `AIChatSheet` to `POST` the real booking request to `/orders` upon user confirmation, updating the UI accordingly.

---

## Session 12 — Auth, Geocoding, Cleanup & Push Notifications
**Date:** 2026-05-07

### What was built
- **Real Geocoding via Nominatim:** Created `/geocode` in the backend to proxy to OpenStreetMap's Nominatim API. Updated `LocationPickerScreen` to fetch real reverse-geocoded addresses instead of cycling mock addresses.
- **Auth Flow:** Added `LoginScreen` with a simulated phone + OTP login flow. Wired `AppNavigator` to handle JWT tokens stored in `AsyncStorage`, completely gating the app to authenticated users.
- **Profile Logout:** Connected the "Keluar" button in `ProfileScreen` to trigger a logout, destroying the token and redirecting to `LoginScreen`.
- **Push Notifications:** Installed `expo-notifications` and created `useNotifications.ts`. Added a hook in `AppNavigator` to schedule a simulated "Driver Telah Tiba!" push notification 5 seconds after transitioning to `activeTrip`.
- **SOS Cleanup:** Removed the unused `countdown` mode from `CircularCountdown.tsx` following the UI simplification in Session 5.

## Up Next
- All primary onboarding tasks are complete! The prototype is fully functional with STT, AI intent processing, REST APIs, real geocoding, authentication, and push notifications.
