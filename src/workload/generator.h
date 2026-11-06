#pragma once

#include <cstdint>
#include <random>
#include <vector>
#include "../common/types.h"
#include "../workload/workload_config.h"

namespace railcore {

class WorkloadGenerator {
public:
    WorkloadGenerator(const WorkloadConfig& config)
        : config_(config), rng_(config.seed) {}

    virtual ~WorkloadGenerator() = default;

    uint64_t next_address() {
        return generate_address();
    }

    AccessPattern get_pattern() const {
        return config_.get_pattern();
    }

    void set_seed(uint32_t seed) {
        rng_.seed(seed);
    }

    const WorkloadConfig& config() const { return config_; }

protected:
    WorkloadConfig config_;
    std::mt19937 rng_;
    uint64_t page_counter_ = 0;

    virtual uint64_t generate_address() = 0;
};

class SequentialGenerator : public WorkloadGenerator {
public:
    using WorkloadGenerator::WorkloadGenerator;

protected:
    uint64_t generate_address() override {
        uint64_t page = (page_counter_ / 4) % 16;
        uint64_t offset = page_counter_ % 4096;
        page_counter_++;
        return ((1000 + page) * 0x1000) | offset;
    }
};

class RandomGenerator : public WorkloadGenerator {
public:
    using WorkloadGenerator::WorkloadGenerator;

protected:
    uint64_t generate_address() override {
        std::uniform_int_distribution<uint64_t> addr_range(0, 0xFFFFF);
        return (addr_range(rng_) << 12) | (rng_() % 4096);
    }
};

class HotspotGenerator : public WorkloadGenerator {
public:
    using WorkloadGenerator::WorkloadGenerator;

protected:
    uint64_t generate_address() override {
        if (rng_() % 100 < 70) {
            return ((1001 + (rng_() % 100)) * 0x1000) | (rng_() % 4096);
        }
        std::uniform_int_distribution<uint64_t> addr_range(0, 0xFFFFF);
        return (addr_range(rng_) << 12) | (rng_() % 4096);
    }
};

class RepetitiveGenerator : public WorkloadGenerator {
public:
    using WorkloadGenerator::WorkloadGenerator;

protected:
    uint64_t generate_address() override {
        std::uniform_int_distribution<uint64_t> page(1000, 1100);
        return (page(rng_) << 12) | (rng_() % 4096);
    }
};

inline WorkloadGenerator* create_generator(const WorkloadConfig& config) {
    switch (config.get_pattern()) {
        case AccessPattern::SEQUENTIAL:
            return new SequentialGenerator(config);
        case AccessPattern::RANDOM:
            return new RandomGenerator(config);
        case AccessPattern::HOTSPOT:
            return new HotspotGenerator(config);
        case AccessPattern::REPETITIVE:
            return new RepetitiveGenerator(config);
        default:
            return new HotspotGenerator(config);
    }
}

}