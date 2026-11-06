#include <iostream>
#include <cassert>
#include <cstdint>
#include <string>
#include <cmath>

#include "cache/cache_hierarchy.h"
#include "cache/cache_block.h"
#include "policies/replacement_policy.h"

#define TEST(name) void test_##name()
#define RUN_TEST(name) do { \
    std::cout << "Running " #name "... "; \
    try { \
        test_##name(); \
        std::cout << "PASSED" << std::endl; \
    } catch (const std::exception& e) { \
        std::cout << "FAILED: " << e.what() << std::endl; \
        return 1; \
    } \
} while(0)

TEST(cache_direct_mapped_hit_miss) {
    railcore::CacheHierarchy cache;
    railcore::CacheConfig l1 = {};
    l1.size = 32768; l1.associativity = 1; l1.hit_latency = 1; l1.miss_latency = 1;
    railcore::CacheConfig l2 = {};
    l2.size = 524288; l2.associativity = 1; l2.hit_latency = 10; l2.miss_latency = 10;
    railcore::CacheConfig l3 = {};
    l3.size = 8388608; l3.associativity = 1; l3.hit_latency = 30; l3.miss_latency = 30;

    assert(cache.configure(l1, l2, l3));

    uint64_t latency = 0;
    bool result = cache.access(0x1000, latency);
    assert(result == false);
    railcore::CacheHierarchy::CacheStats stats = cache.get_stats();
    assert(stats.l1_accesses == 1);
    assert(stats.l1_misses == 1);
    assert(stats.l2_accesses == 1);
    assert(stats.l2_misses == 1);
    assert(stats.l3_accesses == 1);
    assert(stats.l3_misses == 1);
}

TEST(cache_4_way_associative) {
    railcore::CacheHierarchy cache;
    railcore::CacheConfig l1 = {};
    l1.size = 32768; l1.associativity = 4; l1.hit_latency = 1; l1.miss_latency = 1;
    railcore::CacheConfig l2 = {};
    l2.size = 524288; l2.associativity = 4; l2.hit_latency = 10; l2.miss_latency = 10;
    railcore::CacheConfig l3 = {};
    l3.size = 8388608; l3.associativity = 4; l3.hit_latency = 30; l3.miss_latency = 30;

    assert(cache.configure(l1, l2, l3));

    uint64_t latency = 0;
    for (int i = 0; i < 10; ++i) {
        latency = 0;
        cache.access(0x1000, latency);
    }

    railcore::CacheHierarchy::CacheStats stats = cache.get_stats();
    assert(stats.l1_accesses == 10);
    assert(stats.l1_hits > 0);
}

TEST(cache_tag_index_offset_decomposition) {
    railcore::CacheHierarchy cache;
    railcore::CacheConfig l1 = {};
    l1.size = 32768; l1.associativity = 1; l1.hit_latency = 1; l1.miss_latency = 1;

    assert(cache.configure(l1, l1, l1));

    railcore::CacheConfig cfg = cache.get_l1_config();
    assert(cfg.size == 32768);
    assert(cfg.block_size == 64);
    assert(cfg.associativity == 1);
}

TEST(cache_8_way_associativity) {
    railcore::CacheHierarchy cache;
    railcore::CacheConfig l1 = {};
    l1.size = 32768; l1.associativity = 8; l1.hit_latency = 1; l1.miss_latency = 1;
    railcore::CacheConfig l2 = {};
    l2.size = 524288; l2.associativity = 8; l2.hit_latency = 10; l2.miss_latency = 10;
    railcore::CacheConfig l3 = {};
    l3.size = 8388608; l3.associativity = 8; l3.hit_latency = 30; l3.miss_latency = 30;

    assert(cache.configure(l1, l2, l3));

    uint64_t latency = 0;
    for (int i = 0; i < 16; ++i) {
        uint64_t addr = i * 8192;
        cache.access(addr, latency);
    }

    railcore::CacheHierarchy::CacheStats stats = cache.get_stats();
    assert(stats.l1_accesses == 16);
}

