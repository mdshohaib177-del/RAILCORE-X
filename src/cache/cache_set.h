#pragma once

#include "cache_block.h"
#include <array>
#include <memory>
#include <vector>
#include "../policies/replacement_policy.h"

namespace railcore {

template<size_t Associativity>
class CacheSet {
public:
    static constexpr size_t WAYS = Associativity;

    CacheSet() = default;

    bool access(uint64_t tag, uint64_t& latency, uint64_t hit_latency, uint64_t miss_latency) {
        // Check for hit in any way
        for (size_t i = 0; i < WAYS; ++i) {
            if (blocks_[i].is_hit(tag)) {
                hit_count_++;
                if (policy_) {
                    policy_->on_hit(i, blocks_[i]);
                }
                latency += hit_latency;
                return true;
            }
        }

        // Miss - need to evict and insert
        miss_count_++;
        size_t victim = select_victim();
        if (policy_) {
            policy_->on_miss(victim, blocks_[victim]);
        }
        latency += miss_latency;

        // Update cache state
        blocks_[victim].tag = tag;
        blocks_[victim].valid = true;
        blocks_[victim].dirty = false;

        return false;
    }

    void set_replacement_policy(const std::string& policy_name) {
        policy_.reset(create_replacement_policy(policy_name));
    }

    uint64_t get_hits() const { return hit_count_; }
    uint64_t get_misses() const { return miss_count_; }
    double hit_ratio() const {
        uint64_t total = hit_count_ + miss_count_;
        return total > 0 ? static_cast<double>(hit_count_) / total : 0.0;
    }

    void reset() {
        for (auto& block : blocks_) {
            block = CacheBlock{};
        }
        hit_count_ = 0;
        miss_count_ = 0;
        // Keep the same policy
    }

private:
    std::array<CacheBlock, WAYS> blocks_;
    uint64_t hit_count_ = 0;
    uint64_t miss_count_ = 0;
    std::unique_ptr<ReplacementPolicyBase> policy_ = nullptr;

    size_t select_victim() {
        if (policy_) {
            return policy_->select_victim(blocks_.data(), WAYS);
        }

        // Default LRU if no policy
        size_t victim = 0;
        uint64_t min_counter = blocks_[0].lru_counter;
        for (size_t i = 1; i < WAYS; ++i) {
            if (blocks_[i].lru_counter < min_counter) {
                min_counter = blocks_[i].lru_counter;
                victim = i;
            }
        }
        return victim;
    }
};

} // namespace railcore