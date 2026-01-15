# Test the AST Cache

Quick guide to test the newly implemented AST cache feature.

## Quick Test

### 1. Basic Test

Create a test file: `test-cache.ts`

```typescript
import { Neo4jGraphQL } from '@neo4j/graphql';

const typeDefs = `
    type User {
        id: ID!
        name: String!
        email: String!
    }
    
    type Post {
        id: ID!
        title: String!
        content: String!
        author: User! @relationship(type: "AUTHORED", direction: IN)
    }
`;

async function testCache() {
    console.log('Test 1: First run (cache miss)');
    console.time('Schema generation - cache miss');
    
    const neoSchema1 = new Neo4jGraphQL({
        typeDefs,
        cache: {
            enabled: true,
        },
    });
    
    await neoSchema1.getSchema();
    console.timeEnd('Schema generation - cache miss');
    
    const stats1 = await neoSchema1.getCacheStats();
    console.log(`Cache: ${stats1.entries} entries (${stats1.totalSize} bytes)\n`);
    
    console.log('Test 2: Second run (cache hit)');
    console.time('Schema generation - cache hit');
    
    const neoSchema2 = new Neo4jGraphQL({
        typeDefs,
        cache: {
            enabled: true,
        },
    });
    
    await neoSchema2.getSchema();
    console.timeEnd('Schema generation - cache hit');
    
    const stats2 = await neoSchema2.getCacheStats();
    console.log(`Cache: ${stats2.entries} entries (${stats2.totalSize} bytes)\n`);
    
    // Cleanup
    await neoSchema2.clearCache();
    console.log('Cache cleared');
}

testCache().catch(console.error);
```

Run it:
```bash
npx ts-node test-cache.ts
```

Expected output:
```
Test 1: First run (cache miss)
Schema generation - cache miss: 150ms
Cache: 1 entries (2048 bytes)

Test 2: Second run (cache hit)
Schema generation - cache hit: 45ms  # <-- Much faster!
Cache: 1 entries (2048 bytes)

Cache cleared
```

### 2. Debug Mode Test

Enable debug logging to see cache operations:

```bash
DEBUG=@neo4j/graphql:cache npx ts-node test-cache.ts
```

Expected debug output:
```
@neo4j/graphql:cache Initialized ASTCache with directory: .neo4j-graphql-cache, version: 7.4.1 +0ms
@neo4j/graphql:cache Attempting to read cache from: .neo4j-graphql-cache/ast/abc123...json +2ms
@neo4j/graphql:cache Cache miss for hash: abc123... +1ms
@neo4j/graphql:cache Cache written to: .neo4j-graphql-cache/ast/abc123...json +145ms
@neo4j/graphql:cache Attempting to read cache from: .neo4j-graphql-cache/ast/abc123...json +5ms
@neo4j/graphql:cache Cache hit for hash: abc123... +8ms
```

### 3. Cache Management Test

```typescript
import { Neo4jGraphQL } from '@neo4j/graphql';

const typeDefs = `
    type User {
        id: ID!
        name: String!
    }
`;

async function testCacheManagement() {
    const neoSchema = new Neo4jGraphQL({
        typeDefs,
        cache: {
            enabled: true,
            ttl: 5000, // 5 seconds
        },
    });
    
    // Generate schema
    await neoSchema.getSchema();
    
    // Check stats
    let stats = await neoSchema.getCacheStats();
    console.log('Initial:', stats);
    
    // Wait for TTL to expire
    console.log('Waiting 6 seconds for TTL to expire...');
    await new Promise(resolve => setTimeout(resolve, 6000));
    
    // Cleanup expired entries
    const removed = await neoSchema.cleanupCache();
    console.log(`Removed ${removed} expired entries`);
    
    // Check stats again
    stats = await neoSchema.getCacheStats();
    console.log('After cleanup:', stats);
}

testCacheManagement().catch(console.error);
```

### 4. Performance Comparison Test

```typescript
import { Neo4jGraphQL } from '@neo4j/graphql';

// Generate a large schema
function generateLargeSchema(typeCount: number): string {
    let schema = '';
    for (let i = 0; i < typeCount; i++) {
        schema += `
            type Entity${i} {
                id: ID!
                name: String!
                value: Int
            }
        `;
    }
    return schema;
}

async function comparePerformance() {
    const typeDefs = generateSchema(100); // 100 types
    
    // Without cache
    console.log('Without cache:');
    console.time('No cache');
    const neoSchema1 = new Neo4jGraphQL({
        typeDefs,
        cache: { enabled: false },
    });
    await neoSchema1.getSchema();
    console.timeEnd('No cache');
    
    // With cache - first run
    console.log('\nWith cache (first run):');
    console.time('Cache miss');
    const neoSchema2 = new Neo4jGraphQL({
        typeDefs,
        cache: { enabled: true },
    });
    await neoSchema2.getSchema();
    console.timeEnd('Cache miss');
    
    // Second run - cache hit
    console.log('\nWith cache (second run):');
    console.time('Cache hit');
    const neoSchema3 = new Neo4jGraphQL({
        typeDefs,
        cache: { enabled: true },
    });
    await neoSchema3.getSchema();
    console.timeEnd('Cache hit');
    
    // Cleanup
    await neoSchema.clearCache();
}

testCacheManagement().catch(console.error);
```

