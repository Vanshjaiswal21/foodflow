require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/food_order_db';

mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB successfully!');
    console.log(`   Database: ${mongoose.connection.name}`);
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
    console.log('\n📋 Make sure MongoDB is running:');
    console.log('   - Windows: Start MongoDB service or run "mongod"');
    console.log('   - Or use MongoDB Atlas cloud connection string in .env');
    process.exit(1);
  });

// Routes
const orderRoutes = require('./routes/orders');
const authRoutes = require('./routes/auth');
const menuRoutes = require('./routes/menu');

app.use('/api/orders', orderRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/menu', menuRoutes);

// Serve the frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server Error:', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🍔 Food Order Management System`);
  console.log(`   Server running at: http://localhost:${PORT}`);
  console.log(`   API endpoint:      http://localhost:${PORT}/api/orders`);
  console.log(`   Auth endpoint:     http://localhost:${PORT}/api/auth`);
  console.log(`   Menu endpoint:     http://localhost:${PORT}/api/menu\n`);
});
