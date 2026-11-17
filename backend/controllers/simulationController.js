const { runSimulation, runSimulationWithArgs } = require('../utils/simulationRunner');
const fileManager = require('../utils/fileManager');
const { validateConfig } = require('../middleware/validation');

const simulationStore = new Map();
const historyStore = [];

function clearHistoryStore() {
  historyStore.length = 0;
}

async function runSimulationHandler(req, res) {
  try {
    const config = req.body || {};

    const validation = validateConfig(config);
    if (!validation.valid) {
      return res.status(400).json({
        error: 'Invalid configuration',
        details: validation.errors
      });
    }

    const fullConfig = buildFullConfig(config);

    const { id, result } = await runSimulationWithArgs(fullConfig);

    simulationStore.set(id, result);

    // Add to history store for retrieval
    const historyEntry = {
      id: result.simulation_id,
      status: result.status,
      started_at: result.started_at,
      completed_at: result.completed_at,
      workload: result.workload_config?.pattern || 'unknown',
      total_cycles: result.summary?.total_cycles || 0,
      total_fare: result.summary?.total_fare || 0
    };
    historyStore.push(historyEntry);

    return res.json(result);
  } catch (error) {
    console.error('Simulation error:', error);
    return res.status(500).json({
      error: 'Simulation failed',
      message: error.message
    });
  }
}

function isValidSimulationId(simId) {
  // Reject path traversal attempts
  if (!simId || typeof simId !== 'string') return false;
  if (simId.includes('..') || simId.includes('/') || simId.includes('\\')) return false;
  if (simId.length > 256) return false;
  return true;
}

async function getSimulationHandler(req, res) {
  const simId = req.params.id;

  // Validate simulation ID to prevent path traversal
  if (!isValidSimulationId(simId)) {
    return res.status(404).json({ error: 'Simulation not found' });
  }

  // Check in-memory simulation store first (has full result)
  const inMemory = simulationStore.get(simId);
  if (inMemory) {
    return res.json(inMemory);
  }

  // Check history store (has summary entry)
  const stored = historyStore.find(s => s.id === simId);
  if (stored) {
    return res.json(stored);
  }

  // Load from disk
  const loaded = fileManager.loadHistoricalSimulation(simId);
  if (loaded) {
    return res.json(loaded);
  }

  return res.status(404).json({ error: 'Simulation not found' });
}

async function getSimulationStatusHandler(req, res) {
  const simId = req.params.id;

  // Validate simulation ID to prevent path traversal
  if (!isValidSimulationId(simId)) {
    return res.status(404).json({ error: 'Simulation not found' });
  }

  const stored = historyStore.find(s => s.id === simId);
  if (stored) {
    return res.json({
      id: simId,
      status: stored.status,
      started_at: stored.started_at,
      completed_at: stored.completed_at
    });
  }

  const loaded = fileManager.loadHistoricalSimulation(simId);
  if (loaded) {
    return res.json({
      id: simId,
      status: loaded.status,
      started_at: loaded.started_at,
      completed_at: loaded.completed_at
    });
  }

  return res.status(404).json({ error: 'Simulation not found' });
}

async function getHistoryHandler(req, res) {
  try {
    const localHistory = historyStore
      .sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at))
      .slice(0, 50);

    const diskHistory = fileManager.listHistoricalSimulations()
      .sort((a, b) => new Date(b.completed_at) - new Date(a.started_at))
      .slice(0, 50);

    const combined = [...diskHistory, ...localHistory]
      .filter((item, index, self) =>
        index === self.findIndex(t => t.id === item.id)
      )
      .slice(0, 50);

    return res.json(combined);
  } catch (error) {
    console.error('History error:', error);
    return res.status(500).json({
      error: 'Failed to get history',
      message: error.message
    });
  }
}

async function compareHandler(req, res) {
  const { experiment1, experiment2 } = req.body;

  if (!experiment1 || !experiment2) {
    return res.status(400).json({
      error: 'Both experiment1 and experiment2 configurations are required'
    });
  }

  const comparison = await performComparison(experiment1, experiment2);
  return res.json(comparison);
}

