import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  chatCompletion,
  getProvidersStatus
} from './services/ai.js';

const app = express();
const port = Number(process.env.PORT || 3001);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.resolve(__dirname, '../dist');

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    app: 'Sedak AI',
    version: '0.1.0'
  });
});

app.get('/api/providers', (_req, res) => {
  res.json({
    providers: getProvidersStatus()
  });
});

app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body ?? {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: 'messages massivi kerak.'
      });
    }

    if (messages.length > 40) {
      return res.status(400).json({
        error: 'Bir so‘rovda ko‘pi bilan 40 ta xabar yuborish mumkin.'
      });
    }

    const cleanMessages = messages
      .filter((message) =>
        message &&
        ['user', 'assistant'].includes(message.role) &&
        typeof message.content === 'string'
      )
      .map((message) => ({
        role: message.role,
        content: message.content.slice(0, 12000)
      }));

    if (
      !cleanMessages.length ||
      cleanMessages.at(-1).role !== 'user'
    ) {
      return res.status(400).json({
        error: 'Oxirgi xabar user bo‘lishi kerak.'
      });
    }

    const result = await chatCompletion(cleanMessages);

    res.json({
      reply: result.reply,
      provider: result.provider
    });
  } catch (error) {
    console.error('CHAT_ERROR:', error.message);

    res.status(502).json({
      error: error.message || 'AI xizmatida xatolik.'
    });
  }
});

// Production frontend
app.use(express.static(distPath));

// React sahifalari uchun fallback
app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api/')) {
    return next();
  }

  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Sedak AI server started on port ${port}`);
});
