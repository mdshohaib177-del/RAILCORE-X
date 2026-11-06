#include <iostream>
#include <fstream>
#include <sstream>
#include <string>
#include <json.hpp>
#include "core/simulation_engine.h"

using json = nlohmann::json;

void print_usage(const char* prog) {
    std::cout << "RAILCORE X - Railway Server Digital Twin\n"
              << "Usage: " << prog << " [options]\n"
              << "  --config <json>  Configuration JSON\n"
              << "  --file <path>    Load config from file\n"
              << "  --test           Run self-test\n"
              << "  --help           Show this help\n";
}

bool run_self_test() {
    std::cout << "=== RAILCORE X Self-Test ===\n";

    std::string test_config = R"({
        "cache": {
            "l1_size": 32768, "l1_block_size": 64, "l1_associativity": 4, "l1_replacement": "LRU",
            "l2_size": 524288, "l2_block_size": 64, "l2_associativity": 8, "l2_replacement": "LRU",
            "l3_size": 8388608, "l3_block_size": 64, "l3_associativity": 16, "l3_replacement": "FIFO"
        },
        "memory": {
            "page_size": 4096, "physical_memory_mb": 4096, "swap_size_mb": 2048,
            "tlb_size": 64, "tlb_replacement": "LRU", "page_replacement": "LRU"
        },
        "io": {
            "dma_enabled": true, "interrupt_latency_cycles": 4,
            "dma_bandwidth_bytes": 1000000000, "programmed_io_cycles_per_byte": 1
        },
        "workload": {
            "request_count": 100, "pattern": "sequential", "seed": 42,
            "fare_base": 150.0, "tax_rate": 0.18, "reservation_charge": 25.0
        }
    })";

    railcore::SimulationEngine engine;
    if (!engine.initialize(test_config)) {
        std::cerr << "FAILED: initialization\n";
        return false;
    }

    auto result = engine.run();

    std::cout << "PASSED: Simulation completed\n";
    std::cout << "  Status: " << result.status << "\n";
    std::cout << "  Total cycles: " << result.total_cycles << "\n";
    std::cout << "  L1 hit ratio: " << result.L1.hit_ratio << "\n";
    std::cout << "  L2 hit ratio: " << result.L2.hit_ratio << "\n";
    std::cout << "  L3 hit ratio: " << result.L3.hit_ratio << "\n";
    std::cout << "  AMAT: " << result.amat << " cycles\n";
    uint64_t tlb_total = result.vm.tlb_hits + result.vm.tlb_misses;
    std::cout << "  TLB hit ratio: " << (double)result.vm.tlb_hits / (tlb_total > 0 ? tlb_total : 1) << "\n";

    std::cout << "\n=== Self-Test PASSED ===\n";
    return true;
}

int main(int argc, char* argv[]) {
    std::string config_json;

    for (int i = 1; i < argc; ++i) {
        std::string arg = argv[i];
        if (arg == "--help" || arg == "-h") {
            print_usage(argv[0]);
            return 0;
        } else if (arg == "--test") {
            return run_self_test() ? 0 : 1;
        } else if (arg == "--config" && i + 1 < argc) {
            config_json = argv[++i];
        } else if (arg == "--file" && i + 1 < argc) {
            std::ifstream file(argv[++i]);
            std::stringstream buffer;
            buffer << file.rdbuf();
            config_json = buffer.str();
        } else {
            std::cerr << "Unknown argument: " << arg << "\n";
            print_usage(argv[0]);
            return 1;
        }
    }

    if (config_json.empty()) {
        config_json = R"({"workload":{"request_count":1000,"pattern":"hotspot","seed":42}})" ;
    }

    railcore::SimulationEngine engine;
    if (!engine.initialize(config_json)) {
        json err = {{"status", "failed"}, {"error", "Init failed"}};
        std::cout << err.dump() << "\n";
        return 1;
    }

    auto result = engine.run();

    json output;
    output["simulation_id"] = "sim_" + std::to_string(result.total_cycles);
    output["status"] = result.status;
    output["summary"]["total_cycles"] = result.total_cycles;
    output["cache_stats"]["l1"]["accesses"] = result.L1.accesses;
    output["cache_stats"]["l1"]["hits"] = result.L1.hits;
    output["cache_stats"]["l1"]["misses"] = result.L1.misses;
    output["cache_stats"]["l1"]["hit_ratio"] = result.L1.hit_ratio;
    output["cache_stats"]["l2"]["accesses"] = result.L2.accesses;
    output["cache_stats"]["l2"]["hits"] = result.L2.hits;
    output["cache_stats"]["l2"]["misses"] = result.L2.misses;
    output["cache_stats"]["l2"]["hit_ratio"] = result.L2.hit_ratio;
    output["cache_stats"]["l3"]["accesses"] = result.L3.accesses;
    output["cache_stats"]["l3"]["hits"] = result.L3.hits;
    output["cache_stats"]["l3"]["misses"] = result.L3.misses;
    output["cache_stats"]["l3"]["hit_ratio"] = result.L3.hit_ratio;
    output["cache_stats"]["amat"] = result.amat;
    output["vm_stats"]["tlb_hits"] = result.vm.tlb_hits;
    output["vm_stats"]["tlb_misses"] = result.vm.tlb_misses;
    output["vm_stats"]["page_faults"] = result.vm.page_faults;
    output["total_fare"] = result.total_fare;

    std::cout << output.dump() << "\n";
    return 0;
}