const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const connectDB = require('../config/db');

// Import routes
const authRoutes = require('../routes/auth');
const userRoutes = require('../routes/user');
const roomRoutes = require('../routes/rooms');
const expenseRoutes = require('../routes/expenses');

const app = express();

// Connect to MongoDB
connectDB();

// Security middleware
app.use(helmet());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.',
    code: 'RATE_LIMIT_EXCEEDED'
  }
});
app.use('/api/', limiter);

// CORS configuration
app.use(cors());  // Simplified CORS for local development

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/expenses', expenseRoutes);

// 404 handler
app.use('/api/*', (req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    code: 'NOT_FOUND',
    path: req.originalUrl
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  
  // Handle mongoose errors
  if (err.name === 'MongooseError' || err.name === 'MongoServerError') {
    return res.status(500).json({
      error: 'Database error',
      code: 'DB_ERROR',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
  
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation error',
      code: 'VALIDATION_ERROR',
      details: err.message
    });
  }
  
  if (err.code === 11000) {
    return res.status(409).json({
      error: 'Duplicate key error',
      code: 'DUPLICATE_KEY',
      details: 'A record with this information already exists'
    });
  }
  
  res.status(500).json({
    error: 'Internal server error',
    code: 'SERVER_ERROR'
  });
});

// Add 404 handler for non-API routes
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    code: 'NOT_FOUND'
  });
});

// Export the Express app for Vercel
module.exports = app;