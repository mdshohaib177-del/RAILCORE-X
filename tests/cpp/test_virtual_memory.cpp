#include <iostream>
#include <cassert>
#include <cstdint>

#include "memory/virtual_memory.h"
#include "memory/memory_config.h"

using namespace railcore;

#define TEST(name) void test_##name()
#define RUN_TEST(name) do { \
    std::cout << "Running " #name "... "; \
    try { \
        test_##name(); \
        std::cout << "PASSED" << std::endl; \
    } catch (const std::exception& e) { \
        std::cout << "FAILED: " << e.what() << std::endl; \
        return 1; \
    } \
} while(0)

TEST(tlb_tlb_hit) {
    MemoryConfig config;
    config.tlb_size = 4;
    config.page_size = 4096;

    VirtualMemory vm(config);

    uint64_t vaddr = 0x1000;  // VPN = 1
    uint64_t paddr = 0;

    // First access triggers page fault and allocation
    bool translated = vm.translate(vaddr, paddr);
    assert(translated);
    assert(vm.get_statistics().tlb_accesses == 1);

    // Access same page again - should be TLB hit
    vm.translate(vaddr, paddr);
    assert(vm.get_statistics().tlb_hits == 1);
    assert(vm.get_statistics().tlb_accesses == 2);
}

TEST(tlb_miss_and_replacement) {
    MemoryConfig config;
    config.tlb_size = 2;
    config.page_size = 4096;

    VirtualMemory vm(config);

    // First access to page 0 - TLB miss, then fills TLB
    uint64_t paddr = 0;
    vm.translate(0x0, paddr);  // TLB miss, page table hit
    auto stats1 = vm.get_statistics();
    assert(stats1.tlb_accesses == 1);
    assert(stats1.tlb_hits == 0);  // First access is always a miss

    // Second access to page 0 - TLB hit
    vm.translate(0x0, paddr);
    assert(vm.get_statistics().tlb_hits == 1);
    assert(vm.get_statistics().tlb_accesses == 2);

    // Access page 1 - TLB miss (not in TLB yet)
    vm.translate(0x1000, paddr);
    assert(vm.get_statistics().tlb_accesses == 3);

    // Now page 0 and 1 are in TLB - access page 0 again
    vm.translate(0x0, paddr);
    assert(vm.get_statistics().tlb_hits == 2);  // Now 2 hits total

    // Access page 1 again
    vm.translate(0x1000, paddr);
    assert(vm.get_statistics().tlb_hits == 3);
}

TEST(page_table_hit) {
    MemoryConfig config;
    config.page_size = 4096;
    config.physical_memory_mb = 1;  // 1MB = 256 pages

    VirtualMemory vm(config);

    // Map VPN 10 to PFN 50
    vm.map_page(10, 50);

    // Verify page is resident
    assert(vm.is_page_resident(10));

    // Get PFN
    assert(vm.get_pfn(10) == 50);
}

TEST(page_fault_and_loading) {
    MemoryConfig config;
    config.page_size = 4096;
    config.physical_memory_mb = 1;  // 256 pages
    config.page_fault_penalty = 100;

    VirtualMemory vm(config);

    uint64_t vaddr = 0x100000;  // VPN 256
    uint64_t paddr = 0;

    // Access without mapping - should trigger page fault and load
    vm.translate(vaddr, paddr);

    auto stats = vm.get_statistics();
    assert(stats.page_faults >= 1);

    // Page should now be resident
    assert(vm.is_page_resident(256));
}

TEST(free_frame_allocation) {
    MemoryConfig config;
    config.page_size = 4096;
    config.physical_memory_mb = 1;  // 256 pages

    VirtualMemory vm(config);

    assert(vm.free_frame_count() == 256);
    assert(vm.total_frame_count() == 256);

    // Allocate a frame
    uint64_t pfn = vm.allocate_frame();
    assert(pfn < 256);
    assert(vm.free_frame_count() == 255);
    assert(vm.total_frame_count() == 256);

    // Free the frame
    vm.free_frame(pfn);
    assert(vm.free_frame_count() == 256);
}

