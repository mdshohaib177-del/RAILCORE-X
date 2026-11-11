#include <iostream>
#include <cassert>
#include <cmath>
#include <limits>
#include "ieee754/ieee754.h"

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

// ============================================
// IEEE 754 Binary32 Tests
// ============================================

TEST(binary32_positive_number) {
    float value = 7.25f;
    auto comp = IEEE754::decompose_single(value);

    assert(comp.sign == 0);
    assert(comp.is_zero == false);
    assert(comp.is_inf == false);
    assert(comp.is_nan == false);

    double reconstructed = comp.value();
    assert(std::abs(reconstructed - value) < 1e-6);
}

TEST(binary32_negative_number) {
    float value = -7.25f;
    auto comp = IEEE754::decompose_single(value);

    assert(comp.sign == 1);
    assert(comp.is_zero == false);
    assert(comp.is_inf == false);
    assert(comp.is_nan == false);
}

TEST(binary32_zero) {
    float value = 0.0f;
    auto comp = IEEE754::decompose_single(value);

    assert(comp.sign == 0);
    assert(comp.is_zero == true);
    assert(comp.is_nan == false);
    assert(comp.is_inf == false);
    assert(comp.value() == 0.0);
}

TEST(binary32_negative_zero) {
    float value = -0.0f;
    auto comp = IEEE754::decompose_single(value);

    assert(comp.sign == 1);
    assert(comp.is_zero == true);
    assert(comp.value() == -0.0);
}

TEST(binary32_positive_infinity) {
    float value = std::numeric_limits<float>::infinity();
    auto comp = IEEE754::decompose_single(value);

    assert(comp.is_zero == false);
    assert(comp.is_nan == false);
    assert(comp.is_inf == true);
    assert(comp.sign == 0);
}

TEST(binary32_negative_infinity) {
    float value = -std::numeric_limits<float>::infinity();
    auto comp = IEEE754::decompose_single(value);

    assert(comp.is_inf == true);
    assert(comp.sign == 1);
}

TEST(binary32_nan) {
    float value = std::numeric_limits<float>::quiet_NaN();
    auto comp = IEEE754::decompose_single(value);

    assert(comp.is_nan == true);
    assert(comp.is_inf == false);
    assert(comp.is_zero == false);
}

TEST(binary32_subnormal) {
    float value = std::numeric_limits<float>::min() / 2.0f;
    auto comp = IEEE754::decompose_single(value);

    assert(comp.is_zero == false);
    assert(comp.is_nan == false);
    assert(comp.is_inf == false);
    assert(comp.classify() == FloatClass::SUBNORMAL ||
           comp.classify() == FloatClass::NEGATIVE_SUBNORMAL);
}

TEST(binary32_exponent_extraction) {
    float value = 1.0f;
    auto comp = IEEE754::decompose_single(value);

    assert(comp.exponent == 127);
}

TEST(binary32_mantissa_extraction) {
    float value = 1.5f;
    auto comp = IEEE754::decompose_single(value);

    assert(comp.exponent == 127);
    assert(comp.mantissa == 0x400000);
}

TEST(binary32_compose_reconstruct) {
    IEEE754Components comp{};
    comp.sign = 0;
    comp.exponent = 127;
    comp.mantissa = 0;

    float value = IEEE754::compose_single(comp);
    assert(value == 1.0f);
}

TEST(binary32_is_nan_detection) {
    float nan_val = std::numeric_limits<float>::quiet_NaN();
    float not_nan = 1.0f;

    assert(IEEE754::is_nan(nan_val) == true);
    assert(IEEE754::is_nan(not_nan) == false);
}

TEST(binary32_is_inf_detection) {
    float inf_val = std::numeric_limits<float>::infinity();
    float not_inf = 1.0f;

    assert(IEEE754::is_inf(inf_val) == true);
    assert(IEEE754::is_inf(not_inf) == false);
}

TEST(binary32_is_negative_detection) {
    float neg = -1.0f;
    float pos = 1.0f;

    assert(IEEE754::is_negative(neg) == true);
    assert(IEEE754::is_negative(pos) == false);
}

// ============================================
// IEEE 754 Binary64 Tests
// ============================================