async function performComparison(config1, config2) {
  const fullConfig1 = buildFullConfig(config1);
  const fullConfig2 = buildFullConfig(config2);

  const result1 = await runSimulationWithArgs(fullConfig1);
  const result2 = await runSimulationWithArgs(fullConfig2);

  const comparison = {
    experiment_a: {
      id: result1.id,
      config: config1,
      result: result1.result
    },
    experiment_b: {
      id: result2.id,
      config: config2,
      result: result2.result
    },
    analysis: {
      total_cycles_improvement: null,
      cache_hit_improvement: null,
      tlb_hit_improvement: null,
      fare_difference: null
    }
  };

  if (result1.result?.summary?.total_cycles && result2.result?.summary?.total_cycles) {
    const diff = result1.result.summary.total_cycles - result2.result.summary.total_cycles;
    comparison.analysis.total_cycles_improvement = diff > 0
      ? `${Math.abs((diff / result2.result.summary.total_cycles) * 100).toFixed(2)}% faster`
      : `${Math.abs((diff / result1.result.summary.total_cycles) * 100).toFixed(2)}% slower`;
  }

  if (result1.result?.cache_stats?.l1?.hit_ratio && result2.result?.cache_stats?.l1?.hit_ratio) {
    const diff = (result1.result.cache_stats.l1.hit_ratio - result2.result.cache_stats.l1.hit_ratio) * 100;
    comparison.analysis.cache_hit_improvement = diff > 0
      ? `${diff.toFixed(2)}% improvement`
      : `${Math.abs(diff).toFixed(2)}% degradation`;
  }

  if (result1.result?.summary?.total_fare && result2.result?.summary?.total_fare) {
    const diff = result1.result.summary.total_fare - result2.result.summary.total_fare;
    comparison.analysis.fare_difference = diff > 0
      ? `₹${diff.toFixed(2)} more expensive`
      : `₹${Math.abs(diff).toFixed(2)} cheaper`;
  }

  historyStore.push(comparison.experiment_a.result, comparison.experiment_b.result);

  return comparison;
}

async function getAnalyticsHandler(req, res) {
  const simId = req.params.id;

  // Validate simulation ID to prevent path traversal
  if (!isValidSimulationId(simId)) {
    return res.status(404).json({ error: 'Simulation not found' });
  }

  const stored = historyStore.find(s => s.id === simId);
  if (!stored && !fileManager.loadHistoricalSimulation(simId)) {
    return res.status(404).json({ error: 'Simulation not found' });
  }

  const result = stored || fileManager.loadHistoricalSimulation(simId);

  const analytics = {
    id: simId,
    cache_analysis: {
      l1: {
        hit_ratio: result.cache_stats?.l1?.hit_ratio || 0,
        misses: result.cache_stats?.l1?.misses || 0,
        miss_rate: (1 - (result.cache_stats?.l1?.hit_ratio || 0)) * 100
      },
      l2: {
        hit_ratio: result.cache_stats?.l2?.hit_ratio || 0,
        misses: result.cache_stats?.l2?.misses || 0,
        miss_rate: (1 - (result.cache_stats?.l2?.hit_ratio || 0)) * 100
      },
      l3: {
        hit_ratio: result.cache_stats?.l3?.hit_ratio || 0,
        misses: result.cache_stats?.l3?.misses || 0,
        miss_rate: (1 - (result.cache_stats?.l3?.hit_ratio || 0)) * 100
      },
      amat: result.cache_stats?.amat || 0,
      overall_accesses: (result.cache_stats?.l1?.accesses || 0) +
                        (result.cache_stats?.l2?.accesses || 0) +
                        (result.cache_stats?.l3?.accesses || 0)
    },
    memory_analysis: {
      tlb_hit_ratio: result.vm_stats?.tlb_hit_ratio || 0,
      page_fault_rate: result.vm_stats?.page_faults ?
        (result.vm_stats.page_faults / (result.vm_stats.tlb_hits + result.vm_stats.tlb_misses || 1)) * 100
        : 0,
      total_page_faults: result.vm_stats?.page_faults || 0,
      page_replacements: result.vm_stats?.page_replacements || 0
    },
    io_analysis: {
      pio_operations: result.io_stats?.pio?.total_polling_ops || 0,
      interrupt_operations: result.io_stats?.interrupt?.interrupt_count || 0,
      dma_operations: result.io_stats?.dma?.dma_transfers || 0,
      total_data_transferred: result.io_stats?.pio?.data_transferred || 0,
      cpu_utilization: result.io_stats?.pio?.cpu_utilization || 0
    },
    performance_summary: {
      total_cycles: result.summary?.total_cycles || 0,
      elapsed_ms: result.summary?.elapsed_ms || 0,
      total_fare: result.summary?.total_fare || 0,
      cycles_per_request: result.summary?.total_cycles ?
        result.summary.total_cycles / (result.workload_config?.request_count || 100)
        : 0
    }
  };

  return res.json(analytics);
}

