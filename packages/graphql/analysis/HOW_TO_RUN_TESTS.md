# Running the Cache Tests

## The Issue

`jest` needs to be run through npm/yarn scripts, not directly.

## Correct Commands

### Run All Cache Tests

```bash
# Using npm
npm test src/cache

# Or using yarn
yarn test src/cache
```

### Run Specific Test Files

```bash
# Serialization tests
npm test -- src/cache/serialization/schema-model-serializer.test.ts

# SchemaModelCache tests
npm test -- src/cache/SchemaModelCache.test.ts

# AST cache tests
npm test -- src/cache/ASTCache.test.ts

# E2E performance tests
npm test -- src/cache/e2e-cache-performance.test.ts

# Integration tests
npm test -- src/classes/Neo4jGraphQL.cache.test.ts
```

### Run All Tests in Watch Mode

```bash
npm test -- --watch src/cache
```

### Run with Coverage

```bash
npm test -- --coverage src/cache
```

### Run Specific Test Suite

```bash
# Just the serialization system
npm test -- src/cache/serialization

# Just the cache classes
npm test -- src/cache/ASTCache.test.ts src/cache/SchemaModelCache.test.ts
```

## Alternative: Use npx

If you want to run jest directly:

```bash
npx jest src/cache/serialization
```

## Recommended Test Sequence

Run these in order to validate the implementation:

```bash
# 1. Unit tests for serialization
npm test -- src/cache/serialization/schema-model-serializer.test.ts

# 2. AST cache tests
npm test -- src/cache/ASTCache.test.ts

# 3. Schema model cache tests
npm test -- src/cache/SchemaModelCache.test.ts

# 4. Integration tests
npm test -- src/classes/Neo4jGraphQL.cache.test.ts

# 5. E2E performance tests
npm test -- src/cache/e2e-cache-performance.test.ts

# 6. All cache tests together
npm test -- src/cache
```

## Build First (If Needed)

Some tests might require a build:

```bash
# Build the project
npm run build

# Then run tests
npm test src/cache
```

## Expected Output

When tests run successfully, you should see:

```
PASS src/cache/serialization/schema-model-serializer.test.ts
  Schema Model Serialization
    ✓ should serialize and deserialize a simple schema model
    ✓ should serialize and deserialize entities with relationships
    ✓ should serialize and deserialize interface entities
    ✓ should serialize and deserialize union entities
    ✓ should serialize and deserialize operations
    ✓ should handle complex schema with all features
    ✓ should preserve attribute types correctly
    ✓ should handle annotations correctly

PASS src/cache/SchemaModelCache.test.ts
  SchemaModelCache
    ✓ should cache and validate schema model
    ...

Test Suites: 4 passed, 4 total
Tests:       25 passed, 25 total
```

## Troubleshooting

### "Cannot find module" errors

```bash
# Install dependencies
npm install

# Or with yarn
yarn install
```

### TypeScript errors

```bash
# Build first
npm run build

# Then test
npm test src/cache
```

### Tests timing out

Some tests might take longer if generating schemas:

```bash
# Increase timeout
npm test -- --testTimeout=30000 src/cache
```

## Debug Mode for Tests

```bash
# See what the cache is doing during tests
DEBUG=@neo4j/graphql:cache* npm test src/cache
```

## Quick Validation

Just want to verify it's working? Run this minimal test:

```bash
npm test -- src/cache/ASTCache.test.ts
```

If that passes, the infrastructure is working!

## Summary

**Don't use:** `npm test src/cache/serialization` (wrong syntax)  
**Use instead:** `npm test -- src/cache/serialization` (note the `--`)

Or simply:
```bash
npm test src/cache
```

This will run all cache-related tests and validate the full implementation!
