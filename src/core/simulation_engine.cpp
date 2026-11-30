#include "simulation_engine.h"
#include <iostream>
#include <sstream>
#include <iomanip>
#include <cmath>
#include <unordered_map>

namespace railcore {

SimulationEngine::SimulationEngine() : logger_("SimulationEngine"), virtual_memory_(nullptr), cache_hierarchy_(nullptr), workload_engine_(TicketingWorkloadEngine::Config{}) {}

SimulationEngine::~SimulationEngine() = default;

bool SimulationEngine::initialize(const std::string& config_json) {
    if (!config_manager_.parse(config_json)) {
        logger_.error("Failed to parse configuration");
        return false;
    }

    auto& work_cfg = config_manager_.getWorkloadConfig();

    if (work_cfg.fare_base < 0.0 || work_cfg.fare_base > 10000.0) {
        logger_.error("Invalid fare_base: must be >= 0.0 and <= 10000.0");
        return false;
    }

    if (work_cfg.tax_rate < 0.0 || work_cfg.tax_rate > 1.0) {
        logger_.error("Invalid tax_rate: must be >= 0.0 and <= 1.0");
        return false;
    }

    if (work_cfg.reservation_charge < 0.0 || work_cfg.reservation_charge > 1000.0) {
        logger_.error("Invalid reservation_charge: must be >= 0.0 and <= 1000.0");
        return false;
    }

    if (!work_cfg.is_valid()) {
        logger_.error("Invalid workload configuration");
        return false;
    }

    rng_.seed(work_cfg.seed);
    reset();

    logger_.info("Configuration loaded: " + std::to_string(work_cfg.request_count) + " requests");
    return true;
}

void SimulationEngine::reset() {
    current_cycle_ = 0;
    result_ = SimulationResult{};

    result_.L1 = SimulationResult::CacheLevel{};
    result_.L2 = SimulationResult::CacheLevel{};
    result_.L3 = SimulationResult::CacheLevel{};
    result_.vm = SimulationResult::VMStats{};
    result_.workload = SimulationResult::WorkloadStats{};
    result_.events.clear();

    std::cerr << "[INFO] SimulationEngine: Reset to initial state\n";
}

SimulationResult SimulationEngine::run() {
    result_.status = "running";
    auto start_time = std::chrono::high_resolution_clock::now();

    reset();

    auto& mem_cfg = config_manager_.getMemoryConfig();
    virtual_memory_ = std::make_unique<VirtualMemory>(mem_cfg);

    auto& cache_cfg = config_manager_.getCacheConfig();
    CacheConfig l1 = cache_cfg;
    l1.hit_latency = 1;
    l1.miss_latency = 1;

    CacheConfig l2 = cache_cfg;
    l2.size = cache_cfg.l2_size;
    l2.block_size = cache_cfg.l2_block_size;
    l2.associativity = cache_cfg.l2_associativity;
    l2.replacement = cache_cfg.l2_replacement;
    l2.hit_latency = 10;
    l2.miss_latency = 10;

    CacheConfig l3 = cache_cfg;
    l3.size = cache_cfg.l3_size;
    l3.block_size = cache_cfg.l3_block_size;
    l3.associativity = cache_cfg.l3_associativity;
    l3.replacement = cache_cfg.l3_replacement;
    l3.hit_latency = 30;
    l3.miss_latency = 30;

    cache_hierarchy_ = std::make_unique<CacheHierarchy>();
    cache_hierarchy_->configure(l1, l2, l3);

    auto& work = config_manager_.getWorkloadConfig();
    uint64_t request_count = work.request_count;
    std::string pattern = work.pattern;

    result_.workload.request_count = request_count;
    result_.workload.pattern = pattern;

    std::uniform_int_distribution<uint64_t> addr_range(0x0, 0xFFFFF000ULL);

    for (uint64_t i = 0; i < request_count; ++i) {
        uint64_t virt_addr;
        if (pattern == "sequential") {
            uint64_t page_offset = i / 4;
            uint64_t page_num = page_offset % 16;
            uint64_t inside_page = i % 4096;
            virt_addr = ((1000 + page_num) * 0x1000) | inside_page;
            result_.workload.sequential_accesses++;
        } else if (pattern == "random") {
            virt_addr = (addr_range(rng_) << 12) | (rng_() % 4096);
            result_.workload.random_accesses++;
        } else {
            if (rng_() % 100 < 70) {
                virt_addr = ((1001 + (rng_() % 100)) * 0x1000) | (rng_() % 4096);
            } else {
                virt_addr = (addr_range(rng_) << 12) | (rng_() % 4096);
            }
        }

        process_request(i, virt_addr);
        result_.total_cycles = current_cycle_;

        // Perform fare calculation at intervals for simulation realism
        if (i > 0 && i % 100 == 0) {
            perform_fare_calculation(work.fare_base, work.tax_rate, work.reservation_charge);
        }

        // Perform IEEE 754 precision analysis periodically
        if (i % 50 == 0 && i > 0) {
            perform_precision_analysis();
        }
    }

    auto vm_stats = virtual_memory_->get_statistics();
    auto cache_stats = cache_hierarchy_->get_stats();

    result_.vm.tlb_hits = static_cast<uint64_t>(vm_stats.tlb_hits);
    result_.vm.tlb_misses = static_cast<uint64_t>(vm_stats.tlb_misses);
    result_.vm.page_faults = static_cast<uint64_t>(vm_stats.page_faults);
    result_.vm.page_walks = static_cast<uint64_t>(vm_stats.page_table_walks);
    result_.vm.page_replacements = static_cast<uint64_t>(vm_stats.page_replacements);
    result_.vm.tlb_hit_ratio = vm_stats.tlb_hit_ratio;

    result_.L1.accesses = cache_stats.l1_accesses;
    result_.L1.hits = cache_stats.l1_hits;
    result_.L1.misses = cache_stats.l1_misses;
    result_.L1.hit_ratio = cache_stats.l1_hit_ratio;

    result_.L2.accesses = cache_stats.l2_accesses;
    result_.L2.hits = cache_stats.l2_hits;
    result_.L2.misses = cache_stats.l2_misses;
    result_.L2.hit_ratio = cache_stats.l2_hit_ratio;

    result_.L3.accesses = cache_stats.l3_accesses;
    result_.L3.hits = cache_stats.l3_hits;
    result_.L3.misses = cache_stats.l3_misses;
    result_.L3.hit_ratio = cache_stats.l3_hit_ratio;

    result_.amat = cache_stats.amat;

    double fare = calculate_fare(
        work.fare_base,
        work.tax_rate,
        work.reservation_charge,
        work.discount_rate
    );
    result_.total_fare = fare;

    // Perform I/O simulation comparison (simulating typical railway ticket data transfer)
    perform_io_comparison(4096, 10); // 4KB data, 10 cycle device latency
    perform_pio_simulation(4096, 10);
    perform_interrupt_simulation(4096, 10, 1);
    perform_dma_simulation(4096, 10, 4);

    auto end_time = std::chrono::high_resolution_clock::now();
    auto duration = std::chrono::duration_cast<std::chrono::milliseconds>(end_time - start_time);
    result_.elapsed_ms = duration.count();

    result_.status = "completed";
    return result_;
}

void SimulationEngine::process_request(uint64_t req_id, uint64_t virt_addr) {
    current_cycle_ += 1;

    uint64_t phys_addr;
    if (!translate_address(virt_addr, phys_addr)) {
        record_event(EventType::PAGE_FAULT, current_cycle_, req_id, virt_addr);
        return;
    }

    if (virt_addr >> 12 == phys_addr >> 12) {
        record_event(EventType::TLB_MISS, current_cycle_, req_id, virt_addr);
    }

    uint64_t cache_cycles = 0;
    cache_access(phys_addr, req_id, cache_cycles);
    current_cycle_ += cache_cycles;
}

bool SimulationEngine::translate_address(uint64_t vaddr, uint64_t& paddr) {
    return virtual_memory_->translate(vaddr, paddr);
}

double SimulationEngine::calculate_fare(double base, double tax_pct, double reservation) {
    return calculate_fare(base, tax_pct, reservation, 0.0);
}

double SimulationEngine::calculate_fare(double base, double tax_pct, double reservation, double discount_pct) {
    auto breakdown = FareCalculator::calculate_fare(
        base, tax_pct, reservation, discount_pct
    );

    result_.fare.calculations++;
    result_.fare.total_revenue = breakdown.payable_amount;
    result_.fare.last_calculation = breakdown;
    result_.total_fare = breakdown.payable_amount;

    return breakdown.payable_amount;
}

double SimulationEngine::calculate_amat(double l1_mr, double l2_mr, double l3_mr) {
    double l1_lat = 1.0;
    double l2_lat = 10.0;
    double l3_lat = 30.0;
    double ram_lat = 100.0;

    double amat = l1_lat + l1_mr * (l2_lat + l2_mr * (l3_lat + l3_mr * ram_lat));
    return amat;
}

void SimulationEngine::record_event(EventType type, uint64_t cycle, uint64_t req_id,
                                   uint64_t addr, const std::string& meta) {
    if (result_.events.size() < 10000) {
        result_.events.push_back({type, cycle, req_id, addr, meta});
    }
}

void SimulationEngine::cache_access(uint64_t paddr, uint64_t req_id, uint64_t& cycles) {
    cache_hierarchy_->access(paddr, cycles);

    auto stats = cache_hierarchy_->get_stats();
    if (stats.l1_hits > 0 && static_cast<uint64_t>(stats.l1_hits) > stats.l1_accesses - stats.l1_misses) {
        record_event(EventType::CACHE_L1_HIT, current_cycle_, req_id, paddr);
    } else if (stats.l1_misses > 0) {
        record_event(EventType::CACHE_L1_MISS, current_cycle_, req_id, paddr);
    }
}

void SimulationEngine::perform_fare_calculation(double base_fare, double tax_rate, double reservation) {
    auto breakdown = FareCalculator::calculate_fare(base_fare, tax_rate, reservation);

    result_.fare.calculations++;
    result_.fare.total_revenue += breakdown.payable_amount;
    result_.fare.last_calculation = breakdown;

    result_.ieee754.binary32_ops++;

    auto components = IEEE754::decompose_single(static_cast<float>(base_fare));
    result_.ieee754.single_to_double_conversions++;
    result_.ieee754.binary32_representations.push_back(components.to_binary());

    auto double_components = IEEE754::decompose_double(base_fare);
    result_.ieee754.binary64_ops++;
    result_.ieee754.binary64_representations.push_back(double_components.to_binary());
}

void SimulationEngine::perform_precision_analysis() {
    double float_a = 150.0;
    double float_b = 0.18;

    auto a_comp = IEEE754::decompose_single(static_cast<float>(float_a));
    auto b_comp = IEEE754::decompose_single(static_cast<float>(float_b));

    result_.ieee754.binary32_representations.push_back(a_comp.to_binary());
    result_.ieee754.binary32_representations.push_back(b_comp.to_binary());

    (void)(static_cast<float>(float_a) * static_cast<float>(float_b));
    (void)(float_a * float_b);

    result_.ieee754.binary32_ops += 2;
    result_.ieee754.binary64_ops += 2;

    PrecisionComparison pc = IEEE754::compare_precision(float_a, static_cast<float>(float_a), float_a);
    result_.ieee754.precision_comparisons.push_back(pc);

    if (pc.has_precision_loss) {
        result_.ieee754.precision_errors++;
    }
}

FareBreakdown SimulationEngine::get_last_fare_breakdown() const {
    return result_.fare.last_calculation;
}

FareBreakdown SimulationEngine::calculate_refund(double total_paid, double cancellation_pct) {
    auto& work = config_manager_.getWorkloadConfig();
    FareBreakdown breakdown = FareCalculator::calculate_refund(
        total_paid, cancellation_pct, work.fare_base, work.tax_rate, work.reservation_charge
    );

    result_.fare.refunds++;
    result_.fare.total_refunds += breakdown.refund_amount;
    result_.fare.last_calculation = breakdown;

    return breakdown;
}

void SimulationEngine::perform_pio_simulation(uint64_t data_size, uint64_t device_latency) {
    auto& io_cfg = config_manager_.getIOConfig();
    ProgrammedIO::Config pio_cfg;
    pio_cfg.polling_interval_cycles = 1;
    pio_cfg.polling_cost_cycles = 1;
    pio_cfg.transfer_cost_per_byte = io_cfg.programmed_io_cycles_per_byte;
    pio_cfg.device_ready_latency = device_latency;

    ProgrammedIO pio(pio_cfg);
    auto metrics = pio.simulate_sequential_transfer(data_size, device_latency);

    result_.io_comparison.pio.total_polling_ops = metrics.total_polling_ops;
    result_.io_comparison.pio.cpu_polling_cycles = metrics.cpu_polling_cycles;
    result_.io_comparison.pio.cpu_data_transfer_cycles = metrics.cpu_data_transfer_cycles;
    result_.io_comparison.pio.cpu_busy_cycles = metrics.cpu_busy_cycles;
    result_.io_comparison.pio.device_waiting_cycles = metrics.device_waiting_cycles;
    result_.io_comparison.pio.transfer_cycles = metrics.transfer_cycles;
    result_.io_comparison.pio.total_elapsed_cycles = metrics.total_elapsed_cycles;
    result_.io_comparison.pio.data_transferred = metrics.data_transferred;
    result_.io_comparison.pio.cpu_utilization = metrics.cpu_utilization;
    result_.io_comparison.pio.throughput = metrics.throughput;
    result_.io_comparison.pio.overhead_cycles = metrics.overhead_cycles;
}

void SimulationEngine::perform_interrupt_simulation(uint64_t data_size, uint64_t device_latency,
                                                      uint64_t request_count) {
    auto& io_cfg = config_manager_.getIOConfig();
    InterruptDrivenIO::Config int_cfg;
    int_cfg.interrupt_latency_cycles = io_cfg.interrupt_latency_cycles;
    int_cfg.interrupt_handling_cycles = 10;
    int_cfg.context_switch_cycles = 20;
    int_cfg.transfer_cost_per_byte = 1;

    InterruptDrivenIO int_io(int_cfg);
    auto metrics = int_io.simulate_multi_request(data_size, device_latency, request_count);

    result_.io_comparison.interrupt.interrupt_count = metrics.interrupt_count;
    result_.io_comparison.interrupt.interrupt_handling_cycles = metrics.interrupt_handling_cycles;
    result_.io_comparison.interrupt.context_switch_overhead = metrics.context_switch_overhead;
    result_.io_comparison.interrupt.cpu_busy_cycles = metrics.cpu_busy_cycles;
    result_.io_comparison.interrupt.device_waiting_cycles = metrics.device_waiting_cycles;
    result_.io_comparison.interrupt.transfer_cycles = metrics.transfer_cycles;
    result_.io_comparison.interrupt.total_elapsed_cycles = metrics.total_elapsed_cycles;
    result_.io_comparison.interrupt.data_transferred = metrics.data_transferred;
    result_.io_comparison.interrupt.cpu_utilization = metrics.cpu_utilization;
    result_.io_comparison.interrupt.throughput = metrics.throughput;
    result_.io_comparison.interrupt.overhead_cycles = metrics.overhead_cycles;
}

void SimulationEngine::perform_dma_simulation(uint64_t data_size, uint64_t device_latency,
                                                 uint64_t transfer_size_kb) {
    auto& io_cfg = config_manager_.getIOConfig();
    DMAController::Config dma_cfg;
    dma_cfg.dma_setup_cycles = 10;
    dma_cfg.bandwidth_bytes_per_cycle = io_cfg.dma_bandwidth_bytes > 0 ? io_cfg.dma_bandwidth_bytes : 8;
    dma_cfg.completion_interrupt_cycles = 15;

    DMAController dma(dma_cfg);
    auto metrics = dma.simulate_bulk_transfer(data_size, device_latency, transfer_size_kb);

    result_.io_comparison.dma.dma_setup_cycles = metrics.dma_setup_cycles;
    result_.io_comparison.dma.dma_transfer_cycles = metrics.dma_transfer_cycles;
    result_.io_comparison.dma.cpu_busy_cycles = metrics.cpu_busy_cycles;
    result_.io_comparison.dma.completion_interrupt_overhead = metrics.completion_interrupt_overhead;
    result_.io_comparison.dma.total_elapsed_cycles = metrics.total_elapsed_cycles;
    result_.io_comparison.dma.data_transferred = metrics.data_transferred;
    result_.io_comparison.dma.cpu_utilization = metrics.cpu_utilization;
    result_.io_comparison.dma.throughput = metrics.throughput;
    result_.io_comparison.dma.overhead_cycles = metrics.overhead_cycles;
    result_.io_comparison.dma.device_waiting_cycles = metrics.device_waiting_cycles;
    result_.io_comparison.dma.transfer_cycles = metrics.transfer_cycles;
}

void SimulationEngine::perform_io_comparison(uint64_t data_size, uint64_t device_latency) {
    auto& io_cfg = config_manager_.getIOConfig();

    ProgrammedIO::Config pio_cfg;
    pio_cfg.polling_interval_cycles = 1;
    pio_cfg.polling_cost_cycles = 1;
    pio_cfg.transfer_cost_per_byte = io_cfg.programmed_io_cycles_per_byte;
    pio_cfg.device_ready_latency = device_latency;

    InterruptDrivenIO::Config int_cfg;
    int_cfg.interrupt_latency_cycles = io_cfg.interrupt_latency_cycles;
    int_cfg.interrupt_handling_cycles = 10;
    int_cfg.context_switch_cycles = 20;
    int_cfg.transfer_cost_per_byte = 1;

    DMAController::Config dma_cfg;
    dma_cfg.dma_setup_cycles = 10;
    dma_cfg.bandwidth_bytes_per_cycle = io_cfg.dma_bandwidth_bytes > 0 ? io_cfg.dma_bandwidth_bytes : 8;
    dma_cfg.completion_interrupt_cycles = 15;

    ProgrammedIO pio(pio_cfg);
    InterruptDrivenIO int_io(int_cfg);
    DMAController dma(dma_cfg);

    auto pio_metrics = pio.simulate_sequential_transfer(data_size, device_latency);
    auto int_metrics = int_io.simulate_transfer(data_size, device_latency);
    auto dma_metrics = dma.simulate_transfer(data_size, device_latency);

    // Copy PIO results
    result_.io_comparison.pio.total_polling_ops = pio_metrics.total_polling_ops;
    result_.io_comparison.pio.cpu_polling_cycles = pio_metrics.cpu_polling_cycles;
    result_.io_comparison.pio.cpu_data_transfer_cycles = pio_metrics.cpu_data_transfer_cycles;
    result_.io_comparison.pio.cpu_busy_cycles = pio_metrics.cpu_busy_cycles;
    result_.io_comparison.pio.device_waiting_cycles = pio_metrics.device_waiting_cycles;
    result_.io_comparison.pio.transfer_cycles = pio_metrics.transfer_cycles;
    result_.io_comparison.pio.total_elapsed_cycles = pio_metrics.total_elapsed_cycles;
    result_.io_comparison.pio.data_transferred = pio_metrics.data_transferred;
    result_.io_comparison.pio.cpu_utilization = pio_metrics.cpu_utilization;
    result_.io_comparison.pio.throughput = pio_metrics.throughput;
    result_.io_comparison.pio.overhead_cycles = pio_metrics.overhead_cycles;

    // Copy Interrupt results
    result_.io_comparison.interrupt.interrupt_count = int_metrics.interrupt_count;
    result_.io_comparison.interrupt.interrupt_handling_cycles = int_metrics.interrupt_handling_cycles;
    result_.io_comparison.interrupt.context_switch_overhead = int_metrics.context_switch_overhead;
    result_.io_comparison.interrupt.cpu_busy_cycles = int_metrics.cpu_busy_cycles;
    result_.io_comparison.interrupt.device_waiting_cycles = int_metrics.device_waiting_cycles;
    result_.io_comparison.interrupt.transfer_cycles = int_metrics.transfer_cycles;
    result_.io_comparison.interrupt.total_elapsed_cycles = int_metrics.total_elapsed_cycles;
    result_.io_comparison.interrupt.data_transferred = int_metrics.data_transferred;
    result_.io_comparison.interrupt.cpu_utilization = int_metrics.cpu_utilization;
    result_.io_comparison.interrupt.throughput = int_metrics.throughput;
    result_.io_comparison.interrupt.overhead_cycles = int_metrics.overhead_cycles;

    // Copy DMA results
    result_.io_comparison.dma.dma_setup_cycles = dma_metrics.dma_setup_cycles;
    result_.io_comparison.dma.dma_transfer_cycles = dma_metrics.dma_transfer_cycles;
    result_.io_comparison.dma.cpu_busy_cycles = dma_metrics.cpu_busy_cycles;
    result_.io_comparison.dma.completion_interrupt_overhead = dma_metrics.completion_interrupt_overhead;
    result_.io_comparison.dma.total_elapsed_cycles = dma_metrics.total_elapsed_cycles;
    result_.io_comparison.dma.data_transferred = dma_metrics.data_transferred;
    result_.io_comparison.dma.cpu_utilization = dma_metrics.cpu_utilization;
    result_.io_comparison.dma.throughput = dma_metrics.throughput;
    result_.io_comparison.dma.overhead_cycles = dma_metrics.overhead_cycles;
    result_.io_comparison.dma.device_waiting_cycles = dma_metrics.device_waiting_cycles;
    result_.io_comparison.dma.transfer_cycles = dma_metrics.transfer_cycles;

    // Calculate speedups
    if (int_metrics.total_elapsed_cycles > 0) {
        result_.io_comparison.pio_vs_interrupt_speedup =
            static_cast<double>(pio_metrics.total_elapsed_cycles) / int_metrics.total_elapsed_cycles;
    }

    if (dma_metrics.total_elapsed_cycles > 0) {
        result_.io_comparison.pio_vs_dma_speedup =
            static_cast<double>(pio_metrics.total_elapsed_cycles) / dma_metrics.total_elapsed_cycles;
        result_.io_comparison.interrupt_vs_dma_speedup =
            static_cast<double>(int_metrics.total_elapsed_cycles) / dma_metrics.total_elapsed_cycles;
    }

    // Determine best method (lowest elapsed cycles)
    uint64_t min_cycles = pio_metrics.total_elapsed_cycles;
    result_.io_comparison.best_method = "Programmed I/O";

    if (int_metrics.total_elapsed_cycles < min_cycles) {
        min_cycles = int_metrics.total_elapsed_cycles;
        result_.io_comparison.best_method = "Interrupt-Driven I/O";
    }

    if (dma_metrics.total_elapsed_cycles < min_cycles) {
        min_cycles = dma_metrics.total_elapsed_cycles;
        result_.io_comparison.best_method = "DMA";
    }
}

void SimulationEngine::perform_ticket_booking_workload() {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 1000;
    cfg.num_trains = 100;
    cfg.num_reservations = 10000;
    cfg.request_count = 1000;
    cfg.workload_type = WorkloadType::TICKET_BOOKING;
    cfg.access_pattern = AccessPattern::SEQUENTIAL;
    cfg.seed = 42;
    cfg.traffic_profile = TrafficProfile::NORMAL;
    cfg.io_method = IOType::INTERRUPT_DRIVEN;
    cfg.arrival_interval_ms = 10;
    cfg.fare_base = config_manager_.getFareBase();
    cfg.tax_rate = config_manager_.getTaxRate();
    cfg.reservation_charge = config_manager_.getReservationCharge();

    workload_engine_ = TicketingWorkloadEngine(cfg);
    workload_engine_.set_cache_hierarchy(cache_hierarchy_.get());
    workload_engine_.set_virtual_memory(virtual_memory_.get());

    workload_engine_.run_all_workloads();

    auto metrics = workload_engine_.get_metrics();
    result_.workload_comparisons.clear();

    SimulationResult::WorkloadComparison comparison;
    comparison.experiment_name = "Ticket Booking";
    comparison.config = config_manager_.getWorkloadConfig();

    comparison.metrics.total_requests = metrics.total_requests;
    comparison.metrics.completed_requests = metrics.completed_requests;
    comparison.metrics.failed_requests = metrics.failed_requests;
    comparison.metrics.avg_response_time = metrics.avg_response_time;
    comparison.metrics.memory_accesses = metrics.memory_accesses;
    comparison.metrics.read_accesses = metrics.read_accesses;
    comparison.metrics.write_accesses = metrics.write_accesses;
    comparison.metrics.cache_hits = metrics.cache_hits;
    comparison.metrics.cache_misses = metrics.cache_misses;
    comparison.metrics.l1_hit_ratio = metrics.l1_hit_ratio;
    comparison.metrics.l2_hit_ratio = metrics.l2_hit_ratio;
    comparison.metrics.l3_hit_ratio = metrics.l3_hit_ratio;
    comparison.metrics.tlb_hits = metrics.tlb_hits;
    comparison.metrics.tlb_misses = metrics.tlb_misses;
    comparison.metrics.tlb_hit_ratio = metrics.tlb_hit_ratio;
    comparison.metrics.page_faults = metrics.page_faults;
    comparison.metrics.page_replacements = metrics.page_replacements;
    comparison.metrics.pio_operations = metrics.pio_operations;
    comparison.metrics.interrupt_operations = metrics.interrupt_operations;
    comparison.metrics.dma_operations = metrics.dma_operations;
    comparison.metrics.cpu_busy_cycles = metrics.cpu_busy_cycles;
    comparison.metrics.io_elapsed_cycles = metrics.io_elapsed_cycles;
    comparison.metrics.total_simulated_cycles = metrics.total_simulated_cycles;
    comparison.metrics.cpu_utilization = metrics.cpu_utilization;
    comparison.metrics.amat = metrics.amat;
    comparison.metrics.total_fare = metrics.total_fare;

    result_.workload_comparisons.push_back(comparison);

    result_.workload.request_count = metrics.total_requests;
    result_.workload.sequential_accesses = metrics.completed_requests;
}

void SimulationEngine::perform_passenger_retrieval_workload() {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 10000;
    cfg.num_trains = 50;
    cfg.num_reservations = 50000;
    cfg.request_count = 5000;
    cfg.workload_type = WorkloadType::PASSENGER_RETRIEVAL;
    cfg.access_pattern = AccessPattern::HOTSPOT;
    cfg.read_write_ratio = 0.95;
    cfg.seed = 123;
    cfg.traffic_profile = TrafficProfile::NORMAL;

    TicketingWorkloadEngine engine(cfg);
    engine.set_cache_hierarchy(cache_hierarchy_.get());
    engine.set_virtual_memory(virtual_memory_.get());

    engine.run_all_workloads();

    auto metrics = engine.get_metrics();

    SimulationResult::WorkloadComparison comparison;
    comparison.experiment_name = "Passenger Retrieval";
    comparison.config = config_manager_.getWorkloadConfig();
    comparison.metrics = metrics;

    result_.workload_comparisons.push_back(comparison);
}

void SimulationEngine::perform_payment_processing_workload() {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 5000;
    cfg.num_trains = 200;
    cfg.num_reservations = 5000;
    cfg.request_count = 2000;
    cfg.workload_type = WorkloadType::PAYMENT_PROCESSING;
    cfg.access_pattern = AccessPattern::RANDOM;
    cfg.seed = 456;
    cfg.traffic_profile = TrafficProfile::MODERATE;

    TicketingWorkloadEngine engine(cfg);
    engine.set_cache_hierarchy(cache_hierarchy_.get());
    engine.set_virtual_memory(virtual_memory_.get());

    engine.run_all_workloads();

    auto metrics = engine.get_metrics();

    SimulationResult::WorkloadComparison comparison;
    comparison.experiment_name = "Payment Processing";
    comparison.config = config_manager_.getWorkloadConfig();
    comparison.metrics = metrics;

    result_.workload_comparisons.push_back(comparison);
}

void SimulationEngine::perform_reservation_database_workload() {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 1000;
    cfg.num_trains = 50;
    cfg.num_reservations = 50000;
    cfg.request_count = 5000;
    cfg.workload_type = WorkloadType::RESERVATION_DATABASE;
    cfg.access_pattern = AccessPattern::SEQUENTIAL;
    cfg.read_write_ratio = 0.3;
    cfg.seed = 789;
    cfg.traffic_profile = TrafficProfile::MODERATE;

    TicketingWorkloadEngine engine(cfg);
    engine.set_cache_hierarchy(cache_hierarchy_.get());
    engine.set_virtual_memory(virtual_memory_.get());

    engine.run_all_workloads();

    auto metrics = engine.get_metrics();

    SimulationResult::WorkloadComparison comparison;
    comparison.experiment_name = "Reservation Database";
    comparison.config = config_manager_.getWorkloadConfig();
    comparison.metrics = metrics;

    result_.workload_comparisons.push_back(comparison);
}

void SimulationEngine::perform_bulk_transfer_workload() {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 100;
    cfg.num_trains = 10;
    cfg.num_reservations = 1000;
    cfg.request_count = 10;
    cfg.workload_type = WorkloadType::BULK_TRANSFER;
    cfg.access_pattern = AccessPattern::SEQUENTIAL;
    cfg.seed = 321;
    cfg.traffic_profile = TrafficProfile::NORMAL;
    cfg.io_method = IOType::DMA;

    TicketingWorkloadEngine engine(cfg);
    engine.set_cache_hierarchy(cache_hierarchy_.get());
    engine.set_virtual_memory(virtual_memory_.get());

    engine.run_all_workloads();

    auto metrics = engine.get_metrics();

    SimulationResult::WorkloadComparison comparison;
    comparison.experiment_name = "Bulk Transfer";
    comparison.config = config_manager_.getWorkloadConfig();
    comparison.metrics = metrics;

    result_.workload_comparisons.push_back(comparison);
}

void SimulationEngine::perform_traffic_simulation() {
    TicketingWorkloadEngine::Config cfg;
    cfg.num_passengers = 5000;
    cfg.num_trains = 100;
    cfg.num_reservations = 20000;
    cfg.request_count = 10000;
    cfg.workload_type = WorkloadType::TICKET_BOOKING;
    cfg.access_pattern = AccessPattern::HOTSPOT;
    cfg.seed = 999;
    cfg.traffic_profile = TrafficProfile::PEAK_HOUR;
    cfg.concurrent_requests = 50;

    TicketingWorkloadEngine engine(cfg);
    engine.set_cache_hierarchy(cache_hierarchy_.get());
    engine.set_virtual_memory(virtual_memory_.get());

    engine.run_all_workloads();

    auto metrics = engine.get_metrics();

    SimulationResult::WorkloadComparison comparison;
    comparison.experiment_name = "Peak-Hour Traffic";
    comparison.config = config_manager_.getWorkloadConfig();
    comparison.metrics = metrics;

    result_.workload_comparisons.push_back(comparison);
}

std::vector<SimulationResult::WorkloadComparison> SimulationEngine::perform_workload_comparison() {
    std::vector<SimulationResult::WorkloadComparison> results;

    std::vector<WorkloadType> workload_types = {
        WorkloadType::TICKET_BOOKING,
        WorkloadType::PASSENGER_RETRIEVAL,
        WorkloadType::PAYMENT_PROCESSING,
        WorkloadType::RESERVATION_DATABASE,
        WorkloadType::BULK_TRANSFER
    };

    std::vector<TrafficProfile> profiles = {
        TrafficProfile::NORMAL,
        TrafficProfile::MODERATE,
        TrafficProfile::PEAK_HOUR,
        TrafficProfile::EXTREME_SURGE
    };

    for (const auto& profile : profiles) {
        TicketingWorkloadEngine::Config cfg;
        cfg.num_passengers = 5000;
        cfg.num_trains = 100;
        cfg.num_reservations = 10000;
        cfg.request_count = 5000;
        cfg.workload_type = WorkloadType::TICKET_BOOKING;
        cfg.access_pattern = AccessPattern::HOTSPOT;
        cfg.seed = 42;
        cfg.traffic_profile = profile;

        TicketingWorkloadEngine engine(cfg);
        engine.set_cache_hierarchy(cache_hierarchy_.get());
        engine.set_virtual_memory(virtual_memory_.get());
        engine.reset_metrics();
        engine.run_all_workloads();

        auto metrics = engine.get_metrics();

        SimulationResult::WorkloadComparison comparison;
        comparison.experiment_name = std::string("Traffic Profile: ") +
            (profile == TrafficProfile::NORMAL ? "Normal" :
             profile == TrafficProfile::MODERATE ? "Moderate" :
             profile == TrafficProfile::PEAK_HOUR ? "Peak-Hour" : "Extreme Surge");
        comparison.config = config_manager_.getWorkloadConfig();
        comparison.metrics = metrics;

        results.push_back(comparison);
    }

    return results;
}

} // namespace railcore