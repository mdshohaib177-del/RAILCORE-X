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
    output["vm_stats"]["page_walks"] = result.vm.page_walks;
    output["vm_stats"]["page_replacements"] = result.vm.page_replacements;
    output["vm_stats"]["tlb_hit_ratio"] = result.vm.tlb_hit_ratio;
    output["total_fare"] = result.total_fare;

    json fare_breakdown;
    fare_breakdown["base_fare"] = result.fare.last_calculation.base_fare;
    fare_breakdown["tax_amount"] = result.fare.last_calculation.tax_amount;
    fare_breakdown["reservation_charge"] = result.fare.last_calculation.reservation_charge;
    fare_breakdown["discount"] = result.fare.last_calculation.discount;
    fare_breakdown["cancellation_charge"] = result.fare.last_calculation.cancellation_charge;
    fare_breakdown["refund_amount"] = result.fare.last_calculation.refund_amount;
    fare_breakdown["payable_amount"] = result.fare.last_calculation.payable_amount;
    fare_breakdown["base_minor"] = result.fare.last_calculation.base_fare_minor;
    fare_breakdown["tax_minor"] = result.fare.last_calculation.tax_minor;
    fare_breakdown["reservation_minor"] = result.fare.last_calculation.reservation_minor;
    fare_breakdown["discount_minor"] = result.fare.last_calculation.discount_minor;
    fare_breakdown["total_minor"] = result.fare.last_calculation.total_minor;
    fare_breakdown["cancellation_minor"] = result.fare.last_calculation.cancellation_minor;
    fare_breakdown["refund_minor"] = result.fare.last_calculation.refund_minor;
    output["fare_breakdown"] = fare_breakdown;

    json ieee754_stats;
    ieee754_stats["calculations"] = result.ieee754.calculations;
    ieee754_stats["binary32_ops"] = result.ieee754.binary32_ops;
    ieee754_stats["binary64_ops"] = result.ieee754.binary64_ops;
    ieee754_stats["precision_errors"] = result.ieee754.precision_errors;
    ieee754_stats["single_to_double_conversions"] = result.ieee754.single_to_double_conversions;
    ieee754_stats["double_to_single_conversions"] = result.ieee754.double_to_single_conversions;

    json binary32_reprs(json::array());
    for (const auto& bin : result.ieee754.binary32_representations) {
        binary32_reprs.push_back(bin);
    }
    ieee754_stats["binary32_representations"] = binary32_reprs;

    json binary64_reprs(json::array());
    for (const auto& bin : result.ieee754.binary64_representations) {
        binary64_reprs.push_back(bin);
    }
    ieee754_stats["binary64_representations"] = binary64_reprs;

    json precision_comparisons(json::array());
    for (const auto& pc : result.ieee754.precision_comparisons) {
        json p;
        p["reference_value"] = pc.reference_value;
        p["single_value"] = pc.single_value;
        p["double_value"] = pc.double_value;
        p["single_reconstruction"] = pc.single_reconstruction;
        p["has_precision_loss"] = pc.has_precision_loss;
        p["representation_error"] = pc.representation_error;
        precision_comparisons.push_back(p);
    }
    ieee754_stats["precision_comparisons"] = precision_comparisons;

    output["ieee754_stats"] = ieee754_stats;
    output["ieee754"] = ieee754_stats;

    // I/O Statistics
    json io_stats;
    io_stats["pio"]["total_polling_ops"] = result.io_comparison.pio.total_polling_ops;
    io_stats["pio"]["cpu_polling_cycles"] = result.io_comparison.pio.cpu_polling_cycles;
    io_stats["pio"]["cpu_busy_cycles"] = result.io_comparison.pio.cpu_busy_cycles;
    io_stats["pio"]["device_waiting_cycles"] = result.io_comparison.pio.device_waiting_cycles;
    io_stats["pio"]["transfer_cycles"] = result.io_comparison.pio.transfer_cycles;
    io_stats["pio"]["total_elapsed_cycles"] = result.io_comparison.pio.total_elapsed_cycles;
    io_stats["pio"]["data_transferred"] = result.io_comparison.pio.data_transferred;
    io_stats["pio"]["cpu_utilization"] = result.io_comparison.pio.cpu_utilization;
    io_stats["pio"]["throughput"] = result.io_comparison.pio.throughput;
    io_stats["pio"]["overhead_cycles"] = result.io_comparison.pio.overhead_cycles;

    io_stats["interrupt"]["interrupt_count"] = result.io_comparison.interrupt.interrupt_count;
    io_stats["interrupt"]["interrupt_handling_cycles"] = result.io_comparison.interrupt.interrupt_handling_cycles;
    io_stats["interrupt"]["context_switch_overhead"] = result.io_comparison.interrupt.context_switch_overhead;
    io_stats["interrupt"]["cpu_busy_cycles"] = result.io_comparison.interrupt.cpu_busy_cycles;
    io_stats["interrupt"]["device_waiting_cycles"] = result.io_comparison.interrupt.device_waiting_cycles;
    io_stats["interrupt"]["transfer_cycles"] = result.io_comparison.interrupt.transfer_cycles;
    io_stats["interrupt"]["total_elapsed_cycles"] = result.io_comparison.interrupt.total_elapsed_cycles;
    io_stats["interrupt"]["data_transferred"] = result.io_comparison.interrupt.data_transferred;
    io_stats["interrupt"]["cpu_utilization"] = result.io_comparison.interrupt.cpu_utilization;
    io_stats["interrupt"]["throughput"] = result.io_comparison.interrupt.throughput;
    io_stats["interrupt"]["overhead_cycles"] = result.io_comparison.interrupt.overhead_cycles;

    io_stats["dma"]["dma_setup_cycles"] = result.io_comparison.dma.dma_setup_cycles;
    io_stats["dma"]["dma_transfer_cycles"] = result.io_comparison.dma.dma_transfer_cycles;
    io_stats["dma"]["cpu_busy_cycles"] = result.io_comparison.dma.cpu_busy_cycles;
    io_stats["dma"]["completion_interrupt_overhead"] = result.io_comparison.dma.completion_interrupt_overhead;
    io_stats["dma"]["total_elapsed_cycles"] = result.io_comparison.dma.total_elapsed_cycles;
    io_stats["dma"]["data_transferred"] = result.io_comparison.dma.data_transferred;
    io_stats["dma"]["cpu_utilization"] = result.io_comparison.dma.cpu_utilization;
    io_stats["dma"]["throughput"] = result.io_comparison.dma.throughput;
    io_stats["dma"]["overhead_cycles"] = result.io_comparison.dma.overhead_cycles;

    io_stats["comparison"]["pio_vs_interrupt_speedup"] = result.io_comparison.pio_vs_interrupt_speedup;
    io_stats["comparison"]["pio_vs_dma_speedup"] = result.io_comparison.pio_vs_dma_speedup;
    io_stats["comparison"]["interrupt_vs_dma_speedup"] = result.io_comparison.interrupt_vs_dma_speedup;
    io_stats["comparison"]["best_method"] = result.io_comparison.best_method;

    output["io_stats"] = io_stats;

    std::cout << output.dump() << "\n";
    return 0;
}