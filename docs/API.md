# RAILCORE X API Documentation

## Overview

RAILCORE X provides a REST API for simulation control and data exchange between the Node.js backend and React frontend.

## Base URL

```
http://localhost:3001/api
```

## Endpoints

### GET /api/health

Health check with C++ engine status.

**Response:**
```json
{
  "status": "healthy",
  "service": "RAILCORE X Backend API",
  "version": "1.0.0",
  "cpp_engine": {
    "executable": "D:\\coding\\coa pbl 1\\railcore-x\\build\\railcore_sim.exe",
    "available": true
  },
  "timestamp": "2026-11-30T04:41:57.533Z"
}
```

### GET /api/config

Get the default simulation configuration and validation constraints.

**Response:**
```json
{
  "defaults": {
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
      "programmed_io_cycles_per_byte": 1,
      "device_latency_cycles": 10,
      "interrupt_vector_base": 128
    },
    "workload": {
      "request_count": 100,
      "pattern": "sequential",
      "seed": 42,
      "fare_base": 150,
      "tax_rate": 0.18,
      "reservation_charge": 25
    }
  },
  "valid_patterns": ["sequential", "random", "repetitive", "hotspot"],
  "constraints": {
    "request_count": { "min": 100, "max": 10000000 },
    "fare_base": { "min": 0, "max": 10000 },
    "tax_rate": { "min": 0, "max": 1 },
    "reservation_charge": { "min": 0, "max": 1000 },
    "l1_size": { "min": 1024 },
    "l2_size": { "min": 16384 },
    "l3_size": { "min": 1048576 },
    "seed": { "min": 1, "max": 1000000 },
    "interrupt_latency_cycles": { "min": 1, "max": 10000 },
    "dma_bandwidth_bytes": { "min": 1, "max": 10000000000 },
    "programmed_io_cycles_per_byte": { "min": 1, "max": 1000 },
    "device_latency_cycles": { "min": 1, "max": 100000 },
    "interrupt_vector_base": { "min": 0, "max": 65535 }
  }
}
```

### PUT /api/config

Validate a custom configuration.

**Request Body:** Same structure as defaults (partial configs accepted)

**Response (Success):**
```json
{
  "success": true,
  "message": "Configuration validated successfully",
  "config": { ...validated full config... }
}
```

**Response (Error):**
```json
{
  "error": "Invalid configuration",
  "details": ["l1_size must be at least 1024", "pattern must be one of: sequential, random, repetitive, hotspot"]
}
```

### POST /api/simulation/run

Run a simulation with the specified configuration.

**Request Body:**
```json
{
  "cache": { "l1_size": 32768, "l1_block_size": 64, "l1_associativity": 4, "l1_replacement": "LRU", "l2_size": 524288, "l2_block_size": 64, "l2_associativity": 8, "l2_replacement": "LRU", "l3_size": 8388608, "l3_block_size": 64, "l3_associativity": 16, "l3_replacement": "FIFO" },
  "memory": { "page_size": 4096, "physical_memory_mb": 4096, "swap_size_mb": 2048, "tlb_size": 64, "tlb_replacement": "LRU", "page_replacement": "LRU" },
  "io": { "dma_enabled": true, "interrupt_latency_cycles": 4, "dma_bandwidth_bytes": 1000000000, "programmed_io_cycles_per_byte": 1, "device_latency_cycles": 10, "interrupt_vector_base": 128 },
  "workload": { "request_count": 1000, "pattern": "hotspot", "seed": 42, "fare_base": 150.00, "tax_rate": 0.18, "reservation_charge": 25.00 }
}
```

