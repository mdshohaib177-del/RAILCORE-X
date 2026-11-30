# RAILCORE X — Railway Server Digital Twin & Memory Intelligence Platform

A comprehensive Computer Organization and Architecture simulation platform for modeling memory subsystems under peak railway booking server workloads.

## 📚 Academic Project - Computer Architecture Lab

**RAILCORE X** demonstrates:
- Cache Memory Hierarchy (L1/L2/L3) with FIFO and LRU replacement
- Virtual Memory with page tables, TLB, and page replacement algorithms
- IEEE 754 floating-point for railway fare calculations
- I/O Interfaces (Programmed, Interrupt-driven, DMA)
- Peak Load Simulation for 100-10,000 booking requests

## 🎯 Project Objective

Build a digital twin simulation of an Indian Railway ticketing server's memory subsystem under peak booking conditions. This is an **academic simulation only - does not connect to real railway systems**.

## 🚀 Quick Start

### Prerequisites
- Windows 11 with MinGW-w64 or Visual Studio
- Node.js 18+ and npm
- Python 3.x (for optional visualization)

### Build Instructions (Windows)

```bash
# 1. Build C++ simulation engine
cd railcore-x
mingw32-make        # Using MinGW
# OR: cmake -B build && cmake --build build

# 2. Build Node.js backend
cd node
npm install
cd ..

# 3. Build React frontend
cd frontend
npm install
npm run build
cd ..

# 4. Run the complete stack
cd backend && node app.js
# Frontend available at http://localhost:5173 (via Vite dev server)
# Backend API available at http://localhost:3001/api
```

### Run Self-Test

```bash
cd railcore-x/build
./railcore_sim.exe --test
```

## 🏗️ Project Structure

```
railcore-x/
├── src/                    # C++ Simulation Engine
│   ├── core/               # Engine, config, logging
│   ├── cache/              # Cache hierarchy simulation
│   ├── memory/             # Virtual memory simulation
│   ├── ieee754/            # Floating-point calculator
│   ├── io_interface/       # I/O simulation
│   └── workload/           # Booking request generator
├── node/                   # Node.js Backend API (legacy)
├── backend/                # Node.js Backend API (current)
│   ├── routes/             # Express route handlers
│   ├── controllers/        # Business logic
│   ├── middleware/         # Validation middleware
│   ├── utils/              # Simulation runner, file manager
│   └── test/               # Jest test suite
├── frontend/               # React Dashboard
│   ├── src/
│   │   ├── pages/          # Dashboard, CacheLab, VirtualMemory, IEEE754, IOInterface, PeakLoad, SimulationHistory, Analytics
│   │   ├── api/            # API client
│   │   └── components/     # Reusable UI components
│   └── dist/               # Production build
├── config/                 # Configuration files
├── docs/                   # Documentation
│   ├── ARCHITECTURE.md     # System architecture
│   ├── API.md              # API documentation
│   └── IMPLEMENTATION_SUMMARY.md  # Build and test status
├── build/                  # C++ build output
├── tests/                  # C++ unit tests
└── CMakeLists.txt          # Build configuration
```

## 📖 Usage

### Web Dashboard (Recommended)
1. Start the backend server: `cd backend && node app.js`
2. Start the frontend dev server: `cd frontend && npm run dev`
3. Open browser: http://localhost:5173
4. Navigate through modules and run simulations

### C++ Engine (Direct)
```bash
# Run with default config (self-test)
./railcore_sim.exe --test

# Run with custom config file
./railcore_sim.exe --file config.json

# Run with inline JSON config
./railcore_sim.exe --config '{"workload":{"request_count":5000,"pattern":"hotspot"}}'
```

## ✨ Key Features

1. **Digital Twin Control Center** - Real-time simulation visualization
2. **Animated Memory Hierarchy** - Visual flow of cache hierarchy
3. **Live Hit/Miss Visualization** - Color-coded cache performance
4. **Step-by-Step Execution** - Walk through each memory access
5. **Memory Access Heatmap** - Visual pattern analysis
6. **Cache Configuration Laboratory** - Compare different setups
7. **Virtual Memory Visualization** - Page tables and TLB display
8. **Peak-Load Simulation** - Scale from 100 to 10,000 requests
9. **Performance Analytics** - AMAT, hit ratios, throughput
10. **Exportable Reports** - CSV and JSON data export

