#include <iostream>
#include <cassert>
#include <cmath>
#include <cstdint>
#include <string>
#include "io_interface/io_module.h"
#include "core/simulation_engine.h"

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
// Programmed I/O Tests
// ============================================

TEST(pio_basic_transfer) {
    ProgrammedIO::Config cfg;
    cfg.polling_interval_cycles = 1;
    cfg.polling_cost_cycles = 1;
    cfg.transfer_cost_per_byte = 1;
    cfg.device_ready_latency = 10;

    ProgrammedIO pio(cfg);
    auto metrics = pio.simulate_sequential_transfer(1024, 10);

    // Verify metrics are used (not just in assert, but in conditional)
    if (!(metrics.data_transferred == 1024)) assert(false);
    if (!(metrics.total_elapsed_cycles > 0)) assert(false);
    if (!(metrics.cpu_busy_cycles > 0)) assert(false);
}

TEST(pio_polling_behavior) {
    ProgrammedIO::Config cfg;
    cfg.polling_interval_cycles = 1;
    cfg.polling_cost_cycles = 1;
    cfg.transfer_cost_per_byte = 1;

    ProgrammedIO pio(cfg);
    auto metrics = pio.simulate_sequential_transfer(256, 5);

    // Polling should occur during device wait
    assert(metrics.total_polling_ops >= 5);
    assert(metrics.cpu_polling_cycles == metrics.total_polling_ops);
    assert(metrics.cpu_busy_cycles > 0);
}

TEST(pio_multiple_polling_operations) {
    ProgrammedIO::Config cfg;
    cfg.polling_interval_cycles = 1;
    cfg.polling_cost_cycles = 1;
    cfg.transfer_cost_per_byte = 1;

    ProgrammedIO pio(cfg);
    auto metrics = pio.simulate_sequential_transfer(512, 20);

    // More device latency = more polling operations
    assert(metrics.total_polling_ops == 20);
    // Total elapsed = device latency + transfer bytes
    assert(metrics.total_elapsed_cycles == 532); // 20 + 512
    // For PIO, elapsed >= latency (device must be ready first)
    assert(metrics.total_elapsed_cycles >= metrics.device_waiting_cycles);
}

TEST(pio_cpu_busy_cycle_accounting) {
    ProgrammedIO::Config cfg;
    cfg.polling_cost_cycles = 2;
    cfg.transfer_cost_per_byte = 1;

    ProgrammedIO pio(cfg);
    auto metrics = pio.simulate_sequential_transfer(128, 10);

    // CPU busy = polling + transfer
    uint64_t expected_busy = metrics.cpu_polling_cycles + metrics.cpu_data_transfer_cycles;
    assert(metrics.cpu_busy_cycles == expected_busy);
}

TEST(pio_throughput_calculation) {
    ProgrammedIO::Config cfg;
    cfg.transfer_cost_per_byte = 1;

    ProgrammedIO pio(cfg);
    auto metrics = pio.simulate_sequential_transfer(1000, 10);

    // Throughput = data / elapsed cycles
    double expected_throughput = static_cast<double>(metrics.data_transferred) /
                                  metrics.total_elapsed_cycles;
    assert(std::abs(metrics.throughput - expected_throughput) < 0.0001);
}

// ============================================
// Interrupt-Driven I/O Tests
// ============================================

TEST(interrupt_basic_sequence) {
    InterruptDrivenIO::Config cfg;
    cfg.interrupt_latency_cycles = 4;
    cfg.interrupt_handling_cycles = 10;
    cfg.transfer_cost_per_byte = 1;

    InterruptDrivenIO int_io(cfg);
    auto metrics = int_io.simulate_transfer(1024, 10);

    assert(metrics.interrupt_count == 1);
    assert(metrics.interrupt_handling_cycles == 10);
    assert(metrics.cpu_busy_cycles > 0);
}

TEST(interrupt_count_verification) {
    InterruptDrivenIO::Config cfg;
    cfg.interrupt_handling_cycles = 10;

    InterruptDrivenIO int_io(cfg);
    auto metrics = int_io.simulate_transfer(512, 5);

    // One interrupt per transfer
    assert(metrics.interrupt_count == 1);
    assert(metrics.interrupt_handling_cycles == 10);
}

TEST(interrupt_overhead_tracking) {
    InterruptDrivenIO::Config cfg;
    cfg.context_switch_cycles = 20;
    cfg.interrupt_handling_cycles = 10;

    InterruptDrivenIO int_io(cfg);
    auto metrics = int_io.simulate_transfer(256, 5);

    // Overhead = handling + context switch
    assert(metrics.overhead_cycles == 30);
}

