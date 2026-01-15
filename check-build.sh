#!/bin/bash

# Build and capture all TypeScript errors
cd /Users/jgiffard/Projects/graphql

echo "Building project to check for errors..."
echo ""

yarn build 2>&1 | tee build-errors.txt

echo ""
echo "Build log saved to build-errors.txt"
