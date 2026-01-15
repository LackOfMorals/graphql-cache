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

import { print, DocumentNode } from 'graphql';
import * as crypto from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import type { Neo4jGraphQLSchemaModel } from '../schema-model/Neo4jGraphQLSchemaModel';

interface SchemaModelCacheEntry {
    version: string;
    hash: string;
    model: SerializedSchemaModel;
    timestamp: number;
}

interface SerializedSchemaModel {
    // Simplified representation that can be JSON serialized
    // This would need to be expanded based on actual SchemaModel structure
    concreteEntities: any[];
    compositeEntities: any[];
    operations: Record<string, any>;
    annotations: any;
}

interface SchemaModelCacheOptions {
    directory?: string;
    ttl?: number;
    version: string;
}

/**
 * Advanced cache for Neo4jGraphQLSchemaModel to maximize startup performance.
 * 
 * This cache stores the fully processed schema model, avoiding both:
 * 1. Parsing the type definitions (AST generation)
 * 2. Processing the AST into a schema model
 * 
 * This provides the maximum performance benefit but requires implementing
 * serialization/deserialization for the schema model.
 * 
 * @example
 * ```typescript
 * const cache = new SchemaModelCache({ version: '5.0.0' });
 * 
 * // Try to get from cache
 * let model = await cache.get(document, resolvers);
 * if (!model) {
 *   // Cache miss - generate and cache
 *   model = generateModel(document, resolvers);
 *   await cache.set(document, model, resolvers);
 * }
 * ```
 */
export class SchemaModelCache {
    private cacheDir: string;
    private ttl?: number;
    private version: string;

    constructor(options: SchemaModelCacheOptions) {
        this.cacheDir = options.directory || '.neo4j-graphql-cache';
        this.ttl = options.ttl;
        this.version = options.version;
    }

    /**
     * Generate a hash of the document and resolvers for cache key
     */
    private getHash(document: DocumentNode, resolvers?: any): string {
        // Include both document and resolvers in hash
        // as resolvers can affect model generation
        const content = print(document) + JSON.stringify(resolvers || {});
        return crypto
            .createHash('sha256')
            .update(content + this.version)
            .digest('hex');
    }

    /**
     * Get the file path for a cached entry
     */
    private getCachePath(hash: string): string {
        return path.join(this.cacheDir, 'model', `${hash}.json`);
    }

