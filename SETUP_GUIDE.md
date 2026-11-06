# RAILCORE X - Setup Guide

## Windows 11 Setup Instructions

### Prerequisites

1. **MinGW-w64** or **Visual Studio Build Tools**
   - Download from: https://www.mingw-w64.org/
   - Add `C:\MinGW\bin` to system PATH

2. **Node.js 18+**
   - Download from: https://nodejs.org/
   - Verify: `node --version` and `npm --version`

3. **Git** (optional for future development)
   - Download from: https://git-scm.com/

### Build Commands

#### Option 1: Using Makefile (MinGW)

```bash
cd railcore-x
mingw32-make
```

#### Option 2: Using CMake

```bash
cd railcore-x
cmake -B build -G "MinGW Makefiles"
cmake --build build
```

### Running the Project

#### Web Dashboard (after frontend build)
```bash
cd railcore-x/node
node server.js
```

Open browser: http://localhost:5173

#### Direct C++ Simulation
```bash
cd railcore-x
./railcore_sim.exe --test
```

#### Run with Custom Configuration
```bash
./railcore_sim.exe --config '{"workload":{"request_count":5000,"pattern":"hotspot"}}'
```

### Project Directories

```
railcore-x/
├── src/                    # C++ source code
├── node/                   # Node.js backend
├── frontend/               # React frontend
├── config/                 # Default configuration
├── docs/                   # Documentation
├── tests/                  # Test files
├── railcore_sim.exe       # Built executable
├── CMakeLists.txt         # CMake configuration
├── Makefile               # MinGW Makefile
└── README.md              # Project overview
```

### Troubleshooting

**Error: g++ not found**
- Solution: Install MinGW-w64 or use Visual Studio build tools

**Error: npm commands not found**
- Solution: Install Node.js and restart terminal

**Error: Port 3001 already in use**
- Solution: Change PORT in `node/server.js`

**Error: json.hpp not found**
- Solution: Ensure `include/json.hpp` exists (downloaded from nlohmann/json)