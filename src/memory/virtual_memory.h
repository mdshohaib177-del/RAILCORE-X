#pragma once

#include "memory_config.h"
#include "tlb.h"
#include "page_table.h"
#include <cstdint>
#include <vector>
#include <memory>
#include <bitset>
#include <list>
#include <unordered_map>

namespace railcore {

struct VMStatistics {
    uint64_t tlb_accesses = 0;
    uint64_t tlb_hits = 0;
    uint64_t tlb_misses = 0;
    uint64_t tlb_invalidations = 0;
    uint64_t page_table_walks = 0;
    uint64_t page_faults = 0;
    uint64_t page_replacements = 0;
    uint64_t ram_reads = 0;
    uint64_t ram_writes = 0;
    double tlb_hit_ratio = 0.0;
    uint64_t free_frames = 0;
    uint64_t utilized_frames = 0;
};

enum class PageReplacementPolicy {
    FIFO,
    LRU
};

class PageReplacement {
public:
    virtual ~PageReplacement() = default;
    virtual void on_access(uint64_t vpn) = 0;
    virtual uint64_t select_victim(const std::vector<uint64_t>& pages) = 0;
    virtual void on_evict(uint64_t vpn) = 0;
    virtual void flush() = 0;
};

class FIFOReplacement : public PageReplacement {
public:
    void on_access(uint64_t vpn) override {
        if (!is_queued(vpn)) {
            pages_.push_back(vpn);
        }
    }

    uint64_t select_victim(const std::vector<uint64_t>& candidate_pages) override {
        if (!pages_.empty()) {
            return pages_.front();
        }
        return candidate_pages.empty() ? 0 : candidate_pages[0];
    }

    void on_evict(uint64_t vpn) override {
        pages_.erase(std::remove(pages_.begin(), pages_.end(), vpn), pages_.end());
    }

    void flush() override {
        pages_.clear();
    }

private:
    bool is_queued(uint64_t vpn) const {
        return std::find(pages_.begin(), pages_.end(), vpn) != pages_.end();
    }
    std::vector<uint64_t> pages_;
};

class LRUReplacement : public PageReplacement {
public:
    void on_access(uint64_t vpn) override {
        access_order_[vpn] = ++last_access_;
    }

    uint64_t select_victim(const std::vector<uint64_t>& candidate_pages) override {
        if (candidate_pages.empty()) return 0;

        uint64_t victim = candidate_pages[0];
        uint64_t oldest = access_order_[victim];

        for (size_t i = 1; i < candidate_pages.size(); ++i) {
            uint64_t page = candidate_pages[i];
            uint64_t last = access_order_[page];
            if (last < oldest) {
                oldest = last;
                victim = page;
            }
        }
        return victim;
    }

    void on_evict(uint64_t vpn) override {
        access_order_.erase(vpn);
    }

    void flush() override {
        access_order_.clear();
        last_access_ = 0;
    }

private:
    std::unordered_map<uint64_t, uint64_t> access_order_;
    uint64_t last_access_ = 0;
};

class VirtualMemory {
public:
    VirtualMemory(const MemoryConfig& config);
    ~VirtualMemory() = default;

    bool translate(uint64_t vaddr, uint64_t& paddr);

    uint64_t allocate_frame();

    void free_frame(uint64_t pfn);

    void map_page(uint64_t vpn, uint64_t pfn);

    void unmap_page(uint64_t vpn);

    bool is_page_resident(uint64_t vpn) const;

    uint64_t get_pfn(uint64_t vpn) const;

    void update_statistics();

    VMStatistics get_statistics() const {
        VMStatistics result = stats_;
        result.tlb_hit_ratio = result.tlb_accesses > 0 ?
            static_cast<double>(result.tlb_hits) / result.tlb_accesses : 0.0;
        return result;
    }

    void reset();

    size_t free_frame_count() const;

    size_t total_frame_count() const;

private:
    MemoryConfig config_;
    std::unique_ptr<PageTable> page_table_;
    std::unique_ptr<TLB> tlb_;
    std::unique_ptr<PageReplacement> page_replacement_;
    VMStatistics stats_;

    std::vector<bool> frame_map_;

    uint64_t virtual_to_physical(uint64_t vpn, uint64_t& pfn);

    void handle_page_fault(uint64_t vpn, uint64_t& pfn);

    void swap_out_page(uint64_t vpn);
};

}