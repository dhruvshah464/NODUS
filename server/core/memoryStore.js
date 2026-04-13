/**
 * NODUS Memory Store
 * Persistent learning system for design patterns and fixes
 */

const fs = require('fs');
const path = require('path');

class MemoryStore {
    constructor(storagePath = './memory') {
        this.storagePath = storagePath;
        this.memoryFile = path.join(storagePath, 'designs.json');
        this.indexFile = path.join(storagePath, 'index.json');
        
        // Initialize storage
        this.initializeStorage();
        this.memory = this.loadMemory();
        this.index = this.loadIndex();
    }

    /**
     * Initialize storage directory
     */
    initializeStorage() {
        if (!fs.existsSync(this.storagePath)) {
            fs.mkdirSync(this.storagePath, { recursive: true });
        }
    }

    /**
     * Load all memories from disk
     */
    loadMemory() {
        try {
            if (fs.existsSync(this.memoryFile)) {
                const data = fs.readFileSync(this.memoryFile, 'utf-8');
                return JSON.parse(data);
            }
        } catch (error) {
            console.warn('Failed to load memory:', error.message);
        }
        return [];
    }

    /**
     * Load index from disk
     */
    loadIndex() {
        try {
            if (fs.existsSync(this.indexFile)) {
                const data = fs.readFileSync(this.indexFile, 'utf-8');
                return JSON.parse(data);
            }
        } catch (error) {
            console.warn('Failed to load index:', error.message);
        }
        return { byComponent: {}, byIssue: {} };
    }

    /**
     * Save memory entry
     */
    saveEntry(entry) {
        const enhanced = {
            id: this.generateId(),
            timestamp: Date.now(),
            ...entry
        };

        this.memory.push(enhanced);
        this.updateIndex(enhanced);
        this.persistMemory();

        return enhanced;
    }

    /**
     * Update index for fast lookup
     */
    updateIndex(entry) {
        const componentType = entry.componentType || 'generic';
        
        // Index by component
        if (!this.index.byComponent[componentType]) {
            this.index.byComponent[componentType] = [];
        }
        this.index.byComponent[componentType].push(entry.id);

        // Index by issues found
        if (entry.issues) {
            for (const issue of entry.issues) {
                if (!this.index.byIssue[issue]) {
                    this.index.byIssue[issue] = [];
                }
                this.index.byIssue[issue].push(entry.id);
            }
        }

        this.persistIndex();
    }

    /**
     * Find similar past designs
     */
    findSimilar(description, componentType) {
        // Look up by component type
        if (this.index.byComponent[componentType]) {
            const ids = this.index.byComponent[componentType];
            return this.memory.filter(m => ids.includes(m.id)).slice(-5); // Last 5 similar
        }
        return [];
    }

    /**
     * Find solutions for specific issues
     */
    findSolutionsForIssue(issue) {
        if (this.index.byIssue[issue]) {
            const ids = this.index.byIssue[issue];
            return this.memory
                .filter(m => ids.includes(m.id))
                .filter(m => m.fixes && m.fixes.length > 0)
                .map(m => ({
                    componentType: m.componentType,
                    fixes: m.fixes,
                    finalScore: m.final_score,
                    timestamp: m.timestamp
                }))
                .slice(-3); // Last 3 solutions
        }
        return [];
    }

    /**
     * Get common fixes for a component type
     */
    getCommonFixesFor(componentType) {
        const entries = this.memory.filter(m => m.componentType === componentType);
        
        if (entries.length === 0) return [];

        // Aggregate fixes
        const fixStats = {};
        for (const entry of entries) {
            if (entry.fixes) {
                for (const fix of entry.fixes) {
                    const key = fix.issue;
                    if (!fixStats[key]) {
                        fixStats[key] = {
                            issue: fix.issue,
                            why: fix.why,
                            impact: fix.impact,
                            count: 0,
                            avgImprovement: 0
                        };
                    }
                    fixStats[key].count++;
                }
            }
        }

        return Object.values(fixStats).sort((a, b) => b.count - a.count);
    }

    /**
     * Get statistics
     */
    getStatistics() {
        const stats = {
            totalDesigns: this.memory.length,
            byComponent: {},
            averageScore: 0,
            commonIssues: {},
            successRate: 0
        };

        if (this.memory.length === 0) return stats;

        let totalScore = 0;
        let successCount = 0;

        for (const entry of this.memory) {
            totalScore += entry.final_score || 0;
            if (entry.final_score >= 90) successCount++;

            const comp = entry.componentType || 'generic';
            stats.byComponent[comp] = (stats.byComponent[comp] || 0) + 1;

            if (entry.issues) {
                for (const issue of entry.issues) {
                    stats.commonIssues[issue] = (stats.commonIssues[issue] || 0) + 1;
                }
            }
        }

        stats.averageScore = Math.round(totalScore / this.memory.length);
        stats.successRate = Math.round((successCount / this.memory.length) * 100);

        return stats;
    }

    /**
     * Get learning insights
     */
    getLearningInsights() {
        const stats = this.getStatistics();
        
        return {
            hasLearned: this.memory.length > 0,
            designsProcessed: stats.totalDesigns,
            successRate: stats.successRate,
            averageTrustScore: stats.averageScore,
            mostCommonIssue: Object.entries(stats.commonIssues)
                .sort(([, a], [, b]) => b - a)[0]?.[0] || null,
            componentExperience: stats.byComponent
        };
    }

    /**
     * Clear memory (for testing)
     */
    clearMemory() {
        this.memory = [];
        this.index = { byComponent: {}, byIssue: {} };
        this.persistMemory();
        this.persistIndex();
    }

    /**
     * Persist memory to disk
     */
    persistMemory() {
        try {
            fs.writeFileSync(this.memoryFile, JSON.stringify(this.memory, null, 2));
        } catch (error) {
            console.error('Failed to persist memory:', error.message);
        }
    }

    /**
     * Persist index to disk
     */
    persistIndex() {
        try {
            fs.writeFileSync(this.indexFile, JSON.stringify(this.index, null, 2));
        } catch (error) {
            console.error('Failed to persist index:', error.message);
        }
    }

    /**
     * Generate unique ID
     */
    generateId() {
        return `design_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Example entry format
     */
    static exampleEntry() {
        return {
            componentType: 'counter',
            description: '8-bit counter with reset',
            issues: ['overflow_handling', 'property_coverage'],
            fixes: [
                {
                    issue: 'Missing overflow detection',
                    fixType: 'add_logic',
                    why: 'Overflow occurs when arithmetic result exceeds bit width',
                    impact: '+18 trust score',
                    confidence: 'High',
                    applied: true
                }
            ],
            initial_score: 62,
            iterations: 3,
            final_score: 96,
            rtl: '/* generated code */'
        };
    }
}

module.exports = MemoryStore;
