// Structured logging with pino
import pino from 'pino';
import { config } from './config.js';

const logger = () => {
  if (config.enableLogger) {
    pino({
      level: config.logLevel,
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
          singleLine: false,
        }
      }
    });
  } else return;
};

export default logger;
