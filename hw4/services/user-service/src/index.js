// Initialize tracing first
require('./tracing');

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { register, metricsMiddleware, updateUsersCount } = require('./metrics');

const app = express();
const PORT = process.env.PORT || 8081;

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('combined'));
app.use(metricsMiddleware);

// In-memory database
let users = [
  {
    id: 1,
    username: 'john_doe',
    email: 'john@example.com',
    name: 'John Doe',
    createdAt: new Date().toISOString()
  },
  {
    id: 2,
    username: 'jane_smith',
    email: 'jane@example.com',
    name: 'Jane Smith',
    createdAt: new Date().toISOString()
  },
  {
    id: 3,
    username: 'bob_wilson',
    email: 'bob@example.com',
    name: 'Bob Wilson',
    createdAt: new Date().toISOString()
  }
];

let nextUserId = 4;

// Update metrics
updateUsersCount(users.length);

// Metrics endpoint for Prometheus
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'user-service',
    timestamp: new Date().toISOString()
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'User Service API',
    version: '1.0.0',
    endpoints: {
      getAll: 'GET /users',
      getById: 'GET /users/:id',
      create: 'POST /users',
      update: 'PUT /users/:id',
      delete: 'DELETE /users/:id',
      metrics: 'GET /metrics'
    }
  });
});

// Get all users
app.get('/users', (req, res) => {
  console.log('Fetching all users');
  res.json({
    success: true,
    count: users.length,
    data: users
  });
});

// Get user by ID
app.get('/users/:id', (req, res) => {
  const userId = parseInt(req.params.id);
  const user = users.find(u => u.id === userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  console.log(`Fetching user ${userId}`);
  res.json({
    success: true,
    data: user
  });
});

// Create new user
app.post('/users', (req, res) => {
  const { username, email, name } = req.body;

  if (!username || !email || !name) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields: username, email, name'
    });
  }

  if (users.find(u => u.username === username)) {
    return res.status(409).json({
      success: false,
      error: 'Username already exists'
    });
  }

  if (users.find(u => u.email === email)) {
    return res.status(409).json({
      success: false,
      error: 'Email already exists'
    });
  }

  const newUser = {
    id: nextUserId++,
    username,
    email,
    name,
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  updateUsersCount(users.length);
  console.log(`Created new user: ${username}`);

  res.status(201).json({
    success: true,
    data: newUser
  });
});

// Update user
app.put('/users/:id', (req, res) => {
  const userId = parseInt(req.params.id);
  const userIndex = users.findIndex(u => u.id === userId);

  if (userIndex === -1) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  const { username, email, name } = req.body;

  if (username) users[userIndex].username = username;
  if (email) users[userIndex].email = email;
  if (name) users[userIndex].name = name;
  users[userIndex].updatedAt = new Date().toISOString();

  console.log(`Updated user ${userId}`);

  res.json({
    success: true,
    data: users[userIndex]
  });
});

// Delete user
app.delete('/users/:id', (req, res) => {
  const userId = parseInt(req.params.id);
  const userIndex = users.findIndex(u => u.id === userId);

  if (userIndex === -1) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  const deletedUser = users.splice(userIndex, 1)[0];
  updateUsersCount(users.length);
  console.log(`Deleted user ${userId}`);

  res.json({
    success: true,
    message: 'User deleted successfully',
    data: deletedUser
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
  console.log(`User Service running on port ${PORT}`);
  console.log(`Initial users count: ${users.length}`);
  console.log(`Metrics available at http://localhost:${PORT}/metrics`);
  console.log(`Traces exported to ${process.env.JAEGER_ENDPOINT || 'http://jaeger-collector:4318/v1/traces'}`);
});
