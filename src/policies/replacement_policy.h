#pragma once

#include <cstdint>
#include <vector>
#include <algorithm>
#include <limits>
#include <memory>
#include "../cache/cache_block.h"
#include "../common/types.h"

namespace railcore {

class ReplacementPolicyBase {
public:
    virtual ~ReplacementPolicyBase() = default;
    virtual void on_hit(size_t way, CacheBlock& block) = 0;
    virtual void on_miss(size_t victim, CacheBlock& block) = 0;
    virtual size_t select_victim(const CacheBlock* blocks, size_t num_blocks) = 0;
};

class LRUPolicy : public ReplacementPolicyBase {
public:
    void on_hit(size_t way, CacheBlock& block) override {
        (void)way;
        block.lru_counter = 0;
    }

    void on_miss(size_t victim, CacheBlock& block) override {
        (void)victim;
        block.lru_counter = 0;
    }

    size_t select_victim(const CacheBlock* blocks, size_t num_blocks) override {
        size_t victim = 0;
        uint64_t min_counter = blocks[0].lru_counter;
        for (size_t i = 1; i < num_blocks; ++i) {
            if (blocks[i].lru_counter < min_counter) {
                min_counter = blocks[i].lru_counter;
                victim = i;
            }
        }
        return victim;
    }
};

class FIFOPolicy : public ReplacementPolicyBase {
public:
    FIFOPolicy() : fifo_order_(0) {}

    void on_hit(size_t way, CacheBlock& block) override {
        (void)way;
        (void)block;
    }

    void on_miss(size_t victim, CacheBlock& block) override {
        (void)victim;
        block.fifo_order = static_cast<int>(fifo_order_++);
    }

    size_t select_victim(const CacheBlock* blocks, size_t num_blocks) override {
        size_t victim = 0;
        int min_order = blocks[0].fifo_order;
        for (size_t i = 1; i < num_blocks; ++i) {
            if (blocks[i].fifo_order < min_order) {
                min_order = blocks[i].fifo_order;
                victim = i;
            }
        }
        return victim;
    }

private:
    uint64_t fifo_order_ = 0;
};

inline ReplacementPolicyBase* create_replacement_policy(const std::string& policy_name) {
    if (policy_name == "LRU") {
        return new LRUPolicy();
    } else if (policy_name == "FIFO") {
        return new FIFOPolicy();
    }
    return new LRUPolicy();
}

}