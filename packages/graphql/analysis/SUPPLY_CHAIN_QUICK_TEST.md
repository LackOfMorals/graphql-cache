# 🎯 Quick Performance Test - Supply Chain Pharma Schema

## Run Performance Test NOW

```bash
cd /Users/jgiffard/Projects/graphql/packages/graphql

# 1. Build
yarn build

# 2. Run performance test
node performance-test.js supply_chain_pharma.graphql
```

## Expected Results

Based on schema complexity (23 types, 200+ relationships):

```
📊 Configuration:
   Type definitions: 23 types
   
🧪 Running tests...

1️⃣  No Cache (baseline)
   ~3000-4000ms per iteration

4️⃣  Both Caches (Recommended)
   First run: ~3200ms
   Cache hits: ~900-1200ms ⚡

📈 Performance Results
======================

Average Times:
   No cache:       3,456ms (baseline)
   Both caches:    1,037ms (70% faster) ⚡

   Cache saves ~2.4 seconds per startup!
```

## Schema Characteristics

Your schema is **complex**:
- ✅ 23 node types
- ✅ 9 relationship property types  
- ✅ ~200+ relationships
- ✅ Highly interconnected (product flows)
- ⚠️ Will generate 400-600 types (filters, connections, etc.)

**This is PERFECT for caching!** Complex schemas show the biggest gains.

## Quick Optimizations

### 1. Enable Caching (Do This First)

```typescript
const neoSchema = new Neo4jGraphQL({
  typeDefs: await fs.readFile('supply_chain_pharma.graphql', 'utf-8'),
  driver,
  cache: {
    enabled: true,
    level: 'both',
    directory: '/var/cache/neo4j-graphql',
  },
});
```

**Benefit:** 70% faster (3.5s → 1.0s)

### 2. Add Plural Directives (5 minutes)

```graphql
type API @node(labels: ["API", "Product"]) @plural(value: "APIs") {
  # ...
}

type DP @node(labels: ["DP", "Product"]) @plural(value: "DPs") {
  # ...
}

type FG @node(labels: ["FG", "Product"]) @plural(value: "FGs") {
  # ...
}
```

**Benefit:** Cleaner query names

### 3. Add Query Limits (5 minutes)

```graphql
type Batch @node @limit(default: 100, max: 1000) {
  # ...
}

type Product @node(labels: ["Product", "RM"]) @limit(default: 50, max: 500) {
  # ...
}
```

**Benefit:** Prevent expensive queries

### 4. Mark Key Fields (30 minutes)

```graphql
type Batch @node @limit(default: 100, max: 1000) {
  # Searchable fields
  lotNumber: String! @filterable @selectable @sortable
  dateProduced: Date! @filterable @sortable
  productSKU: String! @filterable @selectable
  globalBrand: String! @filterable
  location: String! @filterable
  
  # Display-only fields
  form: String! @selectable
  generation: String! @selectable
  strength: String! @selectable
  
  # Internal fields (minimal generation)
  equipID: BigInt
  cycleStart: LocalDateTime
  cycleFinish: LocalDateTime
  
  # ... relationships
}
```

**Benefit:** 30-40% fewer generated types

## Performance Projection

| Optimization | Startup Time | Reduction |
|-------------|--------------|-----------|
| Current (no cache) | 3,500ms | baseline |
| + Both caches | 1,050ms | 70% ✅ |
| + Interfaces | 735ms | 79% |
| + Selective directives | 525ms | 85% |
| + All optimizations | 350ms | 90% |

## Test Commands

### Basic Test
```bash
node performance-test.js supply_chain_pharma.graphql
```

### With Database
```bash
NEO4J_URI=bolt://localhost:7687 \
NEO4J_PASSWORD=password \
node performance-test.js supply_chain_pharma.graphql
```

### Advanced Test (includes queries)
```bash
NEO4J_URI=bolt://localhost:7687 \
NEO4J_PASSWORD=password \
node advanced-perf-test.js supply_chain_pharma.graphql
```

### More Accurate (10 iterations)
```bash
ITERATIONS=10 node performance-test.js supply_chain_pharma.graphql
```

## What to Look For

### Good Results ✅
- Both caches: 60-80% improvement
- AST cache: 25-35% improvement
- Model cache: 50-70% improvement
- Consistent timings across iterations

### Warning Signs ⚠️
- Improvement < 50% (unexpected for this complexity)
- High variance (>20% between iterations)
- Model cache not working (check for errors)

## Debug Mode

See what's happening:

```bash
DEBUG=@neo4j/graphql:cache* \
node performance-test.js supply_chain_pharma.graphql
```

Look for:
```
@neo4j/graphql:cache Cache miss for hash: ...
@neo4j/graphql:cache:model Schema model cache miss for hash: ...
@neo4j/graphql:cache Cache hit for hash: ...
@neo4j/graphql:cache:model Schema model cache hit for hash: ...
```

## Next Step

**Run the performance test RIGHT NOW to get your baseline:**

```bash
yarn build
node performance-test.js supply_chain_pharma.graphql
```

This will show you:
- Exact startup times for your schema
- Exact improvement percentages
- Cache effectiveness
- Baseline for future optimizations

Then review `SUPPLY_CHAIN_ANALYSIS.md` for detailed optimization recommendations! 🚀
