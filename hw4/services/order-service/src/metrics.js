const client = require('prom-client');

const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 5],
  registers: [register],
});

const ordersTotal = new client.Counter({
  name: 'order_service_orders_total',
  help: 'Total number of orders created',
  registers: [register],
});

const orderValueTotal = new client.Counter({
  name: 'order_service_order_value_total',
  help: 'Total value of all orders',
  registers: [register],
});

const metricsMiddleware = (req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    const route = req.route ? req.route.path : req.path;

    httpRequestsTotal.labels(req.method, route, res.statusCode).inc();
    httpRequestDuration.labels(req.method, route, res.statusCode).observe(duration);
  });

  next();
};

const incrementOrdersTotal = () => {
  ordersTotal.inc();
};

const incrementOrderValue = (value) => {
  orderValueTotal.inc(value);
};

module.exports = {
  register,
  metricsMiddleware,
  incrementOrdersTotal,
  incrementOrderValue,
};