## Run Unit Tests

Test the cache implementation:

```bash
# Run cache tests
npm test -- src/cache/ASTCache.test.ts

# Or with coverage
npm test -- --coverage src/cache/ASTCache.test.ts
```

## Verify Cache Files

After running tests, check the cache directory:

```bash
# List cache files
ls -la .neo4j-graphql-cache/ast/

# View cache entry
cat .neo4j-graphql-cache/ast/*.json | jq .
```

Example cache file:
```json
{
  "version": "7.4.1",
  "hash": "abc123def456...",
  "ast": "type User {\n  id: ID!\n  name: String!\n}\n",
  "timestamp": 1704067200000
}
```

## Performance Test

Test with different schema sizes:

```typescript
function generateSchema(numTypes: number): string {
    let schema = '';
    for (let i = 0; i < numTypes; i++) {
        schema += `
            type Type${i} {
                id: ID!
                field1: String!
                field2: Int!
                field3: Boolean!
            }
        `;
    }
    return schema;
}

async function benchmarkCache() {
    const sizes = [10, 50, 100, 500];
    
    for (const size of sizes) {
        console.log(`\nTesting with ${size} types:`);
        const typeDefs = generateSchema(size);
        
        // Without cache
        const startNo = Date.now();
        const schemaNoCache = new Neo4jGraphQL({
            typeDefs,
            cache: { enabled: false },
        });
        await schemaNoCache.getSchema();
        const timeNoCache = Date.now() - startNoCache;
        
        // With cache (first run)
        const startCacheMiss = Date.now();
        const schemaCacheMiss = new Neo4jGraphQL({
            typeDefs,
            cache: { enabled: true },
        });
        await schemaCacheMiss.getSchema();
        const timeCacheMiss = Date.now() - startCacheMiss;
        
        // With cache (second run)
        const startCacheHit = Date.now();
        const schemaCacheHit = new Neo4jGraphQL({
            typeDefs,
            cache: { enabled: true },
        });
        await schemaCacheHit.getSchema();
        const timeCacheHit = Date.now() - startCacheHit;
        
        console.log(`No cache: ${timeNoCache}ms`);
        console.log(`Cache miss: ${timeCacheMiss}ms`);
        console.log(`Cache hit: ${timeCacheHit}ms`);
        console.log(`Improvement: ${((1 - timeCacheHit/timeNoCache) * 100).toFixed(1)}%\n`);
        
        await schemaCacheHit.clearCache();
    }
}

function generateSchema(numTypes: number): string {
    let schema = '';
    for (let i = 0; i < numTypes; i++) {
        schema += `
            type Type${i} {
                id: ID!
                name: String!
                field1: String
                field2: Int
                field3: Boolean
                related: [Type${(i + 1) % numTypes}!]! 
                  @relationship(type: "RELATED_TO", direction: OUT)
            }
        `;
    }
    return schema;
}

performanceTest().catch(console.error);
```

### 4. Cache Directory Inspection

After running tests, inspect the cache directory:

```bash
# List cache files
ls -lah .neo4j-graphql-cache/ast/

# View a cache entry
cat .neo4j-graphql-cache/ast/*.json | jq
```

Example cache entry:
```json
{
  "version": "7.4.1",
  "hash": "abc123def456...",
  "ast": "type User {\n  id: ID!\n  name: String!\n}\n...",
  "timestamp": 1704067200000
}
```

## Unit Tests

Run the cache unit tests:

```bash
# Run all cache tests
npm test src/cache

# Run with coverage
npm test -- --coverage src/cache

# Watch mode
npm test -- --watch src/cache
```

## Integration Test with Neo4j

Test with real Neo4j driver:

```typescript
import { Neo4jGraphQL } from '@neo4j/graphql';
import neo4j from 'neo4j-driver';

const driver = neo4j.driver(
    'bolt://localhost:7687',
    neo4j.auth.basic('neo4j', 'password')
);

const typeDefs = `
    type User {
        id: ID! @id
        name: String!
        posts: [Post!]! @relationship(type: "AUTHORED", direction: OUT)
    }
    
    type Post {
        id: ID! @id
        title: String!
        author: User! @relationship(type: "AUTHORED", direction: IN)
    }
