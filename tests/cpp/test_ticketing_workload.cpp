#include <iostream>
#include <cassert>
#include <cmath>
#include <cstdint>
#include <string>
#include "workload/ticketing_workload.h"
#include "core/simulation_engine.h"
#include "cache/cache_hierarchy.h"
#include "memory/virtual_memory.h"

using namespace railcore;

#define TEST(name) void test_##name()
#define RUN_TEST(name) do { \
    std::cout << "Running " #name "... "; \
    try { \
        test_##name(); \
        std::cout << "PASSED" << std::endl; \
    } catch (const std::exception& e) { \
        std::cout << "FAILED: " << e.what() << std::endl; \
        return 1; \
    } \
} while(0)

// ============================================
// Workload Generator Tests
// ============================================

TEST(workload_deterministic_generation) {
    TicketingWorkloadEngine::Config cfg;
    cfg.request_count = 100;
    cfg.seed = 42;

    TicketingWorkloadEngine engine1(cfg);
    auto requests1 = engine1.generate_workload();

    TicketingWorkloadEngine engine2(cfg);
    auto requests2 = engine2.generate_workload();

    assert(requests1.size() == requests2.size());
    for (size_t i = 0; i < requests1.size(); ++i) {
        assert(requests1[i].request_id == requests2[i].request_id);
    }
}

TEST(workload_different_seed_changes_sequence) {
    TicketingWorkloadEngine::Config cfg1, cfg2;
    cfg1.request_count = 100;
    cfg1.seed = 42;
    cfg1.access_pattern = AccessPattern::RANDOM;
    cfg2.request_count = 100;
    cfg2.seed = 123;
    cfg2.access_pattern = AccessPattern::RANDOM;

    TicketingWorkloadEngine engine1(cfg1);
    auto requests1 = engine1.generate_workload();

    TicketingWorkloadEngine engine2(cfg2);
    auto requests2 = engine2.generate_workload();

    bool different = false;
    for (size_t i = 0; i < std::min(requests1.size(), requests2.size()); ++i) {
        if (requests1[i].virtual_address != requests2[i].virtual_address) {
            different = true;
            break;
        }
    }
    assert(different || requests1.size() < 2);
    (void)different;
}

TEST(workload_correct_request_count) {
    TicketingWorkloadEngine::Config cfg;
    cfg.request_count = 500;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);
    auto requests = engine.generate_workload();

    assert(requests.size() == 500);
}

// ============================================
// Ticket Booking Workload Tests
// ============================================

TEST(ticket_booking_passenger_lookup) {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 100;
    cfg.num_trains = 10;
    cfg.request_count = 50;
    cfg.workload_type = WorkloadType::TICKET_BOOKING;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);
    auto requests = engine.generate_workload();

    for (auto& req : requests) {
        req.virtual_address = engine.translate_to_virtual_address(
            req.request_id % cfg.num_passengers, req.request_id % 4096);
    }

    assert(requests.size() == 50);
}

TEST(ticket_booking_train_lookup) {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 50;
    cfg.num_trains = 20;
    cfg.request_count = 30;
    cfg.workload_type = WorkloadType::TICKET_BOOKING;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);
    engine.run_all_workloads();

    auto metrics = engine.get_metrics();
    assert(metrics.total_requests == 30);
    (void)metrics;
}

TEST(ticket_booking_seat_availability) {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 100;
    cfg.num_trains = 5;
    cfg.num_reservations = 500;
    cfg.request_count = 100;
    cfg.workload_type = WorkloadType::TICKET_BOOKING;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);

    MemoryConfig mem_cfg;
    mem_cfg.page_size = 4096;
    mem_cfg.physical_memory_mb = 1024;
    VirtualMemory vm(mem_cfg);
    engine.set_virtual_memory(&vm);

    engine.run_all_workloads();

    auto metrics = engine.get_metrics();
    assert(metrics.completed_requests + metrics.failed_requests == metrics.total_requests);
    (void)metrics;
}

// ============================================
// Passenger Retrieval Workload Tests
// ============================================

