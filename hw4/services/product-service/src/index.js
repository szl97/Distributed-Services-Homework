// Initialize tracing first
require('./tracing');

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { register, metricsMiddleware, updateProductsCount } = require('./metrics');

const app = express();
const PORT = process.env.PORT || 8082;

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('combined'));
app.use(metricsMiddleware);

// In-memory database
let products = [
  {
    id: 1,
    name: 'Laptop Pro',
    description: 'High-performance laptop for professionals',
    price: 1299.99,
    stock: 50,
    category: 'Electronics',
    createdAt: new Date().toISOString()
  },
  {
    id: 2,
    name: 'Wireless Mouse',
    description: 'Ergonomic wireless mouse with long battery life',
    price: 29.99,
    stock: 200,
    category: 'Accessories',
    createdAt: new Date().toISOString()
  },
  {
    id: 3,
    name: 'USB-C Hub',
    description: '7-in-1 USB-C hub with multiple ports',
    price: 49.99,
    stock: 150,
    category: 'Accessories',
    createdAt: new Date().toISOString()
  },
  {
    id: 4,
    name: 'Monitor 27"',
    description: '4K UHD monitor with HDR support',
    price: 399.99,
    stock: 75,
    category: 'Electronics',
    createdAt: new Date().toISOString()
  },
  {
    id: 5,
    name: 'Mechanical Keyboard',
    description: 'RGB mechanical keyboard with cherry switches',
    price: 129.99,
    stock: 100,
    category: 'Accessories',
    createdAt: new Date().toISOString()
  }
];

let nextProductId = 6;

// Update metrics
updateProductsCount(products.length);

// Metrics endpoint for Prometheus
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'product-service',
    timestamp: new Date().toISOString()
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Product Service API',
    version: '1.0.0',
    endpoints: {
      getAll: 'GET /products',
      getById: 'GET /products/:id',
      create: 'POST /products',
      update: 'PUT /products/:id',
      delete: 'DELETE /products/:id',
      search: 'GET /products/search?q=keyword',
      byCategory: 'GET /products/category/:category',
      metrics: 'GET /metrics'
    }
  });
});

// Get all products
app.get('/products', (req, res) => {
  console.log('Fetching all products');
  res.json({
    success: true,
    count: products.length,
    data: products
  });
});

// Get product by ID
app.get('/products/:id', (req, res) => {
  const productId = parseInt(req.params.id);
  const product = products.find(p => p.id === productId);

  if (!product) {
    return res.status(404).json({
      success: false,
      error: 'Product not found'
    });
  }

  console.log(`Fetching product ${productId}`);
  res.json({
    success: true,
    data: product
  });
});

// Create new product
app.post('/products', (req, res) => {
  const { name, description, price, stock, category } = req.body;

  if (!name || !price) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields: name, price'
    });
  }

  if (price <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Price must be greater than 0'
    });
  }

  const newProduct = {
    id: nextProductId++,
    name,
    description: description || '',
    price: parseFloat(price),
    stock: parseInt(stock) || 0,
    category: category || 'Uncategorized',
    createdAt: new Date().toISOString()
  };

  products.push(newProduct);
  updateProductsCount(products.length);
  console.log(`Created new product: ${name}`);

  res.status(201).json({
    success: true,
    data: newProduct
  });
});

// Update product
app.put('/products/:id', (req, res) => {
  const productId = parseInt(req.params.id);
  const productIndex = products.findIndex(p => p.id === productId);

  if (productIndex === -1) {
    return res.status(404).json({
      success: false,
      error: 'Product not found'
    });
  }

  const { name, description, price, stock, category } = req.body;

  if (name) products[productIndex].name = name;
  if (description !== undefined) products[productIndex].description = description;
  if (price !== undefined) products[productIndex].price = parseFloat(price);
  if (stock !== undefined) products[productIndex].stock = parseInt(stock);
  if (category) products[productIndex].category = category;
  products[productIndex].updatedAt = new Date().toISOString();

  console.log(`Updated product ${productId}`);

  res.json({
    success: true,
    data: products[productIndex]
  });
});

// Delete product
app.delete('/products/:id', (req, res) => {
  const productId = parseInt(req.params.id);
  const productIndex = products.findIndex(p => p.id === productId);

  if (productIndex === -1) {
    return res.status(404).json({
      success: false,
      error: 'Product not found'
    });
  }

  const deletedProduct = products.splice(productIndex, 1)[0];
  updateProductsCount(products.length);
  console.log(`Deleted product ${productId}`);

  res.json({
    success: true,
    message: 'Product deleted successfully',
    data: deletedProduct
  });
});

// Search products
app.get('/products/search', (req, res) => {
  const query = req.query.q?.toLowerCase() || '';

  const results = products.filter(p =>
    p.name.toLowerCase().includes(query) ||
    p.description.toLowerCase().includes(query) ||
    p.category.toLowerCase().includes(query)
  );

  console.log(`Searching products with query: ${query}, found ${results.length} results`);

  res.json({
    success: true,
    count: results.length,
    data: results
  });
});

// Get products by category
app.get('/products/category/:category', (req, res) => {
  const category = req.params.category;
  const results = products.filter(p =>
    p.category.toLowerCase() === category.toLowerCase()
  );

  console.log(`Fetching products in category: ${category}, found ${results.length} results`);

  res.json({
    success: true,
    count: results.length,
    data: results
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
  console.log(`Product Service running on port ${PORT}`);
  console.log(`Initial products count: ${products.length}`);
  console.log(`Metrics available at http://localhost:${PORT}/metrics`);
  console.log(`Traces exported to ${process.env.JAEGER_ENDPOINT || 'http://jaeger-collector:4318/v1/traces'}`);
});
