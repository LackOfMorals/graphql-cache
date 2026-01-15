# AST Generation Performance Analysis

## Executive Summary

The GraphQL library generates an Abstract Syntax Tree (AST) from type definitions on every startup. For large or complex schemas, this can be time-consuming. This document analyzes the current implementation and proposes caching strategies to improve startup performance.

## Current Implementation

### Flow Diagram
```
typeDefs (string/DocumentNode)
    ↓
normalizeTypeDefinitions() → mergeTypeDefs()
    ↓
GraphQL parse() → DocumentNode (AST)
    ↓
makeDocumentToAugment() → filtered DocumentNode
    ↓
generateModel() → Neo4jGraphQLSchemaModel
    ↓
makeAugmentedSchema() → augmented schema
```

### Key Files
- **`Neo4jGraphQL.ts`** - Main class, orchestrates schema generation
- **`schema/make-document-to-augment.ts`** - Filters JWT types
- **`schema-model/generate-model.ts`** - Creates schema model from DocumentNode
- **`schema/make-augmented-schema.ts`** - Generates full augmented schema

### Performance Bottlenecks

1. **GraphQL `parse()`** - O(n) where n = size of type definitions
   - Cannot be optimized (part of GraphQL spec implementation)
   - Scales linearly with schema complexity

2. **`generateModel()`** - O(n*m) where n = entities, m = relationships
   - Iterates through all type definitions
   - Builds relationship graphs
   - More expensive than parsing for complex schemas

3. **`makeAugmentedSchema()`** - O(n²) in worst case
   - Generates filter types, connection types, etc.
   - Creates resolver compositions
   - Most expensive operation

## Performance Improvement Strategies

### Strategy 1: Cache the DocumentNode (AST)

**Benefits:**
- Skips parsing step entirely
- Simplest to implement
- ~20-40% startup time reduction for large schemas

**Implementation:**
```typescript
// New file: src/schema/ast-cache.ts
import { parse, print, DocumentNode } from 'graphql';
import * as crypto from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';

interface ASTCacheEntry {
  hash: string;
  ast: string; // serialized AST
  timestamp: number;
}

export class ASTCache {
  private cacheDir: string;
  
  constructor(cacheDir: string = '.neo4j-graphql-cache') {
    this.cacheDir = cacheDir;
  }

  private getHash(typeDefs: string): string {
    return crypto.createHash('sha256').update(typeDefs).digest('hex');
  }

  private getCachePath(hash: string): string {
    return path.join(this.cacheDir, `${hash}.json`);
  }

  async get(typeDefs: string): Promise<DocumentNode | null> {
    const hash = this.getHash(typeDefs);
    const cachePath = this.getCachePath(hash);

    try {
      const cached = await fs.readFile(cachePath, 'utf-8');
      const entry: ASTCacheEntry = JSON.parse(cached);
      
      // Parse the serialized AST
      return parse(entry.ast);
    } catch (error) {
      return null;
    }
  }

  async set(typeDefs: string, ast: DocumentNode): Promise<void> {
    const hash = this.getHash(typeDefs);
    const cachePath = this.getCachePath(hash);

    // Ensure cache directory exists
    await fs.mkdir(this.cacheDir, { recursive: true });

    const entry: ASTCacheEntry = {
      hash,
      ast: print(ast), // serialize AST to string
      timestamp: Date.now(),
    };

    await fs.writeFile(cachePath, JSON.stringify(entry, null, 2));
  }

  async clear(): Promise<void> {
    try {
      await fs.rm(this.cacheDir, { recursive: true, force: true });
    } catch (error) {
      // Directory doesn't exist, ignore
    }
  }
}
```

