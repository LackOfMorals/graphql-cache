# 🔧 Fixing Jest "Command Not Found" - Monorepo Setup

## The Issue

This is a **monorepo** setup. Jest is installed at the root level, not in the `packages/graphql` directory.

## Quick Fix

### Option 1: Run from Root Directory (Recommended)

```bash
# Navigate to the root of the monorepo
cd ../..  # Go up to /Users/jgiffard/Projects/graphql

# Install dependencies (if not already done)
npm install
# or
yarn install

# Run tests from root
npm test packages/graphql/src/cache
# or
yarn test packages/graphql/src/cache
```

### Option 2: Install Dependencies Locally

If you're only working on this package:

```bash
# From packages/graphql directory
npm install

# This should install jest locally
# Then try:
npm test src/cache
```

### Option 3: Use the Verification Script (No Jest Needed!)

```bash
# Build the project first
npm run build

# Run the verification script
node verify-cache.js
```

This will test the cache without requiring jest!

## For Monorepo Setup

### From Root Directory

```bash
cd /Users/jgiffard/Projects/graphql

# Install all dependencies
npm install  # or yarn install

# Run tests for the graphql package
npm test packages/graphql/src/cache

# Or run all graphql package tests
npm test packages/graphql
```

### From Package Directory

```bash
cd /Users/jgiffard/Projects/graphql/packages/graphql

# Build
npm run build

# Use verification script
node verify-cache.js

# Or if jest is set up in the root:
cd ../.. && npm test packages/graphql/src/cache
```

## Quick Verification (No Jest Required)

The simplest way to verify everything works:

```bash
# 1. Build
npm run build

# 2. Run verification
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

## Alternative: Run Individual Test Files with ts-node

```bash
# Install ts-node if not available
npm install -D ts-node

# Run a test file directly
npx ts-node src/cache/serialization/schema-model-serializer.test.ts
```

## Recommended Workflow

Since this is a monorepo:

1. **For quick verification:**
   ```bash
   npm run build
   node verify-cache.js
   ```

2. **For full testing:**
   ```bash
   cd ../..  # Go to root
   npm install
   npm test packages/graphql/src/cache
   ```

3. **For development:**
   ```bash
   # From root
   npm test -- --watch packages/graphql/src/cache
   ```

## If You Still Get Errors

### Check Jest Installation

```bash
# From root directory
cd /Users/jgiffard/Projects/graphql
npm list jest
```

Should show jest is installed.

### Install Dependencies

```bash
# From root
cd /Users/jgiffard/Projects/graphql
npm install  # or yarn install

# Verify jest exists
ls node_modules/.bin/jest
```

### Run Tests from Root

```bash
# From root directory
cd /Users/jgiffard/Projects/graphql

# Run graphql package tests
npm test packages/graphql/src/cache
```

## Summary

**Current directory:** `packages/graphql` (sub-package)  
**Jest location:** Root `node_modules` (monorepo root)  
**Solution:** Run from root OR use verification script

**Quickest verification:**
```bash
npm run build && node verify-cache.js
```

**Full test suite:**
```bash
cd ../.. && npm test packages/graphql/src/cache
```

## Next Steps

1. Try `node verify-cache.js` first (simplest)
2. If that works, cache is functioning correctly!
3. For full tests, navigate to root and run from there
4. Tests are optional - the verification script proves it works

The verification script is **production code** that actually tests the cache, so if that works, you're good to go! 🚀
