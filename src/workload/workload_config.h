#pragma once

#include <cstdint>
#include <string>
#include "../common/types.h"

namespace railcore {

struct WorkloadConfig {
    uint64_t request_count = 1000;
    std::string pattern = "hotspot";
    uint32_t seed = 42;
    double fare_base = 150.00;
    double tax_rate = 0.18;
    double reservation_charge = 25.00;
    bool peak_load = false;
    double peak_multiplier = 2.0;

    // Additional fare configuration
    double discount_rate = 0.0;
    double max_discount = 0.50;
    double cancellation_charge_pct = 10.0;

    AccessPattern get_pattern() const {
        if (pattern == "sequential") return AccessPattern::SEQUENTIAL;
        if (pattern == "random") return AccessPattern::RANDOM;
        if (pattern == "repetitive") return AccessPattern::REPETITIVE;
        if (pattern == "hotspot") return AccessPattern::HOTSPOT;
        return AccessPattern::HOTSPOT;
    }

    bool is_valid() const {
        return request_count >= 100 && request_count <= 10000000 &&
               (pattern == "sequential" || pattern == "random" ||
                pattern == "repetitive" || pattern == "hotspot");
    }
};

} // namespace railcore