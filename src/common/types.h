#pragma once

#include <cstdint>
#include <string>
#include <vector>
#include <array>
#include <unordered_map>

namespace railcore {

using byte = uint8_t;
using word = uint16_t;
using dword = uint32_t;
using qword = uint64_t;

enum class EventType {
    TLB_HIT, TLB_MISS, PAGE_WALK, PAGE_FAULT,
    CACHE_L1_HIT, CACHE_L1_MISS, CACHE_L2_HIT, CACHE_L2_MISS,
    CACHE_L3_HIT, CACHE_L3_MISS, RAM_ACCESS,
    FARE_CALCULATED, REQUEST_COMPLETED
};

struct SimulationEvent {
    EventType type;
    uint64_t cycle;
    uint64_t request_id;
    uint64_t address;
    std::string metadata;
};

enum class AccessPattern {
    SEQUENTIAL,
    RANDOM,
    REPETITIVE,
    HOTSPOT
};

enum class ReplacementPolicy {
    LRU,
    FIFO
};

enum class IOType {
    PROGRAMMED,
    INTERRUPT_DRIVEN,
    DMA
};

}