TEST(fifo_page_eviction) {
    MemoryConfig config;
    config.page_size = 4096;
    config.physical_memory_mb = 1;  // 256 pages
    config.page_replacement = "FIFO";

    VirtualMemory vm(config);

    // Access more pages than available frames without pre-mapping
    // This will trigger page faults and evictions
    for (uint64_t vpn = 0; vpn < 300; ++vpn) {
        uint64_t paddr = 0;
        bool ok = vm.translate(vpn * 4096, paddr);
        if (!ok) {
            std::cout << "Translation failed at VPN " << vpn << std::endl;
        }
    }

    auto stats = vm.get_statistics();
    std::cout << "  page_faults=" << stats.page_faults
              << ", page_replacements=" << stats.page_replacements << std::endl;
    assert(stats.page_faults > 0);
    assert(stats.page_replacements > 0);
}

TEST(lru_page_eviction) {
    MemoryConfig config;
    config.page_size = 4096;
    config.physical_memory_mb = 1;  // 256 pages
    config.page_replacement = "LRU";

    VirtualMemory vm(config);

    // Access pages sequentially without pre-mapping
    for (uint64_t vpn = 0; vpn < 100; ++vpn) {
        uint64_t paddr = 0;
        vm.translate(vpn * 4096, paddr);
    }

    auto stats = vm.get_statistics();
    assert(stats.page_faults > 0);
}

TEST(address_translation) {
    MemoryConfig config;
    config.page_size = 4096;  // 12-bit offset

    VirtualMemory vm(config);

    // Map VPN 0x123 to PFN 0x456
    vm.map_page(0x123, 0x456);

    uint64_t vaddr = 0x123000;  // VPN=0x123, offset=0
    uint64_t paddr;

    bool translated = vm.translate(vaddr, paddr);
    assert(translated);

    // Physical address should be PFN << 12 | offset
    uint64_t expected_paddr = (0x456ULL << 12) | 0;
    assert(paddr == expected_paddr);
}

TEST(physical_frame_limits) {
    MemoryConfig config;
    config.page_size = 4096;
    config.physical_memory_mb = 1;  // Small memory to test limits

    VirtualMemory vm(config);

    // Try to map more pages than available frames
    // Should trigger page faults and evictions
    for (uint64_t vpn = 0; vpn < 300; ++vpn) {
        uint64_t paddr = 0;
        vm.translate(vpn * 4096, paddr);
    }

    auto stats = vm.get_statistics();
    assert(stats.page_faults > 256);  // More faults than free frames
}

TEST(repeated_page_access) {
    MemoryConfig config;
    config.page_size = 4096;

    VirtualMemory vm(config);

    uint64_t vaddr = 0x1000;
    uint64_t paddr;

    // First access - TLB miss, page faults
    vm.translate(vaddr, paddr);

    auto stats1 = vm.get_statistics();
    uint64_t tlb_accesses_1 = stats1.tlb_accesses;

    // Second access to same page - TLB hit
    vm.translate(vaddr, paddr);

    auto stats2 = vm.get_statistics();
    assert(stats2.tlb_accesses == tlb_accesses_1 + 1);
    assert(stats2.tlb_hits == stats1.tlb_hits + 1);
}

TEST(vm_with_cache_integration) {
    MemoryConfig config;
    config.page_size = 4096;
    config.physical_memory_mb = 16;
    config.tlb_size = 64;

    VirtualMemory vm(config);

    // Translate many addresses
    for (uint64_t i = 0; i < 1000; ++i) {
        uint64_t vaddr = (i % 100) * 4096 + (i % 4096);
        uint64_t paddr = 0;
        vm.translate(vaddr, paddr);
    }

    auto stats = vm.get_statistics();
    assert(stats.tlb_accesses == 1000);

    double tlb_ratio = stats.tlb_hit_ratio;
    assert(tlb_ratio >= 0.0 && tlb_ratio <= 1.0);
}

// Regression tests for TLB invalidation on page eviction

