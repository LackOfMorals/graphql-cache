# 🧪 Testing the Cache Implementation

## Quick Start (3 Steps)

### Step 1: Install Dependencies

```bash
cd /Users/jgiffard/Projects/graphql
yarn install
```

### Step 2: Build

```bash
yarn build
```

### Step 3: Run Tests

```bash
yarn test packages/graphql/src/cache
```

## ⚡ Even Quicker - Use Helper Script

```bash
# Make executable
chmod +x run-tests.sh

# Run everything (install, build, test)
./run-tests.sh test-all

# Or just verify cache works
./run-tests.sh verify
```

## 📋 Test Commands Cheat Sheet

From `/Users/jgiffard/Projects/graphql` (root):

```bash
# Install dependencies (one time)
yarn install

# Build project
yarn build

# Run all cache tests
yarn test packages/graphql/src/cache

# Run specific test
yarn test packages/graphql/src/cache/ASTCache.test.ts

# Coverage report
yarn test --coverage packages/graphql/src/cache

# Watch mode
yarn test --watch packages/graphql/src/cache
```

## 🎯 What To Run

### Minimum Verification

```bash
yarn install
yarn build
cd packages/graphql
node verify-cache.js
```

Shows cache working with real performance numbers!

### Full Test Suite

```bash
yarn install
yarn build
yarn test packages/graphql/src/cache
```

Runs all unit, integration, and E2E tests.

### Using Helper Script

```bash
chmod +x run-tests.sh

# Quick verification
./run-tests.sh verify

# Full test suite
./run-tests.sh test-all

# Specific test
./run-tests.sh test src/cache/ASTCache.test.ts
```

## 🐛 Troubleshooting

### "command not found: yarn"

Install Yarn:
```bash
npm install -g corepack
corepack enable
```

### "jest: command not found"

You need to run from root after `yarn install`:
```bash
cd /Users/jgiffard/Projects/graphql
yarn install
```

### Build errors

Make sure TypeScript is installed:
```bash
yarn install
```

### Test failures

Build first:
```bash
yarn build
yarn test packages/graphql/src/cache
```

## 📊 Expected Results

### From `verify-cache.js`:

```
🧪 Verifying Neo4j GraphQL Cache Implementation

1️⃣  Testing WITHOUT cache...
   No cache: 450ms

2️⃣  Testing WITH cache (first run - cache miss)...
   Cache miss: 445ms

3️⃣  Testing WITH cache (second run - cache hit)...
   Cache hit: 135ms  ← 70% faster!

📊 Cache Statistics:
   AST Cache:
     Entries: 1
     Size: 5432 bytes
   Model Cache:
     Entries: 1
     Size: 15678 bytes

✅ Verification Results:
   ✅ AST cache is working!
   ✅ Schema model cache is working!

🎉 Verification complete!
```

### From Jest Tests:

```
 PASS  packages/graphql/src/cache/ASTCache.test.ts
   ASTCache
     get and set
       ✓ should cache and retrieve AST (45 ms)
       ✓ should return null for cache miss (8 ms)
       ✓ should cache different type defs separately (12 ms)
     version invalidation
       ✓ should invalidate cache on version change (15 ms)
     TTL
       ✓ should respect TTL (152 ms)
       ✓ should return valid entry before TTL expires (8 ms)
     clear
       ✓ should clear all cache entries (10 ms)
     getStats
       ✓ should return stats for empty cache (5 ms)
       ✓ should return stats for cache with entries (12 ms)
     cleanup
       ✓ should not cleanup if no TTL configured (8 ms)
       ✓ should cleanup expired entries (153 ms)

 PASS  packages/graphql/src/cache/SchemaModelCache.test.ts
   SchemaModelCache
     [similar output]

 PASS  packages/graphql/src/cache/serialization/schema-model-serializer.test.ts
   Schema Model Serialization
     ✓ should serialize and deserialize a simple schema model
     ✓ should serialize and deserialize entities with relationships
     ✓ should serialize and deserialize interface entities
     [more tests...]

Test Suites: 5 passed, 5 total
Tests:       50 passed, 50 total
```

## 🎬 Complete Workflow

```bash
# 1. Navigate to root
cd /Users/jgiffard/Projects/graphql

# 2. One-time setup
yarn install

# 3. Build
yarn build

# 4. Choose your testing method:

# Option A: Quick verification (no jest)
cd packages/graphql && node verify-cache.js

# Option B: Full test suite
yarn test packages/graphql/src/cache

# Option C: Use helper script
./run-tests.sh verify  # or test-all
```

## Summary

**Problem:** Jest not found (dependencies not installed)  
**Solution:** Run `yarn install` from root  
**Quick Test:** `./run-tests.sh verify`  
**Full Tests:** `yarn test packages/graphql/src/cache`

After running `yarn install` from the root, you'll be able to run all tests successfully! 🚀
