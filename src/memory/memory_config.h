#pragma once

#include <cstdint>
#include <string>

namespace railcore {

struct MemoryConfig {
    uint64_t page_size = 4096;
    uint64_t physical_memory_mb = 4096;
    uint64_t swap_size_mb = 2048;
    uint32_t tlb_size = 64;
    std::string tlb_replacement = "LRU";
    std::string page_replacement = "LRU";
    uint64_t page_fault_penalty = 10000;

    bool is_valid() const {
        return page_size > 0 &&
               (page_size & (page_size - 1)) == 0 && // power of 2
               tlb_size >= 4 && tlb_size <= 4096;
    }

    uint64_t physical_memory_bytes() const {
        return physical_memory_mb * 1024 * 1024;
    }

    uint64_t swap_size_bytes() const {
        return swap_size_mb * 1024 * 1024;
    }

    uint64_t num_physical_pages() const {
        return physical_memory_bytes() / page_size;
    }
};

}