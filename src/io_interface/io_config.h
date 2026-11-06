#pragma once

#include <cstdint>
#include <string>

namespace railcore {

struct IOConfig {
    bool dma_enabled = true;
    uint64_t interrupt_latency_cycles = 4;
    uint64_t dma_bandwidth_bytes = 1000000000ULL;
    uint64_t programmed_io_cycles_per_byte = 1;
    uint64_t device_latency_cycles = 10;
    uint32_t interrupt_vector_base = 0x80;

    bool is_valid() const {
        return dma_bandwidth_bytes > 0 &&
               interrupt_latency_cycles > 0;
    }
};

enum class IOOperation {
    READ,
    WRITE
};

enum class DeviceType {
    DISK,
    NETWORK,
    PRINTER,
    KEYBOARD,
    SCREEN
};

}