async function exportJsonHandler(req, res) {
  const simId = req.params.id;

  // Validate simulation ID to prevent path traversal
  if (!isValidSimulationId(simId)) {
    return res.status(404).json({ error: 'Simulation not found' });
  }

  // Check in-memory simulation store first (has full result)
  const inMemory = simulationStore.get(simId);
  if (inMemory) {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${simId}.json"`);
    return res.json(inMemory);
  }

  const stored = historyStore.find(s => s.id === simId);
  const loaded = fileManager.loadHistoricalSimulation(simId);

  if (!stored && !loaded) {
    return res.status(404).json({ error: 'Simulation not found' });
  }

  const result = stored || loaded;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename="${simId}.json"`);
  return res.json(result);
}

async function exportCsvHandler(req, res) {
  const simId = req.params.id;

  // Validate simulation ID to prevent path traversal
  if (!isValidSimulationId(simId)) {
    return res.status(404).json({ error: 'Simulation not found' });
  }

  // Check in-memory simulation store first (has full result)
  const inMemory = simulationStore.get(simId);
  if (inMemory) {
    const result = inMemory;
    const rows = [];

    rows.push(['Metric', 'Value']);
    rows.push(['Total Cycles', result.summary?.total_cycles || 0]);
    rows.push(['Elapsed (ms)', result.summary?.elapsed_ms || 0]);
    rows.push(['Total Fare', result.summary?.total_fare || 0]);
    rows.push(['']);

    rows.push(['L1 Cache', '']);
    rows.push(['Accesses', result.cache_stats?.l1?.accesses || 0]);
    rows.push(['Hits', result.cache_stats?.l1?.hits || 0]);
    rows.push(['Misses', result.cache_stats?.l1?.misses || 0]);
    rows.push(['Hit Ratio', (result.cache_stats?.l1?.hit_ratio || 0).toFixed(4)]);
    rows.push(['']);

    rows.push(['L2 Cache', '']);
    rows.push(['Accesses', result.cache_stats?.l2?.accesses || 0]);
    rows.push(['Hits', result.cache_stats?.l2?.hits || 0]);
    rows.push(['Misses', result.cache_stats?.l2?.misses || 0]);
    rows.push(['Hit Ratio', (result.cache_stats?.l2?.hit_ratio || 0).toFixed(4)]);
    rows.push(['']);

    rows.push(['L3 Cache', '']);
    rows.push(['Accesses', result.cache_stats?.l3?.accesses || 0]);
    rows.push(['Hits', result.cache_stats?.l3?.hits || 0]);
    rows.push(['Misses', result.cache_stats?.l3?.misses || 0]);
    rows.push(['Hit Ratio', (result.cache_stats?.l3?.hit_ratio || 0).toFixed(4)]);
    rows.push(['']);

    rows.push(['VM Stats', '']);
    rows.push(['TLB Hits', result.vm_stats?.tlb_hits || 0]);
    rows.push(['TLB Misses', result.vm_stats?.tlb_misses || 0]);
    rows.push(['Page Faults', result.vm_stats?.page_faults || 0]);
    rows.push(['TLB Hit Ratio', (result.vm_stats?.tlb_hit_ratio || 0).toFixed(4)]);
    rows.push(['']);

    rows.push(['Performance', '']);
    rows.push(['AMAT', result.cache_stats?.amat || 0]);

    const csvContent = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${simId}.csv"`);
    return res.send(csvContent);
  }

  const stored = historyStore.find(s => s.id === simId);
  const loaded = fileManager.loadHistoricalSimulation(simId);

  if (!stored && !loaded) {
    return res.status(404).json({ error: 'Simulation not found' });
  }

  const result = stored || loaded;

  const rows = [];

  rows.push(['Metric', 'Value']);
  rows.push(['Total Cycles', result.summary?.total_cycles || 0]);
  rows.push(['Elapsed (ms)', result.summary?.elapsed_ms || 0]);
  rows.push(['Total Fare', result.summary?.total_fare || 0]);
  rows.push(['']);

  rows.push(['L1 Cache', '']);
  rows.push(['Accesses', result.cache_stats?.l1?.accesses || 0]);
  rows.push(['Hits', result.cache_stats?.l1?.hits || 0]);
  rows.push(['Misses', result.cache_stats?.l1?.misses || 0]);
  rows.push(['Hit Ratio', (result.cache_stats?.l1?.hit_ratio || 0).toFixed(4)]);
  rows.push(['']);

  rows.push(['L2 Cache', '']);
  rows.push(['Accesses', result.cache_stats?.l2?.accesses || 0]);
  rows.push(['Hits', result.cache_stats?.l2?.hits || 0]);
  rows.push(['Misses', result.cache_stats?.l2?.misses || 0]);
  rows.push(['Hit Ratio', (result.cache_stats?.l2?.hit_ratio || 0).toFixed(4)]);
  rows.push(['']);

  rows.push(['Virtual Memory', '']);
  rows.push(['TLB Hits', result.vm_stats?.tlb_hits || 0]);
  rows.push(['TLB Misses', result.vm_stats?.tlb_misses || 0]);
  rows.push(['Page Faults', result.vm_stats?.page_faults || 0]);
  rows.push(['TLB Hit Ratio', (result.vm_stats?.tlb_hit_ratio || 0).toFixed(4)]);
  rows.push(['']);

  rows.push(['I/O Comparison', '']);
  rows.push(['PIO Operations', result.io_stats?.pio?.total_polling_ops || 0]);
  rows.push(['Interrupt Count', result.io_stats?.interrupt?.interrupt_count || 0]);
  rows.push(['DMA Transfers', result.io_stats?.dma?.dma_transfers || 0]);

  const csvContent = rows.map(r => r.join(',')).join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${simId}.csv"`);
  return res.send(csvContent);
}

