#pragma once

#include <cstdint>
#include <bitset>
#include <cmath>
#include <limits>
#include <string>
#include <sstream>
#include <iomanip>
#include <cstring>
#include "../common/types.h"

namespace railcore {

enum class RoundingMode {
    ROUND_NEAREST_EVEN,
    ROUND_TOWARD_ZERO,
    ROUND_TOWARD_POSITIVE,
    ROUND_TOWARD_NEGATIVE
};

enum class FloatClass {
    ZERO,
    SUBNORMAL,
    NORMAL,
    INF,
    QUIET_NAN,
    NEGATIVE_ZERO,
    NEGATIVE_SUBNORMAL,
    NEGATIVE_NORMAL,
    NEGATIVE_INF,
    NEGATIVE_QUIET_NAN
};

struct IEEE754Components {
    uint32_t sign : 1;
    uint32_t exponent : 8;
    uint32_t mantissa : 23;
    bool is_special;
    bool is_nan;
    bool is_inf;
    bool is_zero;

    double value() const {
        if (is_nan) return std::numeric_limits<double>::quiet_NaN();
        if (is_inf) return sign ? -std::numeric_limits<double>::infinity()
                                 : std::numeric_limits<double>::infinity();
        if (is_zero) return sign ? -0.0 : 0.0;

        int exp = static_cast<int>(exponent) - 127;
        double mant = 1.0 + static_cast<double>(mantissa) / (1 << 23);

        double result = mant * std::pow(2.0, exp);
        return sign ? -result : result;
    }

    FloatClass classify() const {
        if (is_nan) return sign ? FloatClass::NEGATIVE_QUIET_NAN : FloatClass::QUIET_NAN;
        if (is_inf) return sign ? FloatClass::NEGATIVE_INF : FloatClass::INF;
        if (is_zero) return sign ? FloatClass::NEGATIVE_ZERO : FloatClass::ZERO;
        if (exponent == 0) return sign ? FloatClass::NEGATIVE_SUBNORMAL : FloatClass::SUBNORMAL;
        return sign ? FloatClass::NEGATIVE_NORMAL : FloatClass::NORMAL;
    }

    std::string to_string() const {
        std::ostringstream oss;
        oss << "sign=" << sign
            << ", exp=" << static_cast<int>(exponent) << " (biased), unbias=" << (exponent - 127)
            << ", mantissa=0x" << std::hex << std::setw(6) << std::setfill('0') << mantissa
            << ", value=" << std::dec << value();
        return oss.str();
    }

    std::string to_binary() const {
        std::ostringstream oss;
        oss << std::bitset<32>(static_cast<uint32_t>((sign << 31) | (exponent << 23) | mantissa));
        return oss.str();
    }
};

struct IEEE754DoubleComponents {
    uint32_t sign : 1;
    uint32_t exponent : 11;
    uint64_t mantissa : 52;

    double value() const {
        if (exponent == 0x7FF) {
            if (mantissa == 0) return sign ? -std::numeric_limits<double>::infinity()
                                           : std::numeric_limits<double>::infinity();
            return std::numeric_limits<double>::quiet_NaN();
        }
        if (exponent == 0) {
            if (mantissa == 0) return sign ? -0.0 : 0.0;
            int exp = -1022;
            double mant = static_cast<double>(mantissa) / (1ULL << 52);
            double result = mant * std::pow(2.0, exp);
            return sign ? -result : result;
        }

        int exp = static_cast<int>(exponent) - 1023;
        double mant = 1.0 + static_cast<double>(mantissa) / static_cast<double>(1ULL << 52);
        double result = mant * std::pow(2.0, exp);
        return sign ? -result : result;
    }

    std::string to_string() const {
        std::ostringstream oss;
        oss << "sign=" << sign
            << ", exp=" << static_cast<int>(exponent) << " (biased), unbias=" << (exponent - 1023)
            << ", mantissa=0x" << std::hex << std::setw(13) << std::setfill('0') << mantissa
            << ", value=" << std::dec << std::setprecision(17) << value();
        return oss.str();
    }

    std::string to_binary() const {
        uint64_t bits = (static_cast<uint64_t>(sign) << 63ULL) |
                        (static_cast<uint64_t>(exponent) << 52ULL) |
                        (mantissa & 0xFFFFFFFFFFFFULL);
        std::ostringstream oss;
        oss << std::bitset<64>(bits);
        return oss.str();
    }

