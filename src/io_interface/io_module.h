#pragma once

#include <cstdint>
#include <string>
#include <vector>
#include <cmath>
#include "../common/types.h"

namespace railcore {

// Configuration for I/O workloads (railway ticketing scenarios)
struct IOWorkload {
    std::string name;
    uint64_t data_size_bytes;
    uint64_t device_latency_cycles;
    uint64_t request_count;
    double avg_transfer_rate_bytes_per_cycle;
};

// Detailed results for Programmed I/O
struct PIOMetrics {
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

// Detailed results for Interrupt-Driven I/O
struct InterruptMetrics {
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
    uint64_t service_cycles = 0;
};

// Detailed results for DMA
struct DAMetrics {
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

// Comparison results
struct IOComparison {
    PIOMetrics pio;
    InterruptMetrics interrupt;
    DAMetrics dma;

    // Performance comparisons
    double pio_vs_interrupt_speedup = 1.0;
    double pio_vs_dma_speedup = 1.0;
    double interrupt_vs_dma_speedup = 1.0;

    // Best method selection
    IOType best_method = IOType::PROGRAMMED;
    std::string best_method_name = "Programmed I/O";
};

// Programmed I/O simulation
class ProgrammedIO {
public:
    struct Config {
        uint64_t polling_interval_cycles = 1;
        uint64_t polling_cost_cycles = 1;
        uint64_t transfer_cost_per_byte = 1;
        uint64_t device_ready_latency = 10;
    };

    ProgrammedIO(const Config& cfg) : config_(cfg) {}

    PIOMetrics simulate_sequential_transfer(uint64_t bytes, uint64_t device_latency) {
        PIOMetrics result;
        result.data_transferred = bytes;

        // Programmed I/O: CPU polls device status every cycle until ready
        // Device becomes ready after device_latency cycles

        // Polling phase: CPU polls every cycle for device readiness
        uint64_t polling_count = device_latency;
        result.total_polling_ops = polling_count;
        result.cpu_polling_cycles = polling_count * config_.polling_cost_cycles;
        result.device_waiting_cycles = device_latency;

        // Transfer phase: CPU transfers data at configured rate
        result.transfer_cycles = bytes * config_.transfer_cost_per_byte;
        result.cpu_data_transfer_cycles = result.transfer_cycles;

        // CPU busy cycles = polling cycles + transfer cycles
        result.cpu_busy_cycles = result.cpu_polling_cycles + result.cpu_data_transfer_cycles;

        // Total elapsed: device_latency (polling phase) + transfer time
        // Transfer cannot begin until device is ready (after latency cycles)
        result.total_elapsed_cycles = device_latency + bytes;

        result.overhead_cycles = result.cpu_polling_cycles;

        if (result.total_elapsed_cycles > 0) {
            result.cpu_utilization = (static_cast<double>(result.cpu_busy_cycles) /
                                     result.total_elapsed_cycles) * 100.0;
            result.throughput = static_cast<double>(result.data_transferred) /
                               result.total_elapsed_cycles;
        }

        return result;
    }

private:
    Config config_;
};

// Interrupt-Driven I/O simulation
class InterruptDrivenIO {
public:
    struct Config {
        uint64_t interrupt_latency_cycles = 4;
        uint64_t interrupt_handling_cycles = 10;
        uint64_t context_switch_cycles = 20;
        uint64_t transfer_cost_per_byte = 1;
    };

    InterruptDrivenIO(const Config& cfg) : config_(cfg) {}

