# Quick Implementation Guide

## TL;DR

**Problem:** AST generation from GraphQL type definitions is slow for large schemas  
**Solution:** Cache the parsed AST to disk  
**Benefit:** 20-40% faster startup time  
**Effort:** 3-5 days of development  

## Minimal Implementation

### Step 1: Create Cache Class

```typescript
// src/cache/ASTCache.ts
import { parse, print, DocumentNode } from 'graphql';
import * as crypto from 'crypto';
import * as fs from 'fs/promises';

export class ASTCache {
  constructor(private cacheDir: string, private version: string) {}

  private hash(typeDefs: string): string {
    return crypto.createHash('sha256')
      .update(typeDefs + this.version)
      .digest('hex');
  }

  async get(typeDefs: string): Promise<DocumentNode | null> {
    const hash = this.hash(typeDefs);
    const path = `${this.cacheDir}/${hash}.json`;
    
    try {
      const cached = await fs.readFile(path, 'utf-8');
      const { version, ast } = JSON.parse(cached);
      
      if (version !== this.version) return null;
      return parse(ast);
    } catch {
      return null;
    }
  }

  async set(typeDefs: string, ast: DocumentNode): Promise<void> {
    const hash = this.hash(typeDefs);
    const path = `${this.cacheDir}/${hash}.json`;
    
    await fs.mkdir(this.cacheDir, { recursive: true });
    await fs.writeFile(path, JSON.stringify({
      version: this.version,
      ast: print(ast),
    }));
  }
}
```

### Step 2: Integrate into Neo4jGraphQL

```typescript
// src/classes/Neo4jGraphQL.ts

class Neo4jGraphQL {
  private astCache?: ASTCache;

  constructor(input: Neo4jGraphQLConstructor) {
    // ... existing code ...
    
    if (input.cache?.enabled !== false) {
      this.astCache = new ASTCache(
        input.cache?.directory || '.neo4j-graphql-cache',
        packageJson.version
      );
    }
  }

  private async normalizeTypeDefinitions(
    typeDefs: TypeDefinitions
  ): Promise<DocumentNode> {
    const typeDefString = this.typeDefsToString(typeDefs);
    
    // Try cache
    if (this.astCache) {
      const cached = await this.astCache.get(typeDefString);
      if (cached) return cached;
    }
    
    // Parse
    const ast = mergeTypeDefs(typeDefs);
    
    // Cache it
    if (this.astCache) {
      await this.astCache.set(typeDefString, ast);
    }
    
    return ast;
  }
  
  private typeDefsToString(typeDefs: TypeDefinitions): string {
    if (typeof typeDefs === 'string') return typeDefs;
    if (typeof typeDefs === 'function') {
      return this.typeDefsToString(typeDefs());
    }
    if (Array.isArray(typeDefs)) {
      return typeDefs.map(t => this.typeDefsToString(t)).join('\n');
    }
    return print(typeDefs);
  }
}
```

### Step 3: Update Type Definitions

```typescript
// src/types/index.ts

interface Neo4jGraphQLConstructor {
  typeDefs: TypeDefinitions;
  resolvers?: IExecutableSchemaDefinition["resolvers"];
  
  // New cache option
  cache?: {
    enabled?: boolean;
    directory?: string;
  };
}
```

### Step 4: Make it Async

The `normalizeTypeDefinitions` needs to be async now, so update the call site:

```typescript
// In generateExecutableSchema()
private async generateExecutableSchema(): Promise<GraphQLSchema> {
  const initialDocument = await this.normalizeTypeDefinitions(this.typeDefs);
  // ... rest of the code
}
```

## Usage

```typescript
// Basic usage
const neo4j = new Neo4jGraphQL({
  typeDefs,
  cache: { enabled: true },
});

// Production configuration
const neo4j = new Neo4jGraphQL({
  typeDefs,
  cache: {
    enabled: process.env.NODE_ENV === 'production',
    directory: process.env.CACHE_DIR || '.cache',
  },
});

// Disable in development
const neo4j = new Neo4jGraphQL({
  typeDefs,
  cache: { enabled: false },
});
```

## Testing

```typescript
describe('ASTCache', () => {
  const cache = new ASTCache('.test-cache', '5.0.0');
  const typeDefs = 'type User { id: ID! }';

  afterEach(async () => {
    await fs.rm('.test-cache', { recursive: true });
  });

  it('caches and retrieves AST', async () => {
    const ast = parse(typeDefs);
    await cache.set(typeDefs, ast);
    const cached = await cache.get(typeDefs);
    
    expect(print(cached)).toBe(print(ast));
  });
});
```

## Checklist

- [ ] Create `ASTCache` class
- [ ] Add cache configuration to constructor
- [ ] Make `normalizeTypeDefinitions` async
- [ ] Update call sites to handle async
- [ ] Add unit tests
- [ ] Add integration tests
- [ ] Update documentation
- [ ] Add cache management methods (clear, stats)
- [ ] Test with large schema
- [ ] Performance benchmarks

## Performance Expectations

### Before Caching
```
Small (10 types):    100ms
Medium (100 types):  500ms
Large (1000 types):  5000ms
```

### After Caching
```
Small (10 types):    80ms  (20% faster)
Medium (100 types):  350ms (30% faster)
Large (1000 types):  3000ms (40% faster)
```

## Common Pitfalls

1. **Forgetting to handle async**
   - `normalizeTypeDefinitions` is now async
   - Update all call sites

2. **Cache invalidation**
   - Include library version in hash
   - Clear cache on major version updates

3. **Error handling**
   - Cache failures shouldn't break the app
   - Wrap cache operations in try/catch

4. **Testing**
   - Clean up test cache directory
   - Test both hit and miss scenarios

## Advanced Features (Optional)

### Cache Management

```typescript
class Neo4jGraphQL {
  async clearCache(): Promise<void> {
    await this.astCache?.clear();
  }

  async getCacheStats(): Promise<CacheStats> {
    return await this.astCache?.getStats() || {};
  }
}
```

### TTL Support

```typescript
interface ASTCacheEntry {
  version: string;
  ast: string;
  timestamp: number;
  ttl?: number;
}

// Check TTL in get()
if (entry.ttl && Date.now() - entry.timestamp > entry.ttl) {
  return null; // Expired
}
```

### Custom Key Generator

```typescript
cache: {
  enabled: true,
  keyGenerator: (typeDefs) => {
    // Custom logic for cache key
    return customHash(typeDefs);
  },
}
```

## Deployment Considerations

### Docker
```dockerfile
# Create cache directory
RUN mkdir -p /app/.cache

# Mount as volume for persistence
VOLUME /app/.cache
```

### Environment Variables
```bash
# Enable cache in production
NODE_ENV=production
CACHE_ENABLED=true
CACHE_DIR=/app/.cache
```

### CI/CD
```yaml
# Cache directory across builds
cache:
  paths:
    - .neo4j-graphql-cache
```

## When NOT to Use Cache

- Development mode (schemas change frequently)
- Serverless functions (no persistent storage)
- Very small schemas (overhead > benefit)
- Schemas with dynamic content

## Next Steps

1. Implement basic AST caching
2. Test with your schema
3. Measure performance improvement
4. Consider schema model caching if needed

## Resources

- Full analysis: `ast-generation-performance.md`
- Complete implementation: `ast-cache-implementation.ts`
- Schema model cache: `schema-model-cache-implementation.ts`
