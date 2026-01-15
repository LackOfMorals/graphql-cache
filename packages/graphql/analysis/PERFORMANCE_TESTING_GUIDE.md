# 🚀 Performance Testing Guide - Real Neo4j GraphQL Setup

## Quick Start

Test with your actual type definitions:

```bash
cd /Users/jgiffard/Projects/graphql/packages/graphql

# Build first
yarn build

# Run performance test
node performance-test.js path/to/your/schema.graphql
```

## Testing Options

### Option 1: With Your Schema File

```bash
# Point to your actual GraphQL schema file
node performance-test.js ../../your-schema.graphql

# Or use absolute path
node performance-test.js /path/to/your/typedefs.graphql
```

### Option 2: With Inline TypeDefs

```bash
# Set typedefs as environment variable
TYPEDEFS="$(cat your-schema.graphql)" node performance-test.js
```

### Option 3: With Neo4j Database Connection

For the most realistic test (includes database validation):

```bash
NEO4J_URI=bolt://localhost:7687 \
NEO4J_USER=neo4j \
NEO4J_PASSWORD=your-password \
node performance-test.js your-schema.graphql
```

### Option 4: Custom Iterations and Cache Directory

```bash
# Run 10 iterations for more accurate results
ITERATIONS=10 \
CACHE_DIR=/tmp/cache-test \
node performance-test.js your-schema.graphql
```

## Expected Output

```
🚀 Neo4j GraphQL Cache Performance Test
=========================================

📖 Loading type definitions from: your-schema.graphql

📊 Configuration:
   Iterations: 5
   Cache directory: .perf-test-cache
   Database: bolt://localhost:7687
   Type definitions: 15 types

🧪 Running tests...

1️⃣  No Cache (baseline)
   Iteration 1/5... 523ms
   Iteration 2/5... 518ms
   Iteration 3/5... 521ms
   Iteration 4/5... 519ms
   Iteration 5/5... 522ms

2️⃣  AST Cache Only
   First run (cache miss):
   520ms
   Subsequent runs (cache hit):
   Iteration 1/5... 385ms
   Iteration 2/5... 382ms
   Iteration 3/5... 380ms
   Iteration 4/5... 383ms
   Iteration 5/5... 381ms

3️⃣  Schema Model Cache Only
   First run (cache miss):
   518ms
   Subsequent runs (cache hit):
   Iteration 1/5... 210ms
   Iteration 2/5... 205ms
   Iteration 3/5... 208ms
   Iteration 4/5... 207ms
   Iteration 5/5... 206ms

4️⃣  Both Caches (Recommended)
   First run (cache miss):
   519ms
   Subsequent runs (cache hit):
   Iteration 1/5... 152ms
   Iteration 2/5... 148ms
   Iteration 3/5... 150ms
   Iteration 4/5... 149ms
   Iteration 5/5... 151ms

   📊 Cache Stats:
      AST: 1 entries (8.45 KB)
      Model: 1 entries (24.32 KB)


📈 Performance Results
======================

Average Times:
   No cache:       520.6ms (baseline)
   AST cache:      382.2ms (26.6% faster)
   Model cache:    207.2ms (60.2% faster)
   Both caches:    150.0ms (71.2% faster) ⚡

Min/Max Times:
   No cache:       518ms - 523ms
   AST cache:      380ms - 385ms
   Model cache:    205ms - 210ms
   Both caches:    148ms - 152ms

🎯 Recommendation:
   ✅ Excellent! Both caches provide 71.2% improvement
   💡 Use: cache: { enabled: true, level: 'both' }

📝 Export Results:
   Results saved to: .perf-test-cache/performance-results.json

✅ Performance test complete!
```

## Analyzing Results

### Results JSON File

The test creates a detailed JSON file with all results:

```bash
cat .perf-test-cache/performance-results.json
```

Example output:
```json
{
  "timestamp": "2024-01-15T10:30:00.000Z",
  "config": {
    "iterations": 5,
    "cacheDir": ".perf-test-cache"
  },
  "results": {
    "noCache": {
      "avg": 520.6,
      "min": 518,
      "max": 523,
      "all": [523, 518, 521, 519, 522]
    },
    "bothCaches": {
      "avg": 150.0,
      "min": 148,
      "max": 152,
      "all": [152, 148, 150, 149, 151]
    }
  },
  "improvement": {
    "astCache": "26.6%",
    "modelCache": "60.2%",
    "bothCaches": "71.2%"
  }
}
```

## Testing Your Actual Schema

### Step 1: Locate Your Type Definitions

Find your GraphQL schema file, for example:
```
/path/to/your/project/schema.graphql
```

### Step 2: Run Performance Test

```bash
cd /Users/jgiffard/Projects/graphql/packages/graphql

# Build the project
yarn build

# Run performance test with your schema
node performance-test.js /path/to/your/project/schema.graphql
```

### Step 3: Review Results

The script will:
- ✅ Test with no cache (baseline)
- ✅ Test with AST cache only
- ✅ Test with schema model cache only
- ✅ Test with both caches
- ✅ Calculate average, min, max for each
- ✅ Show percentage improvement
- ✅ Save detailed results to JSON

## With Database Connection

For the most realistic performance test:

```bash
# Start Neo4j (if not running)
docker run -d \
  --name neo4j-perf-test \
  -p 7687:7687 \
  -p 7474:7474 \
  -e NEO4J_AUTH=neo4j/password \
  neo4j:latest

# Wait for startup
sleep 10

# Run performance test
NEO4J_URI=bolt://localhost:7687 \
NEO4J_PASSWORD=password \
node performance-test.js your-schema.graphql
```

