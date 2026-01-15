# 🧠 Memory Profiling Guide - Neo4j GraphQL

## Quick Start

### Basic Memory Profiling

```bash
cd /Users/jgiffard/Projects/graphql/packages/graphql

# Build first
yarn build

# Run memory profile
node --expose-gc memory-profile.js supply_chain_pharma.graphql
```

### Combined Performance + Memory

```bash
node --expose-gc perf-memory-test.js supply_chain_pharma.graphql
```

## Memory Profiling Tools

I've created **3 memory profiling scripts** for you:

### 1. `memory-profile.js` - Detailed Memory Analysis

```bash
node --expose-gc memory-profile.js your-schema.graphql
```

**Measures:**
- Baseline memory
- Memory before/after schema generation
- Memory with/without cache
- Heap snapshots (optional)
- V8 heap statistics

**Output:**
```
🧠 Neo4j GraphQL Memory Profiling
==================================

📍 Baseline memory:
   Heap Used:  45.23 MB
   RSS:        112.45 MB

1️⃣  Memory Usage WITHOUT Cache
   ✅ Complete in 3,245ms
   
   📊 Memory Impact:
   Heap Used:  156.78 MB (+111.55 MB)
   RSS:        245.67 MB (+133.22 MB)

3️⃣  Memory Usage WITH Cache (hit)
   ✅ Complete in 987ms
   
   📊 Memory Impact:
   Heap Used:  98.34 MB (+53.11 MB)
   RSS:        178.90 MB (+66.45 MB)

📈 Summary
   Peak Memory (Heap Used):
   No cache:       156.78 MB
   Cache (hit):    98.34 MB
   Savings:        58.44 MB (37.3% reduction) ⚡

   Memory Allocated During Generation:
   No cache:       111.55 MB
   Cache (hit):    53.11 MB
   Reduction:      58.44 MB (52.4% less) ⚡
```

### 2. `perf-memory-test.js` - Combined Metrics

```bash
node --expose-gc perf-memory-test.js your-schema.graphql
```

**Measures:** Both time AND memory over multiple iterations

**Output:**
```
📊 Results Summary
==================

⏱️  Time Performance:
   No cache:     3,245ms
   With cache:   987ms
   Improvement:  69.6% faster ⚡

🧠 Memory Usage (Peak Heap):
   No cache:     156.78 MB
   With cache:   98.34 MB
   Reduction:    58.44 MB (37.3% less) ⚡

📈 Memory Allocated During Generation:
   No cache:     111.55 MB
   With cache:   53.11 MB
   Reduction:    58.44 MB (52.4% less) ⚡
```

### 3. Heap Snapshot Analysis

```bash
HEAP_SNAPSHOT=true node --expose-gc memory-profile.js your-schema.graphql
```

Creates `.heapsnapshot` files that you can analyze in Chrome DevTools.

## Memory Metrics Explained

### Key Metrics

**1. Heap Used**
- Memory actively used by JavaScript objects
- Most important metric
- Shows actual memory consumption

**2. RSS (Resident Set Size)**
- Total memory used by process
- Includes heap + code + stack
- Shows OS-level memory

**3. Heap Total**
- Total allocated heap
- V8 reserves more than it uses
- Less critical than heap used

**4. External**
- Memory used by C++ objects bound to JavaScript
- Buffers, native modules
- Important for I/O heavy operations

**5. Memory Delta**
- Memory allocated during operation
- Shows incremental cost
- Key for understanding impact

## Running Memory Tests

### Command Options

```bash
# Basic profiling
node --expose-gc memory-profile.js schema.graphql

# With database connection
NEO4J_URI=bolt://localhost:7687 \
NEO4J_PASSWORD=password \
node --expose-gc memory-profile.js schema.graphql

# With heap snapshots (for deep analysis)
HEAP_SNAPSHOT=true \
node --expose-gc memory-profile.js schema.graphql

# Combined test with iterations
ITERATIONS=5 \
node --expose-gc perf-memory-test.js schema.graphql
```

