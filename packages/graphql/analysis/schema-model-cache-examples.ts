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
 * Schema Model Caching Examples
 * 
 * Demonstrates the different cache levels and their use cases.
 */

import { Neo4jGraphQL } from "@neo4j/graphql";

const typeDefs = `
    type User @node {
        id: ID! @id
        name: String!
        email: String!
        posts: [Post!]! @relationship(type: "AUTHORED", direction: OUT)
        friends: [User!]! @relationship(type: "FRIENDS_WITH", direction: OUT)
    }

    type Post @node {
        id: ID! @id
        title: String!
        content: String!
        published: Boolean!
        author: User! @relationship(type: "AUTHORED", direction: IN)
        comments: [Comment!]! @relationship(type: "HAS_COMMENT", direction: OUT)
    }

    type Comment @node {
        id: ID! @id
        text: String!
        createdAt: DateTime! @timestamp(operations: [CREATE])
        post: Post! @relationship(type: "HAS_COMMENT", direction: IN)
        author: User! @relationship(type: "COMMENTED", direction: IN)
    }
`;

/**
 * Example 1: Cache Level Comparison
 */
async function compareCacheLevels() {
    console.log("=== Cache Level Performance Comparison ===\n");

    // No cache
    console.log("1. No Cache");
    console.time("No cache");
    const noCacheSchema = new Neo4jGraphQL({
        typeDefs,
        cache: { enabled: false },
    });
    await noCacheSchema.getSchema();
    console.timeEnd("No cache");

    // AST cache only
    console.log("\n2. AST Cache Only");
    console.time("AST cache (miss)");
    const astSchema1 = new Neo4jGraphQL({
        typeDefs,
        cache: { enabled: true, level: "ast" },
    });
    await astSchema1.getSchema();
    console.timeEnd("AST cache (miss)");

    console.time("AST cache (hit)");
    const astSchema2 = new Neo4jGraphQL({
        typeDefs,
        cache: { enabled: true, level: "ast" },
    });
    await astSchema2.getSchema();
    console.timeEnd("AST cache (hit)");

    // Model cache only
    console.log("\n3. Schema Model Cache Only");
    await astSchema2.clearCache(); // Clear AST cache

    console.time("Model cache (miss)");
    const modelSchema1 = new Neo4jGraphQL({
        typeDefs,
        cache: { enabled: true, level: "model" },
    });
    await modelSchema1.getSchema();
    console.timeEnd("Model cache (miss)");

    console.time("Model cache (hit)");
    const modelSchema2 = new Neo4jGraphQL({
        typeDefs,
        cache: { enabled: true, level: "model" },
    });
    await modelSchema2.getSchema();
    console.timeEnd("Model cache (hit)");

    // Both caches
    console.log("\n4. Both Caches (Recommended)");
    await modelSchema2.clearCache(); // Clear previous caches

    console.time("Both caches (miss)");
    const bothSchema1 = new Neo4jGraphQL({
        typeDefs,
        cache: { enabled: true, level: "both" },
    });
    await bothSchema1.getSchema();
    console.timeEnd("Both caches (miss)");

    console.time("Both caches (hit)");
    const bothSchema2 = new Neo4jGraphQL({
        typeDefs,
        cache: { enabled: true, level: "both" },
    });
    await bothSchema2.getSchema();
    console.timeEnd("Both caches (hit)");

    // Show cache stats
    const stats = await bothSchema2.getCacheStats();
    console.log("\n=== Cache Statistics ===");
    console.log(`AST: ${stats.ast.entries} entries (${stats.ast.totalSize} bytes)`);
    console.log(`Model: ${stats.model.entries} entries (${stats.model.totalSize} bytes)`);

    // Cleanup
    await bothSchema2.clearCache();
}

/**
 * Example 2: Production Configuration
 */
function productionConfig() {
    return new Neo4jGraphQL({
        typeDefs,
        cache: {
            enabled: process.env.NODE_ENV === "production",
            level: "both", // Maximum performance
            directory: process.env.CACHE_DIR || "/var/cache/neo4j-graphql",
            // No TTL in production - cache is valid until type defs change
        },
    });
}

/**
 * Example 3: Development Configuration
 */
function developmentConfig() {
    return new Neo4jGraphQL({
        typeDefs,
        cache: {
            enabled: true,
            level: "ast", // Lighter cache for faster iteration
            ttl: 5 * 60 * 1000, // 5 minutes - invalidate frequently
        },
    });
}