This tests the complete flow including database validation.

## Comparing Different Schemas

Test multiple schemas to see how cache benefits scale:

```bash
# Small schema
node performance-test.js small-schema.graphql > results-small.txt

# Medium schema  
node performance-test.js medium-schema.graphql > results-medium.txt

# Large schema
node performance-test.js large-schema.graphql > results-large.txt

# Compare results
cat results-*.txt
```

## Advanced: Continuous Performance Monitoring

### Create a Benchmark Script

```bash
#!/bin/bash
# benchmark.sh

SCHEMAS=(
    "schemas/users.graphql"
    "schemas/products.graphql"
    "schemas/orders.graphql"
)

for schema in "${SCHEMAS[@]}"; do
    echo "Testing $schema..."
    node performance-test.js "$schema"
    echo ""
done
```

### Run Regularly

```bash
# Daily benchmark
crontab -e

# Add:
0 2 * * * cd /path/to/project && ./benchmark.sh > benchmark-results.txt
```

## Interpreting Results

### Expected Improvements by Schema Size

| Schema Size | No Cache | AST Cache | Model Cache | Both |
|------------|----------|-----------|-------------|------|
| Small (1-10 types) | 100ms | 80ms (20%) | 60ms (40%) | 50ms (50%) |
| Medium (10-100 types) | 500ms | 350ms (30%) | 200ms (60%) | 150ms (70%) |
| Large (100+ types) | 2000ms | 1400ms (30%) | 800ms (60%) | 600ms (70%) |
| Very Large (500+ types) | 8000ms | 5600ms (30%) | 3200ms (60%) | 2400ms (70%) |

### What Good Results Look Like

✅ **Good:**
- Both caches: 50-80% faster
- Consistent timings across iterations
- Model cache significantly better than AST

⚠️ **Investigate if:**
- Both caches < 30% improvement (check cache is working)
- High variance between iterations (system load?)
- Model cache not much better than AST (deserialization issue?)

## Troubleshooting

### Performance Lower Than Expected

1. **Check cache is actually being used:**
   ```bash
   DEBUG=@neo4j/graphql:cache* node performance-test.js your-schema.graphql
   ```
   Look for "Cache hit" messages

2. **Verify cache files exist:**
   ```bash
   ls -lah .perf-test-cache/ast/
   ls -lah .perf-test-cache/model/
   ```

3. **Check schema complexity:**
   Small schemas show less benefit (overhead vs gain)

4. **System load:**
   Run tests when system is idle for consistent results

### Database Connection Issues

If you get database errors:

```bash
# Test without database (schema generation only)
unset NEO4J_URI
node performance-test.js your-schema.graphql
```

### Memory Issues with Large Schemas

For very large schemas:

```bash
# Increase Node.js memory
node --max-old-space-size=4096 performance-test.js large-schema.graphql
```

## Real-World Example

Let's say you have Neo4j MCP server type definitions:

```bash
cd /Users/jgiffard/Projects/graphql/packages/graphql

# Find your actual schema
SCHEMA_PATH="/path/to/neo4j-mcp/schema.graphql"

# Run performance test
NEO4J_URI=bolt://localhost:7687 \
NEO4J_PASSWORD=password \
ITERATIONS=10 \
node performance-test.js "$SCHEMA_PATH"
```

This will show you exactly how much faster your production startup will be!

## Exporting Results for Reports

```bash
# Run test and save output
node performance-test.js your-schema.graphql | tee performance-report.txt

# Results JSON is also saved
cat .perf-test-cache/performance-results.json | jq .
```

## Compare Before/After Deployment

```bash
# Before deployment (no cache)
git checkout main
yarn build
node performance-test.js your-schema.graphql > before.txt

# After deployment (with cache)
git checkout your-cache-branch
yarn build  
node performance-test.js your-schema.graphql > after.txt

# Compare
echo "Before:" && cat before.txt | grep "Both caches:"
echo "After:" && cat after.txt | grep "Both caches:"
```

## Integration with CI/CD

### GitHub Actions Example

```yaml
name: Performance Test

on: [pull_request]

jobs:
  performance:
    runs-on: ubuntu-latest
    
    services:
      neo4j:
        image: neo4j:latest
        env:
          NEO4J_AUTH: neo4j/password
        ports:
          - 7687:7687
          
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: '20'
          
      - name: Install dependencies
        run: yarn install
        
      - name: Build
        run: yarn build
        
      - name: Run performance test
        run: |
          cd packages/graphql
          NEO4J_URI=bolt://localhost:7687 \
          NEO4J_PASSWORD=password \
          node performance-test.js ../../schema.graphql
          
      - name: Upload results
        uses: actions/upload-artifact@v3
        with:
          name: performance-results
          path: packages/graphql/.perf-test-cache/performance-results.json
```

## Summary

**Test your real schema:**
```bash
yarn build
node performance-test.js /path/to/your/schema.graphql
```

**With database:**
```bash
NEO4J_URI=bolt://localhost:7687 \
NEO4J_PASSWORD=password \
node performance-test.js your-schema.graphql
```

**Check results:**
```bash
cat .perf-test-cache/performance-results.json
```

This will give you **exact performance metrics** for your specific GraphQL schema! 🎯
