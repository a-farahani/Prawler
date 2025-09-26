const { createLogger, format, transports } = require('winston');
const { combine, timestamp, printf, errors, json } = format;

const LOG_LEVEL = process.env.LOG_LEVEL || 'info';

const myFormat = printf(({ level, message, timestamp, stack, ...meta }) => {
  const base = { timestamp, level, message };
  if (stack) base.stack = stack;
  const merged = Object.assign(base, meta || {});
  return JSON.stringify(merged);
});

const logger = createLogger({
  level: LOG_LEVEL,
  format: combine(timestamp(), errors({ stack: true }), myFormat),
  transports: [
    new transports.Console(),
    new transports.File({ filename: 'logs/app.log', maxsize: 5242880, maxFiles: 5 })
  ],
  exitOnError: false,
});

module.exports = logger;
