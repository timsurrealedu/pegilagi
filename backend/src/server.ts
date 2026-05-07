import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { OpenAI } from 'openai';
import fs from 'fs';
import path from 'path';
import os from 'os';

const PORT = Number(process.env.PORT ?? 3001);
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const app = express();
app.use(cors());
app.use(express.json());

// ── Mock Database ─────────────────────────────────────────────────────────────

let userProfile = {
  id: 'u_123',
  name: 'Budi Santoso',
  phone: '+62 812 3456 7890',
  rating: '4.9',
  memberSince: '2023',
  balance: 45000,
  stats: { rides: 47, food: 31, send: 12 },
};

let orders: any[] = [];

// ── REST API Routes ───────────────────────────────────────────────────────────

app.get('/me', (req, res) => {
  res.json(userProfile);
});

app.patch('/me', (req, res) => {
  userProfile = { ...userProfile, ...req.body };
  res.json(userProfile);
});

app.post('/topup', (req, res) => {
  const { amount } = req.body;
  if (typeof amount === 'number') {
    userProfile.balance += amount;
    res.json({ success: true, balance: userProfile.balance });
  } else {
    res.status(400).json({ error: 'Invalid amount' });
  }
});

app.get('/orders', (req, res) => {
  res.json(orders);
});

app.post('/orders', (req, res) => {
  const { type, details } = req.body;
  const newOrder = {
    id: `ord_${Date.now()}`,
    type,
    status: 'Driver_Assigned',
    details,
    createdAt: new Date().toISOString(),
    driver: {
      name: 'Ahmad Supir',
      vehicle: 'Honda Beat - B 1234 XYZ',
      phone: '+62 899 9999 9999'
    }
  };
  orders.unshift(newOrder); // Add to beginning
  res.json(newOrder);
});

app.get('/geocode', async (req, res) => {
  const { lat, lon } = req.query;
  if (!lat || !lon) {
    return res.status(400).json({ error: 'Missing lat or lon' });
  }

  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`, {
      headers: {
        'User-Agent': 'Pegilagi-App-1.0'
      }
    });
    
    if (!response.ok) throw new Error('Geocoding failed');
    
    const data = await response.json();
    const address = data.display_name || 'Alamat tidak diketahui';
    res.json({ address });
  } catch (error) {
    console.error('[geocode] error:', error);
    res.status(500).json({ error: 'Internal Server Error', address: 'Alamat tidak diketahui' });
  }
});

// ── WebSocket Server ──────────────────────────────────────────────────────────

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const connectionHistories = new Map<WebSocket, any[]>();

wss.on('connection', (ws: WebSocket, req) => {
  const ip = req.socket.remoteAddress;
  console.log(`[ws] connected — ${ip}`);
  connectionHistories.set(ws, [{ role: 'system', content: `You are Pegi-AI, an AI assistant for the Pegilagi super-app in Indonesia.
The app provides Pegi-Ride (motorcycle ride-hailing), Pegi-Food (food delivery), and Pegi-Send (package delivery).
Analyze the user's transcript and generate a JSON response with two fields:
1. "text": A brief, friendly, localized Indonesian confirmation.
2. "card": A structured object if an action is inferred.

Card schema:
{
  "type": "ride" | "food" | "send",
  "title": "string (e.g. 'Pegi-Ride', 'Nasi Goreng Spesial')",
  "subtitle": "string (e.g. 'Pickup → Dropoff' or restaurant name)",
  "price": "string (e.g. 'Rp 15.000')",
  "eta": "string (optional, e.g. '3 mnt')",
  "ctaLabel": "string (e.g. 'Pesan')"
}

If no specific action is detected, omit the "card" field and just provide a helpful "text" response.
Respond strictly in JSON format matching this structure. The response must be a valid JSON object.` }]);

  ws.on('message', async (raw) => {
    let msg: unknown;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      send(ws, { type: 'error', message: 'Invalid JSON' });
      return;
    }

    const { type } = msg as Record<string, unknown>;

    if (type === 'transcribe') {
      await handleTranscribe(ws, msg as TranscribeRequest, connectionHistories.get(ws)!);
      return;
    }

    send(ws, { type: 'error', message: `Unknown message type: ${type as string}` });
  });

  ws.on('close', () => {
    console.log(`[ws] disconnected — ${ip}`);
    connectionHistories.delete(ws);
  });
  ws.on('error', (err) => {
    console.error('[ws] error', err.message);
    connectionHistories.delete(ws);
  });
});

// ── Transcription ──────────────────────────────────────────────────────────────

interface TranscribeRequest {
  type: 'transcribe';
  audio: string;       // base64-encoded audio
  format?: string;     // file extension: m4a | wav | mp3 | webm
  lang?: string;       // BCP-47 language code, e.g. 'id' for Indonesian
}

async function handleTranscribe(ws: WebSocket, req: TranscribeRequest, history: any[]) {
  const { audio, format = 'm4a', lang = 'id' } = req;

  const tmpPath = path.join(os.tmpdir(), `pegi_${Date.now()}.${format}`);
  try {
    fs.writeFileSync(tmpPath, Buffer.from(audio, 'base64'));

    // Step 1: Transcribe audio
    const result = await openai.audio.transcriptions.create({
      file: fs.createReadStream(tmpPath),
      model: 'whisper-1',
      language: lang,
    });

    send(ws, { type: 'transcript', text: result.text });
    history.push({ role: 'user', content: result.text });

    // Step 2: NLU / Action Generation via Chat Completion
    const chatCompletion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: history,
    });

    const content = chatCompletion.choices[0].message.content;
    const aiResponse = JSON.parse(content || '{}');
    history.push({ role: 'assistant', content: JSON.stringify(aiResponse) });

    send(ws, { type: 'action', text: aiResponse.text, card: aiResponse.card });

  } catch (err) {
    const message = err instanceof Error ? err.message : 'Transcription failed';
    console.error('[transcribe] error:', message);
    send(ws, { type: 'error', message });
  } finally {
    fs.unlink(tmpPath, () => {});
  }
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function send(ws: WebSocket, payload: object) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

server.listen(PORT, () => {
  console.log(`[pegi-backend] Server listening on port ${PORT}`);
});
