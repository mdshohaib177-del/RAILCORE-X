#pragma once

#include <cstdint>
#include <string>
#include "../common/types.h"

namespace railcore {

class IOChannel {
public:
    IOChannel(const std::string& name, DeviceType type, uint64_t latency)
        : name_(name), type_(type), base_latency_(latency) {}
    virtual ~IOChannel() = default;

    virtual uint64_t transfer_cycles(uint64_t bytes, IOOperation op) {
        (void)op;
        return bytes * base_latency_;
    }

    virtual bool is_ready() const { return true; }
    virtual const std::string& name() const { return name_; }
    virtual DeviceType type() const { return type_; }

protected:
    std::string name_;
    DeviceType type_;
    uint64_t base_latency_;
};

class ProgrammedIOChannel : public IOChannel {
public:
    ProgrammedIOChannel(const std::string& name, DeviceType type)
        : IOChannel(name, type, 1) {}

    uint64_t transfer_cycles(uint64_t bytes, IOOperation op) override {
        (void)op;
        return bytes; // 1 cycle per byte
    }
};

class InterruptIOChannel : public IOChannel {
public:
    InterruptIOChannel(const std::string& name, DeviceType type, uint64_t interrupt_latency)
        : IOChannel(name, type, interrupt_latency) {}

    uint64_t transfer_cycles(uint64_t bytes, IOOperation op) override {
        (void)op;
        return base_latency_ + bytes; // Interrupt latency + data transfer
    }
};

class DMAController {
public:
    DMAController(uint64_t bandwidth) : bandwidth_bytes_(bandwidth) {}

    uint64_t transfer_cycles(uint64_t bytes) {
        return (bytes * 1000) / bandwidth_bytes_; // Simplified
    }

    void start_transfer(uint64_t src, uint64_t dst, uint64_t bytes) {
        (void)src; (void)dst; (void)bytes;
    }

private:
    uint64_t bandwidth_bytes_;
};

}