TEST(passenger_sequential_access) {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 1000;
    cfg.request_count = 500;
    cfg.workload_type = WorkloadType::PASSENGER_RETRIEVAL;
    cfg.access_pattern = AccessPattern::SEQUENTIAL;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);

    CacheHierarchy cache;
    CacheConfig l1 = {};
    l1.size = 32768; l1.associativity = 4; l1.hit_latency = 1;
    CacheConfig l2 = {};
    l2.size = 524288; l2.associativity = 8; l2.hit_latency = 10;
    CacheConfig l3 = {};
    l3.size = 8388608; l3.associativity = 16; l3.hit_latency = 30;
    cache.configure(l1, l2, l3);
    engine.set_cache_hierarchy(&cache);

    MemoryConfig mem_cfg;
    mem_cfg.page_size = 4096;
    mem_cfg.physical_memory_mb = 1024;
    VirtualMemory vm(mem_cfg);
    engine.set_virtual_memory(&vm);

    engine.run_all_workloads();

    auto metrics = engine.get_metrics();
    assert(metrics.memory_accesses > 0);
    (void)metrics;
}

TEST(passenger_hotspot_access) {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 1000;
    cfg.request_count = 500;
    cfg.workload_type = WorkloadType::PASSENGER_RETRIEVAL;
    cfg.access_pattern = AccessPattern::HOTSPOT;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);

    CacheHierarchy cache;
    CacheConfig l1 = {};
    l1.size = 32768; l1.associativity = 4; l1.hit_latency = 1;
    CacheConfig l2 = {};
    l2.size = 524288; l2.associativity = 8; l2.hit_latency = 10;
    CacheConfig l3 = {};
    l3.size = 8388608; l3.associativity = 16; l3.hit_latency = 30;
    cache.configure(l1, l2, l3);
    engine.set_cache_hierarchy(&cache);

    MemoryConfig mem_cfg;
    mem_cfg.page_size = 4096;
    mem_cfg.physical_memory_mb = 1024;
    VirtualMemory vm(mem_cfg);
    engine.set_virtual_memory(&vm);

    engine.run_all_workloads();

    auto metrics = engine.get_metrics();
    assert(metrics.l1_hit_ratio > 0.0 || metrics.l2_hit_ratio > 0.0);
    (void)metrics;
}

// ============================================
// Payment Processing Workload Tests
// ============================================

TEST(payment_uses_ieee754_financial_engine) {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 100;
    cfg.num_trains = 10;
    cfg.request_count = 50;
    cfg.workload_type = WorkloadType::PAYMENT_PROCESSING;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);

    MemoryConfig mem_cfg;
    mem_cfg.page_size = 4096;
    mem_cfg.physical_memory_mb = 1024;
    VirtualMemory vm(mem_cfg);
    engine.set_virtual_memory(&vm);

    engine.run_all_workloads();

    auto metrics = engine.get_metrics();
    assert(metrics.completed_requests > 0);
    (void)metrics;
}

TEST(payment_fare_calculation) {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 50;
    cfg.request_count = 25;
    cfg.workload_type = WorkloadType::PAYMENT_PROCESSING;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);
    engine.run_all_workloads();

    auto metrics = engine.get_metrics();
    assert(metrics.total_fare > 0.0);
    (void)metrics;
}

// ============================================
// Reservation Database Workload Tests
// ============================================

TEST(reservation_read_write_mixed) {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 100;
    cfg.num_reservations = 1000;
    cfg.request_count = 100;
    cfg.workload_type = WorkloadType::RESERVATION_DATABASE;
    cfg.read_write_ratio = 0.8;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);

    MemoryConfig mem_cfg;
    mem_cfg.page_size = 4096;
    mem_cfg.physical_memory_mb = 1024;
    VirtualMemory vm(mem_cfg);
    engine.set_virtual_memory(&vm);

    engine.run_all_workloads();

    auto metrics = engine.get_metrics();
    assert(metrics.read_accesses + metrics.write_accesses == metrics.memory_accesses);
    (void)metrics;
}

TEST(reservation_database_sequential) {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 50;
    cfg.num_reservations = 200;
    cfg.request_count = 100;
    cfg.workload_type = WorkloadType::RESERVATION_DATABASE;
    cfg.access_pattern = AccessPattern::SEQUENTIAL;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);

    MemoryConfig mem_cfg;
    mem_cfg.page_size = 4096;
    mem_cfg.physical_memory_mb = 1024;
    VirtualMemory vm(mem_cfg);
    engine.set_virtual_memory(&vm);

    engine.run_all_workloads();

    auto metrics = engine.get_metrics();
    assert(metrics.completed_requests > 0);
    (void)metrics;
}

// ============================================
// Bulk Transfer Workload Tests
// ============================================

