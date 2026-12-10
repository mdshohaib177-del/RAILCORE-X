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

    // Persist full result to disk for retrieval by analytics/export endpoints
    fileManager.persistSimulation(id, result);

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

  // Check in-memory simulation store first (has full result)
  let result = simulationStore.get(simId);

  // If not in memory, load full result from persisted file
  if (!result) {
    result = fileManager.loadHistoricalSimulation(simId);
  }

  if (!result) {
    return res.status(404).json({ error: 'Simulation not found' });
  }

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
      pio: {
        total_polling_ops: result.io_stats?.pio?.total_polling_ops || 0,
        cpu_polling_cycles: result.io_stats?.pio?.cpu_polling_cycles || 0,
        cpu_busy_cycles: result.io_stats?.pio?.cpu_busy_cycles || 0,
        device_waiting_cycles: result.io_stats?.pio?.device_waiting_cycles || 0,
        transfer_cycles: result.io_stats?.pio?.transfer_cycles || 0,
        total_elapsed_cycles: result.io_stats?.pio?.total_elapsed_cycles || 0,
        data_transferred: result.io_stats?.pio?.data_transferred || 0,
        cpu_utilization: result.io_stats?.pio?.cpu_utilization || 0,
        throughput: result.io_stats?.pio?.throughput || 0,
        overhead_cycles: result.io_stats?.pio?.overhead_cycles || 0,
        overhead_ratio: result.io_stats?.pio?.total_elapsed_cycles ?
          (result.io_stats.pio.overhead_cycles / result.io_stats.pio.total_elapsed_cycles) : 0
      },
      interrupt: {
        interrupt_count: result.io_stats?.interrupt?.interrupt_count || 0,
        interrupt_handling_cycles: result.io_stats?.interrupt?.interrupt_handling_cycles || 0,
        context_switch_overhead: result.io_stats?.interrupt?.context_switch_overhead || 0,
        cpu_busy_cycles: result.io_stats?.interrupt?.cpu_busy_cycles || 0,
        device_waiting_cycles: result.io_stats?.interrupt?.device_waiting_cycles || 0,
        transfer_cycles: result.io_stats?.interrupt?.transfer_cycles || 0,
        total_elapsed_cycles: result.io_stats?.interrupt?.total_elapsed_cycles || 0,
        data_transferred: result.io_stats?.interrupt?.data_transferred || 0,
        cpu_utilization: result.io_stats?.interrupt?.cpu_utilization || 0,
        throughput: result.io_stats?.interrupt?.throughput || 0,
        overhead_cycles: result.io_stats?.interrupt?.overhead_cycles || 0,
        overhead_ratio: result.io_stats?.interrupt?.total_elapsed_cycles ?
          (result.io_stats.interrupt.overhead_cycles / result.io_stats.interrupt.total_elapsed_cycles) : 0
      },
      dma: {
        dma_setup_cycles: result.io_stats?.dma?.dma_setup_cycles || 0,
        dma_transfer_cycles: result.io_stats?.dma?.dma_transfer_cycles || 0,
        cpu_busy_cycles: result.io_stats?.dma?.cpu_busy_cycles || 0,
        completion_interrupt_overhead: result.io_stats?.dma?.completion_interrupt_overhead || 0,
        total_elapsed_cycles: result.io_stats?.dma?.total_elapsed_cycles || 0,
        data_transferred: result.io_stats?.dma?.data_transferred || 0,
        cpu_utilization: result.io_stats?.dma?.cpu_utilization || 0,
        throughput: result.io_stats?.dma?.throughput || 0,
        overhead_cycles: result.io_stats?.dma?.overhead_cycles || 0,
        overhead_ratio: result.io_stats?.dma?.total_elapsed_cycles ?
          (result.io_stats.dma.overhead_cycles / result.io_stats.dma.total_elapsed_cycles) : 0
      },
      comparison: {
        pio_vs_interrupt_speedup: result.io_stats?.comparison?.pio_vs_interrupt_speedup || 0,
        pio_vs_dma_speedup: result.io_stats?.comparison?.pio_vs_dma_speedup || 0,
        interrupt_vs_dma_speedup: result.io_stats?.comparison?.interrupt_vs_dma_speedup || 0,
        best_method: result.io_stats?.comparison?.best_method || '—'
      },
      ieee754_stats: {
        calculations: result.ieee754_stats?.calculations || 0,
        precision_errors: result.ieee754_stats?.precision_errors || 0,
        precision_loss: result.ieee754_stats?.precision_loss || 0,
        binary32_ops: result.ieee754_stats?.binary32_ops || 0,
        binary64_ops: result.ieee754_stats?.binary64_ops || 0,
        single_to_double_conversions: result.ieee754_stats?.single_to_double_conversions || 0,
        double_to_single_conversions: result.ieee754_stats?.double_to_single_conversions || 0,
        binary32_representations: result.ieee754_stats?.binary32_representations || [],
        binary64_representations: result.ieee754_stats?.binary64_representations || [],
        precision_comparisons: result.ieee754_stats?.precision_comparisons || []
      }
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

    rows.push(['Virtual Memory', '']);
    rows.push(['TLB Hits', result.vm_stats?.tlb_hits || 0]);
    rows.push(['TLB Misses', result.vm_stats?.tlb_misses || 0]);
    rows.push(['Page Faults', result.vm_stats?.page_faults || 0]);
    rows.push(['Page Replacements', result.vm_stats?.page_replacements || 0]);
    rows.push(['TLB Hit Ratio', (result.vm_stats?.tlb_hit_ratio || 0).toFixed(4)]);
    rows.push(['']);

    rows.push(['Performance', '']);
    rows.push(['AMAT', result.cache_stats?.amat || 0]);

    rows.push(['I/O Comparison', '']);
    rows.push(['PIO Total Polling Ops', result.io_stats?.pio?.total_polling_ops || 0]);
    rows.push(['PIO CPU Polling Cycles', result.io_stats?.pio?.cpu_polling_cycles || 0]);
    rows.push(['PIO CPU Busy Cycles', result.io_stats?.pio?.cpu_busy_cycles || 0]);
    rows.push(['PIO CPU Utilization (%)', (result.io_stats?.pio?.cpu_utilization || 0).toFixed(2)]);
    rows.push(['PIO Throughput (bytes/cycle)', (result.io_stats?.pio?.throughput || 0).toFixed(4)]);
    rows.push(['PIO Overhead Cycles', result.io_stats?.pio?.overhead_cycles || 0]);
    rows.push(['Interrupt Count', result.io_stats?.interrupt?.interrupt_count || 0]);
    rows.push(['Interrupt Handling Cycles', result.io_stats?.interrupt?.interrupt_handling_cycles || 0]);
    rows.push(['Interrupt Context Switch Overhead', result.io_stats?.interrupt?.context_switch_overhead || 0]);
    rows.push(['Interrupt CPU Busy Cycles', result.io_stats?.interrupt?.cpu_busy_cycles || 0]);
    rows.push(['Interrupt CPU Utilization (%)', (result.io_stats?.interrupt?.cpu_utilization || 0).toFixed(2)]);
    rows.push(['Interrupt Throughput (bytes/cycle)', (result.io_stats?.interrupt?.throughput || 0).toFixed(4)]);
    rows.push(['Interrupt Overhead Cycles', result.io_stats?.interrupt?.overhead_cycles || 0]);
    rows.push(['DMA Setup Cycles', result.io_stats?.dma?.dma_setup_cycles || 0]);
    rows.push(['DMA Transfer Cycles', result.io_stats?.dma?.dma_transfer_cycles || 0]);
    rows.push(['DMA CPU Busy Cycles', result.io_stats?.dma?.cpu_busy_cycles || 0]);
    rows.push(['DMA Completion Interrupt Overhead', result.io_stats?.dma?.completion_interrupt_overhead || 0]);
    rows.push(['DMA CPU Utilization (%)', (result.io_stats?.dma?.cpu_utilization || 0).toFixed(2)]);
    rows.push(['DMA Throughput (bytes/cycle)', (result.io_stats?.dma?.throughput || 0).toFixed(4)]);
    rows.push(['DMA Overhead Cycles', result.io_stats?.dma?.overhead_cycles || 0]);
    rows.push(['Speedup PIO vs Interrupt', (result.io_stats?.comparison?.pio_vs_interrupt_speedup || 0).toFixed(2)]);
    rows.push(['Speedup PIO vs DMA', (result.io_stats?.comparison?.pio_vs_dma_speedup || 0).toFixed(2)]);
    rows.push(['Speedup Interrupt vs DMA', (result.io_stats?.comparison?.interrupt_vs_dma_speedup || 0).toFixed(2)]);
    rows.push(['Best Method', result.io_stats?.comparison?.best_method || '—']);
  rows.push(['IEEE 754 Calculations', result.ieee754_stats?.calculations || 0]);
  rows.push(['IEEE 754 Precision Errors', result.ieee754_stats?.precision_errors || 0]);
  rows.push(['IEEE 754 Binary32 Ops', result.ieee754_stats?.binary32_ops || 0]);
  rows.push(['IEEE 754 Binary64 Ops', result.ieee754_stats?.binary64_ops || 0]);
  rows.push(['IEEE 754 Single-to-Double Conversions', result.ieee754_stats?.single_to_double_conversions || 0]);
  rows.push(['IEEE 754 Double-to-Single Conversions', result.ieee754_stats?.double_to_single_conversions || 0]);
  rows.push(['IEEE 754 Precision Loss', (result.ieee754_stats?.precision_loss || 0).toFixed(4)]);
  rows.push(['IEEE 754 Binary32 Representations', result.ieee754_stats?.binary32_representations?.length || 0]);
  rows.push(['IEEE 754 Binary64 Representations', result.ieee754_stats?.binary64_representations?.length || 0]);
  rows.push(['IEEE 754 Precision Comparisons', result.ieee754_stats?.precision_comparisons?.length || 0]);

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

  rows.push(['L3 Cache', '']);
  rows.push(['Accesses', result.cache_stats?.l3?.accesses || 0]);
  rows.push(['Hits', result.cache_stats?.l3?.hits || 0]);
  rows.push(['Misses', result.cache_stats?.l3?.misses || 0]);
  rows.push(['Hit Ratio', (result.cache_stats?.l3?.hit_ratio || 0).toFixed(4)]);
  rows.push(['']);

  rows.push(['Virtual Memory', '']);
  rows.push(['TLB Hits', result.vm_stats?.tlb_hits || 0]);
  rows.push(['TLB Misses', result.vm_stats?.tlb_misses || 0]);
  rows.push(['Page Faults', result.vm_stats?.page_faults || 0]);
  rows.push(['Page Replacements', result.vm_stats?.page_replacements || 0]);
  rows.push(['TLB Hit Ratio', (result.vm_stats?.tlb_hit_ratio || 0).toFixed(4)]);
  rows.push(['']);

  rows.push(['Performance', '']);
  rows.push(['AMAT', result.cache_stats?.amat || 0]);

  rows.push(['I/O Comparison', '']);
  rows.push(['PIO Total Polling Ops', result.io_stats?.pio?.total_polling_ops || 0]);
  rows.push(['PIO CPU Polling Cycles', result.io_stats?.pio?.cpu_polling_cycles || 0]);
  rows.push(['PIO CPU Busy Cycles', result.io_stats?.pio?.cpu_busy_cycles || 0]);
  rows.push(['PIO Device Waiting Cycles', result.io_stats?.pio?.device_waiting_cycles || 0]);
  rows.push(['PIO Transfer Cycles', result.io_stats?.pio?.transfer_cycles || 0]);
  rows.push(['PIO Total Elapsed Cycles', result.io_stats?.pio?.total_elapsed_cycles || 0]);
  rows.push(['PIO Data Transferred', result.io_stats?.pio?.data_transferred || 0]);
  rows.push(['PIO CPU Utilization (%)', (result.io_stats?.pio?.cpu_utilization || 0).toFixed(2)]);
  rows.push(['PIO Throughput (bytes/cycle)', (result.io_stats?.pio?.throughput || 0).toFixed(4)]);
  rows.push(['PIO Overhead Cycles', result.io_stats?.pio?.overhead_cycles || 0]);
  rows.push(['Interrupt Count', result.io_stats?.interrupt?.interrupt_count || 0]);
  rows.push(['Interrupt Handling Cycles', result.io_stats?.interrupt?.interrupt_handling_cycles || 0]);
  rows.push(['Interrupt Context Switch Overhead', result.io_stats?.interrupt?.context_switch_overhead || 0]);
  rows.push(['Interrupt CPU Busy Cycles', result.io_stats?.interrupt?.cpu_busy_cycles || 0]);
  rows.push(['Interrupt Device Waiting Cycles', result.io_stats?.interrupt?.device_waiting_cycles || 0]);
  rows.push(['Interrupt Transfer Cycles', result.io_stats?.interrupt?.transfer_cycles || 0]);
  rows.push(['Interrupt Total Elapsed Cycles', result.io_stats?.interrupt?.total_elapsed_cycles || 0]);
  rows.push(['Interrupt Data Transferred', result.io_stats?.interrupt?.data_transferred || 0]);
  rows.push(['Interrupt CPU Utilization (%)', (result.io_stats?.interrupt?.cpu_utilization || 0).toFixed(2)]);
  rows.push(['Interrupt Throughput (bytes/cycle)', (result.io_stats?.interrupt?.throughput || 0).toFixed(4)]);
  rows.push(['Interrupt Overhead Cycles', result.io_stats?.interrupt?.overhead_cycles || 0]);
  rows.push(['DMA Setup Cycles', result.io_stats?.dma?.dma_setup_cycles || 0]);
  rows.push(['DMA Transfer Cycles', result.io_stats?.dma?.dma_transfer_cycles || 0]);
  rows.push(['DMA CPU Busy Cycles', result.io_stats?.dma?.cpu_busy_cycles || 0]);
  rows.push(['DMA Completion Interrupt Overhead', result.io_stats?.dma?.completion_interrupt_overhead || 0]);
  rows.push(['DMA Total Elapsed Cycles', result.io_stats?.dma?.total_elapsed_cycles || 0]);
  rows.push(['DMA Data Transferred', result.io_stats?.dma?.data_transferred || 0]);
  rows.push(['DMA CPU Utilization (%)', (result.io_stats?.dma?.cpu_utilization || 0).toFixed(2)]);
  rows.push(['DMA Throughput (bytes/cycle)', (result.io_stats?.dma?.throughput || 0).toFixed(4)]);
  rows.push(['DMA Overhead Cycles', result.io_stats?.dma?.overhead_cycles || 0]);
  rows.push(['Speedup PIO vs Interrupt', (result.io_stats?.comparison?.pio_vs_interrupt_speedup || 0).toFixed(2)]);
  rows.push(['Speedup PIO vs DMA', (result.io_stats?.comparison?.pio_vs_dma_speedup || 0).toFixed(2)]);
  rows.push(['Speedup Interrupt vs DMA', (result.io_stats?.comparison?.interrupt_vs_dma_speedup || 0).toFixed(2)]);
  rows.push(['Best Method', result.io_stats?.comparison?.best_method || '—']);
  rows.push(['IEEE 754 Calculations', result.ieee754_stats?.calculations || 0]);
  rows.push(['IEEE 754 Precision Errors', result.ieee754_stats?.precision_errors || 0]);
  rows.push(['IEEE 754 Binary32 Ops', result.ieee754_stats?.binary32_ops || 0]);
  rows.push(['IEEE 754 Binary64 Ops', result.ieee754_stats?.binary64_ops || 0]);
  rows.push(['IEEE 754 Single-to-Double Conversions', result.ieee754_stats?.single_to_double_conversions || 0]);
  rows.push(['IEEE 754 Double-to-Single Conversions', result.ieee754_stats?.double_to_single_conversions || 0]);
  rows.push(['IEEE 754 Precision Loss', (result.ieee754_stats?.precision_loss || 0).toFixed(4)]);
  rows.push(['IEEE 754 Binary32 Representations', result.ieee754_stats?.binary32_representations?.length || 0]);
  rows.push(['IEEE 754 Binary64 Representations', result.ieee754_stats?.binary64_representations?.length || 0]);
  rows.push(['IEEE 754 Precision Comparisons', result.ieee754_stats?.precision_comparisons?.length || 0]);

  const csvContent = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${simId}.csv"`);
  return res.send(csvContent);
}

