/*
 * Production Monitoring Integration Example
 * 
 * Shows how to integrate cache performance and memory monitoring
 * into your production application
 */

const { Neo4jGraphQL } = require('@neo4j/graphql');
const neo4j = require('neo4j-driver');
const express = require('express');

class MonitoredNeo4jGraphQL {
    constructor(config) {
        this.config = config;
        this.metrics = {
            schemaGeneration: {
                time: 0,
                memoryBefore: 0,
                memoryAfter: 0,
                memoryDelta: 0,
                timestamp: null,
            },
            cache: {
                hits: 0,
                misses: 0,
                lastCheck: null,
            },
        };
    }

    async initialize() {
        console.log('🚀 Initializing Neo4j GraphQL with monitoring...');

        // Memory baseline
        const memBefore = process.memoryUsage();
        const startTime = Date.now();

        // Create Neo4j GraphQL instance
        this.neoSchema = new Neo4jGraphQL({
            typeDefs: this.config.typeDefs,
            driver: this.config.driver,
            cache: {
                enabled: true,
                level: 'both',
                directory: this.config.cacheDir || '.neo4j-graphql-cache',
            },
        });

        // Generate schema
        this.schema = await this.neoSchema.getSchema();

        // Record metrics
        const duration = Date.now() - startTime;
        const memAfter = process.memoryUsage();

        this.metrics.schemaGeneration = {
            time: duration,
            memoryBefore: memBefore.heapUsed,
            memoryAfter: memAfter.heapUsed,
            memoryDelta: memAfter.heapUsed - memBefore.heapUsed,
            timestamp: new Date().toISOString(),
        };

        // Get cache stats
        const cacheStats = await this.neoSchema.getCacheStats();
        this.metrics.cache = {
            ...this.metrics.cache,
            astEntries: cacheStats.ast.entries,
            modelEntries: cacheStats.model.entries,
            astSize: cacheStats.ast.totalSize,
            modelSize: cacheStats.model.totalSize,
            lastCheck: new Date().toISOString(),
        };

        // Determine if cache was hit
        if (cacheStats.ast.entries > 0 || cacheStats.model.entries > 0) {
            // Cache existed, likely a hit
            this.metrics.cache.hits++;
        } else {
            this.metrics.cache.misses++;
        }

        // Log startup metrics
        console.log('✅ Schema ready!');
        console.log(`   Time: ${duration}ms`);
        console.log(`   Memory: ${this.formatBytes(memAfter.heapUsed)} (+${this.formatBytes(memAfter.heapUsed - memBefore.heapUsed)})`);
        console.log(`   Cache: ${cacheStats.model.entries > 0 ? 'HIT' : 'MISS'}\n`);

        return this.schema;
    }

    formatBytes(bytes) {
        return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
    }

    getMetrics() {
        const currentMem = process.memoryUsage();
        
        return {
            schemaGeneration: {
                durationMs: this.metrics.schemaGeneration.time,
                memoryUsedMB: this.formatBytes(this.metrics.schemaGeneration.memoryAfter),
                memoryAllocatedMB: this.formatBytes(this.metrics.schemaGeneration.memoryDelta),
                timestamp: this.metrics.schemaGeneration.timestamp,
            },
            cache: {
                hits: this.metrics.cache.hits,
                misses: this.metrics.cache.misses,
                hitRate: ((this.metrics.cache.hits / (this.metrics.cache.hits + this.metrics.cache.misses)) * 100).toFixed(1) + '%',
                astEntries: this.metrics.cache.astEntries,
                modelEntries: this.metrics.cache.modelEntries,
                totalSizeMB: this.formatBytes((this.metrics.cache.astSize || 0) + (this.metrics.cache.modelSize || 0)),
            },
            currentMemory: {
                heapUsedMB: this.formatBytes(currentMem.heapUsed),
                heapTotalMB: this.formatBytes(currentMem.heapTotal),
                rssMB: this.formatBytes(currentMem.rss),
                externalMB: this.formatBytes(currentMem.external),
            },
            uptime: {
                seconds: process.uptime(),
                formatted: this.formatUptime(process.uptime()),
            },
        };
    }

