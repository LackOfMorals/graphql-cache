#!/bin/bash

# Neo4j GraphQL Cache Test Runner
# Run from anywhere in the monorepo

set -e  # Exit on error

echo "🔧 Neo4j GraphQL Cache Test Runner"
echo "===================================="
echo ""

# Find root directory (look for package.json with "neo4j-graphql" name)
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "📍 Root directory: $ROOT_DIR"
cd "$ROOT_DIR"
echo ""

# Function to check if dependencies are installed
check_dependencies() {
    if [ ! -d "node_modules" ] && [ ! -d ".yarn/cache" ]; then
        echo "⚠️  Dependencies not installed!"
        echo ""
        read -p "Install dependencies now? (y/n) " -n 1 -r
        echo ""
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            echo "📦 Installing dependencies..."
            yarn install
            echo ""
        else
            echo "❌ Tests require dependencies. Run: yarn install"
            exit 1
        fi
    else
        echo "✅ Dependencies installed"
    fi
}

# Function to build project
build_project() {
    echo "🔨 Building project..."
    yarn build
    if [ $? -eq 0 ]; then
        echo "✅ Build successful"
    else
        echo "❌ Build failed"
        exit 1
    fi
    echo ""
}

# Parse command
COMMAND=${1:-test}

case "$COMMAND" in
    install)
        echo "📦 Installing dependencies..."
        yarn install
        ;;
        
    build)
        check_dependencies
        build_project
        ;;
        
    verify)
        check_dependencies
        build_project
        echo "🧪 Running quick verification..."
        cd packages/graphql
        node verify-cache.js
        ;;
        
    test)
        check_dependencies
        
        # Check if build is needed
        if [ ! -d "packages/graphql/dist" ]; then
            build_project
        fi
        
        echo "🧪 Running cache tests..."
        echo ""
        
        # Determine what to test
        TEST_PATH=${2:-packages/graphql/src/cache}
        
        echo "   Testing: $TEST_PATH"
        echo ""
        
        yarn test "$TEST_PATH"
        ;;
        
    test-all)
        check_dependencies
        build_project
        echo "🧪 Running all cache tests..."
        echo ""
        
        echo "1. Serialization tests..."
        yarn test packages/graphql/src/cache/serialization/schema-model-serializer.test.ts
        
        echo ""
        echo "2. AST cache tests..."
        yarn test packages/graphql/src/cache/ASTCache.test.ts
        
        echo ""
        echo "3. Schema model cache tests..."
        yarn test packages/graphql/src/cache/SchemaModelCache.test.ts
        
        echo ""
        echo "4. Integration tests..."
        yarn test packages/graphql/src/classes/Neo4jGraphQL.cache.test.ts
        
        echo ""
        echo "5. E2E performance tests..."
        yarn test packages/graphql/src/cache/e2e-cache-performance.test.ts
        
        echo ""
        echo "✅ All cache tests complete!"
        ;;
        
    coverage)
        check_dependencies
        build_project
        echo "🧪 Running tests with coverage..."
        echo ""
        yarn test --coverage packages/graphql/src/cache
        ;;
        
    watch)
        check_dependencies
        build_project
        echo "👀 Running tests in watch mode..."
        echo ""
        yarn test --watch packages/graphql/src/cache
        ;;
        
    help|--help|-h)
        echo "Usage: ./run-tests.sh [command] [options]"
        echo ""
        echo "Commands:"
        echo "  install    Install dependencies"
        echo "  build      Build the project"
        echo "  verify     Quick verification (no jest)"
        echo "  test       Run cache tests (default)"
        echo "  test-all   Run all cache tests in sequence"
        echo "  coverage   Run tests with coverage report"
        echo "  watch      Run tests in watch mode"
        echo "  help       Show this help"
        echo ""
        echo "Examples:"
        echo "  ./run-tests.sh                    # Run all cache tests"
        echo "  ./run-tests.sh verify             # Quick verification"
        echo "  ./run-tests.sh test-all           # All tests in sequence"
        echo "  ./run-tests.sh test src/cache/ASTCache.test.ts"
        echo ""
        ;;
        
    *)
        echo "❌ Unknown command: $COMMAND"
        echo "Run './run-tests.sh help' for usage information"
        exit 1
        ;;
esac

echo ""
echo "🎉 Done!"