function calculateIEEE754(value, type = 'single') {
  const number = Number(value);

  if (!Number.isFinite(number) && !Number.isNaN(number)) {
    // Infinity is a valid IEEE 754 value.
  }

  const buffer = new ArrayBuffer(type === 'double' ? 8 : 4);
  const view = new DataView(buffer);

  let binary;

  if (type === 'double') {
    view.setFloat64(0, number, false);
    binary = view.getBigUint64(0, false).toString(2).padStart(64, '0');
  } else {
    view.setFloat32(0, number, false);
    binary = view.getUint32(0, false).toString(2).padStart(32, '0');
  }

  const exponentBits = type === 'double'
    ? binary.slice(1, 12)
    : binary.slice(1, 9);

  const exponent = parseInt(exponentBits, 2);
  const maxExponent = type === 'double' ? 2047 : 255;

  let classification;

  if (exponent === maxExponent) {
    classification = Number.isNaN(number) ? 'NaN' : 'Infinity';
  } else if (exponent === 0) {
    classification = number === 0 ? 'Zero' : 'Subnormal';
  } else {
    classification = 'Normal';
  }

  return { binary, classification };
}


async function decomposeHandler(req, res) {
  try {
    const { value, type = 'single' } = req.body;

    if (value === undefined || value === null || value === '') {
      return res.status(400).json({ error: 'Value is required' });
    }

    const number = Number(value);

    if (Number.isNaN(number)) {
      return res.status(400).json({ error: 'Enter a valid number' });
    }

    if (!['single', 'double'].includes(type)) {
      return res.status(400).json({ error: 'Invalid precision type' });
    }

    const result = calculateIEEE754(number, type);

    return res.json({
      binary: result.binary,
      classification: result.classification,
      calculations: 1,
      precisionErrors: type === 'single' && Math.fround(number) !== number ? 1 : 0,
      binary32Ops: type === 'single' ? 1 : 0,
      binary64Ops: type === 'double' ? 1 : 0,
      singleToDoubleConversions: 0,
      doubleToSingleConversions: 0
    });
  } catch (error) {
    console.error('Decompose error:', error);
    return res.status(500).json({
      error: 'Decomposition failed',
      message: error.message
    });
  }
}



