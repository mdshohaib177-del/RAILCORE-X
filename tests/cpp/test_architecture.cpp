#include <iostream>
#include <cassert>
#include <cstdint>
#include <string>
#include <cmath>

// Include all modular headers
#include "common/types.h"
#include "common/address.h"
#include "common/simulation_result.h"
#include "cache/cache_config.h"
#include "cache/cache_block.h"
#include "policies/replacement_policy.h"
#include "memory/memory_config.h"
#include "io_interface/io_config.h"
#include "workload/workload_config.h"
#include "ieee754/ieee754.h"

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

TEST(cache_config_valid) {
    railcore::CacheConfig config;
    assert(config.size > 0);
    assert(config.block_size > 0);
    assert(config.associativity >= 1);
    assert(config.is_valid());
}

TEST(memory_config_valid) {
    railcore::MemoryConfig config;
    assert(config.page_size == 4096);
    assert(config.page_size > 0);
    assert((config.page_size & (config.page_size - 1)) == 0);
    assert(config.is_valid());
    assert(config.physical_memory_bytes() > 0);
}

TEST(io_config_valid) {
    railcore::IOConfig config;
    assert(config.dma_enabled);
    assert(config.dma_bandwidth_bytes > 0);
    assert(config.is_valid());
}

TEST(workload_config_valid) {
    railcore::WorkloadConfig config;
    assert(config.request_count >= 100);
    assert(!config.pattern.empty());
    assert(config.fare_base > 0);
    assert(config.tax_rate >= 0);
}

TEST(io_config_structs_initialized) {
    railcore::IOConfig config;
    assert(config.interrupt_latency_cycles == 4);
    assert(config.dma_bandwidth_bytes == 1000000000ULL);
}

TEST(replacement_policy_factory) {
    auto* lru = railcore::create_replacement_policy("LRU");
    assert(lru != nullptr);
    delete lru;

    auto* fifo = railcore::create_replacement_policy("FIFO");
    assert(fifo != nullptr);
    delete fifo;
}

TEST(ieee754_single_decomposition) {
    float value = 42.5f;
    auto comp = railcore::IEEE754::decompose_single(value);
    assert(comp.sign == 0);
    assert(comp.exponent > 0);
    assert(comp.mantissa > 0);
}

TEST(ieee754_double_decomposition) {
    double value = 42.5;
    auto comp = railcore::IEEE754::decompose_double(value);
    assert(comp.sign == 0);
    assert(comp.exponent > 0);
}

TEST(address_decomposition) {
    railcore::VirtualAddress vaddr = railcore::decompose_vaddr(0x12345678);
    assert(vaddr.vpn == 0x12345);
    assert(vaddr.offset == 0x678);

    railcore::PhysicalAddress paddr = railcore::decompose_paddr(0x12345678);
    assert(paddr.pfn == 0x12345);
    assert(paddr.offset == 0x678);
}

TEST(simulation_result_default_values) {
    railcore::SimulationResult result;
    assert(result.total_cycles == 0);
    assert(result.status.empty());
    assert(result.L1.hits == 0);
    assert(result.vm.tlb_hits == 0);
    assert(result.workload.request_count == 0);
}

TEST(access_pattern_enum_valid) {
    railcore::AccessPattern seq = railcore::AccessPattern::SEQUENTIAL;
    railcore::AccessPattern rand = railcore::AccessPattern::RANDOM;
    railcore::AccessPattern hot = railcore::AccessPattern::HOTSPOT;
    railcore::AccessPattern rep = railcore::AccessPattern::REPETITIVE;
    assert(seq == railcore::AccessPattern::SEQUENTIAL);
    assert(rand == railcore::AccessPattern::RANDOM);
}

TEST(cache_block_valid) {
    railcore::CacheBlock block;
    assert(!block.valid);
    assert(!block.is_hit(123));
    block.tag = 123;
    block.valid = true;
    assert(block.is_hit(123));
    assert(!block.is_hit(456));
}

int main() {
    std::cout << "=== RAILCORE X Architecture Tests ===" << std::endl;

    RUN_TEST(cache_config_valid);
    RUN_TEST(memory_config_valid);
    RUN_TEST(io_config_valid);
    RUN_TEST(workload_config_valid);
    RUN_TEST(io_config_structs_initialized);
    RUN_TEST(replacement_policy_factory);
    RUN_TEST(ieee754_single_decomposition);
    RUN_TEST(ieee754_double_decomposition);
    RUN_TEST(address_decomposition);
    RUN_TEST(simulation_result_default_values);
    RUN_TEST(access_pattern_enum_valid);
    RUN_TEST(cache_block_valid);

    std::cout << "\n=== All Architecture Tests Passed ===" << std::endl;
    return 0;
}