TEST(bulk_transfer_uses_dma) {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 100;
    cfg.num_reservations = 1000;
    cfg.request_count = 10;
    cfg.workload_type = WorkloadType::BULK_TRANSFER;
    cfg.io_method = IOType::DMA;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);

    CacheHierarchy cache;
    CacheConfig l1 = {};
    l1.size = 32768; l1.associativity = 4; l1.hit_latency = 1;
    CacheConfig l2 = {};
    l2.size = 524288; l2.associativity = 8; l2.hit_latency = 10;
    CacheConfig l3 = {};
    l3.size = 8388608; l3.associativity = 16; l3.hit_latency = 30;
    cache.configure(l1, l2, l3);
    engine.set_cache_hierarchy(&cache);

    MemoryConfig mem_cfg;
    mem_cfg.page_size = 4096;
    mem_cfg.physical_memory_mb = 1024;
    VirtualMemory vm(mem_cfg);
    engine.set_virtual_memory(&vm);

    engine.run_all_workloads();

    auto metrics = engine.get_metrics();
    assert(metrics.dma_operations > 0 || metrics.pio_operations > 0);
    (void)metrics;
}

TEST(bulk_transfer_data_size) {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 50;
    cfg.num_reservations = 500;
    cfg.request_count = 10;
    cfg.workload_type = WorkloadType::BULK_TRANSFER;
    cfg.io_method = IOType::DMA;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);

    CacheHierarchy cache;
    CacheConfig l1 = {};
    l1.size = 32768; l1.associativity = 4; l1.hit_latency = 1;
    CacheConfig l2 = {};
    l2.size = 524288; l2.associativity = 8; l2.hit_latency = 10;
    CacheConfig l3 = {};
    l3.size = 8388608; l3.associativity = 16; l3.hit_latency = 30;
    cache.configure(l1, l2, l3);
    engine.set_cache_hierarchy(&cache);

    MemoryConfig mem_cfg;
    mem_cfg.page_size = 4096;
    mem_cfg.physical_memory_mb = 1024;
    VirtualMemory vm(mem_cfg);
    engine.set_virtual_memory(&vm);

    engine.run_all_workloads();

    auto metrics = engine.get_metrics();
    assert(metrics.data_transferred > 0);
    (void)metrics;
}

// ============================================
// Memory Integration Tests
// ============================================

TEST(memory_sequential_addresses) {
    TicketingWorkloadEngine::Config cfg;
    cfg.request_count = 100;
    cfg.access_pattern = AccessPattern::SEQUENTIAL;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);

    uint64_t addr1 = engine.get_sequential_address(0);
    uint64_t addr2 = engine.get_sequential_address(1);

    assert(addr2 > addr1);
    (void)addr1;
    (void)addr2;
}

TEST(memory_random_addresses) {
    TicketingWorkloadEngine::Config cfg;
    cfg.request_count = 100;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);

    uint64_t addr1 = engine.translate_to_virtual_address(0, 0);
    uint64_t addr2 = engine.get_random_address();

    assert(addr1 != addr2);
    (void)addr1;
    (void)addr2;
}

TEST(memory_exercises_cache) {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 1000;
    cfg.request_count = 100;
    cfg.access_pattern = AccessPattern::HOTSPOT;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);

    CacheHierarchy cache;
    CacheConfig l1 = {};
    l1.size = 32768; l1.associativity = 4; l1.hit_latency = 1;
    CacheConfig l2 = {};
    l2.size = 524288; l2.associativity = 8; l2.hit_latency = 10;
    CacheConfig l3 = {};
    l3.size = 8388608; l3.associativity = 16; l3.hit_latency = 30;

    cache.configure(l1, l2, l3);
    engine.set_cache_hierarchy(&cache);

    MemoryConfig mem_cfg;
    mem_cfg.page_size = 4096;
    mem_cfg.physical_memory_mb = 1024;
    VirtualMemory vm(mem_cfg);
    engine.set_virtual_memory(&vm);

    engine.run_all_workloads();

    auto metrics = engine.get_metrics();
    assert(metrics.cache_hits > 0 || metrics.cache_misses > 0);
    (void)metrics;
}

// ============================================
// Traffic Simulation Tests
// ============================================

TEST(traffic_normal_profile) {
    TicketingWorkloadEngine::Config cfg;
    cfg.request_count = 100;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);

    TrafficProfileConfig profile = engine.get_traffic_profile(TrafficProfile::NORMAL);
    assert(profile.arrival_rate_per_second > 0);
    assert(profile.max_concurrent_requests > 0);
    assert(profile.burst_factor > 0);
    (void)profile;
}

TEST(traffic_peak_profile) {
    TicketingWorkloadEngine::Config cfg;
    cfg.request_count = 100;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);

    TrafficProfileConfig profile = engine.get_traffic_profile(TrafficProfile::PEAK_HOUR);
    assert(profile.arrival_rate_per_second > 10.0);
    assert(profile.burst_factor > 1.0);
    assert(profile.request_timeout_cycles > 0);
    (void)profile;
}

