#include "virtual_memory.h"
#include <algorithm>

namespace railcore {

static inline uint32_t get_offset_bits(uint64_t page_size) {
    uint32_t bits = 0;
    while (page_size > 1) {
        page_size >>= 1;
        bits++;
    }
    return bits;
}

VirtualMemory::VirtualMemory(const MemoryConfig& config)
    : config_(config) {
    uint64_t num_physical_pages = config_.num_physical_pages();

    // Page table should support more VPN entries than physical pages
    // Use swap size to determine max virtual pages
    uint64_t num_virtual_pages = config_.swap_size_mb * 1024 * 1024 / config_.page_size;
    if (num_virtual_pages == 0) num_virtual_pages = num_physical_pages * 16;

    page_table_ = std::make_unique<PageTable>(config_.page_size);
    page_table_->initialize(num_virtual_pages);

    tlb_ = std::make_unique<TLB>(config_.tlb_size, config_.tlb_replacement);

    if (config_.page_replacement == "FIFO") {
        page_replacement_ = std::make_unique<FIFOReplacement>();
    } else {
        page_replacement_ = std::make_unique<LRUReplacement>();
    }

    frame_map_.resize(num_physical_pages, true);
    stats_.free_frames = num_physical_pages;
    stats_.utilized_frames = 0;
}

bool VirtualMemory::translate(uint64_t vaddr, uint64_t& paddr) {
    uint64_t page_size = config_.page_size;
    uint64_t offset = vaddr & (page_size - 1);
    uint64_t vpn = vaddr >> get_offset_bits(page_size);

    stats_.tlb_accesses++;

    uint64_t pfn;
    if (tlb_->lookup(vpn, pfn)) {
        stats_.tlb_hits++;
        paddr = (pfn << get_offset_bits(page_size)) | offset;
        return true;
    }
    stats_.tlb_misses++;

    stats_.page_table_walks++;

    auto* entry = page_table_->lookup(vpn);
    if (!entry || !entry->present) {
        handle_page_fault(vpn, pfn);
        if (pfn == static_cast<uint64_t>(-1)) {
            return false;
        }
    } else {
        page_table_->mark_accessed(vpn);
        pfn = get_pfn(vpn);
    }

    tlb_->insert(vpn, pfn);

    paddr = (pfn << get_offset_bits(page_size)) | offset;
    return true;
}

uint64_t VirtualMemory::allocate_frame() {
    for (size_t i = 0; i < frame_map_.size(); ++i) {
        if (frame_map_[i]) {
            frame_map_[i] = false;
            stats_.free_frames--;
            stats_.utilized_frames++;
            return i;
        }
    }
    return static_cast<uint64_t>(-1);
}

void VirtualMemory::free_frame(uint64_t pfn) {
    if (pfn < frame_map_.size() && !frame_map_[pfn]) {
        frame_map_[pfn] = true;
        stats_.free_frames++;
        stats_.utilized_frames--;
    }
}

void VirtualMemory::map_page(uint64_t vpn, uint64_t pfn) {
    if (vpn < page_table_->num_pages()) {
        page_table_->map(vpn, pfn);
    }
}

void VirtualMemory::unmap_page(uint64_t vpn) {
    if (vpn < page_table_->num_pages()) {
        page_table_->invalidate(vpn);
        page_table_->mark_accessed(vpn);
    }
}

bool VirtualMemory::is_page_resident(uint64_t vpn) const {
    if (vpn >= page_table_->num_pages()) return false;
    auto* entry = page_table_->lookup(vpn);
    return entry && entry->present;
}

uint64_t VirtualMemory::get_pfn(uint64_t vpn) const {
    if (vpn >= page_table_->num_pages()) return 0;
    return page_table_->get_pfn(vpn);
}

void VirtualMemory::update_statistics() {
    stats_.tlb_hit_ratio = stats_.tlb_accesses > 0 ?
        static_cast<double>(stats_.tlb_hits) / stats_.tlb_accesses : 0.0;
    stats_.tlb_invalidations = tlb_->get_invalidations();
}

void VirtualMemory::reset() {
    tlb_->flush();

    uint64_t num_virtual_pages = config_.swap_size_mb * 1024 * 1024 / config_.page_size;
    if (num_virtual_pages == 0) num_virtual_pages = config_.num_physical_pages() * 16;
    page_table_->initialize(num_virtual_pages);

    page_replacement_->flush();

    stats_ = VMStatistics{};
    stats_.free_frames = config_.num_physical_pages();
    stats_.utilized_frames = 0;

    frame_map_.assign(config_.num_physical_pages(), true);
}

size_t VirtualMemory::free_frame_count() const {
    return stats_.free_frames;
}

size_t VirtualMemory::total_frame_count() const {
    return config_.num_physical_pages();
}

void VirtualMemory::handle_page_fault(uint64_t vpn, uint64_t& pfn) {
    stats_.page_faults++;

    pfn = allocate_frame();
    if (pfn == static_cast<uint64_t>(-1)) {
        swap_out_page(vpn);
        pfn = allocate_frame();
        if (pfn == static_cast<uint64_t>(-1)) {
            return;
        }
        stats_.page_replacements++;
    }

    map_page(vpn, pfn);
    page_replacement_->on_access(vpn);
}

void VirtualMemory::swap_out_page(uint64_t) {
    std::vector<uint64_t> resident_pages;
    for (size_t i = 0; i < page_table_->num_pages(); ++i) {
        auto* entry = page_table_->lookup(i);
        if (entry && entry->present) {
            resident_pages.push_back(i);
        }
    }

    if (resident_pages.empty()) return;

    uint64_t victim_vpn = page_replacement_->select_victim(resident_pages);

    // Get PFN before invalidating
    uint64_t victim_pfn = get_pfn(victim_vpn);

    auto* victim_entry = page_table_->lookup(victim_vpn);
    if (victim_entry && victim_entry->dirty) {
        stats_.ram_writes++;
    }

    // Invalidate TLB entry for this VPN before reusing the frame
    tlb_->invalidate(victim_vpn);

    page_table_->invalidate(victim_vpn);
    page_replacement_->on_evict(victim_vpn);

    // Free the frame if the page was resident
    free_frame(victim_pfn);
}

} // namespace railcore