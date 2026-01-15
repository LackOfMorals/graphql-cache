/*
 * Copyright (c) "Neo4j"
 * Neo4j Sweden AB [http://neo4j.com]
 *
 * This file is part of Neo4j.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/**
 * Example: Basic Cache Usage
 * 
 * This example demonstrates enabling the AST cache with default settings.
 */

import { Neo4jGraphQL } from "@neo4j/graphql";

const typeDefs = `
    type User {
        id: ID!
        name: String!
        posts: [Post!]! @relationship(type: "AUTHORED", direction: OUT)
    }

    type Post {
        id: ID!
        title: String!
        content: String!
        author: User! @relationship(type: "AUTHORED", direction: IN)
    }
`;

// Enable cache with default settings
const neoSchema = new Neo4jGraphQL({
    typeDefs,
    cache: {
        enabled: true,
    },
});

// First run: parses and caches the AST (slower)
// Subsequent runs: loads from cache (faster)
const schema = await neoSchema.getSchema();

// Optional: Get cache statistics
const stats = await neoSchema.getCacheStats();
console.log(`Cache has ${stats.entries} entries (${stats.totalSize} bytes)`);

/**
 * Example: Production Configuration
 * 
 * Recommended settings for production environments.
 */

const productionSchema = new Neo4jGraphQL({
    typeDefs,
    cache: {
        enabled: process.env.NODE_ENV === "production",
        directory: process.env.CACHE_DIR || "/var/cache/neo4j-graphql",
    },
});

/**
 * Example: Development Configuration
 * 
 * Use short TTL in development for faster iteration.
 */

const devSchema = new Neo4jGraphQL({
    typeDefs,
    cache: {
        enabled: true,
        ttl: 60 * 1000, // 1 minute
    },
});

/**
 * Example: Cache Management
 * 
 * Demonstrates cache management operations.
 */

async function manageCacheExample() {
    const neoSchema = new Neo4jGraphQL({
        typeDefs,
        cache: {
            enabled: true,
            ttl: 24 * 60 * 60 * 1000, // 24 hours
        },
    });

    // Get initial stats
    const beforeStats = await neoSchema.getCacheStats();
    console.log(`Before: ${beforeStats.entries} entries`);

    // Generate schema (will cache)
    await neoSchema.getSchema();

    // Check cache after generation
    const afterStats = await neoSchema.getCacheStats();
    console.log(`After: ${afterStats.entries} entries`);

    // Clean up expired entries
    const removed = await neoSchema.cleanupCache();
    console.log(`Removed ${removed} expired entries`);

    // Clear all cache
    await neoSchema.clearCache();
    const finalStats = await neoSchema.getCacheStats();
    console.log(`Final: ${finalStats.entries} entries`);
}

/**
 * Example: Performance Monitoring
 * 
 * Track schema generation performance with caching.
 */

async function performanceExample() {
    const neoSchema = new Neo4jGraphQL({
        typeDefs,
        cache: { enabled: true },
    });

    // First run - cache miss
    console.time("First schema generation (cache miss)");
    await neoSchema.getSchema();
    console.timeEnd("First schema generation (cache miss)");

    // Create new instance with same type defs
    const neoSchema2 = new Neo4jGraphQL({
        typeDefs,
        cache: { enabled: true },
    });

    // Second run - cache hit
    console.time("Second schema generation (cache hit)");
    await neoSchema2.getSchema();
    console.timeEnd("Second schema generation (cache hit)");
}

/**
 * Example: Conditional Caching
 * 
 * Enable caching based on environment or configuration.
 */

function conditionalCacheExample() {
    const cacheConfig = {
        enabled: 
            process.env.NODE_ENV === "production" ||
            process.env.ENABLE_CACHE === "true",
        directory: process.env.CACHE_DIR,
        ttl: process.env.CACHE_TTL 
            ? parseInt(process.env.CACHE_TTL) 
            : undefined,
    };

    const neoSchema = new Neo4jGraphQL({
        typeDefs,
        cache: cacheConfig,
    });

    return neoSchema;
}

/**
 * Example: Docker Container Setup
 * 
 * Configuration for containerized environments.
 */

const dockerSchema = new Neo4jGraphQL({
    typeDefs,
    cache: {
        enabled: true,
        directory: "/app/.cache/graphql",
    },
});

/**
 * Example: Testing Configuration
 * 
 * Disable cache in tests for consistent results.
 */

const testSchema = new Neo4jGraphQL({
    typeDefs,
    cache: {
        enabled: false, // Disable for tests
    },
});

// Or use environment variable
const testSchemaWithEnv = new Neo4jGraphQL({
    typeDefs,
    cache: {
        enabled: process.env.NODE_ENV !== "test",
    },
});

/**
 * Example: Periodic Cleanup
 * 
 * Run cleanup on a schedule to manage cache size.
 */

function setupPeriodicCleanup(neoSchema: Neo4jGraphQL) {
    // Run cleanup every 6 hours
    setInterval(async () => {
        console.log("Running periodic cache cleanup...");
        const removed = await neoSchema.cleanupCache();
        console.log(`Cleaned up ${removed} expired entries`);
    }, 6 * 60 * 60 * 1000);
}

/**
 * Example: Health Check with Cache Stats
 * 
 * Include cache statistics in health check endpoint.
 */

async function healthCheckExample(neoSchema: Neo4jGraphQL) {
    const stats = await neoSchema.getCacheStats();
    
    return {
        status: "healthy",
        cache: {
            enabled: stats.entries > 0 || true,
            entries: stats.entries,
            size: stats.totalSize,
            oldestEntry: stats.oldestEntry,
            newestEntry: stats.newestEntry,
        },
        timestamp: new Date().toISOString(),
    };
}

/**
 * Example: Express.js Server with Caching
 * 
 * Full example with Express server.
 */

import express from "express";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@apollo/server/express4";
import neo4j from "neo4j-driver";

async function startServer() {
    const app = express();

    const driver = neo4j.driver(
        process.env.NEO4J_URI || "bolt://localhost:7687",
        neo4j.auth.basic("neo4j", "password")
    );

    const neoSchema = new Neo4jGraphQL({
        typeDefs,
        driver,
        cache: {
            enabled: process.env.NODE_ENV === "production",
            directory: ".cache/graphql",
            ttl: 24 * 60 * 60 * 1000, // 24 hours
        },
    });

    console.log("Generating schema...");
    const startTime = Date.now();
    const schema = await neoSchema.getSchema();
    const duration = Date.now() - startTime;
    console.log(`Schema generated in ${duration}ms`);

    // Show cache stats
    const stats = await neoSchema.getCacheStats();
    console.log(`Cache: ${stats.entries} entries (${stats.totalSize} bytes)`);

    const server = new ApolloServer({
        schema,
    });

    await server.start();

    app.use(
        "/graphql",
        express.json(),
        expressMiddleware(server, {
            context: async () => ({ driver }),
        })
    );

    // Health check endpoint with cache stats
    app.get("/health", async (req, res) => {
        const health = await healthCheckExample(neoSchema);
        res.json(health);
    });

    // Cache management endpoint (for admin)
    app.post("/admin/cache/clear", async (req, res) => {
        await neoSchema.clearCache();
        res.json({ message: "Cache cleared" });
    });

    app.listen(4000, () => {
        console.log("Server running on http://localhost:4000/graphql");
    });
}

// Run the server
// startServer().catch(console.error);

export {
    manageCacheExample,
    performanceExample,
    conditionalCacheExample,
    setupPeriodicCleanup,
    healthCheckExample,
    startServer,
};