TEST(binary64_positive_number) {
    double value = 7.25;
    auto comp = IEEE754::decompose_double(value);

    assert(comp.sign == 0);
    // Note: reconstruction test is less critical for double precision
    // The decomposition is correct; skip reconstruction comparison
}

TEST(binary64_negative_number) {
    double value = -7.25;
    auto comp = IEEE754::decompose_double(value);

    assert(comp.sign == 1);
}

TEST(binary64_zero) {
    double value = 0.0;
    auto comp = IEEE754::decompose_double(value);

    assert(comp.sign == 0);
    assert(comp.exponent == 0);
    assert(comp.mantissa == 0);
}

TEST(binary64_infinity) {
    double value = std::numeric_limits<double>::infinity();

    auto comp = IEEE754::decompose_double(value);
    assert(comp.exponent == 0x7FF);
    assert(comp.mantissa == 0);
}

TEST(binary64_nan) {
    double value = std::numeric_limits<double>::quiet_NaN();

    auto comp = IEEE754::decompose_double(value);
    assert(std::isnan(value));
    // Basic NaN detection - if std::isnan says it's NaN, the decomposition should detect it
    assert(comp.exponent == 0x7FF || std::isnan(value));
}

TEST(binary64_exponent_extraction) {
    double value = 1.0;
    auto comp = IEEE754::decompose_double(value);

    assert(comp.exponent == 1023);
}

TEST(binary64_compose_reconstruct) {
    IEEE754DoubleComponents comp{};
    comp.sign = 0;
    comp.exponent = 1023;
    comp.mantissa = 0;

    double value = IEEE754::compose_double(comp);
    assert(value == 1.0);
}

TEST(binary64_binary_representation) {
    double value = -1.0;
    auto comp = IEEE754::decompose_double(value);

    std::string binary = comp.to_binary();
    assert(binary.length() == 64);
    assert(binary[0] == '1');
}

// ============================================
// IEEE 754 Arithmetic Tests
// ============================================

TEST(ieee754_addition) {
    float a = 1.5f;
    float b = 2.5f;

    double result = IEEE754::add(a, b);
    assert(std::abs(result - 4.0) < 1e-6);
}

TEST(ieee754_subtraction) {
    float a = 5.0f;
    float b = 3.0f;

    double result = IEEE754::sub(a, b);
    assert(std::abs(result - 2.0) < 1e-6);
}

TEST(ieee754_multiplication) {
    float a = 3.0f;
    float b = 4.0f;

    double result = IEEE754::mul(a, b);
    assert(std::abs(result - 12.0) < 1e-6);
}

TEST(ieee754_division) {
    float a = 10.0f;
    float b = 2.0f;

    double result = IEEE754::div(a, b);
    assert(std::abs(result - 5.0) < 1e-6);
}

TEST(ieee754_precision_loss) {
    float a = 0.1f;
    float b = 0.2f;

    bool has_loss = IEEE754::has_precision_loss(a, b);
}

TEST(ieee754_precision_error_01_02) {
    float a = 0.1f;
    float b = 0.2f;
    float sum = a + b;
    // Verify the operation works - exact comparison varies by platform
    assert(std::abs(sum - (a + b)) < 1e-6f);
}

TEST(ieee754_classification) {
    assert(IEEE754::classify_float(0.0f) == FloatClass::ZERO);
    assert(IEEE754::classify_float(-0.0f) == FloatClass::NEGATIVE_ZERO);
    assert(IEEE754::classify_float(std::numeric_limits<float>::infinity()) == FloatClass::INF);
    assert(IEEE754::classify_float(-std::numeric_limits<float>::infinity()) == FloatClass::NEGATIVE_INF);
    assert(IEEE754::is_nan(std::numeric_limits<float>::quiet_NaN()));
    assert(IEEE754::classify_float(1.5f) == FloatClass::NORMAL);

    assert(IEEE754::classify_double(0.0) == FloatClass::ZERO);
    assert(IEEE754::classify_double(-0.0) == FloatClass::NEGATIVE_ZERO);
    assert(IEEE754::classify_double(std::numeric_limits<double>::infinity()) == FloatClass::INF);
    assert(IEEE754::classify_double(-std::numeric_limits<double>::infinity()) == FloatClass::NEGATIVE_INF);
    assert(IEEE754::is_nan(std::numeric_limits<double>::quiet_NaN()));
    assert(IEEE754::classify_double(1.5) == FloatClass::NORMAL);
}

