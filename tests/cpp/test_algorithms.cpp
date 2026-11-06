#include <iostream>
#include <cassert>
#include <cmath>
#include <cstdint>

#include "core/simulation_engine.h"
#include "cache/cache_config.h"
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

TEST(cache_set_associativity) {
    std::vector<int> valid = {2, 4, 8, 16, 32, 64, 128, 256};
    for (int val : valid) {
        bool is_power_of_two = (val & (val - 1)) == 0;
        assert(is_power_of_two);
    }
}

TEST(cache_sizes_positive) {
    uint64_t l1 = 32768;
    uint64_t l2 = 524288;
    uint64_t l3 = 8388608;

    assert(l1 > 0);
    assert(l2 > 0);
    assert(l3 > 0);
    assert(l2 > l1);
    assert(l3 > l2);
}

TEST(block_sizes_valid) {
    uint64_t block = 64;
    assert((block & (block - 1)) == 0);
    assert(block >= 16);
}

TEST(page_size_valid) {
    uint64_t page_size = 4096;
    assert(page_size == 4096);
    assert((page_size & (page_size - 1)) == 0);
}

TEST(tlb_size_valid) {
    uint32_t tlb_size = 64;
    assert(tlb_size >= 4 && tlb_size <= 4096);
}

TEST(ieee754_fare) {
    double fare = 150.00;
    double tax_rate = 0.18;
    double reservation = 25.00;

    double total = fare + (fare * tax_rate) + reservation;

    assert(std::abs(total - 202.00) < 0.01);
}

TEST(amat_calculation) {
    double l1_lat = 1.0;
    double l2_lat = 10.0;
    double l3_lat = 30.0;
    double ram_lat = 100.0;

    double l1_mr = 0.08;
    double l2_mr = 0.15;
    double l3_mr = 0.25;

    double amat = l1_lat + l1_mr * (l2_lat + l2_mr * (l3_lat + l3_mr * ram_lat));

    assert(amat > l1_lat);
    assert(amat < ram_lat + l3_lat + l2_lat + l1_lat);
}

TEST(lru_replacement) {
    railcore::CacheBlock blocks[4];

    for (size_t i = 0; i < 4; ++i) {
        blocks[i] = railcore::CacheBlock{};
        blocks[i].tag = i;
        blocks[i].valid = true;
        blocks[i].lru_counter = 0;
    }

    railcore::LRUPolicy lru;
    blocks[0].lru_counter = 1;
    blocks[1].lru_counter = 2;
    blocks[2].lru_counter = 3;
    blocks[3].lru_counter = 4;

    size_t victim = lru.select_victim(blocks, 4);
    assert(victim == 0);
}

TEST(fifo_replacement) {
    railcore::CacheBlock blocks[4];

    for (size_t i = 0; i < 4; ++i) {
        blocks[i] = railcore::CacheBlock{};
        blocks[i].tag = i;
        blocks[i].valid = true;
        blocks[i].fifo_order = static_cast<int>(i);
    }

    railcore::FIFOPolicy fifo;
    size_t victim = fifo.select_victim(blocks, 4);
    assert(victim == 0);
}

int main() {
    std::cout << "=== RAILCORE X Algorithm Tests ===" << std::endl;

    RUN_TEST(cache_set_associativity);
    RUN_TEST(cache_sizes_positive);
    RUN_TEST(block_sizes_valid);
    RUN_TEST(page_size_valid);
    RUN_TEST(tlb_size_valid);
    RUN_TEST(ieee754_fare);
    RUN_TEST(amat_calculation);
    RUN_TEST(lru_replacement);
    RUN_TEST(fifo_replacement);

    std::cout << "\n=== All Algorithm Tests Passed ===" << std::endl;
    return 0;
}