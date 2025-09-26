const express = require('express');
const { MongoClient } = require('mongodb');
const { createClient } = require('redis');
const client = require('prom-client');
const logger = require('./logger');

// Config from environment with sensible defaults
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://root:example@mongo:27017';
const DB_NAME = process.env.DB_NAME || 'prawler_db';
const REDIS_URL = process.env.REDIS_URL || 'redis://redis:6379';

const app = express();

// Prometheus registry and metrics
const register = new client.Registry();
client.collectDefaultMetrics({ register, prefix: 'prawler_api_' });

const httpRequestCounter = new client.Counter({
  name: 'prawler_api_http_request_total',
  help: 'Total number of HTTP requests received',
  labelNames: ['path', 'method', 'status_code'],
});
register.registerMetric(httpRequestCounter);

// Middleware for metrics
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    httpRequestCounter.inc({ path: req.path, method: req.method, status_code: res.statusCode });
    logger.debug('request', { method: req.method, path: req.path, statusCode: res.statusCode, durationMs: Date.now() - start });
  });
  next();
});

// Health check
app.get('/healthz', (req, res) => res.status(200).json({ status: 'ok' }));

app.get('/metrics', async (req, res) => {
  res.setHeader('Content-Type', register.contentType);
  res.send(await register.metrics());
});

let mongoClient;
let productsCollection;
const redisClient = createClient({ url: REDIS_URL });

// Connect to services and start server
async function start() {
  try {
    await redisClient.connect();
    mongoClient = await MongoClient.connect(MONGO_URI);
    const db = mongoClient.db(DB_NAME);
    productsCollection = db.collection('products');

    app.get('/products/:name', async (req, res) => {
      const { name } = req.params;
      try {
        const cached = await redisClient.get(name);
        if (cached) return res.json({ source: 'cache', data: JSON.parse(cached) });

        const product = await productsCollection.findOne({ name });
        if (!product) return res.status(404).json({ error: 'Product not found' });

        // cache for 1 hour
        await redisClient.setEx(name, 3600, JSON.stringify(product));
        res.json({ source: 'mongodb', data: product });
      } catch (err) {
        logger.error('error in /products handler', { err: err.message });
        res.status(500).json({ error: 'internal error' });
      }
    });

    const server = app.listen(PORT, () => logger.info(`Server listening on port ${PORT}`));

    // Graceful shutdown
    const shutdown = async () => {
      logger.info('shutdown initiated');
      server.close(async () => {
        try {
          await redisClient.disconnect();
        } catch (e) {
          logger.warn('redis disconnect failed', { err: e.message });
        }
        try {
          await mongoClient.close();
        } catch (e) {
          logger.warn('mongo close failed', { err: e.message });
        }
        process.exit(0);
      });
      // Force exit after 10s
      setTimeout(() => process.exit(1), 10000);
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    logger.error('startup error', { err: err.message });
    process.exit(1);
  }
}

start();

module.exports = app;
