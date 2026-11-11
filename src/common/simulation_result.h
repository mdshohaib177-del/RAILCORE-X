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
        uint64_t binary32_ops = 0;
        uint64_t binary64_ops = 0;
        uint64_t single_to_double_conversions = 0;
        uint64_t double_to_single_conversions = 0;
        std::vector<PrecisionComparison> precision_comparisons;
        std::vector<std::string> binary32_representations;
        std::vector<std::string> binary64_representations;
    };
    IEEE754Stats ieee754;

    struct FareStats {
        uint64_t calculations = 0;
        uint64_t refunds = 0;
        double total_revenue = 0.0;
        double total_refunds = 0.0;
        FareBreakdown last_calculation;
    };
    FareStats fare;

    struct IOStats {
        uint64_t programmed_io_accesses = 0;
        uint64_t interrupt_driven_accesses = 0;
        uint64_t dma_transfers = 0;
        uint64_t dma_bytes_transferred = 0;
    };
    IOStats io;

    struct PIOMetricsDetail {
        uint64_t total_polling_ops = 0;
        uint64_t cpu_polling_cycles = 0;
        uint64_t cpu_data_transfer_cycles = 0;
        uint64_t cpu_busy_cycles = 0;
        uint64_t device_waiting_cycles = 0;
        uint64_t transfer_cycles = 0;
        uint64_t total_elapsed_cycles = 0;
        uint64_t data_transferred = 0;
        double cpu_utilization = 0.0;
        double throughput = 0.0;
        uint64_t overhead_cycles = 0;
    };

    struct InterruptMetricsDetail {
        uint64_t interrupt_count = 0;
        uint64_t interrupt_handling_cycles = 0;
        uint64_t context_switch_overhead = 0;
        uint64_t cpu_busy_cycles = 0;
        uint64_t device_waiting_cycles = 0;
        uint64_t transfer_cycles = 0;
        uint64_t total_elapsed_cycles = 0;
        uint64_t data_transferred = 0;
        double cpu_utilization = 0.0;
        double throughput = 0.0;
        uint64_t overhead_cycles = 0;
    };

    struct DAMetricsDetail {
        uint64_t dma_setup_cycles = 0;
        uint64_t dma_transfer_cycles = 0;
        uint64_t cpu_busy_cycles = 0;
        uint64_t completion_interrupt_overhead = 0;
        uint64_t total_elapsed_cycles = 0;
        uint64_t data_transferred = 0;
        double cpu_utilization = 0.0;
        double throughput = 0.0;
        uint64_t overhead_cycles = 0;
        uint64_t device_waiting_cycles = 0;
        uint64_t transfer_cycles = 0;
    };

    struct IOComparisonDetail {
        PIOMetricsDetail pio;
        InterruptMetricsDetail interrupt;
        DAMetricsDetail dma;
        std::string best_method;
        double pio_vs_interrupt_speedup = 1.0;
        double pio_vs_dma_speedup = 1.0;
        double interrupt_vs_dma_speedup = 1.0;
    };
    IOComparisonDetail io_comparison;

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

} // namespace railcore