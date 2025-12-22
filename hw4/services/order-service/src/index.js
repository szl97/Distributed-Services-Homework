// Initialize tracing first
require('./tracing');

const express = require('express');
const axios = require('axios');
const cors = require('cors');
const morgan = require('morgan');
const { register, metricsMiddleware, incrementOrdersTotal, incrementOrderValue } = require('./metrics');

const app = express();
const PORT = process.env.PORT || 8083;

// Service URLs
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://user-service:8081';
const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || 'http://product-service:8082';

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('combined'));
app.use(metricsMiddleware);

// In-memory database
let orders = [
  {
    id: 1,
    userId: 1,
    productId: 1,
    quantity: 2,
    totalPrice: 2599.98,
    status: 'completed',
    createdAt: new Date(Date.now() - 86400000).toISOString() // 1 day ago
  },
  {
    id: 2,
    userId: 2,
    productId: 3,
    quantity: 1,
    totalPrice: 49.99,
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000).toISOString() // 1 hour ago
  },
  {
    id: 3,
    userId: 1,
    productId: 2,
    quantity: 3,
    totalPrice: 89.97,
    status: 'shipped',
    createdAt: new Date(Date.now() - 7200000).toISOString() // 2 hours ago
  }
];

let nextOrderId = 4;

// Metrics endpoint for Prometheus
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'order-service',
    timestamp: new Date().toISOString()
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Order Service API',
    version: '1.0.0',
    endpoints: {
      getAll: 'GET /orders',
      getById: 'GET /orders/:id',
      create: 'POST /orders',
      update: 'PUT /orders/:id',
      delete: 'DELETE /orders/:id',
      byUser: 'GET /orders/user/:userId',
      byStatus: 'GET /orders/status/:status',
      metrics: 'GET /metrics'
    }
  });
});

// Get all orders (with optional enrichment)
app.get('/orders', async (req, res) => {
  try {
    console.log('Fetching all orders');
    const enriched = req.query.enriched === 'true';

    if (enriched) {
      // Enrich orders with user and product data
      const enrichedOrders = await Promise.all(
        orders.map(async (order) => {
          try {
            const [userRes, productRes] = await Promise.all([
              axios.get(`${USER_SERVICE_URL}/users/${order.userId}`).catch(() => null),
              axios.get(`${PRODUCT_SERVICE_URL}/products/${order.productId}`).catch(() => null)
            ]);

            return {
              ...order,
              user: userRes?.data?.data || null,
              product: productRes?.data?.data || null
            };
          } catch (error) {
            console.error(`Error enriching order ${order.id}:`, error.message);
            return order;
          }
        })
      );

      return res.json({
        success: true,
        count: enrichedOrders.length,
        data: enrichedOrders
      });
    }

    res.json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    console.error('Error fetching orders:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch orders',
      message: error.message
    });
  }
});

// Get order by ID
app.get('/orders/:id', async (req, res) => {
  try {
    const orderId = parseInt(req.params.id);
    const order = orders.find(o => o.id === orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Order not found'
      });
    }

    const enriched = req.query.enriched === 'true';

    if (enriched) {
      // Enrich order with user and product data
      const [userRes, productRes] = await Promise.all([
        axios.get(`${USER_SERVICE_URL}/users/${order.userId}`).catch(() => null),
        axios.get(`${PRODUCT_SERVICE_URL}/products/${order.productId}`).catch(() => null)
      ]);

      const enrichedOrder = {
        ...order,
        user: userRes?.data?.data || null,
        product: productRes?.data?.data || null
      };

      console.log(`Fetching enriched order ${orderId}`);
      return res.json({
        success: true,
        data: enrichedOrder
      });
    }

    console.log(`Fetching order ${orderId}`);
    res.json({
      success: true,
      data: order
    });
  } catch (error) {
    console.error('Error fetching order:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch order',
      message: error.message
    });
  }
});