    FloatClass classify() const {
        if (exponent == 0x7FF && mantissa != 0) return sign ? FloatClass::NEGATIVE_QUIET_NAN : FloatClass::QUIET_NAN;
        if (exponent == 0x7FF && mantissa == 0) return sign ? FloatClass::NEGATIVE_INF : FloatClass::INF;
        if (exponent == 0 && mantissa == 0) return sign ? FloatClass::NEGATIVE_ZERO : FloatClass::ZERO;
        if (exponent == 0) return sign ? FloatClass::NEGATIVE_SUBNORMAL : FloatClass::SUBNORMAL;
        return sign ? FloatClass::NEGATIVE_NORMAL : FloatClass::NORMAL;
    }
};

class IEEE754 {
public:
    static IEEE754Components decompose_single(float value) {
        IEEE754Components result{};
        uint32_t bits;
        std::memcpy(&bits, &value, sizeof(bits));
        result.sign = (bits >> 31) & 1;
        result.exponent = (bits >> 23) & 0xFF;
        result.mantissa = bits & 0x7FFFFF;
        result.is_special = (result.exponent == 0 || result.exponent == 255);
        result.is_nan = (result.exponent == 255 && result.mantissa != 0);
        result.is_inf = (result.exponent == 255 && result.mantissa == 0);
        result.is_zero = (result.exponent == 0 && result.mantissa == 0);
        return result;
    }

    static IEEE754DoubleComponents decompose_double(double value) {
        IEEE754DoubleComponents result{};
        uint64_t bits;
        std::memcpy(&bits, &value, sizeof(bits));
        result.sign = static_cast<uint32_t>((bits >> 63) & 1);
        result.exponent = static_cast<uint32_t>((bits >> 52) & 0x7FF);
        result.mantissa = static_cast<uint64_t>(bits & 0xFFFFFFFFFFFFULL);
        return result;
    }

    static float compose_single(const IEEE754Components& comp) {
        uint32_t bits = (comp.sign << 31) | (comp.exponent << 23) | comp.mantissa;
        float result;
        std::memcpy(&result, &bits, sizeof(result));
        return result;
    }

    static double compose_double(const IEEE754DoubleComponents& comp) {
        uint64_t bits = (static_cast<uint64_t>(comp.sign) << 63ULL) |
                        (static_cast<uint64_t>(comp.exponent) << 52ULL) |
                        (comp.mantissa & 0xFFFFFFFFFFFFULL);
        double result;
        std::memcpy(&result, &bits, sizeof(result));
        return result;
    }

    static bool is_nan(float value) { return std::isnan(value); }
    static bool is_nan(double value) { return std::isnan(value); }
    static bool is_inf(float value) { return std::isinf(value); }
    static bool is_inf(double value) { return std::isinf(value); }
    static bool is_negative(float value) { return std::signbit(value); }
    static bool is_negative(double value) { return std::signbit(value); }

    static FloatClass classify_float(float value) {
        IEEE754Components c = decompose_single(value);
        return c.classify();
    }

    static FloatClass classify_double(double value) {
        IEEE754DoubleComponents c = decompose_double(value);
        if (c.exponent == 0x7FF && c.mantissa != 0) return c.sign ? FloatClass::NEGATIVE_QUIET_NAN : FloatClass::QUIET_NAN;
        if (c.exponent == 0x7FF && c.mantissa == 0) return c.sign ? FloatClass::NEGATIVE_INF : FloatClass::INF;
        if (c.exponent == 0 && c.mantissa == 0) return c.sign ? FloatClass::NEGATIVE_ZERO : FloatClass::ZERO;
        if (c.exponent == 0) return c.sign ? FloatClass::NEGATIVE_SUBNORMAL : FloatClass::SUBNORMAL;
        return c.sign ? FloatClass::NEGATIVE_NORMAL : FloatClass::NORMAL;
    }

    static bool has_precision_loss(float single_value, double double_value) {
        double reconstructed = static_cast<double>(single_value);
        return std::abs(reconstructed - double_value) > std::numeric_limits<float>::epsilon() * 100;
    }

    static PrecisionComparison compare_precision(double reference, float single_value, double double_value) {
        PrecisionComparison result;
        result.reference_value = reference;
        result.single_value = single_value;
        result.double_value = double_value;
        result.single_reconstruction = static_cast<double>(static_cast<float>(reference));
        result.has_precision_loss = has_precision_loss(single_value, double_value);
        result.representation_error = std::abs(result.single_reconstruction - reference);
        return result;
    }

    static double add(float a, float b) {
        return static_cast<double>(a) + static_cast<double>(b);
    }

