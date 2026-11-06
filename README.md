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
cd node && node server.js
# Frontend available at http://localhost:5173
# API available at http://localhost:3001/api
```

### Run Self-Test

```bash
cd railcore-x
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
├── node/                   # Node.js Backend API
├── frontend/               # React Dashboard
├── config/                 # Configuration files
├── docs/                   # Documentation
└── CMakeLists.txt          # Build configuration
```

## 📖 Usage

### Web Dashboard
1. Start the server: `cd node && node server.js`
2. Open browser: http://localhost:5173
3. Navigate through modules and run simulations

### C++ Engine (Direct)
```bash
# Run with default config
./railcore_sim.exe --test

# Run with custom config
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

## 🧪 Testing

### C++ Unit Tests
```bash
cd railcore-x
mingw32-make test
```

### API Tests
```bash
curl http://localhost:3001/api/test
```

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

---

🤖 Generated with [Claude Code](https://claude.com/claude-code)