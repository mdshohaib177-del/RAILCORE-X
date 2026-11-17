# Phase 7 Digital Twin Dashboard - Architecture Plan

## Overview

Phase 7 adds a Node.js Express backend API and extends the React frontend to create a complete Digital Twin Dashboard for RAILCORE X. The dashboard connects to the actual C++ simulation engine.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    RAILCORE X DIGITAL TWIN                       │
├─────────────────┬───────────────────────┬─────────────────────┤
│   React Frontend │    Express Backend      │   C++ Simulation    │
│ (Port 5173)      │ (Port 3001)             │ (railcore_sim.exe)  │
├─────────────────┼───────────────────────┼─────────────────────┤
│ • Dashboard      │ • REST API            │ • Cache Hierarchy   │
│ • Cache Lab      │ • Health Check        │ • Virtual Memory    │
│ • Virtual Memory │ • Config Management   │ • IEEE 754 Engine   │
│ • IEEE 754       │ • Simulation Runner   │ • I/O Simulation    │
│ • I/O Interface  │ • Simulation History  │ • Workload Engine   │
│ • Workload       │ • Compare Endpoint    │                     │
│ • Analytics      │ • Export (JSON/CSV)   │                     │
│ • History        │ • Request Isolation   │                     │
└─────────────────┴───────────────────────┴─────────────────────┘
```

## Backend Implementation

### Files to Create
- `backend/app.js` - Express server entry
- `backend/routes/api.js` - API route handlers
- `backend/controllers/simulationController.js` - Simulation business logic
- `backend/middleware/validation.js` - Request validation
- `backend/utils/simulationRunner.js` - C++ process execution
- `backend/utils/fileManager.js` - Temp file management
- `backend/utils/historyStore.js` - Simulation history storage
- `backend/package.json` - Dependencies

### API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/health | Health check |
| GET | /api/config | Get configuration schema |
| PUT | /api/config | Update configuration |
| POST | /api/simulation/run | Run simulation |
| GET | /api/simulation/:id | Get simulation result |
| GET | /api/simulation/:id/status | Get simulation status |
| GET | /api/simulation/history | Get simulation history |
| POST | /api/simulation/compare | Compare experiments |
| GET | /api/analytics/:id | Get analytics |
| GET | /api/export/:id/json | Export JSON |
| GET | /api/export/:id/csv | Export CSV |

### C++ Executable Integration

The `railcore_sim.exe` accepts configuration via `--config "<json>"` and outputs JSON to stdout.

**Execution flow:**
1. Backend validates incoming config
2. Creates isolated temp directory for run
3. Writes config file
4. Executes: `railcore_sim.exe --file <temp_config.json>`
5. Captures stdout as JSON
6. Parses and stores result
7. Cleans up temp files
8. Returns structured response

**Process isolation:**
- Each simulation gets unique ID and temp directory
- Parallel requests use separate working directories
- 30-second timeout for C++ process
- Error handling for failed executions

## Frontend Implementation

### Pages to Extend/Create

1. **SimulationHistory.jsx** - Historical runs view
2. **Analytics.jsx** - Comparison and analysis
3. **ExportModal.jsx** - JSON/CSV export dialog

### Data Flow

```
User Action → API Call → Simulation Runner → C++ Engine → JSON Output 
                                                        ↓
                                                  Backend Parses & Stores
                                                        ↓
                                                  React Fetches Result
                                                        ↓
                                                  Dashboard Updates
```

## Configuration Schema

```json
{
  "cache": {
    "l1_size": 32768,
    "l1_block_size": 64,
    "l1_associativity": 4,
    "l1_replacement": "LRU",
    "l2_size": 524288,
    "l3_size": 8388608
  },
  "memory": {
    "page_size": 4096,
    "physical_memory_mb": 4096,
    "tlb_size": 64,
    "page_replacement": "LRU"
  },
  "workload": {
    "request_count": 100,
    "pattern": "sequential",
    "seed": 42,
    "fare_base": 150.0,
    "tax_rate": 0.18,
    "reservation_charge": 25.0
  }
}
```

## Response Schema

```json
{
  "simulation_id": "sim_12345",
  "status": "completed",
  "started_at": "2024-01-15T10:00:00Z",
  "completed_at": "2024-01-15T10:00:05Z",
  "summary": {
    "total_cycles": 154200,
    "elapsed_ms": 1250,
    "total_fare": 207.24
  },
  "cache_stats": {
    "l1": {"accesses": 100, "hits": 85, "misses": 15, "hit_ratio": 0.85},
    "l2": {"accesses": 15, "hits": 10, "misses": 5, "hit_ratio": 0.67},
    "l3": {"accesses": 5, "hits": 3, "misses": 2, "hit_ratio": 0.60},
    "amat": 1.45
  },
  "vm_stats": {
    "tlb_hits": 90,
    "tlb_misses": 10,
    "page_faults": 5,
    "tlb_hit_ratio": 0.90
  }
}
```

## Implementation Steps

1. Create backend directory and package.json
2. Implement core simulation runner
3. Create API routes
4. Add middleware and utilities
5. Update frontend API client
6. Create History page
7. Create Analytics page
8. Add navigation
9. Test end-to-end integration
10. Run full test suite

## Dependencies

Backend:
- express: ^4.18.2
- cors: ^2.8.5
- dotenv: ^16.0.3
- uuid: ^9.0.0

Frontend already has:
- axios
- react-router-dom
- recharts
- framer-motion
- lucide-react (to be added)