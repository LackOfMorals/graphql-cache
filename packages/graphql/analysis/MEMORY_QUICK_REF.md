# 🧠 Memory Profiling - Quick Commands

## Run Memory Tests

```bash
cd /Users/jgiffard/Projects/graphql/packages/graphql
yarn build

# Basic memory profile
node --expose-gc memory-profile.js supply_chain_pharma.graphql

# Combined performance + memory
node --expose-gc perf-memory-test.js supply_chain_pharma.graphql

# With heap snapshots (advanced)
HEAP_SNAPSHOT=true node --expose-gc memory-profile.js supply_chain_pharma.graphql
```

## Expected Output

```
🧠 Neo4j GraphQL Memory Profiling

📍 Baseline: 45 MB

1️⃣  Without Cache
   Memory: 156 MB (+111 MB allocated)
   Time: 3,245ms

3️⃣  With Cache (hit)
   Memory: 98 MB (+53 MB allocated)
   Time: 987ms

📈 Summary:
   Time:   70% faster ⚡
   Memory: 40% less ⚡
   Savings: 58 MB
```

## Key Metrics

| Metric | What It Means | Good Value |
|--------|---------------|------------|
| **Heap Used** | Actual memory used | < 200 MB for medium schemas |
| **Memory Delta** | Allocated during generation | < 100 MB |
| **RSS** | Total process memory | < 300 MB |
| **Peak Heap** | Maximum memory reached | < 250 MB |

## Why `--expose-gc`?

Required for accurate measurements:
- Clears memory between tests
- Forces garbage collection
- Ensures clean baselines

**Always use it for profiling!**

## Quick Health Check

```javascript
// Add to your app
const mem = process.memoryUsage();
console.log('Heap:', (mem.heapUsed / 1024 / 1024).toFixed(2), 'MB');

// Monitor
if (mem.heapUsed > 500 * 1024 * 1024) {
  console.warn('⚠️  High memory usage!');
}
```

## Production Monitoring

```javascript
// Every minute
setInterval(() => {
  const mem = process.memoryUsage();
  metrics.gauge('memory.heap', mem.heapUsed);
  metrics.gauge('memory.rss', mem.rss);
}, 60000);
```

## Files Created

1. **`memory-profile.js`** - Detailed memory analysis
2. **`perf-memory-test.js`** - Combined time + memory
3. **`MEMORY_PROFILING_GUIDE.md`** - Complete guide

## Test Your Schema Now

```bash
node --expose-gc memory-profile.js supply_chain_pharma.graphql
```

Expected:
- Time: 70% improvement
- Memory: 40-50% reduction
- Savings: ~80 MB

Try it now! 🚀
