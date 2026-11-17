const express = require('express');
const cors = require('cors');
const path = require('path');

const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/api', apiRoutes);

app.get('/', (req, res) => {
  res.json({
    message: 'RAILCORE X Backend API',
    version: '1.0.0',
    endpoints: [
      'GET  /api/health',
      'GET  /api/config',
      'PUT  /api/config',
      'POST /api/simulation/run',
      'GET  /api/simulation/:id',
      'GET  /api/simulation/:id/status',
      'GET  /api/simulation/history',
      'POST /api/simulation/compare',
      'GET  /api/analytics/:id',
      'GET  /api/export/:id/json',
      'GET  /api/export/:id/csv'
    ]
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'RAILCORE X Backend API' });
});

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'An unexpected error occurred'
  });
});

app.use('*', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`RAILCORE X Backend API running on port ${PORT}`);
  });
}

module.exports = app;