TEST(cache_fifo_replacement) {
    railcore::CacheHierarchy cache;
    railcore::CacheConfig l1 = {};
    l1.size = 32768; l1.associativity = 4; l1.replacement = "FIFO"; l1.hit_latency = 1; l1.miss_latency = 1;
    railcore::CacheConfig l2 = {};
    l2.size = 524288; l2.associativity = 8; l2.replacement = "FIFO"; l2.hit_latency = 10; l2.miss_latency = 10;
    railcore::CacheConfig l3 = {};
    l3.size = 8388608; l3.associativity = 16; l3.replacement = "FIFO"; l3.hit_latency = 30; l3.miss_latency = 30;

    assert(cache.configure(l1, l2, l3));

    railcore::FIFOPolicy fifo;
    railcore::CacheBlock blocks[4];

    for (int i = 0; i < 4; ++i) {
        blocks[i].tag = i;
        blocks[i].valid = false;
        blocks[i].dirty = false;
        blocks[i].lru_counter = 0;
        blocks[i].fifo_order = i;
    }

    assert(fifo.select_victim(blocks, 4) == 0);
}

TEST(cache_lru_replacement) {
    railcore::LRUPolicy lru;
    railcore::CacheBlock blocks[4];

    for (int i = 0; i < 4; ++i) {
        blocks[i].tag = i;
        blocks[i].valid = false;
        blocks[i].dirty = false;
        blocks[i].lru_counter = 0;
        blocks[i].fifo_order = i;
    }

    assert(lru.select_victim(blocks, 4) == 0);

    blocks[1].lru_counter = 100;
    blocks[2].lru_counter = 50;
    assert(lru.select_victim(blocks, 4) == 0);
}

TEST(cache_cascade_on_miss) {
    railcore::CacheHierarchy cache;
    railcore::CacheConfig l1 = {};
    l1.size = 32768; l1.associativity = 4; l1.hit_latency = 1; l1.miss_latency = 5;
    railcore::CacheConfig l2 = {};
    l2.size = 524288; l2.associativity = 8; l2.hit_latency = 10; l2.miss_latency = 10;
    railcore::CacheConfig l3 = {};
    l3.size = 8388608; l3.associativity = 16; l3.hit_latency = 30; l3.miss_latency = 30;

    assert(cache.configure(l1, l2, l3));

    uint64_t addr = 0x12345000;
    uint64_t latency1 = 0, latency2 = 0;

    cache.access(addr, latency1);
    railcore::CacheHierarchy::CacheStats stats1 = cache.get_stats();

    cache.access(addr, latency2);
    railcore::CacheHierarchy::CacheStats stats2 = cache.get_stats();

    assert(stats2.l1_accesses == stats1.l1_accesses + 1);
    assert(stats2.l1_hits == stats1.l1_hits + 1);
}

TEST(cache_statistics_valid) {
    railcore::CacheHierarchy cache;
    railcore::CacheConfig l1 = {};
    l1.size = 32768; l1.associativity = 4; l1.hit_latency = 1; l1.miss_latency = 1;
    railcore::CacheConfig l2 = {};
    l2.size = 524288; l2.associativity = 8; l2.hit_latency = 10; l2.miss_latency = 10;
    railcore::CacheConfig l3 = {};
    l3.size = 8388608; l3.associativity = 16; l3.hit_latency = 30; l3.miss_latency = 30;

    assert(cache.configure(l1, l2, l3));

    uint64_t latency = 0;
    for (uint64_t i = 0; i < 10000; ++i) {
        uint64_t addr = (i % 1000) * 4096;
        cache.access(addr, latency);
    }

    auto stats = cache.get_stats();

    assert(stats.l1_accesses == 10000);
    assert(stats.l1_hits + stats.l1_misses == stats.l1_accesses);
    assert(stats.l2_hits + stats.l2_misses == stats.l2_accesses);
    assert(stats.l3_hits + stats.l3_misses == stats.l3_accesses);

    assert(stats.l1_hit_ratio >= 0.0 && stats.l1_hit_ratio <= 1.0);
    assert(stats.l2_hit_ratio >= 0.0 && stats.l2_hit_ratio <= 1.0);
    assert(stats.l3_hit_ratio >= 0.0 && stats.l3_hit_ratio <= 1.0);

    assert(stats.amat > 0);
}