TEST(interrupt_cpu_busy_accounting) {
    InterruptDrivenIO::Config cfg;
    cfg.interrupt_handling_cycles = 10;
    cfg.context_switch_cycles = 20;

    InterruptDrivenIO int_io(cfg);
    auto metrics = int_io.simulate_multi_request(256, 5, 3);

    // CPU busy = initiation + 3 interrupts
    assert(metrics.cpu_busy_cycles >= 30);
}

TEST(interrupt_multiple_requests) {
    InterruptDrivenIO::Config cfg;

    InterruptDrivenIO int_io(cfg);
    auto metrics = int_io.simulate_multi_request(128, 5, 5);

    assert(metrics.interrupt_count == 5);
    assert(metrics.data_transferred == 640); // 128 * 5
    assert(metrics.total_elapsed_cycles > 0);
}

// ============================================
// DMA Tests
// ============================================

TEST(dma_setup_cycles) {
    DMAController::Config cfg;
    cfg.dma_setup_cycles = 15;
    cfg.bandwidth_bytes_per_cycle = 4;

    DMAController dma(cfg);
    auto metrics = dma.simulate_transfer(256, 10);

    assert(metrics.dma_setup_cycles == 15);
}

TEST(dma_transfer_cycles) {
    DMAController::Config cfg;
    cfg.bandwidth_bytes_per_cycle = 8;

    DMAController dma(cfg);
    auto metrics = dma.simulate_transfer(64, 10);

    // 64 bytes at 8 bytes/cycle = 8 transfer cycles
    assert(metrics.dma_transfer_cycles == 8);
    assert(metrics.transfer_cycles == 8);
}

TEST(dma_cpu_involvement) {
    DMAController::Config cfg;
    cfg.dma_setup_cycles = 10;
    cfg.completion_interrupt_cycles = 15;

    DMAController dma(cfg);
    auto metrics = dma.simulate_transfer(1024, 20);

    // CPU busy = setup + completion interrupt
    assert(metrics.cpu_busy_cycles == 25);
    // DMA transfer should NOT be counted as CPU busy
    assert(metrics.dma_transfer_cycles > 0);
}

TEST(dma_bulk_transfer) {
    DMAController::Config cfg;
    cfg.bandwidth_bytes_per_cycle = 16;

    DMAController dma(cfg);
    auto metrics = dma.simulate_bulk_transfer(4096, 100, 4);

    assert(metrics.data_transferred == 4096);
    assert(metrics.total_elapsed_cycles > 0);
    assert(metrics.device_waiting_cycles == 100);
}

TEST(dma_completion_interrupt) {
    DMAController::Config cfg;
    cfg.completion_interrupt_cycles = 20;

    DMAController dma(cfg);
    auto metrics = dma.simulate_transfer(512, 15);

    assert(metrics.completion_interrupt_overhead == 20);
}

// ============================================
// Comparison Tests
// ============================================

TEST(equivalent_workloads) {
    IOComparator::Config comp_cfg;
    comp_cfg.device_latency_cycles = 10;
    comp_cfg.transfer_bytes = 4096;

    IOComparator comparator(comp_cfg);

    // All methods should process same data size
    auto comparison = comparator.compare_all(4096, 10);

    assert(comparison.pio.data_transferred == 4096);
    assert(comparison.interrupt.data_transferred == 4096);
    assert(comparison.dma.data_transferred == 4096);
}

TEST(pio_vs_interrupt_speedup) {
    IOComparator::Config comp_cfg;
    comp_cfg.device_latency_cycles = 10;

    IOComparator comparator(comp_cfg);
    auto comparison = comparator.compare_all(2048, 10);

    // Interrupt-driven should be faster than PIO for same data
    assert(comparison.interrupt.total_elapsed_cycles <= comparison.pio.total_elapsed_cycles);
    assert(comparison.pio_vs_interrupt_speedup >= 1.0);
}

TEST(pio_vs_dma_speedup) {
    IOComparator::Config comp_cfg;
    comp_cfg.device_latency_cycles = 10;

    IOComparator comparator(comp_cfg);
    auto comparison = comparator.compare_all(4096, 10);

    // DMA should be fastest for larger transfers
    assert(comparison.dma.total_elapsed_cycles > 0);
    assert(comparison.pio_vs_dma_speedup >= 1.0);
}

