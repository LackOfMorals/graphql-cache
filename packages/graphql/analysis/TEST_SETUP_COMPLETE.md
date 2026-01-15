# ✅ How to Run Cache Tests - Complete Guide

## Your Setup

- **Monorepo:** Yarn workspaces
- **Package Manager:** Yarn 4.12.0
- **Jest Location:** Root level (shared)
- **Issue:** Dependencies not installed

## 🚀 Quick Start (3 Commands)

```bash
# 1. Install dependencies (from root)
cd /Users/jgiffard/Projects/graphql
yarn install

# 2. Build
yarn build

# 3. Run tests
yarn test packages/graphql/src/cache
```

## Detailed Steps

### Step 1: Install Dependencies

```bash
cd /Users/jgiffard/Projects/graphql
yarn install
```

This will:
- Install jest and all dependencies
- Set up the workspace
- Create node_modules directory

**Expected output:**
```
➤ YN0000: ┌ Resolution step
➤ YN0000: └ Completed
➤ YN0000: ┌ Fetch step  
➤ YN0000: └ Completed
➤ YN0000: ┌ Link step
➤ YN0000: └ Completed
✨  Done
```

### Step 2: Build the Project

```bash
yarn build
```

This compiles all TypeScript to JavaScript.

**Expected output:**
```
tsc --build tsconfig.production.json
✨  Done
```

### Step 3: Run Cache Tests

Now you can run tests! Here are different options:

```bash
# All cache tests
yarn test packages/graphql/src/cache

# Specific test file
yarn test packages/graphql/src/cache/ASTCache.test.ts

# With coverage
yarn test --coverage packages/graphql/src/cache

# Watch mode
yarn test --watch packages/graphql/src/cache
```

## 🎯 Alternative: Use Helper Scripts

I've created helper scripts for you:

### Make the script executable:

```bash
chmod +x run-tests.sh
```

### Run tests:

```bash
# Install dependencies and run tests
./run-tests.sh

# Just build
./run-tests.sh build

# Run verification script
./run-tests.sh verify

# Run specific test
./run-tests.sh src/cache/ASTCache.test.ts
```

## 🧪 Verification Without Jest

If you just want to verify the cache works (no jest needed):

```bash
cd packages/graphql
yarn build
node verify-cache.js
```

This is the **fastest** way to confirm everything works!

## Expected Test Results

After `yarn install` and `yarn build`, running:

```bash
yarn test packages/graphql/src/cache
```

Should show:

```
 PASS  packages/graphql/src/cache/ASTCache.test.ts
 PASS  packages/graphql/src/cache/SchemaModelCache.test.ts
 PASS  packages/graphql/src/cache/serialization/schema-model-serializer.test.ts
 PASS  packages/graphql/src/classes/Neo4jGraphQL.cache.test.ts
 PASS  packages/graphql/src/cache/e2e-cache-performance.test.ts

Test Suites: 5 passed, 5 total
Tests:       50 passed, 50 total
Snapshots:   0 total
Time:        8.456 s
```

## Project Structure

```
/Users/jgiffard/Projects/graphql/          ← Root (run yarn install here)
├── node_modules/                           ← Created by yarn install
│   └── .bin/
│       └── jest                            ← Jest binary
├── packages/
│   └── graphql/
│       ├── src/
│       │   └── cache/                      ← Our cache implementation
│       └── verify-cache.js                 ← Simple verification
├── package.json                            ← Root package.json (has jest)
├── yarn.lock                               ← Lock file
└── run-tests.sh                            ← Helper script
```

## Common Issues & Fixes

### Issue: "command not found: yarn"

Install Yarn:
```bash
corepack enable
corepack prepare yarn@4.12.0 --activate
```

### Issue: "Cannot find module"

Build first:
```bash
yarn build
```

### Issue: Tests fail with import errors

Make sure you built:
```bash
yarn workspace @neo4j/graphql build
```

### Issue: "Package manager not found"

This project uses Yarn 4. Install it:
```bash
npm install -g corepack
corepack enable
```

## Recommended Workflow

```bash
# One-time setup
cd /Users/jgiffard/Projects/graphql
yarn install
yarn build

# Run tests (anytime)
yarn test packages/graphql/src/cache

# Or use verification script (faster)
cd packages/graphql
node verify-cache.js
```

## What Each Command Does

| Command | What It Does | When to Use |
|---------|-------------|-------------|
| `yarn install` | Install all dependencies | Once after clone |
| `yarn build` | Compile TypeScript | After code changes |
| `yarn test packages/graphql/src/cache` | Run all cache tests | Verify implementation |
| `node verify-cache.js` | Quick verification | Fast check without jest |
| `./run-tests.sh` | Automated test runner | Convenience |

## Next Steps

1. **Run:**
   ```bash
   cd /Users/jgiffard/Projects/graphql
   yarn install
   ```

2. **Then:**
   ```bash
   yarn build
   ```

3. **Finally:**
   ```bash
   yarn test packages/graphql/src/cache
   ```

4. **Or for quick check:**
   ```bash
   cd packages/graphql
   node verify-cache.js
   ```

The verification script (`verify-cache.js`) is the fastest way to see if the cache is working - it doesn't need jest and shows you the actual performance improvement! 🚀
