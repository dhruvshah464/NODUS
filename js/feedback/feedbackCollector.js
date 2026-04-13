/**
 * Feedback Learning System
 * Collects user feedback and builds training datasets for model improvement
 */

class FeedbackCollector {
    constructor(storageAdapter = null) {
        this.feedbackData = [];
        this.storage = storageAdapter; // Pluggable storage backend
        this.stats = {
            totalFeedback: 0,
            averageRating: 0,
            correctionsCount: 0
        };
    }

    /**
     * Collect feedback from user
     */
    async collect(feedbackEntry) {
        const normalized = this._normalizeFeedback(feedbackEntry);

        this.feedbackData.push(normalized);
        this._updateStats();

        // Store persistently if storage adapter available
        if (this.storage) {
            await this.storage.save(normalized);
        }

        console.log(`📊 Feedback #${this.feedbackData.length} | Rating: ${normalized.rating}/5`);

        return {
            feedbackId: normalized.id,
            stored: !!this.storage,
            stats: this.stats
        };
    }

    /**
     * Normalize feedback entry
     */
    _normalizeFeedback(entry) {
        return {
            id: 'fb_' + Math.random().toString(36).substr(2, 9),
            sessionId: entry.sessionId,
            specId: entry.specId,
            timestamp: entry.timestamp || new Date().toISOString(),

            // Input data
            userDescription: entry.userDescription || '',
            generatedCode: entry.generatedCode,

            // User evaluation
            rating: Math.min(5, Math.max(1, entry.rating || 3)), // Clamp 1-5
            comments: entry.comments || '',
            
            // Corrections
            userCorrections: entry.corrections || null,
            changesMade: entry.corrections ? 'yes' : 'no',

            // Metadata
            usefulnessScore: this._calculateUsefulness(entry),
            correctionType: this._identifyCorrectionType(entry),
            acceptanceScore: this._calculateAcceptance(entry)
        };
    }

    /**
     * Calculate usefulness via heuristics
     */
    _calculateUsefulness(entry) {
        let score = 0;

        if (entry.rating >= 4) score += 2;
        if (entry.rating >= 3) score += 1;
        if (!entry.corrections) score += 0.5; // Positive: no fixes needed
        if (entry.comments && entry.comments.length > 0) score += 1;

        return Math.min(10, score);
    }

    /**
     * Identify type of correction
     */
    _identifyCorrectionType(entry) {
        if (!entry.corrections) return 'none';

        const original = entry.generatedCode;
        const corrected = entry.corrections;

        if (corrected.length > original.length * 1.2) return 'expansion';
        if (corrected.length < original.length * 0.8) return 'simplification';

        const lines = corrected.split('\n');
        const changes = lines.filter(l => !original.includes(l)).length;

        if (changes > lines.length * 0.5) return 'major';
        if (changes > lines.length * 0.2) return 'moderate';
        return 'minor';
    }

    /**
     * Calculate acceptance score
     */
    _calculateAcceptance(entry) {
        if (!entry.corrections) {
            // No corrections = accepted as-is
            return entry.rating && entry.rating > 3 ? 0.95 : 0.5;
        }

        // With corrections = partially accepted
        return Math.max(0.3, (entry.rating || 3) / 5);
    }

    /**
     * Update running statistics
     */
    _updateStats() {
        if (this.feedbackData.length === 0) return;

        const ratings = this.feedbackData.map(f => f.rating);
        this.stats.totalFeedback = this.feedbackData.length;
        this.stats.averageRating = ratings.reduce((a, b) => a + b) / ratings.length;
        this.stats.correctionsCount = this.feedbackData.filter(f => f.changesMade === 'yes').length;
    }

    /**
     * Build training dataset from feedback
     */
    buildTrainingDataset(options = {}) {
        const filtered = this._filterFeedback(options);

        return {
            examples: filtered.map(f => ({
                input: f.userDescription,
                output: f.generatedCode,
                correction: f.userCorrections,
                rating: f.rating,
                accepted: f.userCorrections ? 'partial' : 'full'
            })),

            quality_metrics: {
                averageRating: this.stats.averageRating,
                acceptancRate: (
                    this.feedbackData.filter(f => !f.userCorrections || f.rating >= 4).length /
                    this.feedbackData.length
                ),
                totalExamples: filtered.length
            },

            correctionPatterns: this._extractCorrectionPatterns(filtered),
            commonIssues: this._identifyCommonIssues(filtered)
        };
    }

    /**
     * Filter feedback by criteria
     */
    _filterFeedback(options = {}) {
        let filtered = [...this.feedbackData];

        if (options.minRating) {
            filtered = filtered.filter(f => f.rating >= options.minRating);
        }

        if (options.hasCorrections !== undefined) {
            filtered = filtered.filter(f => 
                (options.hasCorrections && f.changesMade === 'yes') ||
                (!options.hasCorrections && f.changesMade === 'no')
            );
        }

        if (options.correctionType) {
            filtered = filtered.filter(f => f.correctionType === options.correctionType);
        }

        return filtered;
    }