    InterruptMetrics simulate_transfer(uint64_t bytes, uint64_t device_latency) {
        InterruptMetrics result;
        result.data_transferred = bytes;

        // Initial I/O request: CPU issues the request (1 cycle)
        result.cpu_busy_cycles = 1;

        // Device operates while CPU does other work
        // Device completes after device_latency cycles
        result.device_waiting_cycles = device_latency;

        // Interrupt signals completion
        result.interrupt_count = 1;
        result.interrupt_handling_cycles = config_.interrupt_handling_cycles;
        result.context_switch_overhead = config_.context_switch_cycles;

        // CPU handles interrupt and completes data transfer
        result.transfer_cycles = bytes * config_.transfer_cost_per_byte;
        result.service_cycles = config_.interrupt_handling_cycles + config_.context_switch_cycles;

        // CPU busy: initiation + interrupt handling
        result.cpu_busy_cycles = 1 + config_.interrupt_handling_cycles +
                                 config_.context_switch_cycles;

        // Total elapsed: device_latency + interrupt handling
        // The interrupt handling can overlap with transfer, but we count full latency
        result.total_elapsed_cycles = device_latency + config_.interrupt_handling_cycles;

        result.overhead_cycles = config_.interrupt_handling_cycles + config_.context_switch_cycles;

        if (result.total_elapsed_cycles > 0) {
            result.cpu_utilization = (static_cast<double>(result.cpu_busy_cycles) /
                                     result.total_elapsed_cycles) * 100.0;
            result.throughput = static_cast<double>(result.data_transferred) /
                               result.total_elapsed_cycles;
        }

        return result;
    }

    InterruptMetrics simulate_multi_request(uint64_t bytes_per_request,
                                            uint64_t device_latency,
                                            uint64_t request_count) {
        InterruptMetrics result;
        result.data_transferred = bytes_per_request * request_count;

        // CPU issues all requests at start (1 cycle per request)
        result.cpu_busy_cycles = request_count;

        // Device processes requests sequentially
        result.device_waiting_cycles = request_count * device_latency;

        // Interrupt for each completion
        result.interrupt_count = request_count;
        result.interrupt_handling_cycles = request_count * config_.interrupt_handling_cycles;
        result.context_switch_overhead = request_count * config_.context_switch_cycles;
        result.service_cycles = result.interrupt_handling_cycles + result.context_switch_overhead;

        // CPU busy: initiation + all interrupt handling
        result.cpu_busy_cycles += result.interrupt_handling_cycles + result.context_switch_overhead;

        // Transfer cycles
        result.transfer_cycles = result.data_transferred * config_.transfer_cost_per_byte;

        // Total elapsed: all device latencies + final interrupt handling
        result.total_elapsed_cycles = (request_count * device_latency) +
                                      config_.interrupt_handling_cycles;

        result.overhead_cycles = result.interrupt_handling_cycles + result.context_switch_overhead;

        if (result.total_elapsed_cycles > 0) {
            result.cpu_utilization = (static_cast<double>(result.cpu_busy_cycles) /
                                     result.total_elapsed_cycles) * 100.0;
            result.throughput = static_cast<double>(result.data_transferred) /
                               result.total_elapsed_cycles;
        }

        return result;
    }

private:
    Config config_;
};

// DMA Controller simulation
class DMAController {
public:
    struct Config {
        uint64_t dma_setup_cycles = 10;
        uint64_t dma_transfer_cycles_per_byte = 0;
        uint64_t bandwidth_bytes_per_cycle = 8;
        uint64_t completion_interrupt_cycles = 15;
    };

    DMAController(const Config& cfg) : config_(cfg) {}

    DAMetrics simulate_transfer(uint64_t bytes, uint64_t device_latency) {
        DAMetrics result;
        result.data_transferred = bytes;

        // CPU configures DMA (setup phase)
        result.dma_setup_cycles = config_.dma_setup_cycles;
        result.cpu_busy_cycles = config_.dma_setup_cycles;

        // DMA transfer (CPU not involved during transfer)
        result.dma_transfer_cycles = (bytes + config_.bandwidth_bytes_per_cycle - 1) /
                                    config_.bandwidth_bytes_per_cycle;
        result.transfer_cycles = result.dma_transfer_cycles;
        result.device_waiting_cycles = device_latency;

        // Total elapsed: max(device_latency, DMA_time) + completion interrupt
        uint64_t dma_active = result.dma_transfer_cycles;

        result.total_elapsed_cycles = std::max(device_latency, dma_active) +
                                      config_.completion_interrupt_cycles;

        // CPU also busy during completion interrupt
        result.completion_interrupt_overhead = config_.completion_interrupt_cycles;
        result.cpu_busy_cycles = result.dma_setup_cycles + config_.completion_interrupt_cycles;

        result.overhead_cycles = result.cpu_busy_cycles;

        if (result.total_elapsed_cycles > 0) {
            result.cpu_utilization = (static_cast<double>(result.cpu_busy_cycles) /
                                     result.total_elapsed_cycles) * 100.0;
            result.throughput = static_cast<double>(result.data_transferred) /
                               result.total_elapsed_cycles;
        }

        return result;
    }

