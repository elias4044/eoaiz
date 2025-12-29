// server/middleware/rateLimiter.js
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { config } from '../../lib/config.js';

/* --------------------
   Global limiter
-------------------- */

export const globalLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMaxRequests,
  message: { error: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/api',
});

/* --------------------
   API limiter
-------------------- */

export const apiLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMaxRequests * 2,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    if (req.userId) return `user:${req.userId}`;
    return ipKeyGenerator(req);
  },
});

/* --------------------
   Auth limiter
-------------------- */

export const authLimiter = rateLimit({
  windowMs: 60_000,
  max: 5,
  message: { error: 'Too many authentication attempts' },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: ipKeyGenerator,
});

/* --------------------
   Commands limiter
-------------------- */

export const commandsLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: 30,
  message: { error: 'Command rate limit exceeded' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    if (req.userId) return `user:${req.userId}`;
    return ipKeyGenerator(req);
  },
});
