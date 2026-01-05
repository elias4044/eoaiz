// index.js – application entrypoint

import 'dotenv/config';

// Core
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';

// Internal
import router from './server/main.js';
import logger from './lib/logger.js';
import { config, validateConfig } from './lib/config.js';
import {
  globalLimiter,
  apiLimiter,
  authLimiter,
  commandsLimiter,
} from './server/middleware/rateLimiter.js';

// Discord
import { Client, GatewayIntentBits } from 'discord.js';
import { registerCommands } from './bot/commandRegistrar.js';
import {
  loadCommands,
  setupInteractionHandling,
  intereactionCreateHandler,
} from './bot/commandHandler.js';

const LOGGER_ENABLED = process.env.LOGGER === 'true';

/* =========================
   Bootstrap
========================= */

async function start() {
  try {
    validateConfig();

    if (config.enableBot) {
      await startBot();
    }

    if (config.enableWebServer) {
      startWebServer();
    }
  } catch (err) {
    if (LOGGER_ENABLED) {
      logger.fatal(err, 'Failed to start application');
    } else {
      console.error(err);
    }
    process.exit(1);
  }
}

start();

/* =========================
   Discord Bot
========================= */

async function startBot() {
  const client = new Client({
    intents: [GatewayIntentBits.Guilds],
  });

  const {
    BOT_CLIENT_ID,
    BUILDATHON_GUILD_ID,
    BOT_TOKEN,
  } = process.env;

  client.once('clientReady', () => {
    if (LOGGER_ENABLED) {
      logger.info(
        { user: client.user.tag },
        'Discord bot connected'
      );
    } else {
      console.log(
        `Discord bot connected as ${client.user.tag}`
      );
    }
  });

  await loadCommands(client);
  setupInteractionHandling(client);
  await registerCommands(
    BOT_CLIENT_ID,
    BUILDATHON_GUILD_ID,
    BOT_TOKEN
  );

  const drafts = new Map();

  client.on('interactionCreate', async (interaction) => {
    try {
      await intereactionCreateHandler(interaction, drafts);
    } catch (err) {
      console.error(err);
    }
  });

  await client.login(BOT_TOKEN);
}

/* =========================
   Web Server
========================= */

function startWebServer() {
  const app = express();

  // Trust proxy (important for rate limiting behind reverse proxies)
  app.set('trust proxy', 1);

  // Request logging
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      if (LOGGER_ENABLED) {
        logger.info({
          method: req.method,
          path: req.originalUrl,
          status: res.statusCode,
          durationMs: Date.now() - start,
          ip: req.ip,
        });
      }

    });
    next();
  });

  // CORS
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || config.corsOrigins.includes(origin)) {
          cb(null, true);
        } else {
          cb(new Error('CORS blocked'));
        }
      },
      credentials: true,
    })
  );

  // Body parsing
  app.use(express.json({ limit: config.jsonLimit }));
  app.use(express.urlencoded({ extended: false, limit: config.urlencodedLimit }));
  app.use(cookieParser());

  // Rate limiting
  app.use(globalLimiter);
  app.use('/api', apiLimiter);
  app.use('/api/auth', authLimiter);
  app.use('/api/commands', commandsLimiter);

  // Routes
  app.use('/', router);

  // Error handler (last)
  app.use((err, req, res, _next) => {
    if (LOGGER_ENABLED) {
      logger.error(err, 'Unhandled request error');
    } else {
      console.error(err);
    }
    res.status(500).json({ error: 'Internal server error' });
  });

  app.listen(config.port, () => {
    if (LOGGER_ENABLED) {
      logger.info({ port: config.port }, 'Web server listening');
    } else {
      console.log(`Web server listening on port ${config.port}`);
    }
  });
}
