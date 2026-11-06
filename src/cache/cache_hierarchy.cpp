#include "cache_hierarchy.h"
#include <memory>
#include <algorithm>

namespace railcore {

CacheHierarchy::CacheHierarchy()
    : l1_cache_(nullptr), l2_cache_(nullptr), l3_cache_(nullptr) {}

std::unique_ptr<CacheHierarchy::CacheInterface> CacheHierarchy::create_cache(const CacheConfig& config) {
    switch (config.associativity) {
        case 1: return std::make_unique<CacheWrapper<1>>(config);
        case 2: return std::make_unique<CacheWrapper<2>>(config);
        case 4: return std::make_unique<CacheWrapper<4>>(config);
        case 8: return std::make_unique<CacheWrapper<8>>(config);
        case 16: return std::make_unique<CacheWrapper<16>>(config);
        default: return std::make_unique<CacheWrapper<4>>(config);
    }
}

bool CacheHierarchy::configure(const struct CacheConfig& l1, const struct CacheConfig& l2, const struct CacheConfig& l3) {
    l1_config_ = l1;
    l2_config_ = l2;
    l3_config_ = l3;

    l1_cache_ = create_cache(l1_config_);
    l2_cache_ = create_cache(l2_config_);
    l3_cache_ = create_cache(l3_config_);

    return true;
}

void CacheHierarchy::reset() {
    stats_ = CacheStats{};
    l1_cache_.reset();
    l2_cache_.reset();
    l3_cache_.reset();
    configure(l1_config_, l2_config_, l3_config_);
}

bool CacheHierarchy::access(uint64_t physical_address, uint64_t& total_latency) {
    total_latency = 0;
    uint64_t latency = 0;

    // L1 access
    stats_.l1_accesses++;
    bool l1_hit = l1_cache_ && l1_cache_->access(physical_address, latency);
    if (l1_hit) {
        stats_.l1_hits++;
        total_latency += latency;
        return true;
    } else {
        stats_.l1_misses++;
        total_latency += latency;
    }

    // L2 access on L1 miss
    stats_.l2_accesses++;
    latency = 0;
    bool l2_hit = l2_cache_ && l2_cache_->access(physical_address, latency);
    if (l2_hit) {
        stats_.l2_hits++;
        total_latency += latency;
        return true;
    } else {
        stats_.l2_misses++;
        total_latency += latency;
    }

    // L3 access on L2 miss
    stats_.l3_accesses++;
    latency = 0;
    bool l3_hit = l3_cache_ && l3_cache_->access(physical_address, latency);
    if (l3_hit) {
        stats_.l3_hits++;
        total_latency += latency;
        return true;
    } else {
        stats_.l3_misses++;
        total_latency += latency;
    }

    // RAM access on L3 miss
    total_latency += ram_access_latency();

    return false;
}

void CacheHierarchy::calculate_statistics() {
    stats_.l1_hit_ratio = stats_.l1_accesses > 0 ?
        static_cast<double>(stats_.l1_hits) / stats_.l1_accesses : 0.0;
    stats_.l2_hit_ratio = stats_.l2_accesses > 0 ?
        static_cast<double>(stats_.l2_hits) / stats_.l2_accesses : 0.0;
    stats_.l3_hit_ratio = stats_.l3_accesses > 0 ?
        static_cast<double>(stats_.l3_hits) / stats_.l3_accesses : 0.0;

    // AMAT = L1_hit + L1_miss_rate * (L2_hit + L2_miss_rate * (L3_hit + L3_miss_rate * RAM))
    double l1_mr = stats_.l1_accesses > 0 ? static_cast<double>(stats_.l1_misses) / stats_.l1_accesses : 0.0;
    double l2_mr = stats_.l2_accesses > 0 ? static_cast<double>(stats_.l2_misses) / stats_.l2_accesses : 0.0;
    double l3_mr = stats_.l3_accesses > 0 ? static_cast<double>(stats_.l3_misses) / stats_.l3_accesses : 0.0;

    double l1_hit_time = l1_config_.hit_latency;
    double l2_hit_time = l2_config_.hit_latency;
    double l3_hit_time = l3_config_.hit_latency;
    double ram_latency = ram_access_latency();

    stats_.amat = l1_hit_time + l1_mr * (l2_hit_time + l2_mr * (l3_hit_time + l3_mr * ram_latency));
}

double CacheHierarchy::calculate_amat() const {
    double l1_mr = stats_.l1_accesses > 0 ? static_cast<double>(stats_.l1_misses) / stats_.l1_accesses : 0.0;
    double l2_mr = stats_.l2_accesses > 0 ? static_cast<double>(stats_.l2_misses) / stats_.l2_accesses : 0.0;
    double l3_mr = stats_.l3_accesses > 0 ? static_cast<double>(stats_.l3_misses) / stats_.l3_accesses : 0.0;

    double l1_hit_time = l1_config_.hit_latency;
    double l2_hit_time = l2_config_.hit_latency;
    double l3_hit_time = l3_config_.hit_latency;
    double ram_latency = ram_access_latency();

    return l1_hit_time + l1_mr * (l2_hit_time + l2_mr * (l3_hit_time + l3_mr * ram_latency));
}

} // namespace railcore