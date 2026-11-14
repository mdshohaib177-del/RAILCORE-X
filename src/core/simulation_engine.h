#pragma once

#include <string>
#include <vector>
#include <cstdint>
#include <random>
#include <chrono>
#include <memory>
#include "config_manager.h"
#include "logger.h"
#include "../common/types.h"
#include "../common/simulation_result.h"
#include "../cache/cache_config.h"
#include "../cache/cache_hierarchy.h"
#include "../memory/memory_config.h"
#include "../memory/virtual_memory.h"
#include "../io_interface/io_config.h"
#include "../io_interface/io_module.h"
#include "../workload/workload_config.h"
#include "../workload/ticketing_workload.h"
#include "../ieee754/ieee754.h"

namespace railcore {

class SimulationEngine {
public:
    SimulationEngine();
    ~SimulationEngine();

    bool initialize(const std::string& config_json);
    SimulationResult run();
    void reset();

    std::string get_version() const { return "RAILCORE X v2.0"; }

    const CacheConfig& get_cache_config() const { return config_manager_.getCacheConfig(); }
    const MemoryConfig& get_memory_config() const { return config_manager_.getMemoryConfig(); }
    const IOConfig& get_io_config() const { return config_manager_.getIOConfig(); }
    const WorkloadConfig& get_workload_config() const { return config_manager_.getWorkloadConfig(); }

    double calculate_fare(double base, double tax_pct, double reservation, double discount_pct = 0.0);
    FareBreakdown get_last_fare_breakdown() const;
    FareBreakdown calculate_refund(double total_paid, double cancellation_pct);
    const SimulationResult& get_result() const { return result_; }

    // Phase 6 Workload Simulation methods - Public for testing and integration
    void perform_ticket_booking_workload();
    void perform_passenger_retrieval_workload();
    void perform_payment_processing_workload();
    void perform_reservation_database_workload();
    void perform_bulk_transfer_workload();
    void perform_traffic_simulation();

    // Comparison methods (Phase 6) - Public for testing
    std::vector<SimulationResult::WorkloadComparison> perform_workload_comparison();

private:
    ConfigManager config_manager_;
    Logger logger_;
    std::mt19937 rng_;
    uint64_t current_cycle_ = 0;

    std::unique_ptr<VirtualMemory> virtual_memory_;

    std::unique_ptr<CacheHierarchy> cache_hierarchy_;

    SimulationResult result_;

    void process_request(uint64_t request_id, uint64_t virt_addr);
    bool translate_address(uint64_t vaddr, uint64_t& paddr);
    double calculate_fare(double base, double tax_pct, double reservation);
    double calculate_amat(double l1_mr, double l2_mr, double l3_mr);
    void record_event(EventType type, uint64_t cycle, uint64_t req_id,
                     uint64_t addr, const std::string& meta = "{}");
    void update_statistics();

    void cache_access(uint64_t paddr, uint64_t req_id, uint64_t& cycles);
    void perform_fare_calculation(double base_fare, double tax_rate, double reservation);
    void perform_precision_analysis();

    // I/O Simulation methods
    void perform_pio_simulation(uint64_t data_size, uint64_t device_latency);
    void perform_interrupt_simulation(uint64_t data_size, uint64_t device_latency,
                                      uint64_t request_count = 1);
    void perform_dma_simulation(uint64_t data_size, uint64_t device_latency,
                                uint64_t transfer_size_kb = 4096);
    void perform_io_comparison(uint64_t data_size, uint64_t device_latency);

    TicketingWorkloadEngine workload_engine_;
};

} // namespace railcore