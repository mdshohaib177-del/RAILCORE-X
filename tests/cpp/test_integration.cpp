#include <iostream>
#include <cassert>
#include <cmath>
#include <string>

#include "core/simulation_engine.h"
#include "common/types.h"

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

TEST(config_parsing) {
    railcore::ConfigManager config;
    std::string json = R"({
        "cache": {
            "l1_size": 32768,
            "l1_block_size": 64,
            "l1_associativity": 4
        },
        "memory": {
            "page_size": 4096,
            "tlb_size": 64
        },
        "workload": {
            "request_count": 100,
            "pattern": "sequential",
            "seed": 42
        }
    })";

    assert(config.parse(json));

    auto cache = config.getCacheConfig();
    assert(cache.size == 32768);
    assert(cache.block_size == 64);
    assert(cache.associativity == 4);

    auto memory = config.getMemoryConfig();
    assert(memory.page_size == 4096);
    assert(memory.tlb_size == 64);

    auto workload = config.getWorkloadConfig();
    assert(workload.request_count == 100);
    assert(workload.pattern == "sequential");
    assert(workload.seed == 42);
}

TEST(engine_initialization) {
    std::string config_json = R"({
        "cache": {
            "l1_size": 32768, "l1_block_size": 64, "l1_associativity": 4,
            "l2_size": 524288, "l3_size": 8388608
        },
        "memory": {
            "page_size": 4096, "tlb_size": 64
        },
        "workload": {
            "request_count": 100, "pattern": "sequential", "seed": 42
        }
    })";

    railcore::SimulationEngine engine;
    assert(engine.initialize(config_json));

    auto cfg = engine.get_cache_config();
    assert(cfg.size == 32768);
}

TEST(engine_run) {
    std::string config_json = R"({
        "cache": {
            "l1_size": 32768, "l1_block_size": 64, "l1_associativity": 4,
            "l2_size": 524288, "l2_associativity": 8,
            "l3_size": 8388608, "l3_associativity": 16
        },
        "memory": {
            "page_size": 4096, "tlb_size": 64
        },
        "workload": {
            "request_count": 100, "pattern": "hotspot", "seed": 42
        }
    })";

    railcore::SimulationEngine engine;
    assert(engine.initialize(config_json));

    auto result = engine.run();
    assert(result.status == "completed");
    assert(result.total_cycles > 0);
    assert(result.L1.accesses == 100);
    assert(result.L1.hits + result.L1.misses == 100);
}

TEST(cache_statistics_valid) {
    std::string config_json = R"({
        "cache": {
            "l1_size": 32768, "l1_block_size": 64, "l1_associativity": 4,
            "l2_size": 524288, "l2_associativity": 8,
            "l3_size": 8388608, "l3_associativity": 16
        },
        "memory": {
            "page_size": 4096, "tlb_size": 64
        },
        "workload": {
            "request_count": 500, "pattern": "sequential", "seed": 12345
        }
    })";

    railcore::SimulationEngine engine;
    assert(engine.initialize(config_json));
    auto result = engine.run();

    assert(result.L1.hit_ratio >= 0.0 && result.L1.hit_ratio <= 1.0);
    assert(result.L2.hit_ratio >= 0.0 && result.L2.hit_ratio <= 1.0);
    assert(result.L3.hit_ratio >= 0.0 && result.L3.hit_ratio <= 1.0);
    assert(result.amat > 0);
}

TEST(vm_statistics_valid) {
    std::string config_json = R"({
        "cache": {
            "l1_size": 32768, "l1_block_size": 64, "l1_associativity": 4,
            "l2_size": 524288, "l3_size": 8388608
        },
        "memory": {
            "page_size": 4096, "tlb_size": 64
        },
        "workload": {
            "request_count": 1000, "pattern": "hotspot", "seed": 42
        }
    })";

    railcore::SimulationEngine engine;
    assert(engine.initialize(config_json));
    auto result = engine.run();

    uint64_t total = result.vm.tlb_hits + result.vm.tlb_misses;
    assert(total == 1000);
    assert(result.vm.tlb_hits > 0 || result.vm.tlb_misses > 0);
}

TEST(fare_calculation) {
    std::string config_json = R"({
        "cache": {
            "l1_size": 32768, "l1_block_size": 64, "l1_associativity": 4,
            "l2_size": 524288, "l3_size": 8388608
        },
        "memory": {
            "page_size": 4096, "tlb_size": 64
        },
        "workload": {
            "request_count": 100, "pattern": "sequential", "seed": 42,
            "fare_base": 150.0, "tax_rate": 0.18, "reservation_charge": 25.0,
            "discount_rate": 0.0
        }
    })";

    railcore::SimulationEngine engine;
    assert(engine.initialize(config_json));
    auto result = engine.run();

    double expected = 150.0 + (150.0 * 0.18) + 25.0;
    assert(std::abs(result.total_fare - expected) < 0.01);
}

TEST(workload_type_detection) {
    railcore::WorkloadConfig config;
    config.pattern = "sequential";
    assert(config.get_pattern() == railcore::AccessPattern::SEQUENTIAL);

    config.pattern = "random";
    assert(config.get_pattern() == railcore::AccessPattern::RANDOM);

    config.pattern = "hotspot";
    assert(config.get_pattern() == railcore::AccessPattern::HOTSPOT);

    config.pattern = "repetitive";
    assert(config.get_pattern() == railcore::AccessPattern::REPETITIVE);
}

int main() {
    std::cout << "=== RAILCORE X Integration Tests ===" << std::endl;

    RUN_TEST(config_parsing);
    RUN_TEST(engine_initialization);
    RUN_TEST(engine_run);
    RUN_TEST(cache_statistics_valid);
    RUN_TEST(vm_statistics_valid);
    RUN_TEST(fare_calculation);
    RUN_TEST(workload_type_detection);

    std::cout << "\n=== All Integration Tests Passed ===" << std::endl;
    return 0;
}