/**
 * Example 4: Staging Configuration
 */
function stagingConfig() {
    return new Neo4jGraphQL({
        typeDefs,
        cache: {
            enabled: true,
            level: "both",
            ttl: 60 * 60 * 1000, // 1 hour - balance between dev and prod
        },
    });
}

/**
 * Example 5: Dynamic Cache Configuration
 */
function dynamicConfig() {
    const cacheConfig = (() => {
        switch (process.env.NODE_ENV) {
            case "production":
                return {
                    enabled: true,
                    level: "both" as const,
                    directory: "/var/cache/neo4j-graphql",
                };
            case "staging":
                return {
                    enabled: true,
                    level: "both" as const,
                    ttl: 60 * 60 * 1000,
                };
            case "development":
                return {
                    enabled: true,
                    level: "ast" as const,
                    ttl: 5 * 60 * 1000,
                };
            case "test":
                return { enabled: false };
            default:
                return { enabled: true, level: "both" as const };
        }
    })();

    return new Neo4jGraphQL({
        typeDefs,
        cache: cacheConfig,
    });
}

/**
 * Example 6: Cache Monitoring
 */
async function monitorCache() {
    const neoSchema = new Neo4jGraphQL({
        typeDefs,
        cache: {
            enabled: true,
            level: "both",
        },
    });

    await neoSchema.getSchema();

    // Detailed statistics
    const stats = await neoSchema.getCacheStats();

    console.log("=== Cache Monitoring ===");
    console.log("\nAST Cache:");
    console.log(`  Entries: ${stats.ast.entries}`);
    console.log(`  Size: ${(stats.ast.totalSize / 1024).toFixed(2)} KB`);
    console.log(`  Oldest: ${stats.ast.oldestEntry?.toLocaleString()}`);
    console.log(`  Newest: ${stats.ast.newestEntry?.toLocaleString()}`);

    console.log("\nSchema Model Cache:");
    console.log(`  Entries: ${stats.model.entries}`);
    console.log(`  Size: ${(stats.model.totalSize / 1024).toFixed(2)} KB`);
    console.log(`  Oldest: ${stats.model.oldestEntry?.toLocaleString()}`);
    console.log(`  Newest: ${stats.model.newestEntry?.toLocaleString()}`);

    console.log("\nTotal Cache Size: " + `${((stats.ast.totalSize + stats.model.totalSize) / 1024).toFixed(2)} KB`);
}

/**
 * Example 7: Cache Warming Strategy
 */
async function warmCache() {
    console.log("Warming cache...");

    const schemas = [
        typeDefs, // Main schema
        // Add other schemas your app uses
    ];

    for (const schema of schemas) {
        const neoSchema = new Neo4jGraphQL({
            typeDefs: schema,
            cache: { enabled: true, level: "both" },
        });
        await neoSchema.getSchema();
    }

    console.log("Cache warming complete");
}

/**
 * Example 8: Periodic Cleanup with Monitoring
 */
function setupCacheCleanup(neoSchema: Neo4jGraphQL) {
    // Run cleanup every 6 hours
    setInterval(async () => {
        console.log("Running cache cleanup...");

        const before = await neoSchema.getCacheStats();
        const cleaned = await neoSchema.cleanupCache();
        const after = await neoSchema.getCacheStats();

        console.log(`Cleanup complete:
          AST: ${cleaned.ast} entries removed (${before.ast.entries} → ${after.ast.entries})
          Model: ${cleaned.model} entries removed (${before.model.entries} → ${after.model.entries})
        `);
    }, 6 * 60 * 60 * 1000);
}

/**
 * Example 9: Health Check with Cache Info
 */
async function healthCheck(neoSchema: Neo4jGraphQL) {
    const stats = await neoSchema.getCacheStats();

    return {
        status: "healthy",
        timestamp: new Date().toISOString(),
        cache: {
            ast: {
                enabled: stats.ast.entries > 0,
                entries: stats.ast.entries,
                size: stats.ast.totalSize,
            },
            model: {
                enabled: stats.model.entries > 0,
                entries: stats.model.entries,
                size: stats.model.totalSize,
            },
            total: {
                entries: stats.ast.entries + stats.model.entries,
                size: stats.ast.totalSize + stats.model.totalSize,
            },
        },
    };
}

/**
 * Example 10: Cache Level Selection Helper
 */
