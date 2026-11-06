#pragma once

#include <cstdint>
#include <string>

namespace railcore {

struct CacheConfig {
    uint64_t size = 32768;        // L1 size in bytes
    uint64_t block_size = 64;     // Block size in bytes
    uint32_t associativity = 4; // Ways (must be power of 2)
    std::string replacement = "LRU";
    uint64_t hit_latency = 1;     // Cycles
    uint64_t miss_latency = 0;    // Additional cycles on miss
    uint64_t bandwidth_bytes = 0; // 0 = no bandwidth limit

    // L2 and L3 additional sizes
    uint64_t l2_size = 524288;
    uint64_t l3_size = 8388608;

    bool is_valid() const {
        return size > 0 && block_size > 0 && block_size <= size &&
               (associativity & (associativity - 1)) == 0 &&
               (replacement == "LRU" || replacement == "FIFO") &&
               (block_size & (block_size - 1)) == 0;
    }
};

}