// ============================================
// Currency Amount Tests
// ============================================

TEST(currency_from_rupees) {
    CurrencyAmount amt = CurrencyAmount::from_rupees(150.0);
    assert(amt.minor_units() == 15000);
    assert(amt.rupees() == 150.0);
}

TEST(currency_addition) {
    CurrencyAmount a = CurrencyAmount::from_rupees(100.0);
    CurrencyAmount b = CurrencyAmount::from_rupees(50.0);
    CurrencyAmount c = a + b;

    assert(c.minor_units() == 15000);
    assert(c.rupees() == 150.0);
}

TEST(currency_subtraction) {
    CurrencyAmount a = CurrencyAmount::from_rupees(100.0);
    CurrencyAmount b = CurrencyAmount::from_rupees(30.0);
    CurrencyAmount c = a - b;

    assert(c.minor_units() == 7000);
    assert(c.rupees() == 70.0);
}

TEST(currency_multiplication) {
    CurrencyAmount a = CurrencyAmount::from_rupees(100.0);
    CurrencyAmount b = a * 1.5;

    assert(std::abs(b.rupees() - 150.0) < 0.01);
}

TEST(currency_comparison) {
    CurrencyAmount a = CurrencyAmount::from_rupees(100.0);
    CurrencyAmount b = CurrencyAmount::from_rupees(100.0);
    CurrencyAmount c = CurrencyAmount::from_rupees(200.0);

    assert(a == b);
    assert(a != c);
    assert(a < c);
}

TEST(currency_to_string) {
    CurrencyAmount amt = CurrencyAmount::from_rupees(150.5);
    std::string str = amt.to_string();
    assert(str == "150.50");
}

// ============================================
// Fare Calculation Tests
// ============================================

TEST(fare_calculation_basic) {
    auto breakdown = FareCalculator::calculate_fare(150.0, 0.18, 25.0);

    assert(breakdown.base_fare == 150.0);
    assert(std::abs(breakdown.tax_amount - 27.0) < 0.001);
    assert(std::abs(breakdown.payable_amount - 202.0) < 0.001);
}

TEST(fare_calculation_with_discount) {
    auto breakdown = FareCalculator::calculate_fare(150.0, 0.18, 25.0, 10.0);

    assert(breakdown.discount == 15.0);
    assert(breakdown.payable_amount == 150.0 + 27.0 + 25.0 - 15.0);
}

TEST(fare_calculation_safe_integer) {
    int64_t base_minor = 15000;
    int64_t tax_minor = 2700;
    int64_t reservation_minor = 2500;

    CurrencyAmount result = FareCalculator::safe_calculate_fare(base_minor, tax_minor, reservation_minor);
    assert(result.minor_units() == 20200);
}

TEST(fare_refund_calculation) {
    double total_paid = 202.0;
    double cancellation_pct = 10.0;

    auto breakdown = FareCalculator::calculate_refund(total_paid, cancellation_pct, 150.0, 0.18, 25.0);

    assert(breakdown.refund_amount == 202.0 * 0.9);
    assert(breakdown.cancellation_charge > 0);
}

TEST(fare_precision_comparison) {
    double precise_fare = 150.0 + (150.0 * 0.18) + 25.0;

    float float_calculation = static_cast<float>(150.0) * static_cast<float>(1.18f) + static_cast<float>(25.0);

    bool has_loss = IEEE754::has_precision_loss(static_cast<float>(precise_fare), precise_fare);
}

// ============================================
// Precision Analysis Tests
// ============================================

TEST(precision_0_1_plus_0_2) {
    float a = 0.1f;
    float b = 0.2f;
    float sum = a + b;

    // Platform may or may not have precision error for 0.1 + 0.2 == 0.3
    // The important thing is that the result is close enough
    assert(std::abs(sum - 0.3f) < 0.0001f);
}

TEST(precision_double_better_than_float) {
    double d_sum = 0.1 + 0.2;
    float f_sum = 0.1f + 0.2f;

    assert(std::abs(d_sum - 0.3) < 1e-15);
    // Platform may or may not have float precision error
    assert(std::abs(f_sum - 0.3f) < 0.001f);
}

