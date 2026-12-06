const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const http = require('http');
const path = require('path');
const { execSync } = require('child_process');
const { loadEnvFiles } = require('./config/loadEnv');
loadEnvFiles();
const { resolveDatabaseUrl } = require('./config/resolveDatabaseUrl');
const { isAutoSeedEnabled } = require('./config/demoMode');
const { ensureItalianCities } = require('./data/italianCities');

resolveDatabaseUrl();

const app = express();
app.set('trust proxy', true);
const server = http.createServer(app);
const PORT = process.env.PORT || 3001;

// Funzione per inizializzare database (migrazioni e seed)
async function initializeDatabase() {
  if (process.env.NODE_ENV === 'production') {
    const projectRoot = path.join(__dirname, '..');
    let schemaReady = false;

    try {
      console.log('🔄 Controllo migrazioni database...');
      execSync('npx prisma migrate deploy', { 
        stdio: 'inherit',
        cwd: projectRoot
      });
      console.log('✅ Migrazioni verificate!');
    } catch (error) {
      console.error('⚠️ Errore migrazioni (continua comunque):', error.message);
    }

    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();

    try {
      await prisma.announcement.count();
      schemaReady = true;
      console.log('✅ Schema database pronto');
    } catch (schemaError) {
      console.warn('⚠️ Schema non pronto dopo migrate deploy:', schemaError.message);

      try {
        console.log('🛠️ Tentativo automatico con prisma db push...');
        execSync('npx prisma db push --skip-generate', {
          stdio: 'inherit',
          cwd: projectRoot
        });

        await prisma.announcement.count();
        schemaReady = true;
        console.log('✅ Schema creato con db push');
      } catch (pushError) {
        console.error('⚠️ db push non riuscito (continua in modalità fallback):', pushError.message);
      }
    }

    if (schemaReady) {
      try {
        const citySeed = await ensureItalianCities(prisma);
        if (citySeed.created > 0 || citySeed.updated > 0) {
          console.log(`🏙️ Catalogo città sincronizzato (${citySeed.total} totali, +${citySeed.created} nuove)`);
        }

        const announcementCount = await prisma.announcement.count();

        if (announcementCount === 0 && isAutoSeedEnabled()) {
          console.log('🌱 Database vuoto, eseguo seed (RUN_SEED=true)...');
          execSync('node prisma/seed.js', {
            stdio: 'inherit',
            cwd: projectRoot
          });
          console.log('✅ Database popolato!');
        } else if (announcementCount === 0) {
          console.log('✅ Database vuoto (seed automatico disabilitato in produzione)');
        } else {
          console.log(`✅ Database già popolato (${announcementCount} annunci)`);
        }
      } catch (seedError) {
        console.log('⚠️ Seed non eseguito (continua comunque):', seedError.message);
      }
    }

    await prisma.$disconnect().catch(() => {});
  }
}

// Inizializza cache Redis (opzionale)
const { initRedis } = require('./services/cacheService');
initRedis();

// WebSocket (live e altre funzionalità realtime; chat interna rimossa)
const { initializeSocket } = require('./websocket/socketServer');
const io = initializeSocket(server);

// Rendi io disponibile globalmente
app.set('io', io);

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    process.env.CORS_ORIGIN || 'http://localhost:3000',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'https://findmiss.it',
    'https://www.findmiss.it',
    /^http:\/\/192\.168\.\d+\.\d+:3000$/,
    /^http:\/\/10\.\d+\.\d+\.\d+:3000$/,
  ],
  credentials: true
}));

// Upload multipart PRIMA dei body parser JSON (evita "Unexpected end of form" con Express 5)
const uploadRoutes = require('./routes/upload');
app.use('/api/upload', uploadRoutes);

const ageVerificationRoutes = require('./routes/ageVerification');
app.use('/api/age-verification', ageVerificationRoutes);

const paymentsRoutes = require('./routes/payments');
app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' }),
  paymentsRoutes.stripeWebhookHandler
);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve file statici (uploads)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
const announcementsRoutes = require('./routes/announcements');
const reelsRoutes = require('./routes/reels');
const citiesRoutes = require('./routes/cities');
const categoriesRoutes = require('./routes/categories');
const authRoutes = require('./routes/auth');
const sessionsRoutes = require('./routes/sessions');
const adminRoutes = require('./routes/admin');
const liveRoutes = require('./routes/live');
const storiesRoutes = require('./routes/stories');
const followsRoutes = require('./routes/follows');
const notificationsRoutes = require('./routes/notifications');
const usersRoutes = require('./routes/users');
const phoneVerificationRoutes = require('./routes/phoneVerification');
const premiumRoutes = require('./routes/premium');
const listingReportsRoutes = require('./routes/listingReports');

