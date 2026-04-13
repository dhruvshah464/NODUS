/**
 * Auto-Fix Engine - Main orchestrator for self-correcting hardware generation
 * 
 * Handles:
 * - Failure analysis from verification
 * - Iterative correction loop
 * - Patch strategy selection and application
 * - Trust score improvement tracking
 */

class AutoFixEngine {
    constructor(options = {}) {
        this.maxIterations = options.maxIterations || 3;
        this.trustScoreThreshold = options.trustScoreThreshold || 90;
        this.patchApplier = null;
        this.fixStrategies = null;
        this.iterationLog = [];
        this.verbose = options.verbose !== false;
    }

    /**
     * Set dependencies (injected from server or initialized externally)
     */
    setPatchApplier(patchApplier) {
        this.patchApplier = patchApplier;
    }

    setFixStrategies(fixStrategies) {
        this.fixStrategies = fixStrategies;
    }

    /**
     * Main entry point: Run full iterative correction loop
     * 
     * @param {String} rtl - Initial Verilog code
     * @param {String} componentType - Type of component (counter, adder, etc)
     * @param {Function} verifyFn - Function that runs verification
     * @returns {Object} - Final result with rtl, trustScore, iterations, etc
     */
    async runCorrectiveLoop(rtl, componentType, verifyFn) {
        this.log('🔄 Starting Auto-Fix Correction Loop');
        this.log(`   Component: ${componentType}`);
        this.log(`   Max iterations: ${this.maxIterations}`);
        this.log(`   Target score: ${this.trustScoreThreshold}+`);

        this.iterationLog = [];
        let currentRtl = rtl;
        let iteration = 0;
        let lastTrustScore = 0;
        const fixesApplied = [];

        while (iteration < this.maxIterations) {
            iteration++;
            this.log(`\n[Iteration ${iteration}] Running verification...`);

            // Run verification
            const verificationResult = await verifyFn(currentRtl, { type: componentType });

            if (!verificationResult || !verificationResult.trustScore) {
                this.log('   ❌ Verification failed or returned invalid result');
                return {
                    success: false,
                    error: 'Verification did not return trust score',
                    iteration,
                    rtl: currentRtl
                };
            }

            const trustScore = verificationResult.trustScore.score;
            lastTrustScore = trustScore;

            const scoreDisplay = this.getScoreDisplay(trustScore);
            this.log(`   ${scoreDisplay} Trust Score: ${trustScore}/100`);

            // Log iteration
            this.iterationLog.push({
                iteration,
                trustScore,
                verificationResult
            });

            // Check if we've reached target
            if (trustScore >= this.trustScoreThreshold) {
                this.log(`\n✅ SUCCESS! Reached target score (${trustScore} >= ${this.trustScoreThreshold})`);
                return {
                    success: true,
                    rtl: currentRtl,
                    trustScore,
                    iterations: iteration,
                    fixesApplied,
                    iterationLog: this.iterationLog,
                    reason: 'Target score reached'
                };
            }

            // If this is the last iteration, stop here
            if (iteration >= this.maxIterations) {
                this.log(`\n⚠️  Reached iteration limit (${this.maxIterations})`);
                return {
                    success: false,
                    rtl: currentRtl,
                    trustScore: lastTrustScore,
                    iterations: iteration,
                    fixesApplied,
                    iterationLog: this.iterationLog,
                    reason: 'Iteration limit reached'
                };
            }

            // Analyze failures and generate fixes
            this.log(`   Analyzing failures for fixes...`);
            const fixes = this.analyzeFailed(verificationResult);

            if (fixes.length === 0) {
                this.log('   ⚠️  No fixes identified - stopping');
                return {
                    success: false,
                    rtl: currentRtl,
                    trustScore: lastTrustScore,
                    iterations: iteration,
                    fixesApplied,
                    iterationLog: this.iterationLog,
                    reason: 'No fixes identified'
                };
            }

            this.log(`   📋 Identified ${fixes.length} potential fixes:`);
            fixes.forEach((fix, idx) => {
                this.log(`      ${idx + 1}. ${fix.issue} (${fix.fix_type})`);
            });

            // Generate and apply patches
            this.log(`\n   🔧 Generating patches...`);
            const patches = this.generatePatches(currentRtl, componentType, fixes);

            if (patches.length === 0) {
                this.log('   ⚠️  No patches generated - stopping');
                return {
                    success: false,
                    rtl: currentRtl,
                    trustScore: lastTrustScore,
                    iterations: iteration,
                    fixesApplied,
                    iterationLog: this.iterationLog,
                    reason: 'No patches generated'
                };
            }

            this.log(`   📝 Generated ${patches.length} patches`);

            // Apply patches to code
            this.log(`   ✏️  Applying patches...`);
            const patchResult = this.patchApplier.applyPatches(currentRtl, patches);

            if (!patchResult.success) {
                this.log(`   ❌ Patch application failed: ${patchResult.errors.length} errors`);
                patchResult.errors.forEach(err => {
                    this.log(`      - ${err.message}`);
                });
                return {
                    success: false,
                    rtl: currentRtl,
                    trustScore: lastTrustScore,
                    iterations: iteration,
                    fixesApplied,
                    iterationLog: this.iterationLog,
                    reason: 'Patch application failed'
                };
            }

            this.log(`   ✅ Successfully applied ${patchResult.patchesApplied} patches`);

            // Validate patched code
            const validation = this.patchApplier.validateCode(patchResult.code);
            if (!validation.valid) {
                this.log(`   ⚠️  Patched code validation issues:`);
                validation.issues.forEach(issue => {
                    this.log(`      - ${issue}`);
                });
                // Continue anyway - verification will catch real issues
            }

            // Update for next iteration
            currentRtl = patchResult.code;
            fixesApplied.push({
                iteration,
                fixes,
                patchesApplied: patchResult.patchesApplied,
                codeLength: currentRtl.length
            });

            this.log(`\n   📊 Code length: ${currentRtl.length} characters`);
        }

        // Final result if we exit loop
        return {
            success: false,
            rtl: currentRtl,
            trustScore: lastTrustScore,
            iterations: iteration,
            fixesApplied,
            iterationLog: this.iterationLog,
            reason: 'Loop completed without reaching target'
        };
    }