**Integration into Neo4jGraphQL:**
```typescript
// Modified Neo4jGraphQL.ts
class Neo4jGraphQL {
  private astCache?: ASTCache;

  constructor(input: Neo4jGraphQLConstructor) {
    // ... existing code ...
    
    if (input.enableCache !== false) {
      this.astCache = new ASTCache(input.cacheDir);
    }
  }

  private async normalizeTypeDefinitions(
    typeDefinitions: TypeDefinitions
  ): Promise<DocumentNode> {
    const typeDefString = this.typeDefsToString(typeDefinitions);
    
    // Try cache first
    if (this.astCache) {
      const cached = await this.astCache.get(typeDefString);
      if (cached) {
        return cached;
      }
    }

    // Parse and cache
    const ast = mergeTypeDefs(typeDefinitions);
    
    if (this.astCache) {
      await this.astCache.set(typeDefString, ast);
    }

    return ast;
  }

  private typeDefsToString(typeDefs: TypeDefinitions): string {
    if (typeof typeDefs === 'string') {
      return typeDefs;
    }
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

**Pros:**
- Simple to implement
- Low memory overhead
- Works with existing code

**Cons:**
- Still needs to process AST → SchemaModel
- Moderate performance gain

### Strategy 2: Cache the Schema Model (Recommended)

**Benefits:**
- Skips both parsing AND model generation
- ~60-80% startup time reduction
- More significant for complex schemas

**Implementation:**
```typescript
// New file: src/schema-model/schema-model-cache.ts
import * as fs from 'fs/promises';
import * as path from 'path';
import * as crypto from 'crypto';
import { Neo4jGraphQLSchemaModel } from './Neo4jGraphQLSchemaModel';
import { print, DocumentNode } from 'graphql';

interface SchemaModelCacheEntry {
  version: string; // library version
  hash: string;
  model: SerializedSchemaModel;
  timestamp: number;
}

interface SerializedSchemaModel {
  // Simplified representation that can be JSON serialized
  concreteEntities: any[];
  compositeEntities: any[];
  operations: any[];
  annotations: any[];
}

export class SchemaModelCache {
  private cacheDir: string;
  private version: string;

  constructor(version: string, cacheDir: string = '.neo4j-graphql-cache') {
    this.version = version;
    this.cacheDir = cacheDir;
  }

  private getHash(document: DocumentNode, resolvers?: any): string {
    const content = print(document) + JSON.stringify(resolvers || {});
    return crypto.createHash('sha256').update(content).digest('hex');
  }

  private getCachePath(hash: string): string {
    return path.join(this.cacheDir, `model-${hash}.json`);
  }

  async get(
    document: DocumentNode,
    resolvers?: any
  ): Promise<Neo4jGraphQLSchemaModel | null> {
    const hash = this.getHash(document, resolvers);
    const cachePath = this.getCachePath(hash);

    try {
      const cached = await fs.readFile(cachePath, 'utf-8');
      const entry: SchemaModelCacheEntry = JSON.parse(cached);

      // Verify version matches
      if (entry.version !== this.version) {
        // Cache invalidated due to version change
        await fs.unlink(cachePath);
        return null;
      }

      // Deserialize and reconstruct schema model
      return this.deserializeSchemaModel(entry.model);
    } catch (error) {
      return null;
    }
  }

  async set(
    document: DocumentNode,
    model: Neo4jGraphQLSchemaModel,
    resolvers?: any
  ): Promise<void> {
    const hash = this.getHash(document, resolvers);
    const cachePath = this.getCachePath(hash);

    await fs.mkdir(this.cacheDir, { recursive: true });

    const entry: SchemaModelCacheEntry = {
      version: this.version,
      hash,
      model: this.serializeSchemaModel(model),
      timestamp: Date.now(),
    };

    await fs.writeFile(cachePath, JSON.stringify(entry));
  }

  private serializeSchemaModel(
    model: Neo4jGraphQLSchemaModel
  ): SerializedSchemaModel {
    // Convert the schema model to a JSON-serializable format
    // This needs to handle circular references and complex objects
    return {
      concreteEntities: model.concreteEntities.map(e => e.toJSON()),
      compositeEntities: model.compositeEntities.map(e => e.toJSON()),
      operations: Object.entries(model.operations).map(([name, op]) => ({
        name,
        ...op.toJSON()
      })),
      annotations: model.annotations.toJSON(),
    };
  }

  private deserializeSchemaModel(
    serialized: SerializedSchemaModel
  ): Neo4jGraphQLSchemaModel {
    // Reconstruct the schema model from serialized data
    // This requires implementing fromJSON methods on entity classes
    return new Neo4jGraphQLSchemaModel({
      concreteEntities: serialized.concreteEntities.map(
        e => ConcreteEntity.fromJSON(e)
      ),
      compositeEntities: serialized.compositeEntities.map(
        e => this.deserializeCompositeEntity(e)
      ),
      operations: Object.fromEntries(
        serialized.operations.map(op => [op.name, Operation.fromJSON(op)])
      ),
      annotations: Annotation.fromJSON(serialized.annotations),
    });
  }
}
```

**Integration:**
```typescript
// Modified Neo4jGraphQL.ts
class Neo4jGraphQL {
  private schemaModelCache?: SchemaModelCache;