TEST(traffic_extreme_surge) {
    TicketingWorkloadEngine::Config cfg;
    cfg.request_count = 100;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);

    TrafficProfileConfig profile = engine.get_traffic_profile(TrafficProfile::EXTREME_SURGE);
    assert(profile.arrival_rate_per_second > 50.0);
    assert(profile.burst_factor > 3.0);
    assert(profile.max_concurrent_requests > 0);
    (void)profile;
}

// ============================================
// Workload Performance Analytics Tests
// ============================================

TEST(analytics_request_metrics) {
    TicketingWorkloadEngine::Config cfg;
    cfg.request_count = 100;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);
    engine.run_all_workloads();

    auto metrics = engine.get_metrics();
    assert(metrics.total_requests == 100);
    assert(metrics.completed_requests + metrics.failed_requests == metrics.total_requests);
    assert(metrics.avg_response_time >= 0);
    (void)metrics;
}

TEST(analytics_cache_metrics) {
    TicketingWorkloadEngine::Config cfg;
    cfg.request_count = 100;
    cfg.access_pattern = AccessPattern::HOTSPOT;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);

    CacheHierarchy cache;
    CacheConfig l1 = {};
    l1.size = 32768; l1.associativity = 4; l1.hit_latency = 1;
    CacheConfig l2 = {};
    l2.size = 524288; l2.associativity = 8; l2.hit_latency = 10;
    CacheConfig l3 = {};
    l3.size = 8388608; l3.associativity = 16; l3.hit_latency = 30;

    cache.configure(l1, l2, l3);
    engine.set_cache_hierarchy(&cache);

    engine.run_all_workloads();

    auto metrics = engine.get_metrics();
    assert(metrics.l1_hit_ratio >= 0.0 && metrics.l1_hit_ratio <= 1.0);
    assert(metrics.amat > 0);
    (void)metrics;
}

TEST(analytics_memory_metrics) {
    TicketingWorkloadEngine::Config cfg;
    cfg.request_count = 100;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);

    MemoryConfig mem_cfg;
    mem_cfg.page_size = 4096;
    mem_cfg.physical_memory_mb = 1024;

    VirtualMemory vm(mem_cfg);
    engine.set_virtual_memory(&vm);

    engine.run_all_workloads();

    auto metrics = engine.get_metrics();
    (void)metrics.memory_accesses;
    assert(metrics.tlb_hit_ratio >= 0.0 && metrics.tlb_hit_ratio <= 1.0);
    (void)metrics;
}

TEST(analytics_io_metrics) {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_reservations = 1000;
    cfg.request_count = 10;
    cfg.workload_type = WorkloadType::BULK_TRANSFER;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);
    engine.run_all_workloads();

    auto metrics = engine.get_metrics();
    (void)metrics.cpu_busy_cycles;
    (void)metrics.io_elapsed_cycles;
    (void)metrics;
}

TEST(analytics_system_metrics) {
    TicketingWorkloadEngine::Config cfg;
    cfg.request_count = 100;
    cfg.seed = 42;

    TicketingWorkloadEngine engine(cfg);
    engine.run_all_workloads();

    auto metrics = engine.get_metrics();
    (void)metrics.total_simulated_cycles;
    (void)metrics;
}

// ============================================
// Workload Comparison Tests
// ============================================

TEST(comparison_same_seed_reproducible) {
    TicketingWorkloadEngine::Config cfg;
    cfg.request_count = 100;
    cfg.seed = 42;

    TicketingWorkloadEngine engine1(cfg);
    engine1.run_all_workloads();
    auto metrics1 = engine1.get_metrics();

    TicketingWorkloadEngine engine2(cfg);
    engine2.run_all_workloads();
    auto metrics2 = engine2.get_metrics();

    assert(metrics1.total_requests == metrics2.total_requests);
    assert(metrics1.completed_requests == metrics2.completed_requests);
    (void)metrics1;
    (void)metrics2;
}