## 📖 Modules Overview

### 1. Dashboard (Home)
Landing page with navigation cards for all 7 modules.

### 2. Cache Hierarchy Lab (`/cache`)
- Interactive cache configuration (L1/L2/L3 sizes, associativity, block size, replacement policy)
- Real-time simulation with animated memory access flow
- Hit/miss visualization with color coding
- AMAT calculation and display
- Step-by-step execution mode

### 3. Virtual Memory (`/memory`)
- Page table visualization
- TLB simulation with hit/miss tracking
- Page fault handling demonstration
- Page replacement algorithms (LRU, FIFO)
- Physical address translation pipeline

### 4. IEEE 754 Floating Point (`/floating-point`)
- Binary32 (single) and Binary64 (double) decomposition
- Classification (normal, subnormal, zero, infinity, NaN)
- Binary representation display
- Precision comparison between single and double
- Conversion between precision formats
- Fare calculator demonstrating precision in financial calculations

### 5. I/O Interface (`/io`)
- Programmed I/O (polling) simulation
- Interrupt-driven I/O simulation
- DMA transfer simulation
- Comparative performance analysis (throughput, CPU utilization, overhead)
- Best method recommendation

### 6. Peak Load Simulator (`/workload`)
- Configurable request count (100-10,000)
- Access patterns: Sequential, Random, Repetitive, Hotspot
- Reproducible runs with seed control
- Real-time results with cache hit ratios
- Direct link to Analytics for detailed view

### 7. Simulation History (`/history`)
- List of all completed simulations
- Status tracking (completed, running, queued)
- Export to JSON/CSV
- Link to Analytics dashboard

### 8. Analytics Dashboard (`/analytics/:id`)
- Comprehensive metrics visualization with Recharts
- Cache hierarchy performance (hit ratios for L1/L2/L3)
- Virtual memory statistics (TLB hit ratio, page faults)
- I/O operations breakdown (PIO, Interrupt, DMA)
- Performance summary charts
- Detailed statistics tables

## 🧪 Testing

### C++ Unit Tests (8 test suites, all passing)
```bash
cd railcore-x/build
ctest --output-on-failure
```

| Test Suite | Status |
|------------|--------|
| ArchitectureTests | ✅ Passed |
| AlgorithmTests | ✅ Passed |
| IntegrationTests | ✅ Passed |
| CacheHierarchyTests | ✅ Passed |
| VirtualMemoryTests | ✅ Passed |
| IEEE754Tests | ✅ Passed |
| IOTests | ✅ Passed |
| TicketingWorkloadTests | ✅ Passed |

**Total: 8/8 tests passed**

### Backend API Tests (Jest - 61 tests passing)
```bash
cd backend
npm test
```

| Test Category | Tests | Status |
|---------------|-------|--------|
| Health endpoint | 1 | ✅ Passed |
| Config endpoints | 5 | ✅ Passed |
| Simulation run | 4 | ✅ Passed |
| History | 5 | ✅ Passed |
| Simulation by ID | 3 | ✅ Passed |
| Compare experiments | 4 | ✅ Passed |
| Analytics | 2 | ✅ Passed |
| Export (JSON/CSV) | 4 | ✅ Passed |
| C++ integration | 1 | ✅ Passed |
| Config validation edge cases | 10 | ✅ Passed |
| VM statistics | 3 | ✅ Passed |
| I/O Configuration Validation | 10 | ✅ Passed |
| I/O Statistics in Simulation | 4 | ✅ Passed |
| I/O Analytics Output | 4 | ✅ Passed |
| I/O CSV Export Fields | 4 | ✅ Passed |
| **Total** | **61** | **✅ All Passed** |