`;

async function testWithDriver() {
    console.time('First run');
    const neoSchema1 = new Neo4jGraphQL({
        typeDefs,
        driver,
        cache: { enabled: true },
    });
    const schema1 = await neoSchema1.getSchema();
    console.timeEnd('First run');
    
    console.time('Second run');
    const neoSchema2 = new Neo4jGraphQL({
        typeDefs,
        driver,
        cache: { enabled: true },
    });
    const schema2 = await neoSchema2.getSchema();
    console.timeEnd('Second run');
    
    await neoSchema2.clearCache();
    await driver.close();
}

testWithDriver().catch(console.error);
```

## Verify Cache Invalidation

Test that cache invalidates correctly:

```typescript
async function testInvalidation() {
    const typeDefs1 = 'type User { id: ID! }';
    const typeDefs2 = 'type User { id: ID! name: String! }';
    
    // First schema
    const schema1 = new Neo4jGraphQL({
        typeDefs: typeDefs1,
        cache: { enabled: true },
    });
    await schema1.getSchema();
    
    const stats1 = await schema1.getCacheStats();
    console.log('After schema 1:', stats1.entries);
    
    // Different schema (should create new cache entry)
    const schema2 = new Neo4jGraphQL({
        typeDefs: typeDefs2,
        cache: { enabled: true },
    });
    await schema2.getSchema();
    
    const stats2 = await schema2.getCacheStats();
    console.log('After schema 2:', stats2.entries); // Should be 2
    
    await schema2.clearCache();
}

testInvalidation().catch(console.error);
```

## Performance Benchmarking

Run comprehensive performance tests:

```bash
# Create benchmark file
cat > benchmark.ts << 'EOF'
import { Neo4jGraphQL } from '@neo4j/graphql';

async function benchmark() {
    const sizes = [10, 50, 100, 500];
    
    for (const size of sizes) {
        console.log(`\nTesting with ${size} types:`);
        
        const typeDefs = generateSchema(size);
        
        // No cache
        const noCache = await measureTime(() => 
            new Neo4jGraphQL({ typeDefs }).getSchema()
        );
        
        // With cache (miss)
        const cacheMiss = await measureTime(() => 
            new Neo4jGraphQL({ 
                typeDefs, 
                cache: { enabled: true } 
            }).getSchema()
        );
        
        // With cache (hit)
        const cacheHit = await measureTime(() => 
            new Neo4jGraphQL({ 
                typeDefs, 
                cache: { enabled: true } 
            }).getSchema()
        );
        
        console.log(`  No cache:   ${noCache}ms`);
        console.log(`  Cache miss: ${cacheMiss}ms`);
        console.log(`  Cache hit:  ${cacheHit}ms`);
        console.log(`  Speedup:    ${(noCache/cacheHit).toFixed(2)}x`);
    }
}

async function measureTime(fn: () => Promise<any>): Promise<number> {
    const start = Date.now();
    await fn();
    return Date.now() - start;
}

function generateSchema(numTypes: number): string {
    // Same as above
}

benchmark().catch(console.error);
EOF

# Run benchmark
npx ts-node benchmark.ts
```

## Troubleshooting

### Cache not working?

```typescript
// 1. Check cache is enabled
const neoSchema = new Neo4jGraphQL({
    typeDefs,
    cache: { enabled: true },
});

// 2. Verify cache directory
const stats = await neoSchema.getCacheStats();
console.log('Cache stats:', stats);

// 3. Enable debug mode
process.env.DEBUG = '@neo4j/graphql:cache';

// 4. Check file system
console.log('Cache dir exists:', 
    require('fs').existsSync('.neo4j-graphql-cache/ast'));
```

### Clearing cache

```bash
# Manual cleanup
rm -rf .neo4j-graphql-cache

# Or programmatically
await neoSchema.clearCache();
```

## CI/CD Testing

Add to your CI pipeline:

```yaml
# .github/workflows/test.yml
- name: Test AST Cache
  run: |
    npm test src/cache
    
- name: Cache directory
  uses: actions/cache@v3
  with:
    path: .neo4j-graphql-cache
    key: graphql-cache-${{ hashFiles('**/schema.graphql') }}
```

## Success Criteria

✅ Cache is working correctly if:
1. Second run is significantly faster (20-40% improvement)
2. `getCacheStats()` shows entries after first run
3. Debug mode shows "Cache hit" messages
4. Cache directory contains JSON files
5. Tests pass

## Next Steps

After verifying the cache works:

1. ✅ Test with your actual schema
2. ✅ Measure performance in your environment
3. ✅ Configure for production
4. ✅ Set up monitoring
5. ✅ Add cache management to CI/CD

## Questions?

- Check [README](../src/cache/README.md) for detailed documentation
- See [examples](cache-usage-examples.ts) for more use cases
- Review [implementation summary](IMPLEMENTATION_SUMMARY.md) for technical details
