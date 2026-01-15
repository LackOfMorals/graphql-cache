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

import { parse, print, DocumentNode } from 'graphql';
import * as crypto from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';

interface ASTCacheEntry {
    version: string;
    hash: string;
    ast: string; // serialized AST using print()
    timestamp: number;
}

interface ASTCacheOptions {
    directory?: string;
    ttl?: number; // Time to live in milliseconds
    version: string; // Library version for cache invalidation
}

/**
 * Cache for GraphQL AST (Abstract Syntax Tree) to speed up startup time.
 * 
 * This cache stores the parsed DocumentNode as a serialized string,
 * avoiding the need to re-parse type definitions on every startup.
 * 
 * @example
 * ```typescript
 * const cache = new ASTCache({ version: '5.0.0' });
 * 
 * // Try to get from cache
 * let ast = await cache.get(typeDefs);
 * if (!ast) {
 *   // Cache miss - parse and cache
 *   ast = parse(typeDefs);
 *   await cache.set(typeDefs, ast);
 * }
 * ```
 */
export class ASTCache {
    private cacheDir: string;
    private ttl?: number;
    private version: string;

    constructor(options: ASTCacheOptions) {
        this.cacheDir = options.directory || '.neo4j-graphql-cache';
        this.ttl = options.ttl;
        this.version = options.version;
    }

    /**
     * Generate a hash of the type definitions for cache key
     */
    private getHash(typeDefs: string): string {
        return crypto
            .createHash('sha256')
            .update(typeDefs + this.version)
            .digest('hex');
    }

    /**
     * Get the file path for a cached entry
     */
    private getCachePath(hash: string): string {
        return path.join(this.cacheDir, 'ast', `${hash}.json`);
    }

    /**
     * Check if a cache entry is still valid
     */
    private isValid(entry: ASTCacheEntry): boolean {
        // Check version
        if (entry.version !== this.version) {
            return false;
        }

        // Check TTL if configured
        if (this.ttl) {
            const age = Date.now() - entry.timestamp;
            if (age > this.ttl) {
                return false;
            }
        }

        return true;
    }

    /**
     * Get a cached AST if it exists and is valid
     * 
     * @param typeDefs - The GraphQL type definitions as a string
     * @returns The cached DocumentNode or null if not found/invalid
     */
    async get(typeDefs: string): Promise<DocumentNode | null> {
        const hash = this.getHash(typeDefs);
        const cachePath = this.getCachePath(hash);

        try {
            const cached = await fs.readFile(cachePath, 'utf-8');
            const entry: ASTCacheEntry = JSON.parse(cached);

            // Validate the cache entry
            if (!this.isValid(entry)) {
                // Invalid - delete and return null
                await fs.unlink(cachePath).catch(() => {
                    /* ignore errors */
                });
                return null;
            }

            // Parse the serialized AST
            return parse(entry.ast);
        } catch (error) {
            // Cache miss or read error
            return null;
        }
    }

    /**
     * Store an AST in the cache
     * 
     * @param typeDefs - The GraphQL type definitions as a string
     * @param ast - The parsed DocumentNode to cache
     */
    async set(typeDefs: string, ast: DocumentNode): Promise<void> {
        const hash = this.getHash(typeDefs);
        const cachePath = this.getCachePath(hash);

        try {
            // Ensure cache directory exists
            await fs.mkdir(path.dirname(cachePath), { recursive: true });

            const entry: ASTCacheEntry = {
                version: this.version,
                hash,
                ast: print(ast), // Serialize AST to string
                timestamp: Date.now(),
            };

            await fs.writeFile(cachePath, JSON.stringify(entry, null, 2));
        } catch (error) {
            // Log error but don't throw - cache is optional
            console.warn('Failed to write AST cache:', error);
        }
    }

    /**
     * Clear all cached AST entries
     */
    async clear(): Promise<void> {
        const astCacheDir = path.join(this.cacheDir, 'ast');
        try {
            await fs.rm(astCacheDir, { recursive: true, force: true });
        } catch (error) {
            // Directory doesn't exist or other error - ignore
        }
    }

    /**
     * Get cache statistics
     */
    async getStats(): Promise<{
        entries: number;
        totalSize: number;
        oldestEntry?: Date;
        newestEntry?: Date;
    }> {
        const astCacheDir = path.join(this.cacheDir, 'ast');
        
        try {
            const files = await fs.readdir(astCacheDir);
            let totalSize = 0;
            let oldestTimestamp = Infinity;
            let newestTimestamp = 0;

            await Promise.all(
                files.map(async (file) => {
                    const filePath = path.join(astCacheDir, file);
                    const stats = await fs.stat(filePath);
                    totalSize += stats.size;

                    try {
                        const content = await fs.readFile(filePath, 'utf-8');
                        const entry: ASTCacheEntry = JSON.parse(content);
                        oldestTimestamp = Math.min(oldestTimestamp, entry.timestamp);
                        newestTimestamp = Math.max(newestTimestamp, entry.timestamp);
                    } catch {
                        // Ignore invalid entries
                    }
                })
            );

            return {
                entries: files.length,
                totalSize,
                oldestEntry: oldestTimestamp !== Infinity ? new Date(oldestTimestamp) : undefined,
                newestEntry: newestTimestamp > 0 ? new Date(newestTimestamp) : undefined,
            };
        } catch {
            return {
                entries: 0,
                totalSize: 0,
            };
        }
    }

    /**
     * Clean up expired cache entries
     */
    async cleanup(): Promise<number> {
        if (!this.ttl) {
            return 0;
        }

        const astCacheDir = path.join(this.cacheDir, 'ast');
        let cleaned = 0;

        try {
            const files = await fs.readdir(astCacheDir);

            await Promise.all(
                files.map(async (file) => {
                    const filePath = path.join(astCacheDir, file);
                    try {
                        const content = await fs.readFile(filePath, 'utf-8');
                        const entry: ASTCacheEntry = JSON.parse(content);

                        if (!this.isValid(entry)) {
                            await fs.unlink(filePath);
                            cleaned++;
                        }
                    } catch {
                        // Invalid file - delete it
                        await fs.unlink(filePath).catch(() => {
                            /* ignore */
                        });
                        cleaned++;
                    }
                })
            );
        } catch {
            // Directory doesn't exist - nothing to clean
        }

        return cleaned;
    }
}
