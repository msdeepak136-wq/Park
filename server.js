require('dotenv').config();

const express = require('express');
const connectDB = require('./src/config/db');
const parkingRoutes = require('./src/routes/parkingRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Parse JSON bodies
app.use(express.json());

// Handle invalid JSON bodies nicely
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ success: false, message: 'Invalid JSON in request body' });
  }
  next(err);
});

// Health check
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'ParkEase API is running',
    version: '1.0.0'
  });
});

// Parking API
app.use('/api/parking', parkingRoutes);

// 404 for unknown routes
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Central error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  if (err.code === 11000) {
    return res.status(409).json({ success: false, message: 'Duplicate slot number' });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({ success: false, message: err.message });
  }
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// Connect to MongoDB first, then start listening
connectDB().then(() => {
  app.listen(PORT, () => console.log(`ParkEase server running on http://localhost:${PORT}`));
});
