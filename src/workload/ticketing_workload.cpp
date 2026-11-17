#include "ticketing_workload.h"
#include "core/simulation_engine.h"
#include "../ieee754/ieee754.h"
#include <iostream>
#include <sstream>
#include <algorithm>
#include <cmath>

namespace railcore {

TicketingWorkloadEngine::TicketingWorkloadEngine(const Config& cfg) : config_(cfg) {
    rng_.seed(cfg.seed);
    generate_passenger_data();
    generate_train_data();
    generate_reservation_data();
}

void TicketingWorkloadEngine::generate_passenger_data() {
    passengers_.clear();
    passengers_.reserve(config_.num_passengers);

    for (uint64_t i = 0; i < config_.num_passengers; ++i) {
        PassengerRecord record;
        record.passenger_id = i + 1;
        record.age = 18 + (rng_() % 60);
        record.gender = "MF"[rng_() % 2];
        record.last_booking_timestamp = 0;
        passengers_.push_back(record);
    }
}

void TicketingWorkloadEngine::generate_train_data() {
    trains_.clear();
    trains_.reserve(config_.num_trains);

    for (uint64_t i = 0; i < config_.num_trains; ++i) {
        TrainSchedule schedule;
        schedule.train_id = i + 1;
        schedule.from_station = (i * 7) % 200;
        schedule.to_station = ((i + 50) * 7) % 200;
        schedule.total_seats = 100 + (rng_() % 500);
        schedule.available_seats = schedule.total_seats;
        schedule.next_seat_number = 1;
        schedule.departure_time = 1000000 + (i * 1000);
        schedule.arrival_time = schedule.departure_time + (i * 10 + rng_() % 300);
        trains_.push_back(schedule);
    }
}

void TicketingWorkloadEngine::generate_reservation_data() {
    reservations_.clear();
    reservations_.reserve(config_.num_reservations);

    for (uint64_t i = 0; i < config_.num_reservations; ++i) {
        ReservationRecord record;
        record.reservation_id = i + 1;
        record.passenger_id = 1 + (rng_() % config_.num_passengers);
        record.train_id = 1 + (rng_() % config_.num_trains);
        record.seat_number = rng_() % 1000 + 1;
        record.timestamp = 1000000 + (i * 50);
        record.is_active = true;
        record.is_refunded = false;
        reservations_.push_back(record);
    }
}

uint64_t TicketingWorkloadEngine::get_next_passenger_id() {
    return current_passenger_id_++;
}

uint64_t TicketingWorkloadEngine::get_next_train_id() {
    return current_train_id_++;
}

uint64_t TicketingWorkloadEngine::get_next_reservation_id() {
    return current_reservation_id_++;
}

uint64_t TicketingWorkloadEngine::get_next_seat_number() {
    return next_seat_number_++;
}

void TicketingWorkloadEngine::reset_metrics() {
    metrics_ = SimulationResult::WorkloadMetrics{};
    page_access_history_.clear();
    completed_requests_.clear();
    while (!request_queue_.empty()) request_queue_.pop();

    current_passenger_id_ = 1;
    current_train_id_ = 1;
    current_reservation_id_ = 1;
    next_seat_number_ = 1;

    for (auto& train : trains_) {
        train.available_seats = train.total_seats;
        train.next_seat_number = 1;
    }
}

uint64_t TicketingWorkloadEngine::translate_to_virtual_address(uint64_t logical_id, uint64_t page_offset) {
    uint64_t base_addr = (0x10000000ULL + (logical_id * 4096));
    return base_addr | (page_offset % 4096);
}

bool TicketingWorkloadEngine::exercise_virtual_memory(uint64_t virtual_address, uint64_t& physical_address) {
    if (!virtual_memory_) return false;
    return virtual_memory_->translate(virtual_address, physical_address);
}

bool TicketingWorkloadEngine::exercise_cache_hierarchy(uint64_t physical_address, bool is_write, uint64_t& cache_latency) {
    if (!cache_hierarchy_) {
        cache_latency = 0;
        return true;
    }

    bool hit = cache_hierarchy_->access(physical_address, cache_latency);
    metrics_.memory_accesses++;

    if (is_write) {
        metrics_.write_accesses++;
    } else {
        metrics_.read_accesses++;
    }

    return hit;
}

uint64_t TicketingWorkloadEngine::calculate_cache_latency() {
    return 1;
}

uint64_t TicketingWorkloadEngine::calculate_io_cycles() {
    return 10;
}

uint64_t TicketingWorkloadEngine::calculate_flight_simulation_cycles() {
    return 20;
}

uint64_t TicketingWorkloadEngine::get_sequential_address(uint64_t index) {
    return 0x10000000ULL + (index * 64);
}

uint64_t TicketingWorkloadEngine::get_random_address() {
    uint64_t page = rng_() % config_.num_passengers;
    return (0x10000000ULL + page * 4096) + (rng_() % 4096);
}

FareBreakdown TicketingWorkloadEngine::calculate_booking_fare(double base_fare, double tax_rate, double reservation_charge, double discount) {
    return FareCalculator::calculate_fare(base_fare, tax_rate, reservation_charge, discount);
}

TrafficProfileConfig TicketingWorkloadEngine::get_traffic_profile(TrafficProfile profile) const {
    TrafficProfileConfig config;
    switch (profile) {
        case TrafficProfile::NORMAL:
            config.arrival_rate_per_second = 10.0;
            config.burst_factor = 1.0;
            config.max_concurrent_requests = 5;
            config.request_timeout_cycles = 100000;
            break;
        case TrafficProfile::MODERATE:
            config.arrival_rate_per_second = 25.0;
            config.burst_factor = 1.5;
            config.max_concurrent_requests = 10;
            config.request_timeout_cycles = 50000;
            break;
        case TrafficProfile::PEAK_HOUR:
            config.arrival_rate_per_second = 50.0;
            config.burst_factor = 2.5;
            config.max_concurrent_requests = 20;
            config.request_timeout_cycles = 25000;
            break;
        case TrafficProfile::EXTREME_SURGE:
            config.arrival_rate_per_second = 100.0;
            config.burst_factor = 5.0;
            config.max_concurrent_requests = 50;
            config.request_timeout_cycles = 10000;
            break;
        default:
            config.arrival_rate_per_second = 10.0;
            config.burst_factor = 1.0;
            config.max_concurrent_requests = 5;
            config.request_timeout_cycles = 100000;
            break;
    }
    return config;
}

bool TicketingWorkloadEngine::process_ticket_booking(WorkloadRequest& request, Config& cfg) {
    uint64_t logical_id = current_passenger_id_ % cfg.num_passengers;
    uint64_t page_offset = current_passenger_id_ * sizeof(PassengerRecord);

    request.virtual_address = translate_to_virtual_address(logical_id, page_offset);
    if (!exercise_virtual_memory(request.virtual_address, request.physical_address)) {
        request.failed = true;
        return false;
    }

    uint64_t cache_latency = 0;
    bool cache_hit = exercise_cache_hierarchy(request.physical_address, false, cache_latency);
    (void)cache_hit;
    metrics_.total_simulated_cycles += cache_latency;

    double base_fare = cfg.fare_base;
    double tax_rate = cfg.tax_rate;
    double reservation_charge = cfg.reservation_charge;

    FareBreakdown fare = calculate_booking_fare(base_fare, tax_rate, reservation_charge);
    metrics_.total_fare += fare.payable_amount;
    (void)fare;

    TrainSchedule* train = nullptr;
    uint64_t train_idx = current_train_id_ % cfg.num_trains;
    if (train_idx == 0) train_idx = cfg.num_trains;
    for (auto& t : trains_) {
        if (t.train_id == train_idx) {
            train = &t;
            break;
        }
    }

    if (train && train->available_seats > 0) {
        uint64_t seat_num = train->next_seat_number++;
        train->available_seats--;
        request.completed = true;
        request.assigned_train_id = train->train_id;
        request.assigned_seat_number = seat_num;
        current_passenger_id_++;
        return true;
    }

    return false;
}

bool TicketingWorkloadEngine::process_passenger_retrieval(WorkloadRequest& request, Config& /*cfg*/) {
    uint64_t logical_id = rng_() % config_.num_passengers;
    uint64_t page_offset = logical_id * sizeof(PassengerRecord);

    request.virtual_address = translate_to_virtual_address(logical_id, page_offset);
    if (!exercise_virtual_memory(request.virtual_address, request.physical_address)) {
        request.failed = true;
        return false;
    }

    uint64_t cache_latency = 0;
    exercise_cache_hierarchy(request.physical_address, false, cache_latency);
    metrics_.total_simulated_cycles += cache_latency;

    request.completed = true;
    return true;
}

bool TicketingWorkloadEngine::process_payment_processing(WorkloadRequest& request, Config& cfg) {
    double base_fare = 150.0 + rng_() % 1000;
    double tax_rate = 0.18;
    double discount = rng_() % 10 / 100.0;
    double reservation_charge = 25.0;

    FareBreakdown fare = calculate_booking_fare(base_fare, tax_rate, reservation_charge, discount);
    metrics_.total_fare += fare.payable_amount;

    uint64_t logical_id = request.request_id % (cfg.num_passengers + cfg.num_reservations);
    uint64_t page_offset = logical_id * sizeof(PaymentRecord);
    request.virtual_address = translate_to_virtual_address(logical_id + 10000, page_offset);

    if (!exercise_virtual_memory(request.virtual_address, request.physical_address)) {
        request.failed = true;
        return false;
    }

    uint64_t cache_latency = 0;
    exercise_cache_hierarchy(request.physical_address, false, cache_latency);
    metrics_.total_simulated_cycles += cache_latency + 50;

    request.completed = true;
    return true;
}

bool TicketingWorkloadEngine::process_reservation_database(WorkloadRequest& request, Config& cfg) {
    uint64_t logical_id = rng_() % config_.num_reservations;
    uint64_t page_offset = logical_id * sizeof(ReservationRecord);

    request.virtual_address = translate_to_virtual_address(logical_id + 20000, page_offset);
    if (!exercise_virtual_memory(request.virtual_address, request.physical_address)) {
        request.failed = true;
        return false;
    }

    bool is_write = (rng_() % 100) < (100 - (cfg.read_write_ratio * 100));
    uint64_t cache_latency = 0;
    exercise_cache_hierarchy(request.physical_address, is_write, cache_latency);
    metrics_.total_simulated_cycles += cache_latency;

    request.completed = true;
    return true;
}

bool TicketingWorkloadEngine::process_bulk_transfer(WorkloadRequest& request, Config& cfg) {
    if (!cache_hierarchy_ || !virtual_memory_) {
        request.completed = true;
        return true;
    }

    uint64_t data_size = 65536;
    uint64_t device_latency = 100;

    if (cfg.io_method == IOType::DMA) {
        DMAController::Config dma_cfg;
        dma_cfg.dma_setup_cycles = 10;
        dma_cfg.bandwidth_bytes_per_cycle = 8;
        dma_cfg.completion_interrupt_cycles = 15;

        DMAController dma(dma_cfg);
        auto metrics = dma.simulate_bulk_transfer(data_size, device_latency, data_size / 1024);

        metrics_.dma_operations += 1;
        metrics_.cpu_busy_cycles += metrics.cpu_busy_cycles;
        metrics_.io_elapsed_cycles += metrics.total_elapsed_cycles;
        metrics_.data_transferred += metrics.data_transferred;
    } else if (cfg.io_method == IOType::INTERRUPT_DRIVEN) {
        InterruptDrivenIO::Config int_cfg;
        int_cfg.interrupt_latency_cycles = 4;
        int_cfg.interrupt_handling_cycles = 10;
        int_cfg.context_switch_cycles = 20;
        int_cfg.transfer_cost_per_byte = 1;

        InterruptDrivenIO int_io(int_cfg);
        auto metrics = int_io.simulate_transfer(data_size, device_latency);

        metrics_.interrupt_operations += 1;
        metrics_.cpu_busy_cycles += metrics.cpu_busy_cycles;
        metrics_.io_elapsed_cycles += metrics.total_elapsed_cycles;
        metrics_.data_transferred += metrics.data_transferred;
    } else {
        ProgrammedIO::Config pio_cfg;
        pio_cfg.polling_interval_cycles = 1;
        pio_cfg.polling_cost_cycles = 1;
        pio_cfg.transfer_cost_per_byte = 1;
        pio_cfg.device_ready_latency = device_latency;

        ProgrammedIO pio(pio_cfg);
        auto metrics = pio.simulate_sequential_transfer(data_size, device_latency);

        metrics_.pio_operations += metrics.total_polling_ops;
        metrics_.cpu_busy_cycles += metrics.cpu_busy_cycles;
        metrics_.io_elapsed_cycles += metrics.total_elapsed_cycles;
        metrics_.data_transferred += metrics.data_transferred;
    }

    request.completed = true;
    return true;
}

std::vector<WorkloadRequest> TicketingWorkloadEngine::generate_workload() {
    std::vector<WorkloadRequest> result;
    result.reserve(config_.request_count);

    TrafficProfileConfig traffic = get_traffic_profile(config_.traffic_profile);

    for (uint64_t i = 0; i < config_.request_count; ++i) {
        WorkloadRequest req;
        req.request_id = i + 1;
        req.type = config_.workload_type;
        req.arrival_time = static_cast<uint64_t>(i * config_.arrival_interval_ms * traffic.arrival_rate_per_second);
        req.virtual_address = 0;

        switch (config_.access_pattern) {
            case AccessPattern::SEQUENTIAL:
                req.virtual_address = get_sequential_address(i);
                break;
            case AccessPattern::RANDOM:
                req.virtual_address = get_random_address();
                break;
            case AccessPattern::REPETITIVE:
                req.virtual_address = get_sequential_address(i % 100);
                break;
            case AccessPattern::HOTSPOT:
            default:
                req.virtual_address = get_sequential_address((i * 3) % 1000);
                break;
        }

        result.push_back(req);
    }

    return result;
}

void TicketingWorkloadEngine::run_all_workloads() {
    auto requests = generate_workload();
    requests_ = requests;

    uint64_t completed_response_time_sum = 0;
    uint64_t completed_queue_wait_sum = 0;
    double min_rt = 0;
    double max_rt = 0;
    double min_qwt = 0;
    double max_qwt = 0;
    bool first_completed = true;

    for (auto& req : requests) {
        req.start_time = req.arrival_time;
        uint64_t start_cycles = metrics_.total_simulated_cycles;

        bool success = false;
        switch (req.type) {
            case WorkloadType::TICKET_BOOKING:
                success = process_ticket_booking(req, config_);
                break;
            case WorkloadType::PASSENGER_RETRIEVAL:
                success = process_passenger_retrieval(req, config_);
                break;
            case WorkloadType::PAYMENT_PROCESSING:
                success = process_payment_processing(req, config_);
                break;
            case WorkloadType::RESERVATION_DATABASE:
                success = process_reservation_database(req, config_);
                break;
            case WorkloadType::BULK_TRANSFER:
                success = process_bulk_transfer(req, config_);
                break;
        }

        req.completion_time = metrics_.total_simulated_cycles;
        req.processing_time = metrics_.total_simulated_cycles - start_cycles;
        req.queue_wait_time = config_.arrival_interval_ms;

        if (success) {
            req.completed = true;
            metrics_.completed_requests++;

            uint64_t response_time = req.completion_time - req.arrival_time;
            uint64_t queue_wait_time = req.start_time - req.arrival_time;

            if (response_time > 0 || first_completed) {
                if (first_completed) {
                    min_rt = static_cast<double>(response_time);
                    max_rt = static_cast<double>(response_time);
                    min_qwt = static_cast<double>(queue_wait_time);
                    max_qwt = static_cast<double>(queue_wait_time);
                    first_completed = false;
                } else {
                    if (static_cast<double>(response_time) < min_rt) min_rt = static_cast<double>(response_time);
                    if (static_cast<double>(response_time) > max_rt) max_rt = static_cast<double>(response_time);
                    if (static_cast<double>(queue_wait_time) < min_qwt) min_qwt = static_cast<double>(queue_wait_time);
                    if (static_cast<double>(queue_wait_time) > max_qwt) max_qwt = static_cast<double>(queue_wait_time);
                }
            }

            completed_response_time_sum += response_time;
            completed_queue_wait_sum += queue_wait_time;
        } else {
            req.failed = true;
            metrics_.failed_requests++;
        }

        metrics_.total_requests++;
    }

    if (metrics_.completed_requests > 0) {
        metrics_.total_response_time = static_cast<double>(completed_response_time_sum);
        metrics_.total_queue_wait_time = static_cast<double>(completed_queue_wait_sum);
        metrics_.avg_response_time = static_cast<double>(completed_response_time_sum) / metrics_.completed_requests;
        metrics_.avg_queue_wait_time = static_cast<double>(completed_queue_wait_sum) / metrics_.completed_requests;
        metrics_.min_response_time = min_rt;
        metrics_.max_response_time = max_rt;
    } else {
        metrics_.avg_response_time = 0.0;
        metrics_.min_response_time = 0.0;
        metrics_.max_response_time = 0.0;
        metrics_.avg_queue_wait_time = 0.0;
        metrics_.total_response_time = 0.0;
        metrics_.total_queue_wait_time = 0.0;
    }

    if (cache_hierarchy_) {
        auto stats = cache_hierarchy_->get_stats();
        metrics_.cache_hits = stats.l1_hits;
        metrics_.cache_misses = stats.l1_misses;
        metrics_.l1_hit_ratio = stats.l1_hit_ratio;
        metrics_.l2_hit_ratio = stats.l2_hit_ratio;
        metrics_.l3_hit_ratio = stats.l3_hit_ratio;
        metrics_.amat = cache_hierarchy_->get_amat();
    }

    if (virtual_memory_) {
        auto vm_stats = virtual_memory_->get_statistics();
        metrics_.tlb_hits = vm_stats.tlb_hits;
        metrics_.tlb_misses = vm_stats.tlb_misses;
        metrics_.tlb_hit_ratio = vm_stats.tlb_hit_ratio;
        metrics_.page_faults = vm_stats.page_faults;
        metrics_.page_replacements = vm_stats.page_replacements;
    }
}

bool TicketingWorkloadEngine::process_request(const WorkloadRequest& request, SimulationResult& result) {
    WorkloadRequest req = request;
    bool success = false;

    switch (request.type) {
        case WorkloadType::TICKET_BOOKING:
            success = process_ticket_booking(req, config_);
            break;
        case WorkloadType::PASSENGER_RETRIEVAL:
            success = process_passenger_retrieval(req, config_);
            break;
        case WorkloadType::PAYMENT_PROCESSING:
            success = process_payment_processing(req, config_);
            break;
        case WorkloadType::RESERVATION_DATABASE:
            success = process_reservation_database(req, config_);
            break;
        case WorkloadType::BULK_TRANSFER:
            success = process_bulk_transfer(req, config_);
            break;
    }

    result.workload_comparisons.clear();
    SimulationResult::WorkloadComparison comp;
    comp.experiment_name = "Processed Request";
    comp.metrics = metrics_;

    if (success) {
        comp.metrics.completed_requests++;
        result.workload_comparisons.push_back(comp);
        return true;
    }

    comp.metrics.failed_requests++;
    result.workload_comparisons.push_back(comp);
    return false;
}

std::vector<SimulationResult::WorkloadComparison> TicketingWorkloadEngine::compare_workloads(const std::vector<std::string>& experiment_names) {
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

    for (size_t i = 0; i < experiment_names.size(); ++i) {
        SimulationResult::WorkloadComparison comp;
        comp.experiment_name = experiment_names[i];

        TicketingWorkloadEngine::Config exp_cfg = config_;
        if (i < workload_types.size()) {
            exp_cfg.workload_type = workload_types[i];
        }
        if (i < profiles.size()) {
            exp_cfg.traffic_profile = profiles[i];
        }

        TicketingWorkloadEngine engine(exp_cfg);
        engine.set_cache_hierarchy(cache_hierarchy_);
        engine.set_virtual_memory(virtual_memory_);
        engine.reset_metrics();
        engine.run_all_workloads();

        comp.metrics = engine.get_metrics();
        results.push_back(comp);
    }

    return results;
}

} // namespace railcore