function selectCacheLevel(schemaSize: number, changeFrequency: "high" | "medium" | "low") {
    // Small schemas (< 50 types)
    if (schemaSize < 50) {
        return "ast"; // Lightweight, good enough
    }

    // Medium schemas (50-500 types)
    if (schemaSize < 500) {
        if (changeFrequency === "high") {
            return "ast"; // Faster cache updates
        }
        return "both"; // Best balance
    }

    // Large schemas (500+ types)
    // Always use both for maximum benefit
    return "both";
}

/**
 * Example 11: A/B Testing Cache Performance
 */
async function abTestCache() {
    const iterations = 5;

    // Test without cache
    const noCacheTimes: number[] = [];
    for (let i = 0; i < iterations; i++) {
        const start = Date.now();
        const schema = new Neo4jGraphQL({
            typeDefs,
            cache: { enabled: false },
        });
        await schema.getSchema();
        noCacheTimes.push(Date.now() - start);
    }

    // Test with cache
    const cacheTimes: number[] = [];
    for (let i = 0; i < iterations; i++) {
        const start = Date.now();
        const schema = new Neo4jGraphQL({
            typeDefs,
            cache: { enabled: true, level: "both" },
        });
        await schema.getSchema();
        cacheTimes.push(Date.now() - start);
    }

    console.log("\n=== A/B Test Results ===");
    console.log(`No cache avg: ${avg(noCacheTimes).toFixed(2)}ms`);
    console.log(`With cache avg: ${avg(cacheTimes).toFixed(2)}ms`);
    console.log(`Improvement: ${((1 - avg(cacheTimes) / avg(noCacheTimes)) * 100).toFixed(1)}%`);
}

function avg(numbers: number[]): number {
    return numbers.reduce((a, b) => a + b, 0) / numbers.length;
}

/**
 * Example 12: Express Server with Optimal Caching
 */
import express from "express";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@apollo/server/express4";
import neo4j from "neo4j-driver";

async function startServerWithCache() {
    const app = express();

    const driver = neo4j.driver(
        process.env.NEO4J_URI || "bolt://localhost:7687",
        neo4j.auth.basic("neo4j", "password")
    );

    // Determine cache configuration based on environment
    const cacheConfig = {
        enabled: process.env.NODE_ENV !== "test",
        level: process.env.CACHE_LEVEL || "both",
        directory: process.env.CACHE_DIR || ".cache/neo4j-graphql",
        ttl: process.env.CACHE_TTL ? parseInt(process.env.CACHE_TTL) : undefined,
    };

    console.log("Cache configuration:", cacheConfig);

    const neoSchema = new Neo4jGraphQL({
        typeDefs,
        driver,
        cache: cacheConfig,
    });

    console.log("Generating schema...");
    const startTime = Date.now();
    const schema = await neoSchema.getSchema();
    const duration = Date.now() - startTime;
    console.log(`Schema generated in ${duration}ms`);

    // Show cache stats
    const stats = await neoSchema.getCacheStats();
    console.log("\nCache Statistics:");
    console.log(`  AST: ${stats.ast.entries} entries (${stats.ast.totalSize} bytes)`);
    console.log(`  Model: ${stats.model.entries} entries (${stats.model.totalSize} bytes)`);

    const server = new ApolloServer({ schema });
    await server.start();

    app.use("/graphql", express.json(), expressMiddleware(server, {
        context: async () => ({ driver }),
    }));

    // Health check with cache info
    app.get("/health", async (req, res) => {
        const health = await healthCheck(neoSchema);
        res.json(health);
    });

    // Cache management endpoints
    app.get("/admin/cache/stats", async (req, res) => {
        const stats = await neoSchema.getCacheStats();
        res.json(stats);
    });

    app.post("/admin/cache/clear", async (req, res) => {
        await neoSchema.clearCache();
        res.json({ message: "Cache cleared" });
    });

    app.post("/admin/cache/cleanup", async (req, res) => {
        const cleaned = await neoSchema.cleanupCache();
        res.json({ cleaned });
    });

    // Setup periodic cleanup if TTL is configured
    if (cacheConfig.ttl) {
        setupCacheCleanup(neoSchema);
    }

    const port = process.env.PORT || 4000;
    app.listen(port, () => {
        console.log(`\nServer running on http://localhost:${port}/graphql`);
        console.log(`Health check: http://localhost:${port}/health`);
    });

    return { app, server, neoSchema };
}

/**
 * Example 13: Load Testing with Cache
 */
