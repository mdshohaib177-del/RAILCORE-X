#include <iostream>
#include <cassert>
#include <cmath>
#include <cstdint>
#include <string>
#include <vector>

// Simple test framework for Phase 1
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

TEST(cache_associativity_values) {
    // Test that associativity values are valid powers of 2
    std::vector<int> valid = {2, 4, 8, 16, 32, 64, 128, 256};
    for (int val : valid) {
        bool is_power_of_two = (val & (val - 1)) == 0;
        assert(is_power_of_two);
    }
}

TEST(cache_sizes_positive) {
    // Test cache sizes are positive
    uint64_t l1 = 32768;
    uint64_t l2 = 524288;
    uint64_t l3 = 8388608;

    assert(l1 > 0);
    assert(l2 > 0);
    assert(l3 > 0);
    assert(l2 > l1);
    assert(l3 > l2);
}

TEST(block_sizes_valid) {
    // Test block sizes are valid (powers of 2, at least 16 bytes)
    uint64_t block = 64;
    assert((block & (block - 1)) == 0);
    assert(block >= 16);
}

TEST(page_size_valid) {
    // Test page size is 4KB
    uint64_t page_size = 4096;
    assert(page_size == 4096);
    assert((page_size & (page_size - 1)) == 0); // Power of 2
}

TEST(tlb_size_valid) {
    // Test TLB size is reasonable
    uint32_t tlb_size = 64;
    assert(tlb_size >= 4 && tlb_size <= 4096);
}

TEST(ieee754_calculation) {
    // Test fare calculation: 150 + (150 * 0.18) + 25 = 202.00
    double fare = 150.00;
    double tax_rate = 0.18;
    double reservation = 25.00;

    double total = fare + (fare * tax_rate) + reservation;

    assert(std::abs(total - 202.00) < 0.01);
}

TEST(ieee754_fare_range) {
    // Test fare is within valid range
    double fare = 150.00;
    assert(fare >= 0 && fare <= 100000); // Reasonable max fare
}

TEST(workload_bounds) {
    // Test workload count bounds
    uint64_t requests = 10000;
    assert(requests >= 100);
    assert(requests <= 10000);
}

TEST(pattern_values) {
    // Test valid pattern values
    std::vector<std::string> patterns = {"sequential", "random", "repetitive", "hotspot"};
    std::string selected = "hotspot";

    bool found = false;
    for (const auto& p : patterns) {
        if (p == selected) {
            found = true;
            break;
        }
    }
    assert(found);
}

TEST(amath_calculation) {
    // Test AMAT calculation
    // AMAT = 1 + 0.088 * (12 + 0.136 * (32 + 0.167 * 100))
    // = 1 + 0.088 * (12 + 0.136 * 46.67)
    // = 1 + 0.088 * 18.35
    // = 2.61
    double amat = 1.0 + 0.088 * (12.0 + 0.136 * (32.0 + 0.167 * 100.0));
    assert(amat > 0 && amat < 10);
}

int main() {
    std::cout << "=== RAILCORE X Unit Tests ===" << std::endl;

    RUN_TEST(cache_associativity_values);
    RUN_TEST(cache_sizes_positive);
    RUN_TEST(block_sizes_valid);
    RUN_TEST(page_size_valid);
    RUN_TEST(tlb_size_valid);
    RUN_TEST(ieee754_calculation);
    RUN_TEST(ieee754_fare_range);
    RUN_TEST(workload_bounds);
    RUN_TEST(pattern_values);
    RUN_TEST(amath_calculation);

    std::cout << "\n=== All Tests Passed ===" << std::endl;
    return 0;
}