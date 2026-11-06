#pragma once

#include <cstdint>
#include <string>
#include <vector>
#include "types.h"

namespace railcore {

struct SimulationResult {
    std::string simulation_id;
    std::string status;
    uint64_t total_cycles = 0;
    uint64_t elapsed_ms = 0;
    double total_fare = 0.0;

    struct CacheLevel {
        uint64_t accesses = 0;
        uint64_t hits = 0;
        uint64_t misses = 0;
        double hit_ratio = 0.0;
        double latency = 0.0;
        uint64_t eviction_count = 0;
    };
    CacheLevel L1, L2, L3;
    double amat = 0.0;

    struct VMStats {
        uint64_t tlb_hits = 0;
        uint64_t tlb_misses = 0;
        uint64_t page_faults = 0;
        uint64_t page_walks = 0;
        double tlb_hit_ratio = 0.0;
    };
    VMStats vm;

    struct IEEE754Stats {
        uint64_t calculations = 0;
        uint64_t precision_errors = 0;
        double precision_loss = 0.0;
    };
    IEEE754Stats ieee754;

    struct IOStats {
        uint64_t programmed_io_accesses = 0;
        uint64_t interrupt_driven_accesses = 0;
        uint64_t dma_transfers = 0;
        uint64_t dma_bytes_transferred = 0;
    };
    IOStats io;

    struct WorkloadStats {
        uint64_t request_count = 0;
        std::string pattern;
        uint64_t sequential_accesses = 0;
        uint64_t random_accesses = 0;
        uint64_t hotspot_accesses = 0;
        double utilization = 0.0;
    };
    WorkloadStats workload;

    std::vector<SimulationEvent> events;
};

}