#pragma once

#include <cstdint>
#include <string>
#include <vector>
#include <array>
#include <unordered_map>

namespace railcore {

using byte = uint8_t;
using word = uint16_t;
using dword = uint32_t;
using qword = uint64_t;

enum class EventType {
    TLB_HIT, TLB_MISS, PAGE_WALK, PAGE_FAULT,
    CACHE_L1_HIT, CACHE_L1_MISS, CACHE_L2_HIT, CACHE_L2_MISS,
    CACHE_L3_HIT, CACHE_L3_MISS, RAM_ACCESS,
    FARE_CALCULATED, REQUEST_COMPLETED
};

struct SimulationEvent {
    EventType type;
    uint64_t cycle;
    uint64_t request_id;
    uint64_t address;
    std::string metadata;
};

enum class AccessPattern {
    SEQUENTIAL,
    RANDOM,
    REPETITIVE,
    HOTSPOT
};

enum class ReplacementPolicy {
    LRU,
    FIFO
};

enum class IOType {
    PROGRAMMED,
    INTERRUPT_DRIVEN,
    DMA
};

struct FareBreakdown {
    double base_fare = 0.0;
    double reservation_charge = 0.0;
    double tax_amount = 0.0;
    double discount = 0.0;
    double cancellation_charge = 0.0;
    double refund_amount = 0.0;
    double payable_amount = 0.0;

    int64_t base_fare_minor = 0;
    int64_t tax_minor = 0;
    int64_t reservation_minor = 0;
    int64_t discount_minor = 0;
    int64_t total_minor = 0;
    int64_t cancellation_minor = 0;
    int64_t refund_minor = 0;
};

struct SafeFareResult {
    int64_t total_minor;
    int64_t base_minor;
    int64_t tax_minor;
    int64_t reservation_minor;
    int64_t discount_minor;
    int64_t cancellation_minor;
    int64_t refund_minor;
    double to_rupees() const { return static_cast<double>(total_minor) / 100.0; }
    double to_tax() const { return static_cast<double>(tax_minor) / 100.0; }
    double to_reservation() const { return static_cast<double>(reservation_minor) / 100.0; }
    double to_discount() const { return static_cast<double>(discount_minor) / 100.0; }
    double to_cancellation() const { return static_cast<double>(cancellation_minor) / 100.0; }
    double to_refund() const { return static_cast<double>(refund_minor) / 100.0; }
};

struct PrecisionComparison {
    double reference_value;
    float single_value;
    double double_value;
    double single_reconstruction;
    bool has_precision_loss;
    double representation_error;
};

}