### Frontend Build
```bash
cd frontend
npm run build
```
✅ **Build successful** - No TypeScript/ESLint errors

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check with C++ engine status |
| GET | `/api/config` | Get default configuration & constraints |
| PUT | `/api/config` | Validate custom configuration |
| POST | `/api/simulation/run` | Run simulation with config |
| GET | `/api/simulation/:id` | Get full simulation result |
| GET | `/api/simulation/:id/status` | Get simulation status |
| GET | `/api/simulation/history` | List simulation history |
| POST | `/api/simulation/compare` | Compare two experiments |
| GET | `/api/analytics/:id` | Get analytics for simulation |
| GET | `/api/export/:id/json` | Export simulation as JSON |
| GET | `/api/export/:id/csv` | Export simulation as CSV |
| POST | `/api/ieee754/decompose` | Decompose floating-point value |
| POST | `/api/ieee754/classify` | Classify floating-point value |
| POST | `/api/ieee754/precision-compare` | Compare precision |
| POST | `/api/ieee754/convert` | Convert between precision formats |

## 🔬 Technical Architecture

### Data Flow
```
User Configuration (Web UI)
         ↓
Node.js API Server (Express)
         ↓
spawn() C++ Engine (railcore_sim.exe)
         ↓
stdin JSON Configuration
         ↓
C++ Simulation Engine
         ↓
stdout JSON Results
         ↓
Node.js → Web UI
         ↓
Visualization (Recharts, Framer Motion)
```

### Memory Access Pipeline (Physically-Addressed)
```
Booking Request
    ↓
Virtual Address
    ↓
TLB Lookup (95% hit)
    ↓
Physical Address
    ↓
L1 Cache Access (92% hit) → 1 cycle
    ↓ (miss)
L2 Cache Access (85% hit) → 10 cycles
    ↓ (miss)
L3 Cache Access (75% hit) → 30 cycles
    ↓ (miss)
Main Memory (RAM) → 100 cycles
```

### AMAT Calculation
```
AMAT = L1_hit + L1_miss_rate × (L2_hit + L2_miss_rate × (L3_hit + L3_miss_rate × RAM))

Where:
- L1_hit = 1 cycle
- L2_hit = 10 cycles
- L3_hit = 30 cycles  
- RAM = 100 cycles
```

### Cache Hierarchy Specifications
| Level | Size | Associativity | Block Size | Replacement |
|-------|------|---------------|------------|-------------|
| L1 | 32 KB | 4-way | 64 B | LRU |
| L2 | 512 KB | 8-way | 64 B | LRU |
| L3 | 8 MB | 16-way | 64 B | FIFO |

### Virtual Memory Specifications
| Parameter | Value |
|-----------|-------|
| Page Size | 4 KB |
| TLB Entries | 64 |
| TLB Replacement | LRU |
| Page Replacement | LRU |
| Physical Memory | 4 GB |
| Swap Size | 2 GB |

### I/O Interface Specifications
| Method | Latency | Bandwidth |
|--------|---------|-----------|
| Programmed I/O | 1 cycle/byte | N/A |
| Interrupt-driven | 4 cycles interrupt latency | N/A |
| DMA | 10 cycles setup | 1 GB/s |

### IEEE 754 Calculator
- **Binary32 (Single Precision)**: 1 sign bit, 8 exponent bits, 23 mantissa bits
- **Binary64 (Double Precision)**: 1 sign bit, 11 exponent bits, 52 mantissa bits
- Supports: Decomposition, Classification, Precision Comparison, Conversion
- Used for: Fare calculations, tax computation, reservation charges

## 📝 License

MIT License - Educational use only.

## 🙏 Acknowledgments

Inspired by:
- Cache-Simulator (MIT License) - Replacement policy designs
- VMM (Educational) - Virtual memory algorithms
- Memory-Management-Simulator - Buddy allocator concepts
- CacheSimulator (Apache 2.0) - Coherence protocols, prefetching

## 🎓 COA Viva Preparation

Key concepts demonstrated:
- Set-associative cache mapping
- Replacement policy implementation
- Virtual address translation
- Page fault handling
- AMAT calculation
- DMA vs Programmed I/O comparison
- IEEE 754 precision in financial calculations
- Cache consistency verification (L2 accesses = L1 misses, L3 accesses = L2 misses)
- TLB hit ratio measurement
- Page walk tracking

---

**Build Status**: ✅ All tests passing
- C++: 8/8 test suites passed
- Backend API: 61/61 tests passed
- Frontend: Build successful
- C++ Self-test: PASSED

🤖 Generated with [Claude Code](https://claude.com/claude-code)