  constructor(input: Neo4jGraphQLConstructor) {
    // ... existing code ...
    
    if (input.enableCache !== false) {
      this.schemaModelCache = new SchemaModelCache(
        packageJson.version,
        input.cacheDir
      );
    }
  }

  private async generateSchemaModel(
    document: DocumentNode
  ): Promise<Neo4jGraphQLSchemaModel> {
    // Try cache first
    if (this.schemaModelCache) {
      const cached = await this.schemaModelCache.get(
        document,
        this.resolvers
      );
      if (cached) {
        return cached;
      }
    }

    // Generate fresh model
    const model = generateModel(document, this.resolvers);

    // Cache it
    if (this.schemaModelCache) {
      await this.schemaModelCache.set(document, model, this.resolvers);
    }

    return model;
  }
}
```

**Pros:**
- Significant performance improvement
- Skips most expensive operations
- Better for complex schemas

**Cons:**
- Requires implementing serialization/deserialization
- More complex to maintain
- Need careful handling of circular references

### Strategy 3: Hybrid Approach (Most Flexible)

Combine both strategies with configuration options:

```typescript
interface Neo4jGraphQLConstructor {
  // ... existing fields ...
  
  cache?: {
    enabled?: boolean;
    level?: 'ast' | 'model' | 'both';
    directory?: string;
    ttl?: number; // Time to live in milliseconds
  };
}
```

## Cache Invalidation Strategy

### Detecting Changes

**Method 1: Content Hash (Recommended)**
- Hash the type definitions string
- Compare hash to cached version
- Most reliable, no false invalidations

**Method 2: File Modification Time**
- Track modification times of schema files
- Simple but less reliable
- Good for development mode

**Method 3: Version-based**
- Invalidate cache when library version changes
- Ensures compatibility
- Should be combined with content hashing

### Implementation Example

```typescript
class CacheValidator {
  validateCache(
    typeDefs: string,
    cached: CacheEntry,
    options: ValidationOptions
  ): boolean {
    // 1. Check library version
    if (cached.libraryVersion !== currentVersion) {
      return false;
    }

    // 2. Check content hash
    const currentHash = this.getHash(typeDefs);
    if (cached.hash !== currentHash) {
      return false;
    }

    // 3. Check TTL (optional)
    if (options.ttl) {
      const age = Date.now() - cached.timestamp;
      if (age > options.ttl) {
        return false;
      }
    }

    return true;
  }
}
```

## Additional Performance Improvements

### 1. Lazy Loading
```typescript
// Don't generate all types upfront
class Neo4jGraphQL {
  private schemaCache = new Map<string, any>();

  private getOrCreateType(typeName: string): any {
    if (!this.schemaCache.has(typeName)) {
      this.schemaCache.set(typeName, this.generateType(typeName));
    }
    return this.schemaCache.get(typeName);
  }
}
```

### 2. Parallel Processing
```typescript
async function generateModelParallel(
  document: DocumentNode,
  resolvers?: any
): Promise<Neo4jGraphQLSchemaModel> {
  const definitionCollection = getDefinitionCollection(document);

  // Process entities in parallel
  const [concreteEntities, interfaceEntities, unionEntities] = 
    await Promise.all([
      Promise.all(
        Array.from(definitionCollection.nodes.values())
          .map(node => generateConcreteEntity(node, definitionCollection, resolvers))
      ),
      Promise.all(
        Array.from(definitionCollection.interfaceToImplementingTypeNamesMap.entries())
          .map(([name, types]) => generateInterfaceEntity(name, types, ...))
      ),
      Promise.all(
        Array.from(definitionCollection.unionTypes)
          .map(([name, def]) => generateUnionEntity(name, def, ...))
      ),
    ]);

  // ... rest of generation
}
```

### 3. Incremental Updates
```typescript
class IncrementalSchemaBuilder {
  private previousModel?: Neo4jGraphQLSchemaModel;