async function classifyHandler(req, res) {
  try {
    const { value, type = 'single' } = req.body;

    if (value === undefined || value === null || value === '') {
      return res.status(400).json({
        error: 'Value is required'
      });
    }

    if (!['single', 'double'].includes(type)) {
      return res.status(400).json({
        error: 'Invalid precision type'
      });
    }

    const number = Number(value);

    if (Number.isNaN(number)) {
      return res.status(400).json({
        error: 'Enter a valid number'
      });
    }

    const buffer = new ArrayBuffer(type === 'double' ? 8 : 4);
    const view = new DataView(buffer);

    let exponent;

    if (type === 'double') {
      view.setFloat64(0, number, false);
      const bits = view.getBigUint64(0, false);
      exponent = Number((bits >> 52n) & 0x7FFn);
    } else {
      view.setFloat32(0, number, false);
      const bits = view.getUint32(0, false);
      exponent = (bits >>> 23) & 0xFF;
    }

    const maxExponent = type === 'double' ? 2047 : 255;

    let classification;

    if (exponent === maxExponent) {
      classification = Number.isNaN(number)
        ? 'NaN'
        : 'Infinity';
    } else if (exponent === 0) {
      classification = number === 0
        ? 'Zero'
        : 'Subnormal';
    } else {
      classification = 'Normal';
    }

    return res.json({ classification });

  } catch (error) {
    console.error('Classify error:', error);

    return res.status(500).json({
      error: 'Classification failed',
      message: error.message
    });
  }
}