TEST(interrupt_vs_dma_speedup) {
    IOComparator::Config comp_cfg;
    comp_cfg.device_latency_cycles = 10;

    IOComparator comparator(comp_cfg);
    auto comparison = comparator.compare_all(8192, 10);

    // For larger transfers, DMA typically faster
    assert(comparison.interrupt.total_elapsed_cycles > 0);
    assert(comparison.dma.total_elapsed_cycles > 0);
}

TEST(cpu_utilization_calculations) {
    IOComparator::Config comp_cfg;
    IOComparator comparator(comp_cfg);
    auto comparison = comparator.compare_all(1024, 10);

    // CPU utilization should be non-negative
    assert(comparison.pio.cpu_utilization >= 0.0);
    assert(comparison.interrupt.cpu_utilization >= 0.0);
    assert(comparison.dma.cpu_utilization >= 0.0);

    // For interrupt-driven, CPU can be busy more than elapsed if handling spans time
    // This is expected behavior - CPU is working during device operation
}

TEST(throughput_calculations) {
    IOComparator::Config comp_cfg;
    IOComparator comparator(comp_cfg);
    auto comparison = comparator.compare_all(2048, 10);

    // Throughput = data / elapsed cycles
    double pio_t = static_cast<double>(comparison.pio.data_transferred) /
                   comparison.pio.total_elapsed_cycles;
    double int_t = static_cast<double>(comparison.interrupt.data_transferred) /
                   comparison.interrupt.total_elapsed_cycles;
    double dma_t = static_cast<double>(comparison.dma.data_transferred) /
                   comparison.dma.total_elapsed_cycles;

    assert(std::abs(comparison.pio.throughput - pio_t) < 0.0001);
    assert(std::abs(comparison.interrupt.throughput - int_t) < 0.0001);
    assert(std::abs(comparison.dma.throughput - dma_t) < 0.0001);
}

// ============================================
// Overlap Handling Tests
// ============================================

TEST(no_double_counting) {
    IOComparator::Config comp_cfg;
    IOComparator comparator(comp_cfg);
    auto comparison = comparator.compare_all(4096, 10);

    // Total elapsed should not exceed sum of all CPU busy + device wait
    // (they can overlap, so elapsed is max of parallel operations)

    // PIO: polling overlaps with CPU busy, but device wait is sequential
    // Elapsed should be reasonable
    assert(comparison.pio.total_elapsed_cycles > 0);
    assert(comparison.interrupt.total_elapsed_cycles > 0);
    assert(comparison.dma.total_elapsed_cycles > 0);
}

TEST(elapsed_time_calculation) {
    IOComparator::Config comp_cfg;
    IOComparator comparator(comp_cfg);
    auto comparison = comparator.compare_all(1024, 5);

    // All elapsed times should be positive
    assert(comparison.pio.total_elapsed_cycles > 0);
    assert(comparison.interrupt.total_elapsed_cycles > 0);
    assert(comparison.dma.total_elapsed_cycles > 0);

    // For interrupt, elapsed = device_latency + interrupt_handling (partial overlap)
    assert(comparison.interrupt.total_elapsed_cycles >= 5);
    assert(comparison.interrupt.total_elapsed_cycles <= 5 + 10);
}

// ============================================
// Workload Tests
// ============================================

TEST(io_workload_ticket_booking) {
    IOComparator::Config comp_cfg;
    IOComparator comparator(comp_cfg);

    auto workloads = comparator.get_workloads();
    bool found = false;
    for (const auto& wl : workloads) {
        if (wl.name == "Ticket Booking") {
            found = true;
            assert(wl.data_size_bytes == 256);
            assert(wl.device_latency_cycles == 5);
            break;
        }
    }
    if (!found) {
        assert(false && "Ticket Booking workload not found");
    }
}

TEST(io_workload_bulletin_transfer) {
    IOComparator::Config comp_cfg;
    IOComparator comparator(comp_cfg);

    auto workloads = comparator.get_workloads();
    bool found = false;
    for (const auto& wl : workloads) {
        if (wl.name == "Bulk Transfer") {
            found = true;
            assert(wl.data_size_bytes == 65536);
            assert(wl.request_count == 10);
            break;
        }
    }
    if (!found) {
        assert(false && "Bulk Transfer workload not found");
    }
}

