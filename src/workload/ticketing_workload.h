#pragma once

#include <cstdint>
#include <string>
#include <vector>
#include <map>
#include <random>
#include <memory>
#include <queue>
#include <functional>
#include <chrono>
#include "../common/types.h"
#include "../common/simulation_result.h"
#include "workload_config.h"
#include "../cache/cache_hierarchy.h"
#include "../memory/virtual_memory.h"
#include "../io_interface/io_module.h"
#include "../core/config_manager.h"

namespace railcore {

enum class WorkloadType {
    TICKET_BOOKING,
    PASSENGER_RETRIEVAL,
    PAYMENT_PROCESSING,
    RESERVATION_DATABASE,
    BULK_TRANSFER
};

enum class TrafficProfile {
    NORMAL,
    MODERATE,
    PEAK_HOUR,
    EXTREME_SURGE
};

struct TicketBookingRecord {
    uint64_t passenger_id;
    uint64_t train_id;
    uint64_t seat_number;
    double base_fare;
    double tax_amount;
    double total_amount;
    uint64_t timestamp;
    bool confirmed;
};

struct PassengerRecord {
    uint64_t passenger_id;
    char name[64];
    char phone[20];
    char email[64];
    uint64_t age;
    char gender;
    uint64_t last_booking_timestamp;
};

struct TrainSchedule {
    uint64_t train_id;
    uint64_t departure_time;
    uint64_t arrival_time;
    uint16_t from_station;
    uint16_t to_station;
    uint32_t available_seats;
    uint32_t total_seats;
    uint64_t next_seat_number;
};

struct ReservationRecord {
    uint64_t reservation_id;
    uint64_t passenger_id;
    uint64_t train_id;
    uint64_t seat_number;
    uint64_t timestamp;
    bool is_active;
    bool is_refunded;
};

struct PaymentRecord {
    double base_fare;
    double tax_amount;
    double discount;
    double reservation_charge;
    double cancellation_charge;
    double payable_amount;
    int64_t base_fare_minor;
    int64_t tax_minor;
    int64_t discount_minor;
    int64_t total_minor;
};

struct WorkloadRequest {
    uint64_t request_id;
    WorkloadType type;
    uint64_t arrival_time;
    uint64_t start_time;
    uint64_t completion_time;
    uint64_t queue_wait_time;
    uint64_t processing_time;
    uint64_t data_size;
    bool completed;
    bool failed;
    uint64_t virtual_address;
    uint64_t physical_address;
    uint64_t assigned_train_id;
    uint64_t assigned_seat_number;
};

struct TrafficProfileConfig {
    double arrival_rate_per_second;
    double burst_factor;
    uint64_t max_concurrent_requests;
    uint64_t request_timeout_cycles;
};

class TicketingWorkloadEngine {
public:
    struct Config {
        uint64_t num_passengers = 1000;
        uint64_t num_trains = 100;
        uint64_t num_reservations = 10000;
        uint64_t avg_record_size = 256;
        AccessPattern access_pattern = AccessPattern::HOTSPOT;
        double read_write_ratio = 0.8;
        WorkloadType workload_type = WorkloadType::TICKET_BOOKING;
        TrafficProfile traffic_profile = TrafficProfile::NORMAL;
        uint64_t request_count = 10000;
        uint32_t seed = 42;
        uint64_t arrival_interval_ms = 10;
        uint64_t concurrent_requests = 1;
        IOType io_method = IOType::PROGRAMMED;
        double fare_base = 150.0;
        double tax_rate = 0.18;
        double reservation_charge = 25.0;

        bool validate() const {
            return fare_base >= 0.0 && fare_base <= 10000.0 &&
                   tax_rate >= 0.0 && tax_rate <= 1.0 &&
                   reservation_charge >= 0.0 && reservation_charge <= 1000.0 &&
                   num_passengers > 0 && num_trains > 0 &&
                   request_count > 0;
        }
    };

    TicketingWorkloadEngine(const Config& cfg);

    void set_cache_hierarchy(CacheHierarchy* cache) { cache_hierarchy_ = cache; }
    void set_virtual_memory(VirtualMemory* vm) { virtual_memory_ = vm; }

    std::vector<WorkloadRequest> generate_workload();

    bool process_request(const WorkloadRequest& request, SimulationResult& result);
    bool process_ticket_booking(WorkloadRequest& request, Config& cfg);
    bool process_passenger_retrieval(WorkloadRequest& request, Config& cfg);
    bool process_payment_processing(WorkloadRequest& request, Config& cfg);
    bool process_reservation_database(WorkloadRequest& request, Config& cfg);
    bool process_bulk_transfer(WorkloadRequest& request, Config& cfg);

    void run_all_workloads();
    std::vector<SimulationResult::WorkloadComparison> compare_workloads(const std::vector<std::string>& experiment_names);

    SimulationResult::WorkloadMetrics get_metrics() const { return metrics_; }
    const std::vector<WorkloadRequest>& get_requests() const { return requests_; }

    uint64_t translate_to_virtual_address(uint64_t logical_id, uint64_t page_offset);
    bool exercise_cache_hierarchy(uint64_t physical_address, bool is_write, uint64_t& cache_latency);
    bool exercise_virtual_memory(uint64_t virtual_address, uint64_t& physical_address);

    FareBreakdown calculate_booking_fare(double base_fare, double tax_rate, double reservation_charge, double discount = 0.0);

    TrafficProfileConfig get_traffic_profile(TrafficProfile profile) const;

    void reset_metrics();

    uint64_t get_next_passenger_id();
    uint64_t get_next_train_id();
    uint64_t get_next_reservation_id();
    uint64_t get_next_seat_number();

    // Public for testing
    uint64_t get_sequential_address(uint64_t index);
    uint64_t get_random_address();

private:
    Config config_;
    CacheHierarchy* cache_hierarchy_ = nullptr;
    VirtualMemory* virtual_memory_ = nullptr;

    std::mt19937 rng_;
    uint64_t current_passenger_id_ = 1;
    uint64_t current_train_id_ = 1;
    uint64_t current_reservation_id_ = 1;
    uint64_t next_seat_number_ = 1;

    std::vector<PassengerRecord> passengers_;
    std::vector<TrainSchedule> trains_;
    std::vector<ReservationRecord> reservations_;

    std::queue<WorkloadRequest> request_queue_;
    std::vector<WorkloadRequest> completed_requests_;

    SimulationResult::WorkloadMetrics metrics_;
    std::vector<WorkloadRequest> requests_;

    std::vector<uint64_t> page_access_history_;

    void generate_passenger_data();
    void generate_train_data();
    void generate_reservation_data();

    uint64_t calculate_cache_latency();
    uint64_t calculate_io_cycles();
    uint64_t calculate_flight_simulation_cycles();
};

} // namespace railcore