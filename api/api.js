const express = require('express');
const { MongoClient } = require('mongodb');
const { createClient } = require('redis');
const client = require("prom-client");
const app = express();
const mongoUrl = 'mongodb://root:example@mongo:27017';
const dbName = 'prawler_db';
const redisClient = createClient({ url: 'redis://redis:6379' });

redisClient.connect();

MongoClient.connect(mongoUrl)
  .then(client => {
    const db = client.db(dbName);
    const productsCollection = db.collection('products');

    app.get('/products/:name', async (req, res) => {
      logger.debug("This is the /products/{:name} route.")
      const { name } = req.params;

      // Check cache first
      const cachedProduct = await redisClient.get(name);
      if (cachedProduct) {
        return res.json({
          source: 'cache',
          data: JSON.parse(cachedProduct)
        });
      }

      // Fetch from MongoDB if not in cache
      const product = await productsCollection.findOne({ name });
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }

      // Store in Redis cache for 1 hour
      await redisClient.setEx(name, 3600, JSON.stringify(product));

      res.json({
        source: 'mongodb',
        data: product
      });
    });

    app.listen(3000, () => {
      console.log('Server is running on port 3000');
    });
  })
  .catch(err => console.error('MongoDB Connection Error:', err));

//  * CREATES A NEW OBJECT CONTAINING THE METRICS LABEL NAMES
const metric_label_enum = {
  PATH: "path",
  METHOD: "method",
  STATUS_CODE: "status_code",
};
// * CREATES A NEW CLASS FOR ASSIGNING LABELS TO VARIOUS METRICS
class MetricLabelClass {
  constructor(method, pathname, statusCode) {
    this.method = method;
    this.path = pathname;
    this.status_code = statusCode;
  }
}
// * REGISTERS A NEW PROMETHEUS CLIENT
const register = new client.Registry();
// * The http_request counter for measuring the total no of requests made to the application
const http_request_total = new client.Counter({
  name: "prawler_api_http_request_total",
  help: "The total number of HTTP requests received",
  labelNames: [
    metric_label_enum.PATH,
    metric_label_enum.METHOD,
    metric_label_enum.STATUS_CODE,
  ],
});

client.collectDefaultMetrics({
  register: register,
  prefix: "prawler_api_", // * Prefixes the default app metrics name with the specified string
});
// * Registers the HTTP request counter metric
register.registerMetric(http_request_total);

app.use((req, res, next) => {
  // Get's the Req URL object
  const req_url = new URL(req.url, `http://${req.headers.host}`);

  // Copies the original res.send function to a variable
  const original_res_send_function = res.send;

  // Creates a new send function with the functionality of ending the timer, and incrementing the http_request_total metric whenever the response.send function is called
  const res_send_interceptor = function (body) {
    // Increment the http_request_total metric
    http_request_total.inc(
      new MetricLabelClass(req.method, req_url.pathname, res.statusCode)
    );
    // Calls the original response.send function
    original_res_send_function.call(this, body);
  };

  // Overrides the existing response.send object/property with the function defined above
  res.send = res_send_interceptor;
  next();
});

/**
 * Get's the metrics to be fed to the prometheus server
 * @param req The express Js req object
 * @param res The express Js response object
 * @param next The express Js next function
 */
app.get("/metrics", async (req, res, next) => {
  logger.debug("This is the /metrics route.")
  res.setHeader("Content-type", register.contentType);
  res.send(await register.metrics());
  next();
});

app.get("/", (req, res, next) => {
  logger.debug("This is the / route.")
  res.setHeader("Content-type", "text/html");
  res.send("<h1>Welcome to the Plawler API</h1>");
  next();
});

const winston = require('winston')

const options = {
  file: {
    level: 'debug',
    filename: './logs/app.log',
    handleExceptions: true,
    json: true,
    maxsize: 5242880,
    maxFiles: 5,
    colorize: true,
  },
  console: {
    level: 'debug',
    handleExceptions: true,
    json: false,
    colorize: true,
  },
};

const logger = winston.createLogger({
  levels: winston.config.npm.levels,
  transports: [
    new winston.transports.File(options.file),
    new winston.transports.Console(options.console)
  ],
  exitOnError: false
})

module.exports = logger
