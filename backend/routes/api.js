const express = require('express');
const path = require('path');
const fs = require('fs');
const controller = require('../controllers/simulationController');
const { validateConfig, DEFAULT_CONFIG } = require('../middleware/validation');
const fileManager = require('../utils/fileManager');

const router = express.Router();

router.get('/health', (req, res) => {
  const executablePath = fileManager.getExecutablePath();
  const executableExists = fs.existsSync(executablePath);

  res.json({
    status: 'healthy',
    service: 'RAILCORE X Backend API',
    version: '1.0.0',
    cpp_engine: {
      executable: executablePath,
      available: executableExists
    },
    timestamp: new Date().toISOString()
  });
});

router.get('/config', (req, res) => {
  res.json({
    defaults: {
      cache: {
        l1_size: 32768,
        l1_block_size: 64,
        l1_associativity: 4,
        l1_replacement: 'LRU',
        l2_size: 524288,
        l2_block_size: 64,
        l2_associativity: 8,
        l2_replacement: 'LRU',
        l3_size: 8388608,
        l3_block_size: 64,
        l3_associativity: 16,
        l3_replacement: 'FIFO'
      },
      memory: {
        page_size: 4096,
        physical_memory_mb: 4096,
        swap_size_mb: 2048,
        tlb_size: 64,
        tlb_replacement: 'LRU',
        page_replacement: 'LRU'
      },
      io: {
        dma_enabled: true,
        interrupt_latency_cycles: 4,
        dma_bandwidth_bytes: 1000000000,
        programmed_io_cycles_per_byte: 1,
        device_latency_cycles: 10,
        interrupt_vector_base: 128
      },
      workload: {
        request_count: 100,
        pattern: 'sequential',
        seed: 42,
        fare_base: 150.0,
        tax_rate: 0.18,
        reservation_charge: 25.0
      }
    },
    valid_patterns: ['sequential', 'random', 'repetitive', 'hotspot'],
    constraints: {
      request_count: { min: 100, max: 10000000 },
      fare_base: { min: 0, max: 10000 },
      tax_rate: { min: 0, max: 1 },
      reservation_charge: { min: 0, max: 1000 },
      l1_size: { min: 1024 },
      l2_size: { min: 16384 },
      l3_size: { min: 1048576 },
      seed: { min: 1, max: 1000000 },
      interrupt_latency_cycles: { min: 1, max: 10000 },
      dma_bandwidth_bytes: { min: 1, max: 10000000000 },
      programmed_io_cycles_per_byte: { min: 1, max: 1000 },
      device_latency_cycles: { min: 1, max: 100000 },
      interrupt_vector_base: { min: 0, max: 65535 }
    }
  });
});

router.put('/config', (req, res) => {
  const result = validateConfig(req.body);
  if (!result.valid) {
    return res.status(400).json({
      error: 'Invalid configuration',
      details: result.errors
    });
  }
  // Configuration is valid - return success with the validated config merged with defaults
  const fullConfig = {
    cache: { ...DEFAULT_CONFIG.cache, ...(req.body.cache || {}) },
    memory: { ...DEFAULT_CONFIG.memory, ...(req.body.memory || {}) },
    io: { ...DEFAULT_CONFIG.io, ...(req.body.io || {}) },
    workload: { ...DEFAULT_CONFIG.workload, ...(req.body.workload || {}) }
  };
  res.json({
    success: true,
    message: 'Configuration validated successfully',
    config: fullConfig
  });
});

router.post('/simulation/run', controller.runSimulationHandler);

router.get('/simulation/history', controller.getHistoryHandler);

router.get('/simulation/:id/status', controller.getSimulationStatusHandler);

router.get('/simulation/:id', controller.getSimulationHandler);

router.post('/simulation/compare', controller.compareHandler);

router.get('/analytics/:id', controller.getAnalyticsHandler);

router.get('/ieee754/:id', controller.getSimulationHandler);

router.post('/ieee754/decompose', controller.decomposeHandler);
router.post('/ieee754/classify', controller.classifyHandler);
router.post('/ieee754/precision-compare', controller.precisionCompareHandler);
router.post('/ieee754/convert', controller.convertHandler);

router.get('/export/:id/json', controller.exportJsonHandler);

router.get('/export/:id/csv', controller.exportCsvHandler);

router.get('/test', (req, res) => {
  res.json({ status: 'ok', api: 'RAILCORE X Backend' });
});

module.exports = router;