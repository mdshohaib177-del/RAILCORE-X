const VALID_PATTERNS = ['sequential', 'random', 'repetitive', 'hotspot'];
const VALID_REPLACEMENT_POLICIES = ['LRU', 'FIFO'];
const VALID_PAGE_SIZES = [1024, 2048, 4096, 8192, 16384, 32768, 65536];

const DEFAULT_CONFIG = {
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
};

function validateConfig(config) {
  const errors = [];

  if (config === null || config === undefined || typeof config !== 'object' || Array.isArray(config)) {
    errors.push('Configuration must be an object');
    return { valid: false, errors };
  }

  // Reject empty objects (likely from failed JSON parsing of non-object input)
  if (Object.keys(config).length === 0) {
    errors.push('Configuration must not be empty');
    return { valid: false, errors };
  }

  const cache = config.cache || {};
  if (cache.l1_size !== undefined) {
    if (typeof cache.l1_size !== 'number' || cache.l1_size < 1024) {
      errors.push('l1_size must be a number >= 1024');
    }
  }
  if (cache.l1_block_size !== undefined) {
    if (typeof cache.l1_block_size !== 'number' || ![16, 32, 64, 128].includes(cache.l1_block_size)) {
      errors.push('l1_block_size must be one of: 16, 32, 64, 128');
    }
  }
  if (cache.l1_associativity !== undefined) {
    if (typeof cache.l1_associativity !== 'number' || ![1, 2, 4, 8, 16, 32].includes(cache.l1_associativity)) {
      errors.push('l1_associativity must be one of: 1, 2, 4, 8, 16, 32');
    }
  }
  if (cache.l2_size !== undefined) {
    if (typeof cache.l2_size !== 'number' || cache.l2_size < 16384) {
      errors.push('l2_size must be a number >= 16384');
    }
  }
  if (cache.l3_size !== undefined) {
    if (typeof cache.l3_size !== 'number' || cache.l3_size < 1048576) {
      errors.push('l3_size must be a number >= 1048576');
    }
  }
  if (cache.l2_block_size !== undefined) {
    if (typeof cache.l2_block_size !== 'number' || ![16, 32, 64, 128].includes(cache.l2_block_size)) {
      errors.push('l2_block_size must be one of: 16, 32, 64, 128');
    }
  }
  if (cache.l3_block_size !== undefined) {
    if (typeof cache.l3_block_size !== 'number' || ![16, 32, 64, 128].includes(cache.l3_block_size)) {
      errors.push('l3_block_size must be one of: 16, 32, 64, 128');
    }
  }
  if (cache.l2_associativity !== undefined) {
    if (typeof cache.l2_associativity !== 'number' || ![1, 2, 4, 8, 16, 32].includes(cache.l2_associativity)) {
      errors.push('l2_associativity must be one of: 1, 2, 4, 8, 16, 32');
    }
  }
  if (cache.l3_associativity !== undefined) {
    if (typeof cache.l3_associativity !== 'number' || ![1, 2, 4, 8, 16, 32].includes(cache.l3_associativity)) {
      errors.push('l3_associativity must be one of: 1, 2, 4, 8, 16, 32');
    }
  }
  if (cache.l1_replacement !== undefined) {
    if (typeof cache.l1_replacement !== 'string' || !VALID_REPLACEMENT_POLICIES.includes(cache.l1_replacement)) {
      errors.push(`l1_replacement must be one of: ${VALID_REPLACEMENT_POLICIES.join(', ')}`);
    }
  }
  if (cache.l2_replacement !== undefined) {
    if (typeof cache.l2_replacement !== 'string' || !VALID_REPLACEMENT_POLICIES.includes(cache.l2_replacement)) {
      errors.push(`l2_replacement must be one of: ${VALID_REPLACEMENT_POLICIES.join(', ')}`);
    }
  }
  if (cache.l3_replacement !== undefined) {
    if (typeof cache.l3_replacement !== 'string' || !VALID_REPLACEMENT_POLICIES.includes(cache.l3_replacement)) {
      errors.push(`l3_replacement must be one of: ${VALID_REPLACEMENT_POLICIES.join(', ')}`);
    }
  }

  const memory = config.memory || {};
  if (memory.page_size !== undefined) {
    if (typeof memory.page_size !== 'number' || !VALID_PAGE_SIZES.includes(memory.page_size)) {
      errors.push('page_size must be one of: 1024, 2048, 4096, 8192, 16384, 32768, 65536');
    }
  }
  if (memory.physical_memory_mb !== undefined) {
    if (typeof memory.physical_memory_mb !== 'number' || memory.physical_memory_mb < 1 || memory.physical_memory_mb > 65536) {
      errors.push('physical_memory_mb must be a number between 1 and 65536');
    }
  }
  if (memory.swap_size_mb !== undefined) {
    if (typeof memory.swap_size_mb !== 'number' || memory.swap_size_mb < 1 || memory.swap_size_mb > 65536) {
      errors.push('swap_size_mb must be a number between 1 and 65536');
    }
  }
  if (memory.tlb_size !== undefined) {
    if (typeof memory.tlb_size !== 'number' || memory.tlb_size < 4 || memory.tlb_size > 4096) {
      errors.push('tlb_size must be a number between 4 and 4096');
    }
  }
  if (memory.tlb_replacement !== undefined) {
    if (typeof memory.tlb_replacement !== 'string' || !VALID_REPLACEMENT_POLICIES.includes(memory.tlb_replacement)) {
      errors.push(`tlb_replacement must be one of: ${VALID_REPLACEMENT_POLICIES.join(', ')}`);
    }
  }
  if (memory.page_replacement !== undefined) {
    if (typeof memory.page_replacement !== 'string' || !VALID_REPLACEMENT_POLICIES.includes(memory.page_replacement)) {
      errors.push(`page_replacement must be one of: ${VALID_REPLACEMENT_POLICIES.join(', ')}`);
    }
  }

  const workload = config.workload || {};
  if (workload.request_count !== undefined) {
    if (typeof workload.request_count !== 'number' || workload.request_count < 100 || workload.request_count > 10000000) {
      errors.push('request_count must be a number between 100 and 10000000');
    }
  }
  if (workload.pattern !== undefined) {
    if (!VALID_PATTERNS.includes(workload.pattern)) {
      errors.push(`pattern must be one of: ${VALID_PATTERNS.join(', ')}`);
    }
  }
  if (workload.seed !== undefined) {
    if (typeof workload.seed !== 'number' || workload.seed < 1 || workload.seed > 1000000) {
      errors.push('seed must be a number between 1 and 1000000');
    }
  }
  if (workload.fare_base !== undefined) {
    if (typeof workload.fare_base !== 'number' || workload.fare_base < 0 || workload.fare_base > 10000) {
      errors.push('fare_base must be a number between 0 and 10000');
    }
  }
  if (workload.tax_rate !== undefined) {
    if (typeof workload.tax_rate !== 'number' || workload.tax_rate < 0 || workload.tax_rate > 1) {
      errors.push('tax_rate must be a number between 0 and 1');
    }
  }
  if (workload.reservation_charge !== undefined) {
    if (typeof workload.reservation_charge !== 'number' || workload.reservation_charge < 0 || workload.reservation_charge > 1000) {
      errors.push('reservation_charge must be a number between 0 and 1000');
    }
  }

  // I/O configuration validation
  const io = config.io || {};
  if (io.dma_enabled !== undefined) {
    if (typeof io.dma_enabled !== 'boolean') {
      errors.push('dma_enabled must be a boolean');
    }
  }
  if (io.interrupt_latency_cycles !== undefined) {
    if (typeof io.interrupt_latency_cycles !== 'number' || io.interrupt_latency_cycles < 1 || io.interrupt_latency_cycles > 10000) {
      errors.push('interrupt_latency_cycles must be a number between 1 and 10000');
    }
  }
  if (io.dma_bandwidth_bytes !== undefined) {
    if (typeof io.dma_bandwidth_bytes !== 'number' || io.dma_bandwidth_bytes < 1 || io.dma_bandwidth_bytes > 10000000000) {
      errors.push('dma_bandwidth_bytes must be a number between 1 and 10000000000');
    }
  }
  if (io.programmed_io_cycles_per_byte !== undefined) {
    if (typeof io.programmed_io_cycles_per_byte !== 'number' || io.programmed_io_cycles_per_byte < 1 || io.programmed_io_cycles_per_byte > 1000) {
      errors.push('programmed_io_cycles_per_byte must be a number between 1 and 1000');
    }
  }
  if (io.device_latency_cycles !== undefined) {
    if (typeof io.device_latency_cycles !== 'number' || io.device_latency_cycles < 1 || io.device_latency_cycles > 100000) {
      errors.push('device_latency_cycles must be a number between 1 and 100000');
    }
  }
  if (io.interrupt_vector_base !== undefined) {
    if (typeof io.interrupt_vector_base !== 'number' || io.interrupt_vector_base < 0 || io.interrupt_vector_base > 65535) {
      errors.push('interrupt_vector_base must be a number between 0 and 65535');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    defaults: DEFAULT_CONFIG
  };
}

function validateWorkloadConfig(req, res, next) {
  const result = validateConfig(req.body);
  if (!result.valid) {
    return res.status(400).json({
      error: 'Invalid configuration',
      details: result.errors
    });
  }
  req.validatedConfig = req.body;
  next();
}

module.exports = {
  validateConfig,
  validateWorkloadConfig,
  VALID_PATTERNS,
  VALID_REPLACEMENT_POLICIES,
  DEFAULT_CONFIG
};