    static double sub(float a, float b) {
        return static_cast<double>(a) - static_cast<double>(b);
    }

    static double mul(float a, float b) {
        return static_cast<double>(a) * static_cast<double>(b);
    }

    static double div(float a, float b) {
        return static_cast<double>(a) / static_cast<double>(b);
    }
};

class CurrencyAmount {
public:
    explicit CurrencyAmount(int64_t minor_units, int minor_unit_divisor = 100)
        : minor_units_(minor_units), divisor_(minor_unit_divisor) {}

    static CurrencyAmount from_rupees(double rupees) {
        return CurrencyAmount(static_cast<int64_t>(rupees * 100.0 + 0.5));
    }

    int64_t minor_units() const { return minor_units_; }
    int divisor() const { return divisor_; }

    double rupees() const {
        return static_cast<double>(minor_units_) / divisor_;
    }

    CurrencyAmount operator+(const CurrencyAmount& other) const {
        return CurrencyAmount(minor_units_ + other.minor_units_);
    }

    CurrencyAmount operator-(const CurrencyAmount& other) const {
        return CurrencyAmount(minor_units_ - other.minor_units_);
    }

    CurrencyAmount operator*(double multiplier) const {
        return CurrencyAmount(static_cast<int64_t>(minor_units_ * multiplier + 0.5));
    }

    CurrencyAmount operator/(double divisor) const {
        return CurrencyAmount(static_cast<int64_t>(minor_units_ / divisor));
    }

    bool operator==(const CurrencyAmount& other) const {
        return minor_units_ == other.minor_units_;
    }

    bool operator!=(const CurrencyAmount& other) const {
        return minor_units_ != other.minor_units_;
    }

    bool operator<(const CurrencyAmount& other) const {
        return minor_units_ < other.minor_units_;
    }

    std::string to_string() const {
        std::ostringstream oss;
        oss << std::fixed << std::setprecision(2) << rupees();
        return oss.str();
    }

private:
    int64_t minor_units_;
    int divisor_;
};

class FareCalculator {
public:
    static FareBreakdown calculate_fare(double base_fare, double tax_rate,
                                         double reservation_charge, double discount_pct = 0.0) {
        FareBreakdown result;
        result.base_fare = base_fare;
        result.reservation_charge = reservation_charge;

        // Convert to minor units first for authoritative calculations
        result.base_fare_minor = static_cast<int64_t>(base_fare * 100.0 + 0.5);
        result.reservation_minor = static_cast<int64_t>(reservation_charge * 100.0 + 0.5);

        // Calculate discount using integer arithmetic with half-up rounding
        int64_t discount_bp = static_cast<int64_t>(discount_pct * 100.0 + 0.5);
        result.discount_minor = (result.base_fare_minor * discount_bp + 5000) / 10000;

        int64_t tax_bp = static_cast<int64_t>(tax_rate * 10000.0 + 0.5);
        result.tax_minor = (result.base_fare_minor * tax_bp + 5000) / 10000;

        result.total_minor = result.base_fare_minor + result.tax_minor + result.reservation_minor - result.discount_minor;

        // Compute double values for backward compatibility
        result.tax_amount = static_cast<double>(result.tax_minor) / 100.0;
        result.discount = static_cast<double>(result.discount_minor) / 100.0;
        result.payable_amount = static_cast<double>(result.total_minor) / 100.0;
        result.cancellation_charge = 0.0;
        result.refund_amount = 0.0;
        result.cancellation_minor = 0;
        result.refund_minor = 0;
        return result;
    }

    static FareBreakdown calculate_refund(double total_paid, double cancellation_pct,
                                           double base_fare, double tax_rate,
                                           double reservation_charge) {
        FareBreakdown result;
        result.base_fare = base_fare;
        result.tax_amount = base_fare * tax_rate;
        result.reservation_charge = reservation_charge;
        result.payable_amount = total_paid;

        // Convert to minor units for authoritative calculations
        result.base_fare_minor = static_cast<int64_t>(base_fare * 100.0 + 0.5);
        result.tax_minor = static_cast<int64_t>(result.tax_amount * 100.0 + 0.5);
        result.reservation_minor = static_cast<int64_t>(reservation_charge * 100.0 + 0.5);
        result.discount_minor = 0;
        result.total_minor = static_cast<int64_t>(total_paid * 100.0 + 0.5);

        // Calculate cancellation using integer arithmetic with half-up rounding
        int64_t cancellation_bp = static_cast<int64_t>(cancellation_pct * 100.0 + 0.5);
        result.cancellation_minor = (result.total_minor * cancellation_bp + 5000) / 10000;
        result.refund_minor = result.total_minor - result.cancellation_minor;

        // Compute double values for backward compatibility
        result.cancellation_charge = static_cast<double>(result.cancellation_minor) / 100.0;
        result.refund_amount = static_cast<double>(result.refund_minor) / 100.0;
        return result;
    }