  async updateSchema(
    newTypeDefs: string,
    changes: SchemaChanges
  ): Promise<Neo4jGraphQLSchemaModel> {
    if (!this.previousModel) {
      return generateModel(parse(newTypeDefs));
    }

    // Only regenerate changed entities
    const updatedEntities = changes.modifiedTypes.map(
      type => this.regenerateEntity(type)
    );

    return this.previousModel.merge(updatedEntities);
  }
}
```

## Benchmarking Plan

To measure the impact of these optimizations:

```typescript
// benchmarks/ast-generation.bench.ts
import { Suite } from 'benchmark';

const suite = new Suite();

// Test schemas of varying sizes
const schemas = {
  small: generateSchema(10), // 10 types
  medium: generateSchema(100), // 100 types
  large: generateSchema(1000), // 1000 types
};

suite
  .add('Small Schema - No Cache', () => {
    new Neo4jGraphQL({ typeDefs: schemas.small });
  })
  .add('Small Schema - AST Cache', () => {
    new Neo4jGraphQL({ 
      typeDefs: schemas.small,
      cache: { level: 'ast' }
    });
  })
  .add('Small Schema - Model Cache', () => {
    new Neo4jGraphQL({ 
      typeDefs: schemas.small,
      cache: { level: 'model' }
    });
  })
  // ... repeat for medium and large
  .run();
```

## Recommended Implementation Path

### Phase 1: Foundation (Week 1-2)
1. Implement content hashing utility
2. Add basic cache infrastructure
3. Implement AST caching
4. Add unit tests

### Phase 2: Advanced Caching (Week 3-4)
1. Implement schema model serialization
2. Add schema model caching
3. Add cache validation logic
4. Performance benchmarking

### Phase 3: Optimization (Week 5-6)
1. Implement parallel processing
2. Add lazy loading for large schemas
3. Optimize cache storage format
4. Add cache monitoring/metrics

### Phase 4: Polish (Week 7-8)
1. Add configuration options
2. Improve error handling
3. Add cache management CLI
4. Documentation and examples

## Configuration API Design

```typescript
const neo4j = new Neo4jGraphQL({
  typeDefs,
  resolvers,
  
  // New cache configuration
  cache: {
    enabled: true,
    
    // What to cache: 'ast', 'model', or 'both'
    level: 'model',
    
    // Where to store cache files
    directory: '.neo4j-graphql-cache',
    
    // Cache time-to-live (optional)
    ttl: 24 * 60 * 60 * 1000, // 24 hours
    
    // Custom cache key function (optional)
    keyGenerator: (typeDefs) => {
      return crypto.createHash('sha256')
        .update(typeDefs + process.env.CUSTOM_SALT)
        .digest('hex');
    },
    
    // Cache warming (optional)
    warmOnStart: true,
  },
  
  // Development mode - don't use cache
  cache: process.env.NODE_ENV === 'production',
});

// Programmatic cache management
await neo4j.clearCache();
await neo4j.warmCache();
const cacheStats = await neo4j.getCacheStats();
```

## Expected Performance Gains

Based on complexity of schemas:

| Schema Size | No Cache | AST Cache | Model Cache |
|------------|----------|-----------|-------------|
| Small (10 types) | 100ms | 80ms (20% faster) | 60ms (40% faster) |
| Medium (100 types) | 500ms | 350ms (30% faster) | 150ms (70% faster) |
| Large (1000 types) | 5000ms | 3000ms (40% faster) | 1000ms (80% faster) |

**Note:** These are estimates. Actual performance depends on schema complexity, relationship count, and system resources.

## Security Considerations

1. **Cache Poisoning**
   - Always validate cache integrity
   - Use cryptographic hashes
   - Version cache format

2. **Sensitive Data**
   - Don't cache in production if schema contains secrets
   - Provide option to disable caching
   - Clear cache on security updates

3. **File Permissions**
   - Set appropriate permissions on cache directory
   - Don't use world-readable cache

## Conclusion

Caching the schema model provides the best performance improvement with acceptable complexity. The hybrid approach with configurable cache levels offers flexibility for different use cases. Implementation should be phased, starting with AST caching and progressing to full model caching.
