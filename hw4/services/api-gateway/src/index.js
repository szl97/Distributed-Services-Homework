// Initialize tracing first
require('./tracing');

const express = require('express');
const axios = require('axios');
const cors = require('cors');
const morgan = require('morgan');
const { register, metricsMiddleware, incrementGatewayRequests } = require('./metrics');

const app = express();
const PORT = process.env.PORT || 8080;

// Service URLs - use Kubernetes service names
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://user-service:8081';
const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || 'http://product-service:8082';
const ORDER_SERVICE_URL = process.env.ORDER_SERVICE_URL || 'http://order-service:8083';

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('combined'));
app.use(metricsMiddleware);

// Metrics endpoint for Prometheus
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'api-gateway',
    timestamp: new Date().toISOString()
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'E-Commerce API Gateway',
    version: '1.0.0',
    endpoints: {
      users: '/api/users',
      products: '/api/products',
      orders: '/api/orders',
      metrics: '/metrics'
    }
  });
});

// ============================================
// User Service Routes
// ============================================

// Get all users
app.get('/api/users', async (req, res) => {
  try {
    console.log(`Forwarding GET /api/users to ${USER_SERVICE_URL}/users`);
    incrementGatewayRequests('user-service', 'GET');
    const response = await axios.get(`${USER_SERVICE_URL}/users`);
    res.json(response.data);
  } catch (error) {
    console.error('Error forwarding to user service:', error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to fetch users',
      message: error.message
    });
  }
});

// Get user by ID
app.get('/api/users/:id', async (req, res) => {
  try {
    incrementGatewayRequests('user-service', 'GET');
    const response = await axios.get(`${USER_SERVICE_URL}/users/${req.params.id}`);
    res.json(response.data);
  } catch (error) {
    console.error('Error forwarding to user service:', error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to fetch user',
      message: error.message
    });
  }
});

// Create user
app.post('/api/users', async (req, res) => {
  try {
    incrementGatewayRequests('user-service', 'POST');
    const response = await axios.post(`${USER_SERVICE_URL}/users`, req.body);
    res.status(201).json(response.data);
  } catch (error) {
    console.error('Error forwarding to user service:', error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to create user',
      message: error.message
    });
  }
});

// ============================================
// Product Service Routes
// ============================================

// Get all products
app.get('/api/products', async (req, res) => {
  try {
    console.log(`Forwarding GET /api/products to ${PRODUCT_SERVICE_URL}/products`);
    incrementGatewayRequests('product-service', 'GET');
    const response = await axios.get(`${PRODUCT_SERVICE_URL}/products`);
    res.json(response.data);
  } catch (error) {
    console.error('Error forwarding to product service:', error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to fetch products',
      message: error.message
    });
  }
});

// Get product by ID
app.get('/api/products/:id', async (req, res) => {
  try {
    incrementGatewayRequests('product-service', 'GET');
    const response = await axios.get(`${PRODUCT_SERVICE_URL}/products/${req.params.id}`);
    res.json(response.data);
  } catch (error) {
    console.error('Error forwarding to product service:', error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to fetch product',
      message: error.message
    });
  }
});

// Create product
app.post('/api/products', async (req, res) => {
  try {
    incrementGatewayRequests('product-service', 'POST');
    const response = await axios.post(`${PRODUCT_SERVICE_URL}/products`, req.body);
    res.status(201).json(response.data);
  } catch (error) {
    console.error('Error forwarding to product service:', error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to create product',
      message: error.message
    });
  }
});

// ============================================
// Order Service Routes
// ============================================

// Get all orders
app.get('/api/orders', async (req, res) => {
  try {
    console.log(`Forwarding GET /api/orders to ${ORDER_SERVICE_URL}/orders`);
    incrementGatewayRequests('order-service', 'GET');
    const response = await axios.get(`${ORDER_SERVICE_URL}/orders`);
    res.json(response.data);
  } catch (error) {
    console.error('Error forwarding to order service:', error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to fetch orders',
      message: error.message
    });
  }
});

// Get order by ID
app.get('/api/orders/:id', async (req, res) => {
  try {
    incrementGatewayRequests('order-service', 'GET');
    const response = await axios.get(`${ORDER_SERVICE_URL}/orders/${req.params.id}`);
    res.json(response.data);
  } catch (error) {
    console.error('Error forwarding to order service:', error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to fetch order',
      message: error.message
    });
  }
});

// Create order
app.post('/api/orders', async (req, res) => {
  try {
    incrementGatewayRequests('order-service', 'POST');
    const response = await axios.post(`${ORDER_SERVICE_URL}/orders`, req.body);
    res.status(201).json(response.data);
  } catch (error) {
    console.error('Error forwarding to order service:', error.message);
    res.status(error.response?.status || 500).json({
      error: 'Failed to create order',
      message: error.message
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message
  });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`API Gateway running on port ${PORT}`);
  console.log(`User Service URL: ${USER_SERVICE_URL}`);
  console.log(`Product Service URL: ${PRODUCT_SERVICE_URL}`);
  console.log(`Order Service URL: ${ORDER_SERVICE_URL}`);
  console.log(`Metrics available at http://localhost:${PORT}/metrics`);
  console.log(`Traces exported to ${process.env.JAEGER_ENDPOINT || 'http://jaeger-collector:4318/v1/traces'}`);
});
