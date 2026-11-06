#pragma once

#include <cstdint>
#include <array>
#include <memory>
#include <algorithm>

namespace railcore {

struct TLBEntry {
    uint64_t vpn = 0;        // Virtual Page Number
    uint64_t pfn = 0;        // Physical Frame Number
    uint64_t lru_counter = 0; // For LRU replacement
    int fifo_order = -1;     // For FIFO replacement
    bool valid = false;
};

class TLBReplacementPolicy {
public:
    virtual ~TLBReplacementPolicy() = default;
    virtual void on_hit(TLBEntry& entry) = 0;
    virtual void on_miss(size_t index, TLBEntry& entry) = 0;
    virtual size_t select_victim(const TLBEntry* entries, size_t num_entries) = 0;
};

class TLBLRUPolicy : public TLBReplacementPolicy {
public:
    void on_hit(TLBEntry& entry) override {
        entry.lru_counter = 0;
    }

    void on_miss(size_t index, TLBEntry& entry) override {
        (void)index;
        entry.lru_counter = 0;
    }

    size_t select_victim(const TLBEntry* entries, size_t num_entries) override {
        size_t victim = 0;
        uint64_t max_counter = entries[0].lru_counter;
        for (size_t i = 1; i < num_entries; ++i) {
            if (entries[i].lru_counter > max_counter) {
                max_counter = entries[i].lru_counter;
                victim = i;
            }
        }
        return victim;
    }
};

class TLBFIFOPolicy : public TLBReplacementPolicy {
public:
    TLBFIFOPolicy() : fifo_order_(0) {}

    void on_hit(TLBEntry& entry) override {
        (void)entry;
    }

    void on_miss(size_t index, TLBEntry& entry) override {
        (void)index;
        entry.fifo_order = static_cast<int>(fifo_order_++);
    }

    size_t select_victim(const TLBEntry* entries, size_t num_entries) override {
        size_t victim = 0;
        int min_order = entries[0].fifo_order;
        for (size_t i = 1; i < num_entries; ++i) {
            if (entries[i].fifo_order < min_order) {
                min_order = entries[i].fifo_order;
                victim = i;
            }
        }
        return victim;
    }

private:
    uint64_t fifo_order_ = 0;
};

class TLB {
public:
    TLB(size_t size, const std::string& replacement = "LRU")
        : size_(size), num_entries_(0) {
        entries_.fill(TLBEntry{});
        if (replacement == "FIFO") {
            policy_ = std::make_unique<TLBFIFOPolicy>();
        } else {
            policy_ = std::make_unique<TLBLRUPolicy>();
        }
    }

    bool lookup(uint64_t vpn, uint64_t& pfn) {
        for (size_t i = 0; i < size_; ++i) {
            if (entries_[i].valid && entries_[i].vpn == vpn) {
                policy_->on_hit(entries_[i]);
                pfn = entries_[i].pfn;
                hits_++;
                return true;
            }
        }
        misses_++;
        return false;
    }

    void insert(uint64_t vpn, uint64_t pfn) {
        size_t index = find_victim();
        entries_[index].vpn = vpn;
        entries_[index].pfn = pfn;
        entries_[index].valid = true;
        entries_[index].lru_counter = 0;
        entries_[index].fifo_order = static_cast<int>(num_entries_);

        if (entries_[index].lru_counter == 0 && num_entries_ < size_) {
            num_entries_++;
        }

        policy_->on_miss(index, entries_[index]);
    }

    void flush() {
        entries_.fill(TLBEntry{});
        num_entries_ = 0;
        hits_ = 0;
        misses_ = 0;
        invalidations_ = 0;
    }

    void invalidate(uint64_t vpn) {
        for (size_t i = 0; i < size_; ++i) {
            if (entries_[i].valid && entries_[i].vpn == vpn) {
                entries_[i].valid = false;
                num_entries_--;
                invalidations_++;
            }
        }
    }

    uint64_t get_hits() const { return hits_; }
    uint64_t get_misses() const { return misses_; }
    uint64_t get_invalidations() const { return invalidations_; }
    double hit_ratio() const {
        uint64_t total = hits_ + misses_;
        return total > 0 ? static_cast<double>(hits_) / total : 0.0;
    }
    size_t capacity() const { return size_; }
    size_t entry_count() const { return num_entries_; }

private:
    size_t find_victim() {
        if (num_entries_ < size_) {
            for (size_t i = 0; i < size_; ++i) {
                if (!entries_[i].valid) {
                    return i;
                }
            }
        }
        return policy_->select_victim(entries_.data(), size_);
    }

    size_t size_;
    size_t num_entries_;
    std::array<TLBEntry, 256> entries_;
    std::unique_ptr<TLBReplacementPolicy> policy_;
    uint64_t hits_ = 0;
    uint64_t misses_ = 0;
    uint64_t invalidations_ = 0;
};

}