async function precisionCompareHandler(req, res) {
  try {
    const { reference, single, double: doubleVal, type } = req.body;
    if (reference === undefined || single === undefined || doubleVal === undefined) {
      return res.status(400).json({ error: 'All values are required' });
    }

    const config = {
      workload: { request_count: 1, pattern: 'sequential', seed: 42 },
      io: { dma_enabled: true, interrupt_latency_cycles: 4, dma_bandwidth_bytes: 1000000000, programmed_io_cycles_per_byte: 1, device_latency_cycles: 10, interrupt_vector_base: 128 },
      cache: { l1_size: 32768, l1_block_size: 64, l1_associativity: 4, l1_replacement: 'LRU', l2_size: 524288, l2_block_size: 64, l2_associativity: 8, l2_replacement: 'LRU', l3_size: 8388608, l3_block_size: 64, l3_associativity: 16, l3_replacement: 'FIFO' },
      memory: { page_size: 4096, physical_memory_mb: 4096, swap_size_mb: 2048, tlb_size: 64, tlb_replacement: 'LRU', page_replacement: 'LRU' }
    };

    config.workload.fare_base = parseFloat(reference);
    if (type === 'double') config.workload.fare_base = parseFloat(reference) * 2;

    const { id, result } = await runSimulationWithArgs(config);

    const comparisons = result.ieee754_stats?.precision_comparisons || [];
    const cmp = comparisons[0] || {
      reference_value: parseFloat(reference),
      single_value: parseFloat(single),
      double_value: parseFloat(doubleVal),
      single_reconstruction: parseFloat(single),
      has_precision_loss: false,
      representation_error: 0
    };

    res.json({
      reference: cmp.reference_value,
      single: cmp.single_value,
      double: cmp.double_value,
      reconstruction: cmp.single_reconstruction,
      hasPrecisionLoss: cmp.has_precision_loss,
      representationError: cmp.representation_error
    });
  } catch (error) {
    console.error('Precision compare error:', error);
    res.status(500).json({ error: 'Precision comparison failed' });
  }
}

