#pragma once

#include "cache_level.h"
#include <memory>
#include <cstdint>
#include <string>

namespace railcore {

class CacheHierarchy {
public:
    CacheHierarchy();
    ~CacheHierarchy() = default;

    bool configure(const struct CacheConfig& l1, const struct CacheConfig& l2, const struct CacheConfig& l3);
    void reset();

    // Access memory through cache hierarchy - returns true if hit at any level
    bool access(uint64_t physical_address, uint64_t& total_latency);

    // Cache statistics
    struct CacheStats {
        uint64_t l1_accesses = 0, l1_hits = 0, l1_misses = 0;
        uint64_t l2_accesses = 0, l2_hits = 0, l2_misses = 0;
        uint64_t l3_accesses = 0, l3_hits = 0, l3_misses = 0;
        double l1_hit_ratio = 0.0;
        double l2_hit_ratio = 0.0;
        double l3_hit_ratio = 0.0;
        double amat = 0.0;
    };

    CacheStats get_stats() const {
        const_cast<CacheHierarchy*>(this)->calculate_statistics();
        return stats_;
    }
    double get_amat() const {
        return calculate_amat();
    }

    // RAM access simulation
    uint64_t ram_access_latency() const { return 100; }

    // Get internal cache pointers for testing
    const CacheConfig& get_l1_config() const { return l1_config_; }
    const CacheConfig& get_l2_config() const { return l2_config_; }
    const CacheConfig& get_l3_config() const { return l3_config_; }

private:
    // Type-erased cache interface
    struct CacheInterface {
        virtual ~CacheInterface() = default;
        virtual bool access(uint64_t address, uint64_t& latency) = 0;
        virtual uint64_t total_accesses() const = 0;
        virtual uint64_t total_hits() const = 0;
        virtual uint64_t total_misses() const = 0;
        virtual double hit_ratio() const = 0;
        virtual void reset_stats() = 0;
        virtual const CacheConfig& config() const = 0;
    };

    template<uint32_t Associativity>
    struct CacheWrapper : CacheInterface {
        explicit CacheWrapper(const CacheConfig& config) : cache_(config) {}

        bool access(uint64_t address, uint64_t& latency) override {
            return cache_.access(address, latency);
        }

        uint64_t total_accesses() const override { return cache_.total_accesses(); }
        uint64_t total_hits() const override { return cache_.total_hits(); }
        uint64_t total_misses() const override { return cache_.total_misses(); }
        double hit_ratio() const override { return cache_.hit_ratio(); }
        void reset_stats() override { cache_.reset_stats(); }
        const CacheConfig& config() const override { return cache_.config(); }

        CacheLevel<Associativity> cache_;
    };

    std::unique_ptr<CacheInterface> l1_cache_;
    std::unique_ptr<CacheInterface> l2_cache_;
    std::unique_ptr<CacheInterface> l3_cache_;

    CacheConfig l1_config_;
    CacheConfig l2_config_;
    CacheConfig l3_config_;

    CacheStats stats_;

    void calculate_statistics();
    double calculate_amat() const;

    std::unique_ptr<CacheInterface> create_cache(const CacheConfig& config);
};

} // namespace railcore