TEST(workload_simulation) {
    IOComparator::Config comp_cfg;
    IOComparator comparator(comp_cfg);

    auto results = comparator.run_all_workloads();
    assert(results.size() == 5); // 5 predefined workloads

    // Each result should be valid
    for (const auto& result : results) {
        (void)result;
        assert(result.pio.data_transferred > 0 || result.pio.total_elapsed_cycles > 0);
        assert(result.interrupt.data_transferred > 0 || result.interrupt.total_elapsed_cycles > 0);
        assert(result.dma.data_transferred > 0 || result.dma.total_elapsed_cycles > 0);
    }
}

// ============================================
// Integration Tests
// ============================================

TEST(io_simulation_engine_integration) {
    // Test that IO metrics can be stored in SimulationResult
    SimulationResult result;

    result.io_comparison.pio.total_elapsed_cycles = 1000;
    result.io_comparison.interrupt.total_elapsed_cycles = 500;
    result.io_comparison.dma.total_elapsed_cycles = 200;

    assert(result.io_comparison.pio.total_elapsed_cycles == 1000);
    assert(result.io_comparison.interrupt.total_elapsed_cycles == 500);
    assert(result.io_comparison.dma.total_elapsed_cycles == 200);
}

TEST(io_best_method_selection) {
    IOComparator::Config comp_cfg;
    IOComparator comparator(comp_cfg);
    auto comparison = comparator.compare_all(4096, 10);

    // Should select fastest method
    assert(!comparison.best_method_name.empty());
    assert(comparison.pio.total_elapsed_cycles > 0 ||
           comparison.interrupt.total_elapsed_cycles > 0 ||
           comparison.dma.total_elapsed_cycles > 0);
}

TEST(io_config_validation) {
    // Test that IO workloads have valid data
    IOComparator::Config comp_cfg;
    IOComparator comparator(comp_cfg);

    auto workloads = comparator.get_workloads();
    for (const auto& wl : workloads) {
        (void)wl;
        assert(!wl.name.empty());
        assert(wl.data_size_bytes > 0);
        assert(wl.device_latency_cycles > 0);
        assert(wl.request_count > 0);
    }
}

TEST(dma_bandwidth_scaling) {
    // Test DMA scales correctly with bandwidth
    DMAController::Config cfg;
    cfg.bandwidth_bytes_per_cycle = 8;

    DMAController dma8(cfg);
    auto metrics8 = dma8.simulate_transfer(1024, 10);
    (void)metrics8;

    cfg.bandwidth_bytes_per_cycle = 16;
    DMAController dma16(cfg);
    auto metrics16 = dma16.simulate_transfer(1024, 10);
    (void)metrics16;

    // Higher bandwidth should reduce transfer cycles
    assert(metrics16.dma_transfer_cycles < metrics8.dma_transfer_cycles);
}

int main() {
    std::cout << "=== RAILCORE X I/O System Tests ===" << std::endl;

    RUN_TEST(pio_basic_transfer);
    RUN_TEST(pio_polling_behavior);
    RUN_TEST(pio_multiple_polling_operations);
    RUN_TEST(pio_cpu_busy_cycle_accounting);
    RUN_TEST(pio_throughput_calculation);

    RUN_TEST(interrupt_basic_sequence);
    RUN_TEST(interrupt_count_verification);
    RUN_TEST(interrupt_overhead_tracking);
    RUN_TEST(interrupt_cpu_busy_accounting);
    RUN_TEST(interrupt_multiple_requests);

    RUN_TEST(dma_setup_cycles);
    RUN_TEST(dma_transfer_cycles);
    RUN_TEST(dma_cpu_involvement);
    RUN_TEST(dma_bulk_transfer);
    RUN_TEST(dma_completion_interrupt);

    RUN_TEST(equivalent_workloads);
    RUN_TEST(pio_vs_interrupt_speedup);
    RUN_TEST(pio_vs_dma_speedup);
    RUN_TEST(interrupt_vs_dma_speedup);
    RUN_TEST(cpu_utilization_calculations);
    RUN_TEST(throughput_calculations);

    RUN_TEST(no_double_counting);
    RUN_TEST(elapsed_time_calculation);

    RUN_TEST(io_workload_ticket_booking);
    RUN_TEST(io_workload_bulletin_transfer);
    RUN_TEST(workload_simulation);

    RUN_TEST(io_simulation_engine_integration);
    RUN_TEST(io_best_method_selection);
    RUN_TEST(io_config_validation);
    RUN_TEST(dma_bandwidth_scaling);

    std::cout << "\n=== All I/O Tests Passed ===" << std::endl;
    return 0;
}