    /**
     * Extract patterns from corrections
     */
    _extractCorrectionPatterns(feedbackItems) {
        const patterns = {};

        feedbackItems.forEach(item => {
            if (!item.userCorrections) return;

            const original = item.generatedCode;
            const corrected = item.userCorrections;

            // Simple pattern extraction
            if (corrected.includes('always @(*)') && !original.includes('always @(*)')) {
                patterns['replace_always_posedge_with_combinational'] =
                    (patterns['replace_always_posedge_with_combinational'] || 0) + 1;
            }

            if (corrected.includes('else') && !original.includes('else')) {
                patterns['add_else_clause'] = (patterns['add_else_clause'] || 0) + 1;
            }
        });

        return patterns;
    }

    /**
     * Identify common issues
     */
    _identifyCommonIssues(feedbackItems) {
        const issues = {};

        feedbackItems.forEach(item => {
            if (item.comments) {
                // Extract keywords from comments
                const keywords = ['reset', 'overflow', 'pipeline', 'timing', 'syntax', 'logic'];
                keywords.forEach(kw => {
                    if (item.comments.toLowerCase().includes(kw)) {
                        issues[kw] = (issues[kw] || 0) + 1;
                    }
                });
            }
        });

        // Sort by frequency
        return Object.entries(issues)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5)
            .map(([issue, count]) => ({ issue, count }));
    }

    /**
     * Export feedback for analysis
     */
    exportFeedback(format = 'json') {
        if (format === 'json') {
            return JSON.stringify(this.feedbackData, null, 2);
        }

        if (format === 'csv') {
            let csv = 'SessionId,Rating,HasCorrections,CorrectionType,Timestamp\n';
            this.feedbackData.forEach(f => {
                csv += `${f.sessionId},${f.rating},${f.changesMade},${f.correctionType},${f.timestamp}\n`;
            });
            return csv;
        }

        throw new Error(`Unsupported format: ${format}`);
    }

    /**
     * Generate improvement recommendations
     */
    getImprovementRecommendations() {
        if (this.feedbackData.length < 10) {
            return { message: 'Need more feedback data (min 10 samples)' };
        }

        const recommendations = [];

        // Check average rating
        if (this.stats.averageRating < 3.5) {
            recommendations.push({
                priority: 'HIGH',
                issue: 'Low average rating',
                suggestion: 'Model needs retraining on common failure cases'
            });
        }

        // Check correction rate
        const correctionRate = this.stats.correctionsCount / this.stats.totalFeedback;
        if (correctionRate > 0.3) {
            recommendations.push({
                priority: 'MEDIUM',
                issue: 'High correction rate',
                suggestion: 'Review and improve prompt engineering'
            });
        }

        // Check common issues
        const issues = this._identifyCommonIssues(this.feedbackData);
        if (issues.length > 0) {
            recommendations.push({
                priority: 'MEDIUM',
                issue: `Common issues: ${issues.map(i => i.issue).join(', ')}`,
                suggestion: 'Add specific training examples for these issues'
            });
        }

        return recommendations;
    }

    /**
     * Get insights summary
     */
    getSummary() {
        return {
            totalFeedback: this.stats.totalFeedback,
            averageRating: this.stats.averageRating.toFixed(2),
            correctionsCount: this.stats.correctionsCount,
            acceptanceRate: (
                (this.feedbackData.filter(f => !f.userCorrections || f.rating >= 4).length /
                    this.feedbackData.length) * 100
            ).toFixed(1) + '%',
            commonIssues: this._identifyCommonIssues(this.feedbackData),
            recommendations: this.getImprovementRecommendations()
        };
    }
}

// Storage adapter interface
class StorageAdapter {
    async save(feedbackEntry) {
        throw new Error('Not implemented');
    }

    async load(sessionId) {
        throw new Error('Not implemented');
    }

    async loadAll() {
        throw new Error('Not implemented');
    }
}

// Local storage adapter for browser
class LocalStorageAdapter extends StorageAdapter {
    constructor(storageKey = 'nodus_feedback') {
        super();
        this.storageKey = storageKey;
    }

    async save(feedbackEntry) {
        if (typeof localStorage === 'undefined') return;

        const data = JSON.parse(localStorage.getItem(this.storageKey) || '[]');
        data.push(feedbackEntry);
        localStorage.setItem(this.storageKey, JSON.stringify(data));
    }

    async loadAll() {
        if (typeof localStorage === 'undefined') return [];
        return JSON.parse(localStorage.getItem(this.storageKey) || '[]');
    }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        FeedbackCollector,
        StorageAdapter,
        LocalStorageAdapter
    };
}
if (typeof window !== 'undefined') {
    window.FeedbackCollector = FeedbackCollector;
    window.LocalStorageAdapter = LocalStorageAdapter;
}