#pragma once

#include <cstdint>
#include <vector>
#include <memory>
#include <algorithm>

namespace railcore {

struct PageTableEntry {
    uint64_t pfn = 0;
    bool present = false;
    bool dirty = false;
    bool accessed = false;
    bool writable = true;
};

class PageTable {
public:
    explicit PageTable(uint64_t page_size)
        : page_size_(page_size), num_pages_(0) {}

    void initialize(uint64_t num_pages) {
        num_pages_ = num_pages;
        entries_.clear();
        entries_.resize(num_pages_);
    }

    PageTableEntry* lookup(uint64_t vpn) {
        if (vpn >= num_pages_) return nullptr;
        return &entries_[vpn];
    }

    const PageTableEntry* lookup(uint64_t vpn) const {
        if (vpn >= num_pages_) return nullptr;
        return &entries_[vpn];
    }

    void map(uint64_t vpn, uint64_t pfn, bool writable = true) {
        if (vpn < num_pages_) {
            entries_[vpn].pfn = pfn;
            entries_[vpn].present = true;
            entries_[vpn].writable = writable;
        }
    }

    void invalidate(uint64_t vpn) {
        if (vpn < num_pages_) {
            entries_[vpn].present = false;
            entries_[vpn].dirty = false;
            entries_[vpn].accessed = false;
        }
    }

    void mark_accessed(uint64_t vpn) {
        if (vpn < num_pages_ && entries_[vpn].present) {
            entries_[vpn].accessed = true;
        }
    }

    void mark_dirty(uint64_t vpn) {
        if (vpn < num_pages_ && entries_[vpn].present) {
            entries_[vpn].dirty = true;
        }
    }

    uint64_t get_page_size() const { return page_size_; }
    uint64_t num_pages() const { return num_pages_; }
    uint64_t get_pfn(uint64_t vpn) const {
        return (vpn < num_pages_ && entries_[vpn].present) ? entries_[vpn].pfn : 0;
    }
    bool is_page_resident(uint64_t vpn) const {
        return vpn < num_pages_ && entries_[vpn].present;
    }

private:
    uint64_t page_size_;
    uint64_t num_pages_;
    std::vector<PageTableEntry> entries_;
};

}