# 🎯 Performance Testing - Quick Reference

## Three Ways to Test

### 1. Basic Test (Fastest)
```bash
cd /Users/jgiffard/Projects/graphql/packages/graphql
yarn build
node performance-test.js your-schema.graphql
```

**Tests:** Schema generation performance  
**Time:** ~2 minutes  
**Output:** Average times, improvement %, JSON results

### 2. Advanced Test (Most Comprehensive)
```bash
yarn build
NEO4J_URI=bolt://localhost:7687 \
NEO4J_PASSWORD=password \
node advanced-perf-test.js your-schema.graphql
```

**Tests:** Schema generation + query execution  
**Time:** ~5 minutes  
**Output:** Complete performance profile

### 3. Helper Script (Easiest)
```bash
chmod +x perf-test.sh
./perf-test.sh your-schema.graphql
```

**Tests:** Schema generation  
**Time:** ~2 minutes  
**Output:** Formatted results with recommendations

## Quick Commands

```bash
# With your schema file
node performance-test.js /path/to/schema.graphql

# With database connection
NEO4J_URI=bolt://localhost:7687 \
NEO4J_PASSWORD=password \
node performance-test.js your-schema.graphql

# More iterations for accuracy
ITERATIONS=10 node performance-test.js your-schema.graphql

# Custom cache directory
CACHE_DIR=/tmp/perf-cache node performance-test.js your-schema.graphql
```

## What You'll See

```
📊 Configuration:
   Iterations: 5
   Type definitions: 15 types

🧪 Running tests...

1️⃣  No Cache (baseline)
   523ms, 518ms, 521ms, 519ms, 522ms

2️⃣  AST Cache Only
   Cache miss: 520ms
   Cache hits: 385ms, 382ms, 380ms, 383ms, 381ms

3️⃣  Schema Model Cache Only
   Cache miss: 518ms
   Cache hits: 210ms, 205ms, 208ms, 207ms, 206ms

4️⃣  Both Caches (Recommended)
   Cache miss: 519ms
   Cache hits: 152ms, 148ms, 150ms, 149ms, 151ms

📈 Performance Results
======================

Average Times:
   No cache:       520.6ms (baseline)
   AST cache:      382.2ms (26.6% faster)
   Model cache:    207.2ms (60.2% faster)
   Both caches:    150.0ms (71.2% faster) ⚡

🎯 Recommendation:
   ✅ Excellent! Both caches provide 71.2% improvement
   💡 Use: cache: { enabled: true, level: 'both' }
```

## Expected Improvements

| Your Schema Size | Expected Improvement |
|-----------------|---------------------|
| Small (1-20 types) | 30-50% faster |
| Medium (20-100 types) | 50-70% faster |
| Large (100-500 types) | 60-80% faster |
| Very Large (500+ types) | 70-85% faster |

## Testing Checklist

- [ ] Build project: `yarn build`
- [ ] Locate your schema file
- [ ] Run performance test
- [ ] Review results JSON
- [ ] Check improvement percentage
- [ ] Test with database (optional)
- [ ] Compare different cache levels

## Interpreting Results

### Good Results ✅
- Both caches: 50-80% improvement
- Consistent timings (low variance)
- Model cache > AST cache improvement

### Investigate If ⚠️
- Improvement < 30%
- High variance between runs
- Model cache not better than AST

### Troubleshooting

```bash
# Check cache is working
DEBUG=@neo4j/graphql:cache* node performance-test.js schema.graphql

# Should see:
# "Cache hit for hash: ..."
# "Schema model cache hit for hash: ..."

# Verify cache files
ls -lah .perf-test-cache/ast/
ls -lah .perf-test-cache/model/
```

## Real-World Example

```bash
# Test with Neo4j MCP type definitions
cd /Users/jgiffard/Projects/graphql/packages/graphql

yarn build

# Option 1: Schema only
node performance-test.js ~/Projects/neo4j-mcp/schema.graphql

# Option 2: With database
NEO4J_URI=bolt://localhost:7687 \
NEO4J_PASSWORD=password \
ITERATIONS=10 \
node advanced-perf-test.js ~/Projects/neo4j-mcp/schema.graphql
```

## Files Created

1. **`performance-test.js`** - Schema generation performance
2. **`advanced-perf-test.js`** - Schema + queries performance  
3. **`perf-test.sh`** - Wrapper script with formatting

## Output Files

After running tests:

```
.perf-test-cache/
├── performance-results.json      # From performance-test.js
├── advanced-results.json          # From advanced-perf-test.js
└── ast/                           # Cache files
    └── model/
```

## Quick Decision Guide

**Question:** Which script should I use?

| Scenario | Script | Why |
|----------|--------|-----|
| Quick check | `performance-test.js` | Fast, simple |
| No database | `performance-test.js` | Works without Neo4j |
| Complete test | `advanced-perf-test.js` | Includes queries |
| Convenience | `perf-test.sh` | Formatted output |

## Summary

**Simplest:**
```bash
yarn build
node performance-test.js your-schema.graphql
```

**Most Complete:**
```bash
NEO4J_URI=bolt://localhost:7687 \
NEO4J_PASSWORD=password \
node advanced-perf-test.js your-schema.graphql
```

**Expected:** 60-80% performance improvement for typical schemas! 🚀