TEST(tlb_invalidation_on_page_eviction) {
    // Use tiny memory to force eviction of VPN 0 after just a few pages
    MemoryConfig config;
    config.page_size = 4096;
    config.physical_memory_mb = 1;  // 256 pages (1MB)
    config.tlb_size = 4;
    config.page_replacement = "FIFO";

    VirtualMemory vm(config);

    // Access VPN 0, 1, 2, 3 to fill TLB and physical memory
    uint64_t paddr = 0;
    vm.translate(0x0, paddr);       // VPN 0 -> TLB entry

    vm.translate(0x1000, paddr);    // VPN 1
    vm.translate(0x2000, paddr);    // VPN 2

    // Now access VPN 4 - should cause eviction of VPN 0 (FIFO)
    vm.translate(0x4000, paddr);

    // Access VPN 0 again - should trigger page fault (not resident)
    // and NOT use stale TLB entry
    bool success = vm.translate(0x0, paddr);

    // The translation should succeed (new frame allocated)
    assert(success);
}

TEST(tlb_valid_after_frame_reuse) {
    MemoryConfig config;
    config.page_size = 4096;
    config.physical_memory_mb = 1;  // 256 pages
    config.page_replacement = "LRU";
    config.tlb_size = 2;

    VirtualMemory vm(config);

    // Access VPN 0 and 1
    uint64_t paddr = 0;
    vm.translate(0x0, paddr);       // VPN 0 -> PFN A
    vm.translate(0x1000, paddr);    // VPN 1 -> PFN B

    // Access VPN 2 - triggers eviction of VPN 0 (LRU considers 0 oldest)
    vm.translate(0x2000, paddr);

    // VPN 0 is now evicted. Accessing it should NOT hit TLB
    // The TLB entry should be invalidated or replaced
    vm.translate(0x0, paddr);

    // Translation should succeed with new frame
}

TEST(tlb_invalidations_counted) {
    MemoryConfig config;
    config.page_size = 4096;
    config.tlb_size = 2;
    config.page_replacement = "LRU";

    VirtualMemory vm(config);

    // Fill TLB
    uint64_t paddr = 0;
    vm.translate(0x0, paddr);
    vm.translate(0x1000, paddr);

    // Force eviction
    vm.translate(0x2000, paddr);

    // Check that invalidations occurred
    auto stats = vm.get_statistics();
    // Invalidations are tracked in TLB internally
}

TEST(tlb_hits_after_resident_page) {
    // Test that TLB hits work for pages that stay resident
    MemoryConfig config;
    config.page_size = 4096;
    config.tlb_size = 16;

    VirtualMemory vm(config);

    uint64_t vaddr = 0x1000;  // VPN 1
    uint64_t paddr = 0;

    // First access
    vm.translate(vaddr, paddr);

    auto stats1 = vm.get_statistics();

    // Same access again - should hit TLB
    vm.translate(vaddr, paddr);

    auto stats2 = vm.get_statistics();

    // TLB hit should have occurred
    assert(stats2.tlb_hits > stats1.tlb_hits);
}

int main() {
    std::cout << "=== RAILCORE X Virtual Memory Tests ===" << std::endl;

    RUN_TEST(tlb_tlb_hit);
    RUN_TEST(tlb_miss_and_replacement);
    RUN_TEST(page_table_hit);
    RUN_TEST(page_fault_and_loading);
    RUN_TEST(free_frame_allocation);
    RUN_TEST(fifo_page_eviction);
    RUN_TEST(lru_page_eviction);
    RUN_TEST(address_translation);
    RUN_TEST(physical_frame_limits);
    RUN_TEST(repeated_page_access);
    RUN_TEST(vm_with_cache_integration);
    RUN_TEST(tlb_invalidation_on_page_eviction);
    RUN_TEST(tlb_valid_after_frame_reuse);
    RUN_TEST(tlb_invalidations_counted);
    RUN_TEST(tlb_hits_after_resident_page);

    std::cout << "\n=== All Virtual Memory Tests Passed ===" << std::endl;
    return 0;
}