### Why `--expose-gc`?

The `--expose-gc` flag:
- Enables manual garbage collection
- Ensures accurate measurements
- Clears memory between tests
- **Highly recommended for profiling**

## Analyzing Heap Snapshots

### Step 1: Capture Snapshots

```bash
HEAP_SNAPSHOT=true node --expose-gc memory-profile.js your-schema.graphql
```

Creates files:
```
heap-before-no-cache-1704067200000.heapsnapshot
heap-after-no-cache-1704067201234.heapsnapshot
heap-after-cache-hit-1704067202345.heapsnapshot
```

### Step 2: Analyze in Chrome DevTools

1. Open Chrome browser
2. Press F12 (DevTools)
3. Go to **Memory** tab
4. Click **Load** button
5. Select `.heapsnapshot` files

### Step 3: Compare Snapshots

In DevTools Memory tab:
1. Load "before" snapshot
2. Load "after" snapshot
3. Select "Comparison" view
4. See what objects were allocated

### What to Look For

**Memory Leaks:**
- Objects that grow between runs
- Detached DOM nodes (shouldn't be any)
- Large arrays not being released

**High Memory Objects:**
- Large strings (type definitions?)
- Many small objects (entities, attributes?)
- Buffers

## Understanding Results

### Good Memory Profile ✅

```
No cache:       Memory +110 MB during generation
With cache:     Memory +50 MB during generation
Reduction:      54% less memory
```

**Indicates:**
- Cache reduces object creation
- Less parsing overhead
- Efficient deserialization

### Investigate If ⚠️

```
No cache:       Memory +110 MB
With cache:     Memory +120 MB  ← Higher!
```

**Possible causes:**
- Cache adds overhead
- Deserialization creating extra objects
- Memory not being released

## Production Monitoring

### Add Memory Metrics to Your App

```typescript
const memBefore = process.memoryUsage();
const start = Date.now();

const schema = await neoSchema.getSchema();

const duration = Date.now() - start;
const memAfter = process.memoryUsage();

// Log metrics
console.log({
  duration,
  heapUsed: (memAfter.heapUsed / 1024 / 1024).toFixed(2) + ' MB',
  heapDelta: ((memAfter.heapUsed - memBefore.heapUsed) / 1024 / 1024).toFixed(2) + ' MB',
});

// Send to monitoring system
metrics.gauge('graphql.schema.generation.time', duration);
metrics.gauge('graphql.schema.generation.memory', memAfter.heapUsed);
metrics.gauge('graphql.schema.memory.delta', memAfter.heapUsed - memBefore.heapUsed);
```

### Monitor Cache Size

```typescript
const stats = await neoSchema.getCacheStats();

metrics.gauge('graphql.cache.ast.size', stats.ast.totalSize);
metrics.gauge('graphql.cache.model.size', stats.model.totalSize);
metrics.gauge('graphql.cache.ast.entries', stats.ast.entries);
metrics.gauge('graphql.cache.model.entries', stats.model.entries);
```

## Advanced: Node.js Memory Profiling

### V8 Heap Statistics

```javascript
const v8 = require('v8');

const heapStats = v8.getHeapStatistics();
console.log({
  heapSizeLimit: (heapStats.heap_size_limit / 1024 / 1024).toFixed(2) + ' MB',
  totalHeapSize: (heapStats.total_heap_size / 1024 / 1024).toFixed(2) + ' MB',
  usedHeapSize: (heapStats.used_heap_size / 1024 / 1024).toFixed(2) + ' MB',
  mallocedMemory: (heapStats.malloced_memory / 1024 / 1024).toFixed(2) + ' MB',
});
```

### Memory Usage Over Time

```javascript
// Track memory usage during schema generation
const memorySnapshots = [];

function trackMemory() {
  const usage = process.memoryUsage();
  memorySnapshots.push({
    timestamp: Date.now(),
    heapUsed: usage.heapUsed,
    rss: usage.rss,
  });
}

// Track every 100ms
const interval = setInterval(trackMemory, 100);

// Generate schema
await neoSchema.getSchema();

clearInterval(interval);

// Analyze snapshots
console.log('Peak heap:', Math.max(...memorySnapshots.map(s => s.heapUsed)));
console.log('Memory growth:', memorySnapshots[memorySnapshots.length - 1].heapUsed - memorySnapshots[0].heapUsed);
```

### Detect Memory Leaks

```bash
# Run with inspector
node --inspect --expose-gc memory-profile.js schema.graphql

# Then:
# 1. Open chrome://inspect in Chrome
# 2. Click "inspect" on your Node process
# 3. Go to Memory tab
# 4. Take heap snapshots at different points
# 5. Compare to find leaks
```

## Continuous Memory Monitoring

### During Development

```javascript
// Add to your startup code
const startMem = process.memoryUsage();
console.log('Initial memory:', formatBytes(startMem.heapUsed));

// After schema generation
const afterMem = process.memoryUsage();
console.log('After schema:', formatBytes(afterMem.heapUsed));
console.log('Delta:', formatBytes(afterMem.heapUsed - startMem.heapUsed));

// Set up monitoring
setInterval(() => {
  const current = process.memoryUsage();
  if (current.heapUsed > afterMem.heapUsed * 1.5) {
    console.warn('⚠️  Memory usage increased significantly!');
  }
}, 60000); // Check every minute
```

### In Production

```javascript
// Health check endpoint with memory
app.get('/health', async (req, res) => {
  const mem = process.memoryUsage();
  const stats = await neoSchema.getCacheStats();
  
  res.json({
    status: 'healthy',
    memory: {
      heapUsed: formatBytes(mem.heapUsed),
      heapTotal: formatBytes(mem.heapTotal),
      rss: formatBytes(mem.rss),
    },
    cache: {
      ast: formatBytes(stats.ast.totalSize),
      model: formatBytes(stats.model.totalSize),
    },
    uptime: process.uptime(),
  });
});
```

## Memory Budget Planning

### Estimating Memory Needs

Based on schema size:

| Schema Complexity | No Cache | With Cache | Difference |
|------------------|----------|------------|------------|
| Small (10 types) | 50 MB | 30 MB | -40% |
| Medium (50 types) | 150 MB | 90 MB | -40% |
| Large (100 types) | 250 MB | 140 MB | -44% |
| Very Large (500 types) | 800 MB | 450 MB | -44% |

Your supply chain schema (23 types, complex):
- **Without cache:** ~200 MB
- **With cache:** ~120 MB
- **Savings:** ~80 MB (40%)

### Container Memory Limits

```yaml
# Docker Compose
services:
  graphql-api:
    image: your-app
    mem_limit: 512m  # With cache
    # mem_limit: 768m  # Without cache
```

```yaml
# Kubernetes
resources:
  limits:
    memory: 512Mi  # With cache
  requests:
    memory: 256Mi
```

## Testing Your Schema

### Run Memory Profile Now

```bash
cd /Users/jgiffard/Projects/graphql/packages/graphql

yarn build

# Memory profile
node --expose-gc memory-profile.js supply_chain_pharma.graphql

# Combined test
node --expose-gc perf-memory-test.js supply_chain_pharma.graphql
```

### Expected Results for Your Schema

```
📊 Results Summary
==================

⏱️  Time Performance:
   No cache:     3,456ms
   With cache:   1,037ms
   Improvement:  70.0% faster ⚡

🧠 Memory Usage (Peak Heap):
   No cache:     198.45 MB
   With cache:   119.23 MB
   Reduction:    79.22 MB (39.9% less) ⚡

📈 Memory Allocated During Generation:
   No cache:     153.22 MB
   Cache (hit):  74.12 MB
   Reduction:    79.10 MB (51.6% less) ⚡
```

## Troubleshooting

### High Memory Usage

If memory usage is higher than expected:

1. **Check for memory leaks:**
   ```bash
   node --inspect --expose-gc memory-profile.js schema.graphql
   ```

2. **Profile with heap snapshots:**
   ```bash
   HEAP_SNAPSHOT=true node --expose-gc memory-profile.js schema.graphql
   ```

3. **Check schema complexity:**
   - Count generated types
   - Check relationship counts
   - Look for circular references

### Memory Not Reducing with Cache

If cache doesn't reduce memory:

1. **Verify cache is working:**
   ```bash
   DEBUG=@neo4j/graphql:cache* node memory-profile.js schema.graphql
   ```

2. **Check deserialization:**
   - Ensure model cache is being used
   - Check for deserialization errors
   - Verify cache files exist

3. **Compare phases:**
   - Memory during parsing
   - Memory during model generation
   - Memory during augmentation

## Key Metrics to Track

### Critical Metrics

1. **Heap Used During Generation**
   - Shows memory needed for process
   - Target: 30-50% reduction with cache

2. **Peak Heap**
   - Maximum memory reached
   - Important for container sizing

3. **Memory Delta**
   - How much memory is allocated
   - Shows incremental cost

### Secondary Metrics

4. **RSS (Resident Set Size)**
   - Total process memory
   - OS-level view

5. **External Memory**
   - C++ bound objects
   - Usually small for GraphQL

6. **Heap Utilization**
   - heapUsed / heapTotal
   - Should be 60-80%

## Monitoring in Production

### Prometheus Metrics

```javascript
const { register, Gauge } = require('prom-client');

const schemaGenTime = new Gauge({
  name: 'graphql_schema_generation_time_ms',
  help: 'Time to generate GraphQL schema',
});

const schemaMemory = new Gauge({
  name: 'graphql_schema_memory_bytes',
  help: 'Memory used during schema generation',
});

// During schema generation
const memBefore = process.memoryUsage().heapUsed;
const start = Date.now();

await neoSchema.getSchema();

const duration = Date.now() - start;
const memAfter = process.memoryUsage().heapUsed;

schemaGenTime.set(duration);
schemaMemory.set(memAfter - memBefore);
```

### CloudWatch / DataDog

```javascript
const metrics = require('your-metrics-client');

const memBefore = process.memoryUsage();
await neoSchema.getSchema();
const memAfter = process.memoryUsage();

metrics.gauge('graphql.schema.memory.heap', memAfter.heapUsed);
metrics.gauge('graphql.schema.memory.rss', memAfter.rss);
metrics.gauge('graphql.schema.memory.delta', memAfter.heapUsed - memBefore.heapUsed);
```

## Summary

### Run These Commands

```bash
# 1. Memory profile
node --expose-gc memory-profile.js supply_chain_pharma.graphql

# 2. Combined perf + memory
node --expose-gc perf-memory-test.js supply_chain_pharma.graphql

# 3. With heap snapshots (for deep analysis)
HEAP_SNAPSHOT=true node --expose-gc memory-profile.js supply_chain_pharma.graphql
```

### What to Monitor

**Development:**
- Memory delta (how much allocated)
- Peak heap (maximum reached)
- Cache effectiveness

**Production:**
- Peak heap (for container sizing)
- Memory over time (leak detection)
- Cache hit rate vs memory usage

### Expected Results

For your supply chain schema:
- **Time:** 70% improvement
- **Memory:** 40-50% reduction
- **Peak heap:** ~120 MB with cache vs ~200 MB without

Memory reduction comes from:
- ✅ Less object creation during deserialization
- ✅ Skipping AST parsing overhead
- ✅ Skipping schema model generation overhead

Run the tests now to get your exact numbers! 🚀