app.use('/api/announcements', announcementsRoutes);
app.use('/api/listing-reports', listingReportsRoutes);
app.use('/api/reels', reelsRoutes);
app.use('/api/cities', citiesRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/sessions', sessionsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/live', liveRoutes);
app.use('/api/stories', storiesRoutes);
app.use('/api/follows', followsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/phone-verification', phoneVerificationRoutes);
app.use('/api/premium-plans', premiumRoutes);
app.use('/api/boost-options', premiumRoutes);

// Health check
app.get('/', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'FindMiss API',
    version: '3.0.0',
    features: {
      websocket: true,
      upload: true,
      cache: !!process.env.REDIS_URL,
      live_streaming: true,
      stories: true,
      social: true
    }
  });
});

app.get('/api/test', (req, res) => {
  res.json({ status: 'ok', message: 'API funzionante!' });
});

/** Verifica deploy (commit Git su Railway/Vercel). */
app.get('/api/build-info', (req, res) => {
  res.json({
    status: 'ok',
    gitCommit:
      process.env.RAILWAY_GIT_COMMIT_SHA ||
      process.env.VERCEL_GIT_COMMIT_SHA ||
      process.env.GIT_COMMIT ||
      null,
    gitBranch:
      process.env.RAILWAY_GIT_BRANCH ||
      process.env.VERCEL_GIT_COMMIT_REF ||
      null,
    nodeEnv: process.env.NODE_ENV || 'development',
    features: {
      stripPublicPricing: true,
      adminDeleteAnnouncements: true,
      legalContactEmail: 'support@findmiss.it',
    },
  });
});

// Error handler globale
app.use((err, req, res, next) => {
  console.error('Errore server:', err);
  res.status(500).json({ 
    success: false, 
    error: process.env.NODE_ENV === 'development' ? err.message : 'Errore server' 
  });
});

// Avvia subito il server (health check Railway), init DB in background
async function startServer() {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server avviato su http://0.0.0.0:${PORT}`);
    console.log(`🔌 WebSocket attivo`);
    console.log(`📁 Upload path: /uploads`);
  });

  initializeDatabase().catch((error) => {
    console.error('⚠️ Inizializzazione database in background fallita:', error.message);
  });

  startAgeVerificationWarmUp();
}

// Warm-up in background: non blocca l'health check; la prima verifica attende comunque i motori.
function startAgeVerificationWarmUp() {
  const { getAgeVerificationConfig } = require('./config/ageVerification');
  if (!getAgeVerificationConfig().warmupEnabled) return;

  const { warmUpAgeVerificationEngines } = require('./services/ageVerificationEngines');
  const startedAt = Date.now();
  warmUpAgeVerificationEngines()
    .then(() => {
      console.log(`🧠 Motori verifica età pronti in ${Date.now() - startedAt} ms`);
    })
    .catch((error) => {
      console.error('⚠️ Warm-up verifica età fallito (si riprova al primo utilizzo):', error.message);
    });
}

function registerGracefulShutdown() {
  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} ricevuto: rilascio risorse...`);
    try {
      const { shutdownAgeVerificationEngines } = require('./services/ageVerificationEngines');
      await shutdownAgeVerificationEngines();
    } catch (error) {
      console.error('Errore rilascio motori verifica età:', error.message);
    }
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
}

if (process.env.NODE_ENV !== 'test') {
  registerGracefulShutdown();
}

// Avvia tutto
startServer().catch((error) => {
  console.error('❌ Errore critico all\'avvio:', error);
  process.exit(1);
});

// Avvia scheduler uscite giornaliere (opzionale)
if (process.env.REDIS_URL) {
  try {
    require('./jobs/dailySpotsScheduler');
    console.log('⏰ Scheduler uscite giornaliere avviato');
  } catch (error) {
    console.warn('⚠️ Scheduler non disponibile');
  }
}

module.exports = { app, server, io };
