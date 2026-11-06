#pragma once

#include <cstdint>
#include <bitset>
#include <cmath>

namespace railcore {

enum class RoundingMode {
    ROUND_NEAREST_EVEN,
    ROUND_TOWARD_ZERO,
    ROUND_TOWARD_POSITIVE,
    ROUND_TOWARD_NEGATIVE
};

struct IEEE754Components {
    uint32_t sign : 1;
    uint32_t exponent : 8;
    uint32_t mantissa : 23;
    bool is_special;
    bool is_nan;
    bool is_inf;
    bool is_zero;
};

struct IEEE754DoubleComponents {
    uint32_t sign : 1;
    uint32_t exponent : 11;
    uint64_t mantissa : 52;
};

class IEEE754 {
public:
    static IEEE754Components decompose_single(float value) {
        IEEE754Components result{};
        uint32_t bits = *reinterpret_cast<uint32_t*>(&value);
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
        if (sizeof(double) == 8) {
            bits = *reinterpret_cast<uint64_t*>(&value);
            result.sign = (bits >> 63) & 1;
            result.exponent = (bits >> 52) & 0x7FF;
            result.mantissa = static_cast<uint64_t>(bits & 0xFFFFFFFFFFFFF);
        }
        return result;
    }

    static float compose_single(const IEEE754Components& comp) {
        uint32_t bits = (comp.sign << 31) | (comp.exponent << 23) | comp.mantissa;
        return *reinterpret_cast<float*>(&bits);
    }

    static double compose_double(const IEEE754DoubleComponents& comp) {
        uint64_t bits = (static_cast<uint64_t>(comp.sign) << 63) |
                        (static_cast<uint64_t>(comp.exponent) << 52) |
                        (comp.mantissa & 0xFFFFFFFFFFFFF);
        return *reinterpret_cast<double*>(&bits);
    }

    static bool has_precision_loss(float single_value, double double_value) {
        float back_to_single = static_cast<float>(double_value);
        return std::abs(static_cast<double>(back_to_single) - double_value) > 1e-7;
    }
};

} // namespace railcore