    DAMetrics simulate_bulk_transfer(uint64_t bytes,
                                     uint64_t device_latency,
                                     uint64_t transfer_size_kb = 64) {
        (void)transfer_size_kb; // Not used in current implementation

        DAMetrics result;
        result.data_transferred = bytes;

        // CPU configures DMA once
        result.dma_setup_cycles = config_.dma_setup_cycles;

        // DMA operates autonomously
        uint64_t transfer_cycles = (bytes + config_.bandwidth_bytes_per_cycle - 1) /
                                   config_.bandwidth_bytes_per_cycle;
        result.dma_transfer_cycles = transfer_cycles;
        result.transfer_cycles = transfer_cycles;

        // Device waits during transfer initiation
        result.device_waiting_cycles = device_latency;

        // Completion interrupt
        result.completion_interrupt_overhead = config_.completion_interrupt_cycles;

        // CPU only involved in setup and completion
        result.cpu_busy_cycles = config_.dma_setup_cycles + config_.completion_interrupt_cycles;

        // Total elapsed: device_latency + DMA transfer + completion interrupt
        result.total_elapsed_cycles = std::max(device_latency, transfer_cycles) +
                                      config_.completion_interrupt_cycles;

        result.overhead_cycles = result.cpu_busy_cycles;

        if (result.total_elapsed_cycles > 0) {
            result.cpu_utilization = (static_cast<double>(result.cpu_busy_cycles) /
                                     result.total_elapsed_cycles) * 100.0;
            result.throughput = static_cast<double>(result.data_transferred) /
                               result.total_elapsed_cycles;
        }

        return result;
    }

private:
    Config config_;
};

// I/O Comparison Engine
class IOComparator {
public:
    struct Config {
        uint64_t device_latency_cycles = 10;
        uint64_t transfer_bytes = 4096;
        IOWorkload workload;
    };

    IOComparator(const Config& cfg) : config_(cfg) {
        // Initialize with railway ticketing workloads
        workloads_.push_back({"Ticket Booking", 256, 5, 1, 64.0});
        workloads_.push_back({"Payment Gateway", 1024, 8, 1, 32.0});
        workloads_.push_back({"Reservation Read", 4096, 15, 1, 16.0});
        workloads_.push_back({"Passenger Record", 512, 6, 1, 64.0});
        workloads_.push_back({"Bulk Transfer", 65536, 100, 10, 8.0});
    }

    IOComparison compare_all(uint64_t data_size, uint64_t device_latency) {
        IOComparison result;

        ProgrammedIO::Config pio_cfg;
        pio_cfg.polling_interval_cycles = 1;
        pio_cfg.polling_cost_cycles = 1;
        pio_cfg.transfer_cost_per_byte = 1;

        InterruptDrivenIO::Config int_cfg;
        int_cfg.interrupt_latency_cycles = 4;
        int_cfg.interrupt_handling_cycles = 10;
        int_cfg.context_switch_cycles = 20;
        int_cfg.transfer_cost_per_byte = 1;

        DMAController::Config dma_cfg;
        dma_cfg.dma_setup_cycles = 10;
        dma_cfg.bandwidth_bytes_per_cycle = 8;
        dma_cfg.completion_interrupt_cycles = 15;

        ProgrammedIO pio(pio_cfg);
        InterruptDrivenIO int_io(int_cfg);
        DMAController dma(dma_cfg);

        result.pio = pio.simulate_sequential_transfer(data_size, device_latency);
        result.interrupt = int_io.simulate_transfer(data_size, device_latency);
        result.dma = dma.simulate_transfer(data_size, device_latency);

        // Calculate speedups
        if (result.interrupt.total_elapsed_cycles > 0) {
            result.pio_vs_interrupt_speedup =
                static_cast<double>(result.pio.total_elapsed_cycles) /
                result.interrupt.total_elapsed_cycles;
        }

        if (result.dma.total_elapsed_cycles > 0) {
            result.pio_vs_dma_speedup =
                static_cast<double>(result.pio.total_elapsed_cycles) /
                result.dma.total_elapsed_cycles;
            result.interrupt_vs_dma_speedup =
                static_cast<double>(result.interrupt.total_elapsed_cycles) /
                result.dma.total_elapsed_cycles;
        }

        // Determine best method (lowest elapsed cycles)
        uint64_t min_cycles = result.pio.total_elapsed_cycles;
        result.best_method = IOType::PROGRAMMED;
        result.best_method_name = "Programmed I/O";

        if (result.interrupt.total_elapsed_cycles < min_cycles) {
            min_cycles = result.interrupt.total_elapsed_cycles;
            result.best_method = IOType::INTERRUPT_DRIVEN;
            result.best_method_name = "Interrupt-Driven I/O";
        }

        if (result.dma.total_elapsed_cycles < min_cycles) {
            min_cycles = result.dma.total_elapsed_cycles;
            result.best_method = IOType::DMA;
            result.best_method_name = "DMA";
        }

        return result;
    }

