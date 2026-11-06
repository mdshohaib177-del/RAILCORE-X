#pragma once

#include <cstdint>

namespace railcore {

struct AddressComponent {
    uint64_t tag;
    uint64_t index;
    uint64_t offset;
};

struct VirtualAddress {
    uint64_t vpn;   // Virtual Page Number
    uint64_t offset;
    uint64_t full_address;
};

struct PhysicalAddress {
    uint64_t pfn;   // Physical Frame Number
    uint64_t offset;
    uint64_t full_address;
};

inline VirtualAddress decompose_vaddr(uint64_t vaddr, uint32_t page_shift = 12) {
    return {vaddr >> page_shift, vaddr & ((1ULL << page_shift) - 1), vaddr};
}

inline PhysicalAddress decompose_paddr(uint64_t paddr, uint32_t page_shift = 12) {
    return {paddr >> page_shift, paddr & ((1ULL << page_shift) - 1), paddr};
}

}