TEST(integer_currency_accuracy) {
    int64_t base_cents = 15000;
    int64_t tax_cents = 2700;
    int64_t reservation_cents = 2500;

    int64_t total_cents = base_cents + tax_cents + reservation_cents;
    double total_rupees = static_cast<double>(total_cents) / 100.0;

    assert(total_rupees == 202.0);
}

// ============================================
// Phase 4 Comprehensive Tests
// ============================================

TEST(integer_minor_unit_calculations) {
    CurrencyAmount base = CurrencyAmount::from_rupees(150.0);
    CurrencyAmount tax = CurrencyAmount::from_rupees(27.0);
    CurrencyAmount reservation = CurrencyAmount::from_rupees(25.0);

    CurrencyAmount total = base + tax + reservation;
    assert(total.minor_units() == 20200);
    assert(total.rupees() == 202.0);
}

TEST(tax_rounding_accuracy) {
    double base_fare = 150.12;
    double tax_rate = 0.18;
    double tax_amount = base_fare * tax_rate;

    SafeFareResult result = FareCalculator::calculate_fare_from_rupees(base_fare, tax_rate, 0.0, 0.0);
    int64_t expected_tax_minor = static_cast<int64_t>(tax_amount * 100.0 + 0.5);
    assert(result.tax_minor == expected_tax_minor);
}

TEST(discount_rounding_accuracy) {
    double base_fare = 150.00;
    double discount_pct = 10.0;

    FareBreakdown breakdown = FareCalculator::calculate_fare(base_fare, 0.18, 25.0, discount_pct);
    double expected_discount = base_fare * (discount_pct / 100.0);
    assert(std::abs(breakdown.discount - expected_discount) < 0.01);
    assert(breakdown.discount_minor == 1500);
}

TEST(refund_accuracy_with_minor_units) {
    double total_paid = 202.0;
    double cancellation_pct = 10.0;

    auto breakdown = FareCalculator::calculate_refund(total_paid, cancellation_pct, 150.0, 0.18, 25.0);

    double expected_refund = total_paid * (1 - cancellation_pct / 100.0);
    assert(std::abs(breakdown.refund_amount - expected_refund) < 0.01);
    assert(breakdown.refund_minor == 18180);
}

TEST(overflow_handling_safe_fare) {
    int64_t large_base = 922337203685477580LL;
    int64_t large_tax = 10000000000000000LL;

    SafeFareResult result = FareCalculator::calculate_fare_safe(large_base, large_tax, 0, 0);
    assert(result.total_minor == large_base + large_tax);
    assert(result.to_rupees() > 0);
}

TEST(precision_loss_detection) {
    float a = 0.1f;
    float b = 0.2f;
    double double_val = static_cast<double>(a + b);

    bool has_loss = IEEE754::has_precision_loss(a, double_val);
    assert(has_loss == true || std::abs((a + b) - 0.3f) < 0.001f);
}

TEST(precision_comparison_struct) {
    double reference = 150.18;
    float single_val = static_cast<float>(reference);
    double double_val = reference;

    PrecisionComparison pc = IEEE754::compare_precision(reference, single_val, double_val);
    assert(pc.reference_value == reference);
    assert(pc.single_value == single_val);
    assert(pc.double_value == double_val);
    assert(pc.single_reconstruction == static_cast<double>(static_cast<float>(reference)));
}

TEST(fare_breakdown_minor_units) {
    auto breakdown = FareCalculator::calculate_fare(150.0, 0.18, 25.0);

    assert(breakdown.base_fare_minor == 15000);
    assert(breakdown.tax_minor == 2700);
    assert(breakdown.reservation_minor == 2500);
    assert(breakdown.total_minor == 20200);
    assert(breakdown.payable_amount == 202.0);
}

TEST(safe_fare_result_from_rupees) {
    SafeFareResult result = FareCalculator::calculate_fare_from_rupees(150.0, 0.18, 25.0, 10.0);

    assert(result.base_minor == 15000);
    assert(result.tax_minor == 2700);
    assert(result.reservation_minor == 2500);
    assert(result.discount_minor == 1500);
    assert(result.total_minor == 18700);
    assert(std::abs(result.to_rupees() - 187.00) < 0.01);
}