    /**
     * Check if a cache entry is still valid
     */
    private isValid(entry: SchemaModelCacheEntry): boolean {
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
     * Serialize a schema model for caching
     * 
     * Note: This is a placeholder implementation. The actual implementation
     * would need to handle the specific structure of Neo4jGraphQLSchemaModel
     * and deal with circular references, class instances, etc.
     */
    private serializeSchemaModel(model: Neo4jGraphQLSchemaModel): SerializedSchemaModel {
        // This would need to be implemented based on the actual SchemaModel structure
        // For now, this is a conceptual outline
        
        return {
            concreteEntities: model.concreteEntities.map((entity) => ({
                // Serialize entity properties
                name: entity.name,
                description: entity.description,
                labels: entity.labels,
                // Attributes need special handling - they contain complex types
                attributes: this.serializeAttributes(entity.attributes),
                // Annotations can usually be serialized directly
                annotations: entity.annotations,
                // Relationships need special handling to avoid circular refs
                relationships: this.serializeRelationships(entity.relationships),
            })),
            compositeEntities: model.compositeEntities.map((entity) => ({
                name: entity.name,
                // Reference concrete entities by name to avoid duplication
                concreteEntityNames: entity.concreteEntities.map((e) => e.name),
                annotations: entity.annotations,
            })),
            operations: Object.fromEntries(
                Object.entries(model.operations).map(([name, operation]) => [
                    name,
                    {
                        name: operation.name,
                        attributes: this.serializeAttributes(operation.attributes),
                        userResolvedAttributes: this.serializeAttributes(operation.userResolvedAttributes),
                        annotations: operation.annotations,
                    },
                ])
            ),
            annotations: model.annotations,
        };
    }

    /**
     * Helper to serialize attributes, handling circular references
     */
    private serializeAttributes(attributes: Map<string, any>): any[] {
        return Array.from(attributes.values()).map((attr) => ({
            name: attr.name,
            type: this.serializeAttributeType(attr.type),
            args: attr.args,
            annotations: attr.annotations,
            description: attr.description,
            isNullable: attr.isNullable,
        }));
    }

    /**
     * Helper to serialize attribute types
     */
    private serializeAttributeType(type: any): any {
        if (!type) return null;

        // Handle different attribute type classes
        return {
            kind: type.constructor.name,
            name: type.name,
            // Handle nested types like ListType
            ofType: type.ofType ? this.serializeAttributeType(type.ofType) : undefined,
        };
    }

    /**
     * Helper to serialize relationships, avoiding circular references
     */
    private serializeRelationships(relationships: Map<string, any>): any[] {
        return Array.from(relationships.values()).map((rel) => ({
            name: rel.name,
            type: rel.type,
            direction: rel.direction,
            // Reference target by name instead of object to avoid circular refs
            targetName: rel.target.name,
            sourceName: rel.source.name,
            isList: rel.isList,
            queryDirection: rel.queryDirection,
            nestedOperations: rel.nestedOperations,
            aggregate: rel.aggregate,
            isNullable: rel.isNullable,
            description: rel.description,
            annotations: rel.annotations,
            propertiesTypeName: rel.propertiesTypeName,
        }));
    }

    /**
     * Deserialize a cached schema model
     * 
     * Note: This is a placeholder. The actual implementation would need to:
     * 1. Reconstruct all entity objects
     * 2. Rebuild relationships between entities
     * 3. Handle circular references properly
     * 4. Instantiate the correct class types
     */
    private deserializeSchemaModel(serialized: SerializedSchemaModel): Neo4jGraphQLSchemaModel {
        // This would require implementing fromJSON methods on all entity classes
        // or a comprehensive deserialization strategy
        
        throw new Error('Schema model deserialization not yet implemented');
        
        // Conceptual outline:
        // 1. Create all entities first (without relationships)
        // 2. Build a map of entity names to entity objects
        // 3. Populate relationships using the name map
        // 4. Reconstruct the full schema model
    }

    /**
     * Get a cached schema model if it exists and is valid
     */
    async get(document: DocumentNode, resolvers?: any): Promise<Neo4jGraphQLSchemaModel | null> {
        const hash = this.getHash(document, resolvers);
        const cachePath = this.getCachePath(hash);

        try {
            const cached = await fs.readFile(cachePath, 'utf-8');
            const entry: SchemaModelCacheEntry = JSON.parse(cached);

            // Validate the cache entry
            if (!this.isValid(entry)) {
                // Invalid - delete and return null
                await fs.unlink(cachePath).catch(() => {
                    /* ignore errors */
                });
                return null;
            }

            // Deserialize the schema model
            return this.deserializeSchemaModel(entry.model);
        } catch (error) {
            // Cache miss or read error
            return null;
        }
    }

    /**
     * Store a schema model in the cache
     */
    async set(document: DocumentNode, model: Neo4jGraphQLSchemaModel, resolvers?: any): Promise<void> {
        const hash = this.getHash(document, resolvers);
        const cachePath = this.getCachePath(hash);

        try {
            // Ensure cache directory exists
            await fs.mkdir(path.dirname(cachePath), { recursive: true });

            const entry: SchemaModelCacheEntry = {
                version: this.version,
                hash,
                model: this.serializeSchemaModel(model),
                timestamp: Date.now(),
            };

            await fs.writeFile(cachePath, JSON.stringify(entry));
        } catch (error) {
            // Log error but don't throw - cache is optional
            console.warn('Failed to write schema model cache:', error);
        }
    }

    /**
     * Clear all cached schema models
     */
    async clear(): Promise<void> {
        const modelCacheDir = path.join(this.cacheDir, 'model');
        try {
            await fs.rm(modelCacheDir, { recursive: true, force: true });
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
        const modelCacheDir = path.join(this.cacheDir, 'model');

        try {
            const files = await fs.readdir(modelCacheDir);
            let totalSize = 0;
            let oldestTimestamp = Infinity;
            let newestTimestamp = 0;

            await Promise.all(
                files.map(async (file) => {
                    const filePath = path.join(modelCacheDir, file);
                    const stats = await fs.stat(filePath);
                    totalSize += stats.size;

                    try {
                        const content = await fs.readFile(filePath, 'utf-8');
                        const entry: SchemaModelCacheEntry = JSON.parse(content);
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

        const modelCacheDir = path.join(this.cacheDir, 'model');
        let cleaned = 0;

        try {
            const files = await fs.readdir(modelCacheDir);

            await Promise.all(
                files.map(async (file) => {
                    const filePath = path.join(modelCacheDir, file);
                    try {
                        const content = await fs.readFile(filePath, 'utf-8');
                        const entry: SchemaModelCacheEntry = JSON.parse(content);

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
