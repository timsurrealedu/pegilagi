# Pegilagi Setup Guide

This document outlines the steps to get the **Pegilagi** super-app running on your local machine for development and testing.

## 1. Prerequisites
Ensure you have the following installed on your system:
- **Node.js** (v20+ recommended)
- **npm** (v10+)
- **Expo Go** app (installed on your mobile device)

## 2. Clone and Install
1. Clone the repository to your machine.
2. Install dependencies for both the frontend and backend:
   ```bash
   # Frontend
   cd pegilagi
   npm install

   # Backend
   cd ../backend
   npm install
   ```

## 3. Backend Configuration
The backend requires an OpenAI API key for AI features.
1. Copy the example environment file:
   ```bash
   cd backend
   cp .env.example .env
   ```
2. Open `.env` and add your **OpenAI API Key**:
   ```
   OPENAI_API_KEY=your_sk_key_here
   PORT=3001
   ```
   *Note: Ensure your OpenAI account has an active billing setup to avoid `429` quota errors.*

## 4. Starting the Application
You need to run the backend and frontend simultaneously.

### Start the Backend
Open a terminal in the `/backend` directory:
```bash
npm run dev
```

### Start the Frontend (Expo)
Open a terminal in the `/pegilagi` directory:
```bash
npx expo start --clear
```

## 5. Connecting Your Device
1. Once the Expo server is running, the terminal will display a connection URL (e.g., `exp://192.168.x.x:8081`).
2. Open the **Expo Go** app on your physical mobile device.
3. Enter the URL displayed in your terminal (or scan the QR code if visible) to connect to the development server.

## 6. Troubleshooting
*   **500 Errors:** If you see 500 errors, check the backend logs for `[geocode]` or `[transcribe]` errors, which often indicate API key issues or network connectivity problems with external APIs.
*   **Connection Timeout:** Ensure your mobile device and your computer are on the same local network.
*   **Voice STT Issues:** If transcription is inaccurate, ensure you are in a quiet environment. The app is optimized for 16kHz audio input.