    /**
     * Analyze verification failures and extract fixes
     */
    analyzeFailed(verificationResult) {
        if (!this.fixStrategies) {
            this.log('⚠️  FixStrategies not initialized');
            return [];
        }

        return this.fixStrategies.analyzeFailures(verificationResult);
    }

    /**
     * Generate patches from fixes
     */
    generatePatches(rtl, componentType, fixes) {
        const patches = [];

        // Prioritize fixes by severity
        const prioritized = this.fixStrategies.prioritizeFixes(fixes);

        // Generate patches for each fix
        prioritized.forEach(fix => {
            const context = {
                code: rtl,
                component: componentType,
                issue: fix.issue
            };

            const fixPatches = this.fixStrategies.applyStrategy(fix.fix_type, context);
            patches.push(...fixPatches);
        });

        return patches;
    }

    /**
     * Get visual display for trust score
     */
    getScoreDisplay(score) {
        if (score >= 95) return '🟢';
        if (score >= 80) return '🟢';
        if (score >= 60) return '🟡';
        if (score >= 40) return '🟠';
        return '🔴';
    }

    /**
     * Logging with optional prefix
     */
    log(message) {
        if (this.verbose) {
            console.log(message);
        }
    }

    /**
     * Get iteration history
     */
    getIterationHistory() {
        return this.iterationLog.map(entry => ({
            iteration: entry.iteration,
            trustScore: entry.trustScore,
            rating: this.getRating(entry.trustScore)
        }));
    }

    /**
     * Get rating for score
     */
    getRating(score) {
        if (score >= 95) return 'excellent';
        if (score >= 80) return 'good';
        if (score >= 60) return 'acceptable';
        if (score >= 40) return 'risky';
        return 'failed';
    }

    /**
     * Get summary of corrections
     */
    getSummary() {
        if (this.iterationLog.length === 0) {
            return { iterations: 0, totalFixes: 0, improvement: 0 };
        }

        const first = this.iterationLog[0].trustScore;
        const last = this.iterationLog[this.iterationLog.length - 1].trustScore;
        const improvement = last - first;

        return {
            iterations: this.iterationLog.length,
            startScore: first,
            finalScore: last,
            improvement,
            improvementPercent: ((improvement / (100 - first)) * 100).toFixed(1)
        };
    }

    /**
     * Reset engine state
     */
    reset() {
        this.iterationLog = [];
    }
}

// Export for use in Node.js (server) or browser
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AutoFixEngine;
} else if (typeof window !== 'undefined') {
    window.AutoFixEngine = AutoFixEngine;
}
