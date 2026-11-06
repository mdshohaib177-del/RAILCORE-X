# RAILCORE X Architecture Documentation

## System Overview

RAILCORE X is a digital twin simulation platform for modeling computer architecture components in a railway server context.

### Architecture Layers

1. **Presentation Layer** (React + Tailwind)
   - Dashboard UI
   - Interactive visualizations
   - Configuration controls

2. **Application Layer** (Node.js + Express)
   - REST API bridge
   - Configuration management
   - Request routing

3. **Simulation Engine** (C++17)
   - Cache hierarchy simulation
   - Virtual memory simulation
   - IEEE 754 calculations
   - I/O interface simulation
   - Workload generation

## Data Flow

```
User Configuration (Web UI)
        ↓
Node.js API Server
        ↓
spawn() C++ Engine
        ↓
stdin JSON Configuration
        ↓
C++ Simulation Engine
        ↓
stdout JSON Results
        ↓
Node.js → Web UI
        ↓
Visualization
```

## Key Components

### Cache Hierarchy
- **L1 Cache**: 32KB, 4-way set associative, 64B blocks
- **L2 Cache**: 512KB, 8-way set associative
- **L3 Cache**: 8MB, 16-way set associative
- **Replacement Policies**: LRU, FIFO

### Virtual Memory
- **Page Size**: 4KB
- **TLB**: 64 entries, LRU replacement
- **Page Replacement**: LRU, FIFO

### IEEE 754 Calculator
- Single precision (32-bit) for fare calculations
- Tax computation with precision tracking
- Reservation charge handling

### I/O Interface
- Programmed I/O (polling)
- Interrupt-driven I/O
- DMA transfers

## Simulation Pipeline

```
Booking Request
    ↓
Virtual Address
    ↓
TLB Lookup (95% hit)
    ↓
Physical Address
    ↓
L1 Cache Access (92% hit)
    ↓
L2 Cache Access (85% hit)
    ↓
L3 Cache Access (75% hit)
    ↓
Main Memory (RAM)
```

## AMAT Calculation

```
AMAT = L1_hit + L1_miss_rate × (L2_hit + L2_miss_rate × (L3_hit + L3_miss_rate × RAM))

Where:
- L1_hit = 1 cycle
- L2_hit = 10 cycles
- L3_hit = 30 cycles  
- RAM = 100 cycles
```

## Memory Access Pipeline

**Correct Physically-Addressed Cache Access:**

1. CPU generates virtual address from workload
2. TLB lookup: hit → physical address (1 cycle)
3. TLB miss → page table walk → physical address
4. Physical address → L1 cache access
   - Hit: return data (1 cycle)
   - Miss: L2 cache access
     - Hit: return data (10 cycles)
     - Miss: L3 cache access
       - Hit: return data (30 cycles)
       - Miss: RAM access (100 cycles)