**Response:**
```json
{
  "simulation_id": "sim_1796013723522_4caab79a",
  "status": "completed",
  "started_at": "2026-11-30T04:42:03.523Z",
  "completed_at": "2026-11-30T04:42:03.772Z",
  "config": { ... },
  "summary": {
    "total_cycles": 5825,
    "elapsed_ms": 0,
    "total_fare": 202
  },
  "cache_stats": {
    "l1": { "accesses": 100, "hits": 75, "misses": 25, "hit_ratio": 0.75 },
    "l2": { "accesses": 25, "hits": 0, "misses": 25, "hit_ratio": 0 },
    "l3": { "accesses": 25, "hits": 0, "misses": 25, "hit_ratio": 0 },
    "amat": 36
  },
  "vm_stats": {
    "tlb_hits": 84,
    "tlb_misses": 16,
    "page_faults": 16,
    "page_walks": 16,
    "page_replacements": 0,
    "tlb_hit_ratio": 0.84
  },
  "fare_breakdown": {
    "base_fare": 150,
    "base_minor": 15000,
    "cancellation_charge": 0,
    "cancellation_minor": 0,
    "discount": 0,
    "discount_minor": 0,
    "payable_amount": 202,
    "refund_amount": 0,
    "refund_minor": 0,
    "reservation_charge": 25,
    "reservation_minor": 2500,
    "tax_amount": 27,
    "tax_minor": 2700,
    "total_minor": 20200
  },
  "ieee754_stats": {
    "binary32_ops": 2,
    "binary32_representations": ["01000011000101100000000000000000", "00111110001110000101000111101100"],
    "binary64_ops": 2,
    "binary64_representations": [],
    "calculations": 0,
    "double_to_single_conversions": 0,
    "precision_comparisons": [{ "double_value": 150, "has_precision_loss": false, "reference_value": 150, "representation_error": 0, "single_reconstruction": 150, "single_value": 150 }],
    "precision_errors": 0,
    "single_to_double_conversions": 0
  },
  "io_stats": {
    "comparison": { "best_method": "Interrupt-Driven I/O", "interrupt_vs_dma_speedup": 0.8, "pio_vs_dma_speedup": 164.24, "pio_vs_interrupt_speedup": 205.3 },
    "dma": { "completion_interrupt_overhead": 15, "cpu_busy_cycles": 25, "cpu_utilization": 100, "data_transferred": 4096, "dma_setup_cycles": 10, "dma_transfer_cycles": 1, "overhead_cycles": 25, "throughput": 163.84, "total_elapsed_cycles": 25 },
    "interrupt": { "context_switch_overhead": 20, "cpu_busy_cycles": 31, "cpu_utilization": 155, "data_transferred": 4096, "device_waiting_cycles": 10, "interrupt_count": 1, "interrupt_handling_cycles": 10, "overhead_cycles": 30, "throughput": 204.8, "total_elapsed_cycles": 20, "transfer_cycles": 4096 },
    "pio": { "cpu_busy_cycles": 4106, "cpu_polling_cycles": 10, "cpu_utilization": 100, "data_transferred": 4096, "device_waiting_cycles": 10, "overhead_cycles": 10, "throughput": 0.997564539698003, "total_elapsed_cycles": 4106, "total_polling_ops": 10, "transfer_cycles": 4096 }
  },
  "workload_config": { "request_count": 100, "pattern": "sequential", "seed": 42, "fare_base": 150, "tax_rate": 0.18, "reservation_charge": 25 },
  "workload_comparisons": [],
  "raw_result": { ... }
}
```

### GET /api/simulation/:id

Get full simulation result by ID.

### GET /api/simulation/:id/status

Get simulation status only.

### GET /api/simulation/history

List simulation history (up to 50 entries, sorted by completion time descending).

**Response:**
```json
[
  {
    "id": "sim_1796013723522_4caab79a",
    "status": "completed",
    "started_at": "2026-11-30T04:42:03.523Z",
    "completed_at": "2026-11-30T04:42:03.772Z",
    "workload": "sequential",
    "total_cycles": 5825,
    "total_fare": 202
  },
  ...
]
```

### POST /api/simulation/compare

Compare two experiment configurations.

**Request Body:**
```json
{
  "experiment1": { "workload": { "request_count": 100, "pattern": "sequential", "seed": 42 } },
  "experiment2": { "workload": { "request_count": 100, "pattern": "random", "seed": 123 } }
}
```

**Response:**
```json
{
  "experiment_a": { "id": "...", "config": {...}, "result": {...} },
  "experiment_b": { "id": "...", "config": {...}, "result": {...} },
  "analysis": {
    "total_cycles_improvement": "284.55% slower",
    "cache_hit_improvement": null,
    "tlb_hit_improvement": null,
    "fare_difference": "₹0.00 cheaper"
  }
}
```

### GET /api/analytics/:id

Get detailed analytics for a simulation.

**Response:**
```json
{
  "id": "sim_1796013723522_4caab79a",
  "cache_analysis": {
    "l1": { "hit_ratio": 0.75, "misses": 25, "miss_rate": 25 },
    "l2": { "hit_ratio": 0, "misses": 25, "miss_rate": 100 },
    "l3": { "hit_ratio": 0, "misses": 25, "miss_rate": 100 },
    "amat": 36,
    "overall_accesses": 150
  },
  "memory_analysis": {
    "tlb_hit_ratio": 0.84,
    "page_fault_rate": 16,
    "total_page_faults": 16,
    "page_replacements": 0
  },
  "io_analysis": {
    "pio": { "total_polling_ops": 10, "cpu_polling_cycles": 10, "cpu_busy_cycles": 4106, "device_waiting_cycles": 10, "transfer_cycles": 4096, "total_elapsed_cycles": 4106, "data_transferred": 4096, "cpu_utilization": 100, "throughput": 0.997564539698003, "overhead_cycles": 10, "overhead_ratio": 0.0024354603019970775 },
    "interrupt": { "interrupt_count": 1, "interrupt_handling_cycles": 10, "context_switch_overhead": 20, "cpu_busy_cycles": 31, "device_waiting_cycles": 10, "transfer_cycles": 4096, "total_elapsed_cycles": 20, "data_transferred": 4096, "cpu_utilization": 155, "throughput": 204.8, "overhead_cycles": 30, "overhead_ratio": 1.5 },
    "dma": { "dma_setup_cycles": 10, "dma_transfer_cycles": 1, "cpu_busy_cycles": 25, "completion_interrupt_overhead": 15, "total_elapsed_cycles": 25, "data_transferred": 4096, "cpu_utilization": 100, "throughput": 163.84, "overhead_cycles": 25, "overhead_ratio": 1 },
    "comparison": { "pio_vs_interrupt_speedup": 205.3, "pio_vs_dma_speedup": 164.24, "interrupt_vs_dma_speedup": 0.8, "best_method": "Interrupt-Driven I/O" },
    "ieee754_stats": { "calculations": 0, "precision_errors": 0, "precision_loss": 0, "binary32_ops": 2, "binary64_ops": 2, "single_to_double_conversions": 0, "double_to_single_conversions": 0, "binary32_representations": [...], "binary64_representations": [], "precision_comparisons": [...] }
  },
  "performance_summary": { "total_cycles": 5825, "elapsed_ms": 0, "total_fare": 202, "cycles_per_request": 58.25 }
}
```

