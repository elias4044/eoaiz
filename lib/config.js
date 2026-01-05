// Configuration file for environment-specific settings
const env = process.env.NODE_ENV || 'development';

export const config = {
  // Environment
  env,
  isDev: env === 'development',
  isProd: env === 'production',

  // Server
  port: parseInt(process.env.PORT || '3000', 10),
  host: process.env.HOST || 'localhost',

  // Security
  secureCookie: process.env.SECURE_COOKIE === 'true' || env === 'production',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000').split(','),

  // Rate limiting
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '120000', 10), // 2  minutes
  rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX || '500', 10),

  // Request limits
  jsonLimit: process.env.JSON_LIMIT || '10mb',
  urlencodedLimit: process.env.URLENCODED_LIMIT || '10mb',

  // Bot
  enableBot: process.env.ENABLE_BOT === 'true' || false,
  enableWebServer: process.env.ENABLE_WEB_SERVER === 'true' || true,

  // Logging
  logLevel: process.env.LOG_LEVEL || (env === 'production' ? 'info' : 'debug'),

  // Token settings
  tokenRefreshBuffer: parseInt(process.env.TOKEN_REFRESH_BUFFER_MS || '60000', 10), // 60 seconds

  // Cache
  cacheEnabled: process.env.CACHE_ENABLED === 'true' || true,
  cacheTTL: parseInt(process.env.CACHE_TTL_MS || '300000', 10), // 5 minutes for guilds

  // Validation
  maxCommandNameLength: 32,
  maxDescriptionLength: 2000,
};

// Validate required environment variables
export function validateConfig() {
  const required = [
    'BOT_CLIENT_ID',
    'BOT_CLIENT_SECRET',
    'JWT_SECRET',
    'OAUTH_REDIRECT',
    'FIREBASE_PROJECT_ID',
    'FIREBASE_CLIENT_EMAIL',
    'FIREBASE_PRIVATE_KEY'
  ];

  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

export default config;