async function convertHandler(req, res) {
  try {
    const { value, type } = req.body;
    if (value === undefined || value === null) {
      return res.status(400).json({ error: 'Value is required' });
    }

    const config = {
      workload: { request_count: 1, pattern: 'sequential', seed: 42 },
      io: { dma_enabled: true, interrupt_latency_cycles: 4, dma_bandwidth_bytes: 1000000000, programmed_io_cycles_per_byte: 1, device_latency_cycles: 10, interrupt_vector_base: 128 },
      cache: { l1_size: 32768, l1_block_size: 64, l1_associativity: 4, l1_replacement: 'LRU', l2_size: 524288, l2_block_size: 64, l2_associativity: 8, l2_replacement: 'LRU', l3_size: 8388608, l3_block_size: 64, l3_associativity: 16, l3_replacement: 'FIFO' },
      memory: { page_size: 4096, physical_memory_mb: 4096, swap_size_mb: 2048, tlb_size: 64, tlb_replacement: 'LRU', page_replacement: 'LRU' }
    };

    config.workload.fare_base = parseFloat(value);

    const { id, result } = await runSimulationWithArgs(config);

    const ieee754 = result.ieee754_stats || {};
    const binary32 = ieee754.binary32_representations?.[0] || '—';
    const binary64 = ieee754.binary64_representations?.[0] || '—';
    const classification = ieee754.classification || ieee754.comparison?.best_method || '—';

    let resultBinary, resultClassification;
    if (type === 'single-to-double') {
      resultBinary = binary64;
      resultClassification = classification;
    } else {
      resultBinary = binary32;
      resultClassification = classification;
    }

    res.json({ binary: resultBinary, classification: resultClassification });
  } catch (error) {
    console.error('Convert error:', error);
    res.status(500).json({ error: 'Conversion failed' });
  }
}

function buildFullConfig(input) {
  const config = JSON.parse(JSON.stringify(input));

  config.cache = config.cache || {};
  config.memory = config.memory || {};
  config.io = config.io || {};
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

  if (!config.io.dma_enabled) config.io.dma_enabled = true;
  if (!config.io.interrupt_latency_cycles) config.io.interrupt_latency_cycles = 4;
  if (!config.io.dma_bandwidth_bytes) config.io.dma_bandwidth_bytes = 1000000000;
  if (!config.io.programmed_io_cycles_per_byte) config.io.programmed_io_cycles_per_byte = 1;
  if (!config.io.device_latency_cycles) config.io.device_latency_cycles = 10;
  if (!config.io.interrupt_vector_base) config.io.interrupt_vector_base = 128;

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
  decomposeHandler,
  classifyHandler,
  precisionCompareHandler,
  convertHandler,
  getAnalyticsHandler,
  exportJsonHandler,
  exportCsvHandler,
  simulationStore,
  historyStore,
  clearHistoryStore
};