import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { testConnection } from './config/db.js';
import authRoutes from './api/auth.js';
import researchRoutes from './routes/research.js';
import chatRoutes from './routes/chat.js';

dotenv.config();

if (!process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET environment variable is not set.');
  console.error('       Set it in your .env file before starting the server.');
  process.exit(1);
}

if (!process.env.FINNHUB_API_KEY) {
  console.warn('⚠️  FINNHUB_API_KEY is not set. Financial data will be unavailable.');
}

const app = express();
const PORT = process.env.PORT || 3001;

// Required so rate limiters see the real client IP behind proxies (Nginx, Cloudflare, etc.)
app.set('trust proxy', 1);

// In production CLIENT_URL must be set explicitly — localhost is only allowed in development.
const allowedOrigin = process.env.CLIENT_URL || (
  process.env.NODE_ENV !== 'production' ? 'http://localhost:5173' : null
);

if (!allowedOrigin) {
  console.error('FATAL: CLIENT_URL environment variable is not set in production.');
  process.exit(1);
}

app.use(cors({ origin: allowedOrigin, credentials: true }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/research', researchRoutes);
app.use('/api/research', chatRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

async function start() {
  const dbConnected = await testConnection();
  if (!dbConnected) {
    console.warn('⚠️  Database not connected. Research history will not be saved.');
    console.warn('   Run: npm run db:init to initialize the database.');
  }

  app.listen(PORT, () => {
    console.log(`\n🚀 InvestIQ server running on http://localhost:${PORT}`);
    console.log(`   Health: http://localhost:${PORT}/api/health`);
    console.log(`   DB: ${dbConnected ? '✅ Connected' : '❌ Not connected'}\n`);
  });
}

start();