### GET /api/export/:id/json

Export simulation as JSON file (download).

### GET /api/export/:id/csv

Export simulation as CSV file (download).

### POST /api/ieee754/decompose

Decompose a floating-point value.

**Request:**
```json
{ "value": 150.5, "type": "single" }
```

**Response:**
```json
{
  "binary": "01000011000101100000000000000000",
  "classification": "NORMAL",
  "calculations": 1,
  "precisionErrors": 0,
  "binary32Ops": 1,
  "binary64Ops": 0,
  "singleToDoubleConversions": 0,
  "doubleToSingleConversions": 0
}
```

### POST /api/ieee754/classify

Classify a floating-point value.

**Request:**
```json
{ "value": 150.5, "type": "single" }
```

**Response:**
```json
{ "classification": "NORMAL" }
```

### POST /api/ieee754/precision-compare

Compare precision between single and double representations.

**Request:**
```json
{ "reference": 150.5, "single": 150.5, "double": 150.5, "type": "single" }
```

**Response:**
```json
{
  "reference": 150.5,
  "single": 150.5,
  "double": 150.5,
  "reconstruction": 150.5,
  "hasPrecisionLoss": false,
  "representationError": 0
}
```

### POST /api/ieee754/convert

Convert between single and double precision.

**Request:**
```json
{ "value": 150.5, "type": "single-to-double" }
```

**Response:**
```json
{
  "binary": "0100000001100101100000000000000000000000000000000000000000000000",
  "classification": "NORMAL"
}
```

## Response Fields Reference

| Field | Type | Description |
|-------|------|-------------|
| `simulation_id` | string | Unique identifier for the simulation |
| `status` | string | "completed" or "failed" |
| `total_cycles` | number | Total CPU cycles executed |
| `elapsed_ms` | number | Wall-clock time in milliseconds |
| `total_fare` | number | Total fare calculated |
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
| `vm_stats.page_walks` | number | Page table walks |
| `vm_stats.page_replacements` | number | Page replacements |
| `vm_stats.tlb_hit_ratio` | number | TLB hit ratio (0-1) |
| `fare_breakdown.base_fare` | number | Base fare in rupees |
| `fare_breakdown.tax_amount` | number | Tax amount |
| `fare_breakdown.reservation_charge` | number | Reservation charge |
| `fare_breakdown.total_minor` | number | Total in minor units (paise) |
| `ieee754_stats.binary32_ops` | number | Binary32 operations count |
| `ieee754_stats.binary64_ops` | number | Binary64 operations count |
| `ieee754_stats.precision_comparisons` | array | Precision comparison results |
| `io_stats.pio.cpu_utilization` | number | PIO CPU utilization percentage |
| `io_stats.interrupt.cpu_utilization` | number | Interrupt CPU utilization percentage |
| `io_stats.dma.cpu_utilization` | number | DMA CPU utilization percentage |
| `io_stats.comparison.best_method` | string | Recommended I/O method |
| `workload_config.request_count` | number | Number of booking requests |
| `workload_config.pattern` | string | Access pattern type |

## Error Responses

All endpoints return standardized error responses:

```json
{
  "error": "Error description",
  "message": "Detailed error message"
}
```

Common HTTP status codes:
- `200` - Success
- `400` - Invalid request (validation error)
- `404` - Resource not found (invalid simulation ID)
- `500` - Internal server error (simulation failure)

## Path Traversal Protection

All endpoints that accept simulation IDs validate against path traversal attacks:
- IDs containing `..`, `/`, or `\` are rejected with 404
- IDs longer than 256 characters are rejected

---

🤖 Generated with [Claude Code](https://claude.com/claude-code)