// Create new order
app.post('/orders', async (req, res) => {
  try {
    const { userId, productId, quantity } = req.body;

    // Validation
    if (!userId || !productId || !quantity) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, productId, quantity'
      });
    }

    if (quantity <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Quantity must be greater than 0'
      });
    }

    // Verify user exists
    try {
      await axios.get(`${USER_SERVICE_URL}/users/${userId}`);
    } catch (error) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Verify product exists and get price
    let product;
    try {
      const productRes = await axios.get(`${PRODUCT_SERVICE_URL}/products/${productId}`);
      product = productRes.data.data;
    } catch (error) {
      return res.status(404).json({
        success: false,
        error: 'Product not found'
      });
    }

    // Check stock
    if (product.stock < quantity) {
      return res.status(400).json({
        success: false,
        error: `Insufficient stock. Available: ${product.stock}, Requested: ${quantity}`
      });
    }

    // Calculate total price
    const totalPrice = product.price * quantity;

    const newOrder = {
      id: nextOrderId++,
      userId: parseInt(userId),
      productId: parseInt(productId),
      quantity: parseInt(quantity),
      totalPrice: parseFloat(totalPrice.toFixed(2)),
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    orders.push(newOrder);

    // Update metrics
    incrementOrdersTotal();
    incrementOrderValue(newOrder.totalPrice);

    console.log(`Created new order: ${newOrder.id}`);

    res.status(201).json({
      success: true,
      data: newOrder
    });
  } catch (error) {
    console.error('Error creating order:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to create order',
      message: error.message
    });
  }
});

// Update order
app.put('/orders/:id', (req, res) => {
  const orderId = parseInt(req.params.id);
  const orderIndex = orders.findIndex(o => o.id === orderId);

  if (orderIndex === -1) {
    return res.status(404).json({
      success: false,
      error: 'Order not found'
    });
  }

  const { status, quantity } = req.body;

  // Update fields if provided
  if (status) {
    const validStatuses = ['pending', 'processing', 'shipped', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status. Valid statuses: ${validStatuses.join(', ')}`
      });
    }
    orders[orderIndex].status = status;
  }

  if (quantity !== undefined) {
    orders[orderIndex].quantity = parseInt(quantity);
    // Recalculate total price based on new quantity
    // Note: In a real system, you'd fetch the current product price
  }

  orders[orderIndex].updatedAt = new Date().toISOString();

  console.log(`Updated order ${orderId}`);

  res.json({
    success: true,
    data: orders[orderIndex]
  });
});

// Delete order
app.delete('/orders/:id', (req, res) => {
  const orderId = parseInt(req.params.id);
  const orderIndex = orders.findIndex(o => o.id === orderId);

  if (orderIndex === -1) {
    return res.status(404).json({
      success: false,
      error: 'Order not found'
    });
  }

  const deletedOrder = orders.splice(orderIndex, 1)[0];
  console.log(`Deleted order ${orderId}`);

  res.json({
    success: true,
    message: 'Order deleted successfully',
    data: deletedOrder
  });
});

// Get orders by user
app.get('/orders/user/:userId', (req, res) => {
  const userId = parseInt(req.params.userId);
  const userOrders = orders.filter(o => o.userId === userId);

  console.log(`Fetching orders for user ${userId}, found ${userOrders.length} orders`);

  res.json({
    success: true,
    count: userOrders.length,
    data: userOrders
  });
});

// Get orders by status
app.get('/orders/status/:status', (req, res) => {
  const status = req.params.status;
  const statusOrders = orders.filter(o => o.status === status);

  console.log(`Fetching orders with status ${status}, found ${statusOrders.length} orders`);

  res.json({
    success: true,
    count: statusOrders.length,
    data: statusOrders
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: err.message
  });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Order Service running on port ${PORT}`);
  console.log(`Initial orders count: ${orders.length}`);
  console.log(`User Service URL: ${USER_SERVICE_URL}`);
  console.log(`Product Service URL: ${PRODUCT_SERVICE_URL}`);
  console.log(`Metrics available at http://localhost:${PORT}/metrics`);
  console.log(`Traces exported to ${process.env.JAEGER_ENDPOINT || 'http://jaeger-collector:4318/v1/traces'}`);
});
