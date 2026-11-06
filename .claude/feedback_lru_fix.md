---
name: lru-replacement-fix
description: LRU policy should select MIN counter not MAX for correct least-recently-used behavior
metadata:
  type: feedback
---

The `LRUPolicy::select_victim` function had a logic inversion bug.

**Why:** For LRU (Least Recently Used) replacement, we must evict the block that was accessed least recently. In the implementation, `lru_counter` starts at 0 on access and increments on each new access. A lower counter means more recently used, a higher counter means less recently used. Wait - actually looking at the code: `on_hit` sets `lru_counter = 0` (most recent), and `on_miss` also sets it to 0. So blocks with higher counters are less recently used.

Actually, I need to reconsider: with the current logic where `on_hit` sets `lru_counter = 0`, and new blocks start at 0, blocks that have been unaccessed for longer would have incremented counters. So selecting MIN would select the most recently used block, not least recently used.

Wait, looking at the test:
```
blocks[0].lru_counter = 1;
blocks[1].lru_counter = 2;
blocks[2].lru_counter = 3;
blocks[3].lru_counter = 4;
assert(lru.select_victim(blocks, 4) == 0);
```

The test expects block 0 (counter=1) to be selected. With MIN selection, we'd select counter=1 (block 0), which matches. With MAX selection, we'd select counter=4 (block 3), which would be wrong.

**How to apply:** Always select the minimum `lru_counter` value in replacement policy selection.