async function loadTestWithCache() {
    const concurrentRequests = 10;

    console.log(`\n=== Load Test: ${concurrentRequests} concurrent initializations ===\n`);

    // Without cache
    console.log("Without cache:");
    const start1 = Date.now();
    await Promise.all(
        Array.from({ length: concurrentRequests }, async () => {
            const schema = new Neo4jGraphQL({
                typeDefs,
                cache: { enabled: false },
            });
            await schema.getSchema();
        })
    );
    const time1 = Date.now() - start1;
    console.log(`Total time: ${time1}ms`);
    console.log(`Average: ${(time1 / concurrentRequests).toFixed(2)}ms per schema`);

    // With cache
    console.log("\nWith cache (both levels):");
    const start2 = Date.now();
    await Promise.all(
        Array.from({ length: concurrentRequests }, async () => {
            const schema = new Neo4jGraphQL({
                typeDefs,
                cache: { enabled: true, level: "both" },
            });
            await schema.getSchema();
        })
    );
    const time2 = Date.now() - start2;
    console.log(`Total time: ${time2}ms`);
    console.log(`Average: ${(time2 / concurrentRequests).toFixed(2)}ms per schema`);
    console.log(`Improvement: ${((1 - time2 / time1) * 100).toFixed(1)}%`);
}

/**
 * Example 14: Cache Strategy for Microservices
 */
class GraphQLServiceWithCache {
    private neoSchema?: Neo4jGraphQL;
    private initPromise?: Promise<void>;

    async initialize() {
        if (this.initPromise) {
            return this.initPromise;
        }

        this.initPromise = (async () => {
            console.log("Initializing GraphQL service with cache...");
            const start = Date.now();

            this.neoSchema = new Neo4jGraphQL({
                typeDefs,
                cache: {
                    enabled: true,
                    level: "both",
                    directory: `.cache/${process.env.SERVICE_NAME || "graphql"}`,
                },
            });

            await this.neoSchema.getSchema();

            const duration = Date.now() - start;
            console.log(`Service initialized in ${duration}ms`);

            // Log cache effectiveness
            const stats = await this.neoSchema.getCacheStats();
            const totalCached = stats.ast.entries + stats.model.entries;
            if (totalCached > 0) {
                console.log(`Using cached schema (${totalCached} cache entries)`);
            }
        })();

        return this.initPromise;
    }

    async getSchema() {
        await this.initialize();
        return this.neoSchema!.getSchema();
    }

    async shutdown() {
        // Optionally clear cache on shutdown
        if (process.env.CLEAR_CACHE_ON_SHUTDOWN === "true") {
            await this.neoSchema?.clearCache();
        }
    }
}

/**
 * Example 15: Cache Size Monitoring
 */
async function monitorCacheSize(neoSchema: Neo4jGraphQL) {
    const stats = await neoSchema.getCacheStats();

    const totalSize = stats.ast.totalSize + stats.model.totalSize;
    const maxSize = 100 * 1024 * 1024; // 100 MB

    if (totalSize > maxSize) {
        console.warn(`Cache size (${(totalSize / 1024 / 1024).toFixed(2)}MB) exceeds threshold`);

        // Option 1: Clear entire cache
        await neoSchema.clearCache();

        // Option 2: Cleanup expired only
        await neoSchema.cleanupCache();

        console.log("Cache cleaned up");
    }

    return {
        size: totalSize,
        sizeFormatted: `${(totalSize / 1024).toFixed(2)} KB`,
        percentage: ((totalSize / maxSize) * 100).toFixed(2) + "%",
    };
}

/**
 * Example 16: Kubernetes Deployment with Cache
 */
const k8sConfig = {
    // Use persistent volume for cache
    cache: {
        enabled: true,
        level: "both" as const,
        directory: "/cache/neo4j-graphql", // Mounted volume
    },

    // ConfigMap environment variables
    // CACHE_DIR=/cache/neo4j-graphql
    // CACHE_LEVEL=both
    // NODE_ENV=production
};

/**
 * Run examples
 */
if (require.main === module) {
    (async () => {
        await compareCacheLevels();
        // await loadTestWithCache();
        // await abTestCache();
    })().catch(console.error);
}

export {
    compareCacheLevels,
    productionConfig,
    developmentConfig,
    stagingConfig,
    dynamicConfig,
    monitorCache,
    loadTestWithCache,
    abTestCache,
    GraphQLServiceWithCache,
};
