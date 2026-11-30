#pragma once

#include <string>
#include <cstdint>
#include <fstream>
#include <sstream>
#include "json.hpp"
#include "../cache/cache_config.h"
#include "../memory/memory_config.h"
#include "../io_interface/io_config.h"
#include "../workload/workload_config.h"

namespace railcore {

struct SimulationConfig {
    CacheConfig cache;
    MemoryConfig memory;
    IOConfig io;
    WorkloadConfig workload;
};

class ConfigManager {
public:
    ConfigManager() = default;

    bool parse(const std::string& json_str) {
        try {
            auto j = nlohmann::json::parse(json_str);

            if (j.contains("cache")) {
                parse_cache(j["cache"]);
            }

            if (j.contains("memory")) {
                parse_memory(j["memory"]);
            }

            if (j.contains("io")) {
                parse_io(j["io"]);
            }

            if (j.contains("workload")) {
                parse_workload(j["workload"]);
            }

            return true;
        } catch (const std::exception& e) {
            return false;
        }
    }

    bool parse_file(const std::string& filepath) {
        try {
            std::ifstream file(filepath);
            if (!file.is_open()) return false;
            std::stringstream buffer;
            buffer << file.rdbuf();
            return parse(buffer.str());
        } catch (...) {
            return false;
        }
    }

    const CacheConfig& getCacheConfig() const { return config_.cache; }
    const MemoryConfig& getMemoryConfig() const { return config_.memory; }
    const IOConfig& getIOConfig() const { return config_.io; }
    const WorkloadConfig& getWorkloadConfig() const { return config_.workload; }

    double getFareBase() const { return config_.workload.fare_base; }
    double getTaxRate() const { return config_.workload.tax_rate; }
    double getReservationCharge() const { return config_.workload.reservation_charge; }
    uint64_t getPageFaultPenalty() const { return config_.memory.page_fault_penalty; }

    const SimulationConfig& getConfig() const { return config_; }

private:
    SimulationConfig config_;

    void parse_cache(const nlohmann::json& j) {
        auto c = j;
        config_.cache.size = c.value("l1_size", config_.cache.size);
        config_.cache.block_size = c.value("l1_block_size", config_.cache.block_size);
        config_.cache.associativity = c.value("l1_associativity", config_.cache.associativity);
        config_.cache.replacement = c.value("l1_replacement", config_.cache.replacement);
        config_.cache.l2_size = c.value("l2_size", config_.cache.l2_size);
        config_.cache.l3_size = c.value("l3_size", config_.cache.l3_size);
        config_.cache.l2_block_size = c.value("l2_block_size", config_.cache.l2_block_size);
        config_.cache.l2_associativity = c.value("l2_associativity", config_.cache.l2_associativity);
        config_.cache.l2_replacement = c.value("l2_replacement", config_.cache.l2_replacement);
        config_.cache.l3_block_size = c.value("l3_block_size", config_.cache.l3_block_size);
        config_.cache.l3_associativity = c.value("l3_associativity", config_.cache.l3_associativity);
        config_.cache.l3_replacement = c.value("l3_replacement", config_.cache.l3_replacement);
    }

    void parse_memory(const nlohmann::json& j) {
        auto m = j;
        config_.memory.page_size = m.value("page_size", config_.memory.page_size);
        config_.memory.physical_memory_mb = m.value("physical_memory_mb", config_.memory.physical_memory_mb);
        config_.memory.swap_size_mb = m.value("swap_size_mb", config_.memory.swap_size_mb);
        config_.memory.tlb_size = m.value("tlb_size", config_.memory.tlb_size);
        config_.memory.tlb_replacement = m.value("tlb_replacement", config_.memory.tlb_replacement);
        config_.memory.page_replacement = m.value("page_replacement", config_.memory.page_replacement);
    }

    void parse_io(const nlohmann::json& j) {
        auto i = j;
        config_.io.dma_enabled = i.value("dma_enabled", config_.io.dma_enabled);
        config_.io.interrupt_latency_cycles = i.value("interrupt_latency_cycles", config_.io.interrupt_latency_cycles);
        config_.io.dma_bandwidth_bytes = i.value("dma_bandwidth_bytes", config_.io.dma_bandwidth_bytes);
        config_.io.programmed_io_cycles_per_byte = i.value("programmed_io_cycles_per_byte", config_.io.programmed_io_cycles_per_byte);
        config_.io.device_latency_cycles = i.value("device_latency_cycles", config_.io.device_latency_cycles);
        config_.io.interrupt_vector_base = i.value("interrupt_vector_base", config_.io.interrupt_vector_base);
    }

    void parse_workload(const nlohmann::json& w) {
        auto wo = w;
        config_.workload.request_count = wo.value("request_count", config_.workload.request_count);
        config_.workload.pattern = wo.value("pattern", config_.workload.pattern);
        config_.workload.seed = wo.value("seed", config_.workload.seed);
        config_.workload.fare_base = wo.value("fare_base", config_.workload.fare_base);
        config_.workload.tax_rate = wo.value("tax_rate", config_.workload.tax_rate);
        config_.workload.reservation_charge = wo.value("reservation_charge", config_.workload.reservation_charge);
    }
};

} // namespace railcore