function buildFullConfig(input) {
  const config = JSON.parse(JSON.stringify(input));

  config.cache = config.cache || {};
  config.memory = config.memory || {};
  config.workload = config.workload || {};

  if (!config.cache.l1_size) config.cache.l1_size = 32768;
  if (!config.cache.l1_block_size) config.cache.l1_block_size = 64;
  if (!config.cache.l1_associativity) config.cache.l1_associativity = 4;
  if (!config.cache.l1_replacement) config.cache.l1_replacement = 'LRU';
  if (!config.cache.l2_size) config.cache.l2_size = 524288;
  if (!config.cache.l2_block_size) config.cache.l2_block_size = 64;
  if (!config.cache.l2_associativity) config.cache.l2_associativity = 8;
  if (!config.cache.l2_replacement) config.cache.l2_replacement = 'LRU';
  if (!config.cache.l3_size) config.cache.l3_size = 8388608;
  if (!config.cache.l3_block_size) config.cache.l3_block_size = 64;
  if (!config.cache.l3_associativity) config.cache.l3_associativity = 16;
  if (!config.cache.l3_replacement) config.cache.l3_replacement = 'FIFO';

  if (!config.memory.page_size) config.memory.page_size = 4096;
  if (!config.memory.physical_memory_mb) config.memory.physical_memory_mb = 4096;
  if (!config.memory.swap_size_mb) config.memory.swap_size_mb = 2048;
  if (!config.memory.tlb_size) config.memory.tlb_size = 64;
  if (!config.memory.tlb_replacement) config.memory.tlb_replacement = 'LRU';
  if (!config.memory.page_replacement) config.memory.page_replacement = 'LRU';

  if (!config.workload.request_count) config.workload.request_count = 100;
  if (!config.workload.pattern) config.workload.pattern = 'sequential';
  if (!config.workload.seed) config.workload.seed = 42;
  if (!config.workload.fare_base) config.workload.fare_base = 150.0;
  if (!config.workload.tax_rate) config.workload.tax_rate = 0.18;
  if (!config.workload.reservation_charge) config.workload.reservation_charge = 25.0;

  return config;
}

module.exports = {
  runSimulationHandler,
  getSimulationHandler,
  getSimulationStatusHandler,
  getHistoryHandler,
  compareHandler,
  getAnalyticsHandler,
  exportJsonHandler,
  exportCsvHandler,
  simulationStore,
  historyStore,
  clearHistoryStore
};