TEST(cache_amat_calculation) {
    railcore::CacheHierarchy cache;
    railcore::CacheConfig l1 = {};
    l1.size = 32768; l1.associativity = 4; l1.hit_latency = 1; l1.miss_latency = 1;
    railcore::CacheConfig l2 = {};
    l2.size = 524288; l2.associativity = 8; l2.hit_latency = 10; l2.miss_latency = 10;
    railcore::CacheConfig l3 = {};
    l3.size = 8388608; l3.associativity = 16; l3.hit_latency = 30; l3.miss_latency = 30;

    assert(cache.configure(l1, l2, l3));

    uint64_t latency = 0;
    for (uint64_t i = 0; i < 1000; ++i) {
        cache.access((i % 100) * 4096, latency);
    }

    double amat = cache.get_amat();

    assert(amat >= 1.0);
    assert(amat < 100.0);
}

TEST(cache_ram_access_on_miss) {
    railcore::CacheHierarchy cache;
    railcore::CacheConfig l1 = {};
    l1.size = 32768; l1.associativity = 1; l1.hit_latency = 1; l1.miss_latency = 5;
    railcore::CacheConfig l2 = {};
    l2.size = 524288; l2.associativity = 1; l2.hit_latency = 10; l2.miss_latency = 10;
    railcore::CacheConfig l3 = {};
    l3.size = 8388608; l3.associativity = 1; l3.hit_latency = 30; l3.miss_latency = 30;

    assert(cache.configure(l1, l2, l3));

    uint64_t latency = 0;
    for (uint64_t i = 0; i < 5000; ++i) {
        uint64_t addr = i * 4096;
        cache.access(addr, latency);
    }

    auto stats = cache.get_stats();

    assert(stats.l3_accesses > 1000);
    assert(stats.l3_misses > 0);
}

TEST(cache_lifecycle_reset) {
    railcore::CacheHierarchy cache;
    railcore::CacheConfig l1 = {};
    l1.size = 32768; l1.associativity = 4; l1.hit_latency = 1; l1.miss_latency = 1;
    railcore::CacheConfig l2 = {};
    l2.size = 524288; l2.associativity = 8; l2.hit_latency = 10; l2.miss_latency = 10;
    railcore::CacheConfig l3 = {};
    l3.size = 8388608; l3.associativity = 16; l3.hit_latency = 30; l3.miss_latency = 30;

    assert(cache.configure(l1, l2, l3));

    uint64_t latency = 0;
    for (int i = 0; i < 100; ++i) {
        cache.access(i * 4096, latency);
    }

    auto stats1 = cache.get_stats();
    assert(stats1.l1_accesses > 0);

    cache.reset();
    auto stats2 = cache.get_stats();

    assert(stats2.l1_accesses == 0);
    assert(stats2.l1_hits == 0);
    assert(stats2.l1_misses == 0);
    assert(stats2.l2_accesses == 0);
    assert(stats2.l3_accesses == 0);

    cache.access(0x1000, latency);
    auto stats3 = cache.get_stats();
    assert(stats3.l1_accesses == 1);
}

int main() {
    std::cout << "=== RAILCORE X Cache Hierarchy Tests ===" << std::endl;

    RUN_TEST(cache_direct_mapped_hit_miss);
    RUN_TEST(cache_4_way_associative);
    RUN_TEST(cache_tag_index_offset_decomposition);
    RUN_TEST(cache_8_way_associativity);
    RUN_TEST(cache_fifo_replacement);
    RUN_TEST(cache_lru_replacement);
    RUN_TEST(cache_cascade_on_miss);
    RUN_TEST(cache_statistics_valid);
    RUN_TEST(cache_amat_calculation);
    RUN_TEST(cache_ram_access_on_miss);
    RUN_TEST(cache_lifecycle_reset);

    std::cout << "\n=== All Cache Hierarchy Tests Passed ===" << std::endl;
    return 0;
}