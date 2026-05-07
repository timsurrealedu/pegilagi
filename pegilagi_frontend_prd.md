# Front-End Product Design & Requirements Document (PRD)
**Project Name:** Pegilagi  
**Document Version:** 1.0  
**Platform:** Mobile Application (iOS & Android Native / Cross-Platform)  
**Primary Language:** English / Indonesian (Localized)

---

## 1. Product Overview
**Pegilagi** is a modern, ultra-accessible super-app providing daily essential services: Motorcycle Transport (Pegi-Ride), Food Delivery (Pegi-Food), and Package Delivery (Pegi-Send). 

**Design Ethos:** Modern, Nationalistic, and Inclusive. 
The app is built around a patriotic **Red and White** color palette, symbolizing courage and purity (inspired by the Indonesian flag), paired with clean, modern UI patterns. The core philosophy is "Usable for Everyone"—from Gen-Z users to the elderly, requiring high contrast, legible typography, and intuitive voice-driven AI interactions.

---

## 2. Design System & UI/UX Guidelines

### 2.1 Color Palette
* **Primary Red:** `#ED1C24` (Used for primary buttons, active states, key branding elements)
* **Primary White:** `#FFFFFF` (Used for backgrounds, cards, primary text on red backgrounds)
* **Surface Off-White:** `#F9F9F9` (Used for app backgrounds to make white cards pop)
* **Text Dark:** `#1A1A1A` (Used for main headings and body text for optimal contrast)
* **Text Muted:** `#757575` (Used for secondary descriptions, placeholders)
* **Emergency / Alert:** `#D32F2F` (Deep red, strictly reserved for the SOS/Emergency button and error states)

### 2.2 Typography
* **Font Family:** *Inter* or *Plus Jakarta Sans* (Modern, geometric, highly legible at small and large sizes).
* **Accessibility Scaling:** Full support for OS-level Dynamic Type. Minimum tap target size must be `48x48 dp`.

### 2.3 Nationalistic & Modern UI Accents
* **Micro-interactions:** Heartbeat/pulse animations on the AI button.
* **Visual Motifs:** Subtle, modern geometric patterns (inspired by Batik or national motifs) used exclusively in header backgrounds at 3-5% opacity so as not to distract from core usability.

---

## 3. Core Features & Front-End Modules

### 3.1. Home Screen (The Hub)
* **Top Bar:** User greeting, current location selector (Red text on White background with drop-shadow), and the persistent **Emergency (SOS)** button pinned to the top right.
* **AI Command Center:** A prominent, floating conversational search bar ("Talk to Pegi-AI") centered at the top or floating at the bottom above the nav bar. Includes a pulsing microphone icon.
* **Service Grid:** Large, highly recognizable icons for:
    * 🏍️ **Transport** (Pegi-Ride)
    * 🍔 **Food** (Pegi-Food)
    * 📦 **Delivery** (Pegi-Send)
* **Bottom Navigation:** Home | Activity | Messages | Profile.

### 3.2. AI Conversational Ordering System ("Pegi-AI")
* **Concept:** A multimodal AI assistant capable of processing complex, natural language requests (e.g., "I want a motorcycle to the national monument, and order 2 boxes of martabak to my house").
* **UI States:**
    * *Idle:* White microphone icon inside a red circular FAB.
    * *Listening:* Fluid, audio-reactive red and white wave animations. 
    * *Processing:* Skeleton loading states for cards dynamically generating based on the prompt.
    * *Responding (Human-like):* The AI responds with natural, conversational text (e.g., *"Got it! I've found a driver 2 minutes away. Should I confirm?"*). Text is rendered with a typing effect.
* **Confirmation UI:** The AI generates actionable UI cards *inside* the chat interface. Instead of navigating to a new page, the user sees a "Confirm Trip" or "Checkout Food" mini-card directly in the chat stream.

### 3.3. The Emergency / SOS Feature
* **Visibility:** Accessible from *every* screen via the top-right corner, and as a massive floating widget during active trips.
* **Activation UX:** To prevent accidental presses, the user must **Slide to Activate** (a slider with a distinct tactile haptic feedback pattern) or **Hold for 3 Seconds** (accompanied by a circular filling animation).
* **Triggered State UI:** * Screen dims, prominent red alert modal appears.
    * Immediate countdown (5 seconds to cancel).
    * Auto-shares live GPS location to pre-selected emergency contacts and local authorities.
    * Loud audio cue overrides media volume (if enabled in settings).

### 3.4. Service Modules
* **Transport (Motorcycle):**
    * Interactive map (Google Maps / Mapbox) with custom Red/White map styling.
    * Smooth polyline drawing for routes.
    * Bottom sheet for fare estimation, driver details, and payment method.
* **Food:**
    * Rich image carousels for restaurants.
    * Filter chips (Halal, Promo, Distance).
    * Sticky bottom cart bar summarizing items and total price.
* **Delivery:**
    * Form-heavy interface. Requires step-by-step wizard UI (Sender Details -> Recipient Details -> Package Size).
    * Clear validation states with red outlines and descriptive error messages.

---

## 4. User Flows

### Flow 1: Voice Ordering via Pegi-AI
1. User taps the AI Microphone FAB on the Home Screen.
2. Bottom sheet expands; UI displays listening waves.
3. User says: "Get me a bike from Grand Indonesia to Sudirman."
4. AI transcribes text in real-time.
5. AI processes and replies (audio + text): "Sure thing! A Pegi-Ride will cost Rp 15.000 and arrive in 3 minutes. Swipe to book."
6. A custom "Quick Book" card appears in the chat.
7. User swipes the button on the card; UI transitions to the Active Trip Map screen.

### Flow 2: Triggering the Emergency Button
1. User is on an active trip. They feel unsafe and tap the 'SOS' icon on the map overlay.
2. A red modal slides up: "Emergency Mode. Slide right to alert authorities and contacts."
3. User slides the toggle.
4. Heavy haptic vibration triggers. A 5-second countdown circle appears (allows cancellation).
5. Post-countdown, UI shifts to a high-contrast "Tracking Active" screen. A human-like AI voice reassures the user: "Help is on the way. Your location is being broadcasted."

---

## 5. Accessibility (a11y) & Usability ("Usable for Everyone")
* **Screen Reader Optimization:** All interactive elements must have descriptive `aria-labels` (or native equivalents like `contentDescription` in Android / `accessibilityLabel` in iOS).
* **High Contrast Mode:** The Red (`#ED1C24`) and White (`#FFFFFF`) palette inherently supports high contrast. Ensure all text on gray backgrounds meets WCAG 2.1 AA standards (4.5:1 ratio).
* **Fat-Finger Friendly:** Touch targets will be deliberately oversized to assist elderly users and users on moving vehicles.
* **Plain Language:** All AI responses and app copy will use BIPA Level 1/2 equivalent Indonesian/English to ensure absolute clarity.

---

## 6. Front-End Technical Architecture Recommendations
* **Framework:** React Native or Flutter (for maintaining a unified UI across iOS and Android while keeping performance high).
* **State Management:** Redux Toolkit or Zustand (React) / Riverpod (Flutter) for managing complex states like the AI conversation history and live GPS tracking.
* **Maps Integration:** Custom map styling to match the brand.
* **Animation Library:** Lottie (for complex illustrations like the AI listening waves) and React Native Reanimated / Flutter Animations for 60fps page transitions and bottom sheets.
* **AI Integration:** WebSockets for real-time streaming of speech-to-text and text-to-speech to ensure the AI feels incredibly fast and human.

---
*End of Document*
