# 🔧 Fix: Jest Command Not Found - Monorepo Setup

## The Issue

This is a **Yarn workspace monorepo**. Dependencies need to be installed at the root level.

## ✅ Solution

### Step 1: Install Dependencies (From Root)

```bash
# Navigate to root (if in packages/graphql)
cd /Users/jgiffard/Projects/graphql

# Install all dependencies with Yarn
yarn install
```

This will:
- Install jest at the root level
- Install all package dependencies
- Set up workspaces properly

### Step 2: Run Tests (From Root)

```bash
# Still from root directory
yarn test packages/graphql/src/cache

# Or run all graphql tests
yarn test packages/graphql
```

### Step 3: Verify Installation

```bash
# Check jest is installed
ls .yarn/cache | grep jest

# Or check with yarn
yarn run jest --version
```

Should show: `30.2.0` or similar

## 🚀 Quick Verification (After yarn install)

### From Root Directory:

```bash
# Install
yarn install

# Build the graphql package
yarn workspace @neo4j/graphql build

# Run cache tests
yarn test packages/graphql/src/cache
```

### Or Use the Verification Script:

```bash
# From packages/graphql directory
yarn build

# Run verification (no jest needed!)
node verify-cache.js
```

## 📋 Complete Setup Sequence

```bash
# 1. Go to root
cd /Users/jgiffard/Projects/graphql

# 2. Install dependencies (REQUIRED)
yarn install

# 3. Build the project
yarn build

# 4. Run tests
yarn test packages/graphql/src/cache

# 5. Or use verification script
cd packages/graphql
node verify-cache.js
```

## Common Commands (From Root)

```bash
# Install dependencies
yarn install

# Build everything
yarn build

# Build just graphql package
yarn workspace @neo4j/graphql build

# Test just graphql package
yarn workspace @neo4j/graphql test

# Test cache specifically
yarn test packages/graphql/src/cache

# Run with coverage
yarn test --coverage packages/graphql/src/cache

# Watch mode
yarn test --watch packages/graphql/src/cache
```

## For CI/CD

```yaml
# .github/workflows/test.yml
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
    
  - name: Test cache
    run: yarn test packages/graphql/src/cache
```

## Troubleshooting

### "Workspace not found" error

Make sure you're in the root directory:
```bash
pwd
# Should show: /Users/jgiffard/Projects/graphql
```

### Yarn version issues

Check yarn version:
```bash
yarn --version
# Should show: 4.12.0 (as per packageManager in package.json)
```

If needed:
```bash
corepack enable
corepack prepare yarn@4.12.0 --activate
```

### Still can't run tests?

Use the verification script instead:
```bash
cd packages/graphql
yarn build
node verify-cache.js
```

This will prove the cache works without needing jest!

## Summary

**Problem:** Dependencies not installed in Yarn workspace  
**Solution:** Run `yarn install` from root directory  
**Then:** Run tests from root OR use verification script

**Quick fix:**
```bash
cd /Users/jgiffard/Projects/graphql
yarn install
yarn test packages/graphql/src/cache
```

**Even quicker verification:**
```bash
cd /Users/jgiffard/Projects/graphql/packages/graphql
yarn build
node verify-cache.js
```

After running `yarn install` from the root, everything should work! 🚀
