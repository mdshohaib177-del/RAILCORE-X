#pragma once

#include "cache_set.h"
#include "cache_config.h"
#include <vector>
#include <string>
#include <memory>
#include <algorithm>
#include <cmath>
#include "../policies/replacement_policy.h"

namespace railcore {

template<uint32_t Associativity>
class CacheLevel {
public:
    using WayType = CacheSet<Associativity>;

    explicit CacheLevel(const CacheConfig& config) : config_(config) {
        initialize_cache();
    }

    bool access(uint64_t address, uint64_t& latency) {
        uint64_t tag = get_tag(address);
        uint64_t index = get_index(address);

        latency += config_.hit_latency;

        bool hit = sets_[index].access(tag, latency, config_.hit_latency, config_.miss_latency);

        if (!hit) {
            latency += config_.miss_latency;
        }

        return hit;
    }

    uint64_t total_accesses() const {
        uint64_t total = 0;
        for (const auto& set : sets_) {
            total += set.get_hits() + set.get_misses();
        }
        return total;
    }

    uint64_t total_hits() const {
        uint64_t hits = 0;
        for (const auto& set : sets_) {
            hits += set.get_hits();
        }
        return hits;
    }

    uint64_t total_misses() const {
        uint64_t misses = 0;
        for (const auto& set : sets_) {
            misses += set.get_misses();
        }
        return misses;
    }

    double hit_ratio() const {
        uint64_t total = total_accesses();
        return total > 0 ? static_cast<double>(total_hits()) / total : 0.0;
    }

    void reset_stats() {
        for (auto& set : sets_) {
            set.reset();
        }
    }

    const CacheConfig& config() const { return config_; }

private:
    CacheConfig config_;
    std::vector<WayType> sets_;

    void initialize_cache() {
        uint64_t num_sets = config_.size / (config_.block_size * config_.associativity);
        sets_.clear();
        sets_.resize(num_sets);

        for (auto& set : sets_) {
            set.set_replacement_policy(config_.replacement);
        }
    }

    uint32_t get_offset_bits() const {
        uint32_t bits = 0;
        uint64_t val = config_.block_size;
        while (val > 1) {
            val >>= 1;
            bits++;
        }
        return bits;
    }

    uint32_t get_index_bits() const {
        uint64_t num_sets = config_.size / (config_.block_size * config_.associativity);
        uint32_t bits = 0;
        while (num_sets > 1) {
            num_sets >>= 1;
            bits++;
        }
        return bits;
    }

    uint64_t get_tag(uint64_t address) const {
        return address >> (get_offset_bits() + get_index_bits());
    }

    uint64_t get_index(uint64_t address) const {
        uint64_t offset_mask = (1ULL << get_offset_bits()) - 1;
        uint64_t index_mask = ((1ULL << get_index_bits()) - 1) << get_offset_bits();
        return (address & index_mask) >> get_offset_bits();
    }
};

} // namespace railcore