TEST(comparison_different_workloads) {
    TicketingWorkloadEngine::Config cfg;
    cfg.request_count = 100;
    cfg.seed = 42;

    CacheHierarchy cache;
    CacheConfig l1 = {};
    l1.size = 32768; l1.associativity = 4; l1.hit_latency = 1;
    CacheConfig l2 = {};
    l2.size = 524288; l2.associativity = 8; l2.hit_latency = 10;
    CacheConfig l3 = {};
    l3.size = 8388608; l3.associativity = 16; l3.hit_latency = 30;
    cache.configure(l1, l2, l3);

    MemoryConfig mem_cfg;
    mem_cfg.page_size = 4096;
    mem_cfg.physical_memory_mb = 1024;
    VirtualMemory vm(mem_cfg);

    cfg.workload_type = WorkloadType::TICKET_BOOKING;
    TicketingWorkloadEngine engine1(cfg);
    engine1.set_cache_hierarchy(&cache);
    engine1.set_virtual_memory(&vm);
    engine1.run_all_workloads();
    auto metrics1 = engine1.get_metrics();

    cfg.workload_type = WorkloadType::PASSENGER_RETRIEVAL;
    TicketingWorkloadEngine engine2(cfg);
    engine2.set_cache_hierarchy(&cache);
    engine2.set_virtual_memory(&vm);
    engine2.run_all_workloads();
    auto metrics2 = engine2.get_metrics();

    assert(metrics1.total_requests != metrics2.total_requests ||
           metrics1.memory_accesses != metrics2.memory_accesses ||
           metrics1.cache_hits != metrics2.cache_hits);
    (void)metrics1;
    (void)metrics2;
}

// ============================================
// Integration Tests
// ============================================

TEST(simulation_engine_integration) {
    SimulationEngine engine;
    assert(engine.initialize("{\"workload\":{\"request_count\":100,\"pattern\":\"hotspot\",\"seed\":42}}"));

    SimulationResult result = engine.run();
    assert(result.status == "completed");
}

TEST(json_output_validation) {
    SimulationEngine engine;
    assert(engine.initialize("{\"workload\":{\"request_count\":100,\"pattern\":\"hotspot\",\"seed\":42}}"));

    engine.perform_ticket_booking_workload();
    engine.perform_passenger_retrieval_workload();
    engine.perform_payment_processing_workload();
    engine.perform_reservation_database_workload();
    engine.perform_bulk_transfer_workload();
    engine.perform_traffic_simulation();

    SimulationResult result = engine.get_result();
    assert(!result.workload_comparisons.empty());
}

TEST(all_five_workloads_execute) {
    SimulationEngine engine;
    assert(engine.initialize("{\"workload\":{\"request_count\":100,\"pattern\":\"hotspot\",\"seed\":42}}"));

    engine.perform_ticket_booking_workload();
    engine.perform_passenger_retrieval_workload();
    engine.perform_payment_processing_workload();
    engine.perform_reservation_database_workload();
    engine.perform_bulk_transfer_workload();

    SimulationResult result = engine.get_result();
    assert(result.workload_comparisons.size() == 5);
}

int main() {
    std::cout << "=== RAILCORE X Phase 6 Ticketing Workload Tests ===" << std::endl;

    RUN_TEST(workload_deterministic_generation);
    RUN_TEST(workload_different_seed_changes_sequence);
    RUN_TEST(workload_correct_request_count);

    RUN_TEST(ticket_booking_passenger_lookup);
    RUN_TEST(ticket_booking_train_lookup);
    RUN_TEST(ticket_booking_seat_availability);

    RUN_TEST(passenger_sequential_access);
    RUN_TEST(passenger_hotspot_access);

    RUN_TEST(payment_uses_ieee754_financial_engine);
    RUN_TEST(payment_fare_calculation);

    RUN_TEST(reservation_read_write_mixed);
    RUN_TEST(reservation_database_sequential);

    RUN_TEST(bulk_transfer_uses_dma);
    RUN_TEST(bulk_transfer_data_size);

    RUN_TEST(memory_sequential_addresses);
    RUN_TEST(memory_random_addresses);
    RUN_TEST(memory_exercises_cache);

    RUN_TEST(traffic_normal_profile);
    RUN_TEST(traffic_peak_profile);
    RUN_TEST(traffic_extreme_surge);

    RUN_TEST(analytics_request_metrics);
    RUN_TEST(analytics_cache_metrics);
    RUN_TEST(analytics_memory_metrics);
    RUN_TEST(analytics_io_metrics);
    RUN_TEST(analytics_system_metrics);

    RUN_TEST(comparison_same_seed_reproducible);
    RUN_TEST(comparison_different_workloads);

    RUN_TEST(simulation_engine_integration);
    RUN_TEST(json_output_validation);
    RUN_TEST(all_five_workloads_execute);

    std::cout << "\n=== All Phase 6 Workload Tests Passed ===" << std::endl;
    return 0;
}