    static CurrencyAmount safe_calculate_fare(int64_t base_minor, int64_t tax_minor,
                                               int64_t reservation_minor, int64_t discount_minor = 0) {
        int64_t total = base_minor + tax_minor + reservation_minor - discount_minor;
        return CurrencyAmount(total);
    }

    static SafeFareResult calculate_fare_safe(int64_t base_minor, int64_t tax_minor,
                                               int64_t reservation_minor, int64_t discount_minor = 0) {
        SafeFareResult result;
        result.base_minor = base_minor;
        result.tax_minor = tax_minor;
        result.reservation_minor = reservation_minor;
        result.discount_minor = discount_minor;
        result.total_minor = base_minor + tax_minor + reservation_minor - discount_minor;
        result.cancellation_minor = 0;
        result.refund_minor = 0;
        return result;
    }

    static SafeFareResult calculate_refund_safe(int64_t total_minor, int64_t cancellation_pct) {
        SafeFareResult result;
        result.total_minor = total_minor;
        result.cancellation_minor = (total_minor * cancellation_pct) / 100;
        result.refund_minor = total_minor - result.cancellation_minor;
        result.base_minor = 0;
        result.tax_minor = 0;
        result.reservation_minor = 0;
        result.discount_minor = 0;
        return result;
    }

    static SafeFareResult calculate_fare_from_rupees(double base_rupees, double tax_rate,
                                                      double reservation_rupees, double discount_pct = 0.0) {
        // Input validation
        if (base_rupees < 0 || tax_rate < 0 || reservation_rupees < 0 || discount_pct < 0 ||
            !std::isfinite(base_rupees) || !std::isfinite(tax_rate) ||
            !std::isfinite(reservation_rupees) || !std::isfinite(discount_pct)) {
            SafeFareResult invalid_result{};
            return invalid_result;
        }

        // Validate discount_pct <= 100
        if (discount_pct > 100.0) {
            SafeFareResult invalid_result{};
            return invalid_result;
        }

        SafeFareResult result;
        result.base_minor = static_cast<int64_t>(base_rupees * 100.0 + 0.5);
        result.reservation_minor = static_cast<int64_t>(reservation_rupees * 100.0 + 0.5);
        result.cancellation_minor = 0;
        result.refund_minor = 0;

        // Calculate discount using integer arithmetic (basis points: discount_pct * 100)
        // Half-up rounding: add (divisor/2) before division
        int64_t discount_bp = static_cast<int64_t>(discount_pct * 100.0 + 0.5);
        result.discount_minor = (result.base_minor * discount_bp + 5000) / 10000;

        int64_t tax_bp = static_cast<int64_t>(tax_rate * 10000.0 + 0.5);
        result.tax_minor = (result.base_minor * tax_bp + 5000) / 10000;

        result.total_minor = result.base_minor + result.tax_minor + result.reservation_minor - result.discount_minor;
        return result;
    }

    static SafeFareResult calculate_refund_from_rupees(double total_paid_rupees, double cancellation_pct) {
        if (total_paid_rupees < 0 || cancellation_pct < 0 || !std::isfinite(total_paid_rupees) || !std::isfinite(cancellation_pct)) {
            SafeFareResult invalid_result{};
            return invalid_result;
        }

        // Validate cancellation_pct <= 100
        if (cancellation_pct > 100.0) {
            cancellation_pct = 100.0;
        }

        SafeFareResult result;
        result.total_minor = static_cast<int64_t>(total_paid_rupees * 100.0 + 0.5);

        // Calculate cancellation using integer arithmetic with half-up rounding
        int64_t cancellation_bp = static_cast<int64_t>(cancellation_pct * 100.0 + 0.5);
        result.cancellation_minor = (result.total_minor * cancellation_bp + 5000) / 10000;
        result.refund_minor = result.total_minor - result.cancellation_minor;
        result.base_minor = 0;
        result.tax_minor = 0;
        result.reservation_minor = 0;
        result.discount_minor = 0;
        return result;
    }
};

} // namespace railcore