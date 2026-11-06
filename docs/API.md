# RAILCORE X API Documentation

## Overview

RAILCORE X provides a REST API for simulation control and data exchange between the Node.js backend and React frontend.

## Base URL

```
http://localhost:3001/api
```

## Endpoints

### POST /api/simulate

Run a simulation with the specified configuration.

**Request Body:**
```json
{
  "cache": {
    "l1_size": 32768,
    "l1_block_size": 64,
    "l1_associativity": 4,
    "l1_replacement": "LRU",
    "l2_size": 524288,
    "l2_block_size": 64,
    "l2_associativity": 8,
    "l2_replacement": "LRU",
    "l3_size": 8388608,
    "l3_block_size": 64,
    "l3_associativity": 16,
    "l3_replacement": "FIFO"
  },
  "memory": {
    "page_size": 4096,
    "physical_memory_mb": 4096,
    "swap_size_mb": 2048,
    "tlb_size": 64,
    "tlb_replacement": "LRU",
    "page_replacement": "LRU"
  },
  "io": {
    "dma_enabled": true,
    "interrupt_latency_cycles": 4,
    "dma_bandwidth_bytes": 1000000000,
    "programmed_io_cycles_per_byte": 1
  },
  "workload": {
    "request_count": 1000,
    "pattern": "hotspot",
    "seed": 42,
    "fare_base": 150.00,
    "tax_rate": 0.18,
    "reservation_charge": 25.00
  }
}
```

**Response:**
```json
{
  "simulation_id": "sim_9052",
  "status": "completed",
  "summary": {
    "total_cycles": 9052,
    "elapsed_time_ms": 12
  },
  "cache_stats": {
    "l1": {
      "accesses": 1000,
      "hits": 912,
      "misses": 88,
      "hit_ratio": 0.912
    },
    "l2": {
      "accesses": 88,
      "hits": 76,
      "misses": 12,
      "hit_ratio": 0.864
    },
    "l3": {
      "accesses": 12,
      "hits": 10,
      "misses": 2,
      "hit_ratio": 0.833
    },
    "amat": 2.64
  },
  "vm_stats": {
    "tlb_hits": 948,
    "tlb_misses": 52,
    "page_faults": 0
  },
  "workload": {
    "request_count": 1000,
    "pattern": "hotspot"
  }
}
```

### GET /api/config

Get the default simulation configuration.

**Response:**
```json
{
  "cache": { ...default cache config... },
  "memory": { ...default memory config... },
  "io": { ...default io config... },
  "workload": { ...default workload config... }
}
```

### GET /api/test

Test API connectivity.

**Response:**
```json
{
  "status": "ok",
  "message": "RAILCORE X API is running"
}
```

## Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `simulation_id` | string | Unique identifier for the simulation |
| `status` | string | "completed" or "failed" |
| `total_cycles` | number | Total CPU cycles executed |
| `elapsed_time_ms` | number | Wall-clock time in milliseconds |
| `cache_stats.l1.accesses` | number | Total L1 cache accesses |
| `cache_stats.l1.hits` | number | L1 cache hits |
| `cache_stats.l1.misses` | number | L1 cache misses |
| `cache_stats.l1.hit_ratio` | number | L1 hit ratio (0-1) |
| `cache_stats.l2.*` | object | Same structure for L2 |
| `cache_stats.l3.*` | object | Same structure for L3 |
| `cache_stats.amat` | number | Average Memory Access Time |
| `vm_stats.tlb_hits` | number | TLB hits |
| `vm_stats.tlb_misses` | number | TLB misses |
| `vm_stats.page_faults` | number | Page faults |
| `workload.request_count` | number | Number of booking requests |
| `workload.pattern` | string | Access pattern type |