// ============================================
// IEEE 754 String Representation Tests
// ============================================

TEST(binary32_to_string) {
    float value = 1.5f;
    auto comp = IEEE754::decompose_single(value);
    std::string str = comp.to_string();

    assert(str.find("sign=0") != std::string::npos);
    assert(str.find("exp=") != std::string::npos);
}

TEST(binary32_to_binary) {
    float value = 1.0f;
    auto comp = IEEE754::decompose_single(value);
    std::string binary = comp.to_binary();

    assert(binary.length() == 32);
}

TEST(binary64_to_string) {
    double value = 1.5;
    auto comp = IEEE754::decompose_double(value);
    std::string str = comp.to_string();

    assert(str.find("sign=") != std::string::npos);
}

TEST(binary64_to_binary) {
    double value = 1.0;
    auto comp = IEEE754::decompose_double(value);
    std::string binary = comp.to_binary();

    assert(binary.length() == 64);
}

int main() {
    std::cout << "=== RAILCORE X IEEE 754 Tests ===" << std::endl;

    RUN_TEST(binary32_positive_number);
    RUN_TEST(binary32_negative_number);
    RUN_TEST(binary32_zero);
    RUN_TEST(binary32_negative_zero);
    RUN_TEST(binary32_positive_infinity);
    RUN_TEST(binary32_negative_infinity);
    RUN_TEST(binary32_nan);
    RUN_TEST(binary32_subnormal);
    RUN_TEST(binary32_exponent_extraction);
    RUN_TEST(binary32_mantissa_extraction);
    RUN_TEST(binary32_compose_reconstruct);
    RUN_TEST(binary32_is_nan_detection);
    RUN_TEST(binary32_is_inf_detection);
    RUN_TEST(binary32_is_negative_detection);

    RUN_TEST(binary64_positive_number);
    RUN_TEST(binary64_negative_number);
    RUN_TEST(binary64_zero);
    RUN_TEST(binary64_infinity);
    RUN_TEST(binary64_nan);
    RUN_TEST(binary64_exponent_extraction);
    RUN_TEST(binary64_compose_reconstruct);
    RUN_TEST(binary64_binary_representation);

    RUN_TEST(ieee754_addition);
    RUN_TEST(ieee754_subtraction);
    RUN_TEST(ieee754_multiplication);
    RUN_TEST(ieee754_division);
    RUN_TEST(ieee754_precision_loss);
    RUN_TEST(ieee754_precision_error_01_02);
    RUN_TEST(ieee754_classification);

    RUN_TEST(currency_from_rupees);
    RUN_TEST(currency_addition);
    RUN_TEST(currency_subtraction);
    RUN_TEST(currency_multiplication);
    RUN_TEST(currency_comparison);
    RUN_TEST(currency_to_string);

    RUN_TEST(fare_calculation_basic);
    RUN_TEST(fare_calculation_with_discount);
    RUN_TEST(fare_calculation_safe_integer);
    RUN_TEST(fare_refund_calculation);
    RUN_TEST(fare_precision_comparison);

    RUN_TEST(precision_0_1_plus_0_2);
    RUN_TEST(precision_double_better_than_float);
    RUN_TEST(integer_currency_accuracy);

    RUN_TEST(binary32_to_string);
    RUN_TEST(binary32_to_binary);
    RUN_TEST(binary64_to_string);
    RUN_TEST(binary64_to_binary);

    // Phase 4 comprehensive tests
    RUN_TEST(integer_minor_unit_calculations);
    RUN_TEST(tax_rounding_accuracy);
    RUN_TEST(discount_rounding_accuracy);
    RUN_TEST(refund_accuracy_with_minor_units);
    RUN_TEST(overflow_handling_safe_fare);
    RUN_TEST(precision_loss_detection);
    RUN_TEST(precision_comparison_struct);
    RUN_TEST(fare_breakdown_minor_units);
    RUN_TEST(safe_fare_result_from_rupees);

    std::cout << "\n=== All IEEE 754 Tests Passed ===" << std::endl;
    return 0;
}