    formatUptime(seconds) {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);
        return `${hours}h ${minutes}m ${secs}s`;
    }

    async getDetailedMetrics() {
        const cacheStats = await this.neoSchema.getCacheStats();
        
        return {
            ...this.getMetrics(),
            cacheDetails: {
                ast: {
                    entries: cacheStats.ast.entries,
                    sizeMB: this.formatBytes(cacheStats.ast.totalSize),
                    oldestEntry: cacheStats.ast.oldestEntry,
                    newestEntry: cacheStats.ast.newestEntry,
                },
                model: {
                    entries: cacheStats.model.entries,
                    sizeMB: this.formatBytes(cacheStats.model.totalSize),
                    oldestEntry: cacheStats.model.oldestEntry,
                    newestEntry: cacheStats.model.newestEntry,
                },
            },
        };
    }
}

// Example Express.js integration
async function createServer() {
    const app = express();

    const driver = neo4j.driver(
        process.env.NEO4J_URI,
        neo4j.auth.basic(process.env.NEO4J_USER, process.env.NEO4J_PASSWORD)
    );

    const typeDefs = `
        type User @node {
            id: ID! @id
            name: String!
            posts: [Post!]! @relationship(type: "AUTHORED", direction: OUT)
        }
        type Post @node {
            id: ID! @id
            title: String!
            authors: [User!]! @relationship(type: "AUTHORED", direction: IN)
        }
    `;

    const monitoredSchema = new MonitoredNeo4jGraphQL({
        typeDefs,
        driver,
    });

    await monitoredSchema.initialize();

    // Health check endpoint with metrics
    app.get('/health', (req, res) => {
        const metrics = monitoredSchema.getMetrics();
        res.json({
            status: 'healthy',
            ...metrics,
        });
    });

    // Detailed metrics endpoint
    app.get('/metrics/detailed', async (req, res) => {
        const metrics = await monitoredSchema.getDetailedMetrics();
        res.json(metrics);
    });

    // Prometheus metrics endpoint
    app.get('/metrics', (req, res) => {
        const metrics = monitoredSchema.getMetrics();
        
        // Prometheus format
        const prometheusMetrics = `
# HELP graphql_schema_generation_time_ms Time to generate GraphQL schema
# TYPE graphql_schema_generation_time_ms gauge
graphql_schema_generation_time_ms ${metrics.schemaGeneration.durationMs}

# HELP graphql_schema_memory_bytes Memory used during schema generation
# TYPE graphql_schema_memory_bytes gauge
graphql_schema_memory_bytes ${monitoredSchema.metrics.schemaGeneration.memoryDelta}

# HELP graphql_cache_hit_rate Cache hit rate percentage
# TYPE graphql_cache_hit_rate gauge
graphql_cache_hit_rate ${parseFloat(metrics.cache.hitRate)}

# HELP graphql_memory_heap_used_bytes Current heap memory used
# TYPE graphql_memory_heap_used_bytes gauge
graphql_memory_heap_used_bytes ${process.memoryUsage().heapUsed}

# HELP graphql_memory_rss_bytes Current RSS memory
# TYPE graphql_memory_rss_bytes gauge
graphql_memory_rss_bytes ${process.memoryUsage().rss}
        `.trim();

        res.type('text/plain').send(prometheusMetrics);
    });

    // Cache management endpoints
    app.post('/admin/cache/clear', async (req, res) => {
        await monitoredSchema.neoSchema.clearCache();
        res.json({ message: 'Cache cleared' });
    });

    app.get('/admin/cache/stats', async (req, res) => {
        const stats = await monitoredSchema.neoSchema.getCacheStats();
        res.json(stats);
    });

    return app;
}

// Example usage
if (require.main === module) {
    createServer().then(app => {
        app.listen(4000, () => {
            console.log('Server running on http://localhost:4000');
            console.log('Health: http://localhost:4000/health');
            console.log('Metrics: http://localhost:4000/metrics');
        });
    });
}

module.exports = { MonitoredNeo4jGraphQL, createServer };
