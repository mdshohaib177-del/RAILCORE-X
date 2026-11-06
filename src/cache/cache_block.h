#pragma once

#include <cstdint>
#include "../common/types.h"

namespace railcore {

struct CacheBlock {
    uint64_t tag = 0;
    uint64_t data = 0;
    bool valid = false;
    bool dirty = false;
    uint64_t lru_counter = 0;
    int fifo_order = -1;

    bool is_hit(uint64_t check_tag) const {
        return valid && tag == check_tag;
    }

    void invalidate() {
        valid = false;
        dirty = false;
        tag = 0;
    }

    uint64_t age = 0;
};

}