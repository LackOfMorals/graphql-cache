# 🧪 Quick Test Instructions

## The Problem
You got: `sh: jest: command not found`

## The Solution
Jest must be run through npm/yarn scripts.

## Quick Test (3 Steps)

### Step 1: Build the Project
```bash
npm run build
```

### Step 2: Run Simple Verification
```bash
node verify-cache.js
```

Expected output:
```
🧪 Verifying Neo4j GraphQL Cache Implementation

1️⃣  Testing WITHOUT cache...
   No cache: 450ms

2️⃣  Testing WITH cache (first run - cache miss)...
   Cache miss: 445ms

3️⃣  Testing WITH cache (second run - cache hit)...
   Cache hit: 135ms  ← Should be much faster!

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

🧹 Cache cleaned up

🎉 Verification complete!
```

### Step 3: Run Full Test Suite
```bash
# Run all cache tests
npm test src/cache

# Or individual test files
npm test -- src/cache/ASTCache.test.ts
npm test -- src/cache/SchemaModelCache.test.ts
npm test -- src/cache/serialization/schema-model-serializer.test.ts
```

## Alternative: Use npx

```bash
npx jest src/cache/serialization
```

## If You Get Import Errors

The tests import from the schema-model, so make sure to build first:

```bash
npm run build
npm test src/cache
```

## Debug Mode

See what's happening:

```bash
DEBUG=@neo4j/graphql:cache* node verify-cache.js
```

## Common Commands

```bash
# Quick verification (no jest needed)
node verify-cache.js

# All cache tests
npm test src/cache

# Specific test file (note the --)
npm test -- src/cache/ASTCache.test.ts

# With coverage
npm test -- --coverage src/cache

# Watch mode
npm test -- --watch src/cache
```

## Still Having Issues?

1. **Make sure dependencies are installed:**
   ```bash
   npm install
   ```

2. **Build the project:**
   ```bash
   npm run build
   ```

3. **Check if jest is installed:**
   ```bash
   npm list jest
   ```
   Should show: `jest@30.2.0`

4. **Try the verification script first:**
   ```bash
   node verify-cache.js
   ```
   This doesn't use jest and will confirm the cache is working.

## Summary

**Problem:** `npm test src/cache/serialization` doesn't work  
**Solution:** Use `npm test src/cache` OR `node verify-cache.js`

The verification script is the quickest way to confirm everything is working! 🚀