    IOComparison compare_workload(const IOWorkload& workload) {
        IOComparison result;

        ProgrammedIO::Config pio_cfg;
        pio_cfg.polling_interval_cycles = 1;
        pio_cfg.polling_cost_cycles = 1;
        pio_cfg.transfer_cost_per_byte = 1;

        InterruptDrivenIO::Config int_cfg;
        int_cfg.interrupt_latency_cycles = 4;
        int_cfg.interrupt_handling_cycles = 10;
        int_cfg.context_switch_cycles = 20;
        int_cfg.transfer_cost_per_byte = 1;

        DMAController::Config dma_cfg;
        dma_cfg.dma_setup_cycles = 10;
        dma_cfg.bandwidth_bytes_per_cycle = 8;
        dma_cfg.completion_interrupt_cycles = 15;

        ProgrammedIO pio(pio_cfg);
        InterruptDrivenIO int_io(int_cfg);
        DMAController dma(dma_cfg);

        result.pio = pio.simulate_sequential_transfer(workload.data_size_bytes,
                                                     workload.device_latency_cycles);
        result.interrupt = int_io.simulate_multi_request(workload.data_size_bytes,
                                                         workload.device_latency_cycles,
                                                         workload.request_count);
        result.dma = dma.simulate_bulk_transfer(workload.data_size_bytes,
                                                workload.device_latency_cycles,
                                                workload.data_size_bytes / 1024);

        // Calculate speedups
        if (result.interrupt.total_elapsed_cycles > 0) {
            result.pio_vs_interrupt_speedup =
                static_cast<double>(result.pio.total_elapsed_cycles) /
                result.interrupt.total_elapsed_cycles;
        }

        if (result.dma.total_elapsed_cycles > 0) {
            result.pio_vs_dma_speedup =
                static_cast<double>(result.pio.total_elapsed_cycles) /
                result.dma.total_elapsed_cycles;
            result.interrupt_vs_dma_speedup =
                static_cast<double>(result.interrupt.total_elapsed_cycles) /
                result.dma.total_elapsed_cycles;
        }

        // Determine best method
        uint64_t min_cycles = result.pio.total_elapsed_cycles;
        result.best_method = IOType::PROGRAMMED;
        result.best_method_name = "Programmed I/O";

        if (result.interrupt.total_elapsed_cycles < min_cycles) {
            min_cycles = result.interrupt.total_elapsed_cycles;
            result.best_method = IOType::INTERRUPT_DRIVEN;
            result.best_method_name = "Interrupt-Driven I/O";
        }

        if (result.dma.total_elapsed_cycles < min_cycles) {
            min_cycles = result.dma.total_elapsed_cycles;
            result.best_method = IOType::DMA;
            result.best_method_name = "DMA";
        }

        return result;
    }

    std::vector<IOComparison> run_all_workloads() {
        std::vector<IOComparison> results;
        for (const auto& wl : workloads_) {
            results.push_back(compare_workload(wl));
        }
        return results;
    }

    const std::vector<IOWorkload>& get_workloads() const { return workloads_; }

private:
    Config config_;
    std::vector<IOWorkload> workloads_;
};

} // namespace railcore