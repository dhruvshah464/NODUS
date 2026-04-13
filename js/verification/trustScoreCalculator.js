/**
 * NODUS Trust Score Calculator
 * Aggregates all verification and constraint results into unified 0-100 score
 * Communicates confidence level to users
 */

class TrustScoreCalculator {
    constructor() {
        this.weights = {
            syntax: 0.10,           // RuleValidator
            golden: 0.30,           // GoldenComparator (most important)
            properties: 0.20,       // PropertyTester coverage
            constraints: 0.20,      // ConstraintValidator
            resources: 0.10,        // Area/timing feasibility
            timing: 0.10            // Timing achievability
        };

        this.thresholds = {
            excellent: [95, 100],
            good: [80, 95),
            acceptable: [60, 80),
            risky: [40, 60),
            failed: [0, 40)
        };
    }

    /**
     * Calculate unified trust score
     */
    calculate(results) {
        if (!results) {
            return {
                score: 0,
                rating: 'unknown',
                factors: {}
            };
        }

        const factors = {
            syntaxScore: this._calculateSyntaxScore(results.syntax),
            goldenScore: this._calculateGoldenScore(results.golden),
            propertyScore: this._calculatePropertyScore(results.properties),
            constraintScore: this._calculateConstraintScore(results.constraints),
            resourceScore: this._calculateResourceScore(results.resources),
            timingScore: this._calculateTimingScore(results.timing)
        };

        // Calculate weighted score
        const totalScore =
            factors.syntaxScore * this.weights.syntax +
            factors.goldenScore * this.weights.golden +
            factors.propertyScore * this.weights.properties +
            factors.constraintScore * this.weights.constraints +
            factors.resourceScore * this.weights.resources +
            factors.timingScore * this.weights.timing;

        const finalScore = Math.min(100, Math.max(0, totalScore));

        return {
            score: parseFloat(finalScore.toFixed(1)),
            rating: this._getRating(finalScore),
            factors,
            breakdown: this._getBreakdown(factors),
            recommendation: this._getRecommendation(finalScore, factors)
        };
    }

    /**
     * Calculate syntax validation score (0-100)
     */
    _calculateSyntaxScore(syntaxResult) {
        if (!syntaxResult) return 50;

        if (syntaxResult.passed) {
            return 100;
        } else {
            // Deduct points for errors
            const errorCount = syntaxResult.errors ? syntaxResult.errors.length : 0;
            return Math.max(0, 100 - (errorCount * 15));
        }
    }

    /**
     * Calculate golden reference comparison score (0-100)
     * Highest weight because it verifies actual correctness
     */
    _calculateGoldenScore(goldenResult) {
        if (!goldenResult) return 0;

        if (goldenResult.passed === null) {
            // No golden reference available
            return 50; // Neutral/unknown
        }

        if (goldenResult.passed) {
            return 100;
        } else {
            // Deduct based on confidence
            const confidence = goldenResult.confidence || 0;
            return confidence;
        }
    }

    /**
     * Calculate property test coverage score (0-100)
     */
    _calculatePropertyScore(propertyResult) {
        if (!propertyResult) return 50;

        if (!propertyResult.testResults) return 60;

        const passed = propertyResult.testResults.passed || 0;
        const total = propertyResult.testResults.total || 1;

        const passRate = (passed / total) * 100;

        // Bonus for comprehensive testing
        const coverageBonus = propertyResult.coverage && propertyResult.coverage.totalCases >= 10 ? 10 : 0;

        return Math.min(100, passRate + coverageBonus);
    }

    /**
     * Calculate constraint validation score (0-100)
     */
    _calculateConstraintScore(constraintResult) {
        if (!constraintResult) return 60;

        if (constraintResult.passed) {
            return 100;
        } else {
            // Deduct for violations
            const criticalCount = constraintResult.metrics.critical || 0;
            const warningCount = constraintResult.metrics.warnings || 0;

            let score = 100;
            score -= criticalCount * 25;
            score -= warningCount * 5;

            return Math.max(0, score);
        }
    }

    /**
     * Calculate resource feasibility score (0-100)
     */
    _calculateResourceScore(resourceResult) {
        if (!resourceResult) return 70;

        const lutUsage = (resourceResult.resources.lutCount / 20800) * 100;
        const ffUsage = (resourceResult.resources.ffCount / 41600) * 100;
        const bramUsage = (resourceResult.resources.bramCount / 365) * 100;

        const maxUsage = Math.max(lutUsage, ffUsage, bramUsage);

        if (maxUsage > 90) return 40; // Won't fit
        if (maxUsage > 75) return 60; // Tight fit
        if (maxUsage > 50) return 80; // Good fit
        return 95; // Excellent fit
    }

    /**
     * Calculate timing achievability score (0-100)
     */
    _calculateTimingScore(timingResult) {
        if (!timingResult) return 70;

        const maxFrequency = timingResult.timing.maxFrequencyMHz || 100;

        if (maxFrequency < 50) return 40;       // Too slow
        if (maxFrequency < 100) return 60;      // Acceptable
        if (maxFrequency < 200) return 80;      // Good
        if (maxFrequency >= 200) return 95;     // Excellent
    }

    /**
     * Get rating string based on score
     */
    _getRating(score) {
        for (const [rating, range] of Object.entries(this.thresholds)) {
            if (Array.isArray(range)) {
                if (score >= range[0] && score < range[1]) return rating;
            } else if (typeof range === 'object') {
                if (score >= range[0] && score <= range[1]) return rating;
            }
        }
        return 'unknown';
    }

    /**
     * Get detailed breakdown of scores
     */
    _getBreakdown(factors) {
        return {
            'Syntax Validation': factors.syntaxScore,
            'Golden Comparison': factors.goldenScore,
            'Property Testing': factors.propertyScore,
            'Constraint Compliance': factors.constraintScore,
            'Resource Feasibility': factors.resourceScore,
            'Timing Performance': factors.timingScore
        };
    }

    /**
     * Get actionable recommendation based on score and factors
     */
    _getRecommendation(score, factors) {
        const rating = this._getRating(score);

        // Find lowest score factor
        const factorEntries = Object.entries(factors);
        const lowestFactor = factorEntries.reduce((min, curr) =>
            curr[1] < min[1] ? curr : min
        );

        switch (rating) {
            case 'excellent':
                return {
                    status: 'PRODUCTION_READY',
                    message: '✅ Excellent trust score. Code is ready for synthesis and design validation.',
                    action: 'Proceed directly to Vivado/Quartus synthesis.',
                    risk: 'Minimal'
                };

            case 'good':
                return {
                    status: 'SAFE_WITH_REVIEW',
                    message: '✓ Good trust score. Code is generally reliable but review recommended.',
                    action: `Review the generated code, especially ${lowestFactor[0]} (score: ${lowestFactor[1].toFixed(0)})`,
                    risk: 'Low'
                };

            case 'acceptable':
                return {
                    status: 'MANUAL_REVIEW_REQUIRED',
                    message: '⚠️ Acceptable trust score. Manual design review strongly recommended.',
                    action: `Address ${lowestFactor[0]} issues (score: ${lowestFactor[1].toFixed(0)}) before synthesis.`,
                    risk: 'Medium'
                };

            case 'risky':
                return {
                    status: 'NEEDS_FIXES',
                    message: '❌ Low trust score. Design requires fixes before use.',
                    action: `Fix critical issues in ${lowestFactor[0]} (score: ${lowestFactor[1].toFixed(0)}). Consider regenerating design.`,
                    risk: 'High'
                };

            default:
                return {
                    status: 'VERIFICATION_FAILED',
                    message: '❌❌ Failed verification. Do not use this design.',
                    action: 'Regenerate design or provide manual RTL.',
                    risk: 'Critical'
                };
        }
    }

    /**
     * Generate comprehensive trust report
     */
    generateReport(score, factors, results) {
        const recommendation = this._getRecommendation(score.score, score.factors);

        const report = {
            overallTrustScore: score.score,
            rating: score.rating,
            recommendation: recommendation,
            scoreBreakdown: score.breakdown,
            detailedResults: {
                syntax: results.syntax ? this._summarize(results.syntax) : null,
                golden: results.golden ? this._summarize(results.golden) : null,
                properties: results.properties ? this._summarize(results.properties) : null,
                constraints: results.constraints ? this._summarize(results.constraints) : null,
                timing: results.timing ? this._summarize(results.timing) : null,
                area: results.resources ? this._summarize(results.resources) : null
            },
            riskAssessment: this._generateRiskAssessment(score, results),
            decisions: this._generateDecisions(score)
        };

        return report;
    }

    /**
     * Summarize detailed result
     */
    _summarize(result) {
        if (typeof result === 'boolean') return result ? 'PASS' : 'FAIL';
        if (result.passed !== undefined) return result.passed ? 'PASS' : 'FAIL';
        if (result.score !== undefined) return result.score;
        return result;
    }

    /**
     * Generate risk assessment
     */
    _generateRiskAssessment(score, results) {
        const risks = [];

        // Golden comparison risk
        if (results.golden && !results.golden.passed) {
            risks.push({
                area: 'Functional Correctness',
                severity: 'CRITICAL',
                description: 'Generated code may not match golden reference',
                impact: 'Design may not work as intended'
            });
        }

        // Property test risk
        if (results.properties && results.properties.testResults) {
            const failRate = 1 - (results.properties.testResults.passed / results.properties.testResults.total);
            if (failRate > 0.1) {
                risks.push({
                    area: 'Edge Cases',
                    severity: failRate > 0.3 ? 'HIGH' : 'MEDIUM',
                    description: `${(failRate * 100).toFixed(0)}% of property tests failed`,
                    impact: 'Design may fail with certain input patterns'
                });
            }
        }

        // Constraint risk
        if (results.constraints && results.constraints.metrics.critical > 0) {
            risks.push({
                area: 'Hardware Constraints',
                severity: 'HIGH',
                description: `${results.constraints.metrics.critical} constraint violation(s)`,
                impact: 'Design may not meet timing or area requirements'
            });
        }

        // Timing risk
        if (results.timing && results.timing.timing.maxFrequencyMHz < 100) {
            risks.push({
                area: 'Timing Performance',
                severity: 'MEDIUM',
                description: `Low achievable frequency (${results.timing.timing.maxFrequencyMHz} MHz)`,
                impact: 'Design may not meet performance targets'
            });
        }

        return risks;
    }

    /**
     * Generate clear decisions for user
     */
    _generateDecisions(score) {
        const decisions = [];

        if (score.score >= 95) {
            decisions.push('✅ Safe to proceed directly to synthesis');
            decisions.push('✅ No additional verification required');
        } else if (score.score >= 80) {
            decisions.push('⚠️ Review code carefully before synthesis');
            decisions.push('⚠️ Consider running additional tests');
        } else if (score.score >= 60) {
            decisions.push('❌ Do not proceed to synthesis');
            decisions.push('❌ Perform thorough manual review');
        } else {
            decisions.push('❌❌ Do not use this design');
            decisions.push('❌❌ Regenerate and try again');
        }

        return decisions;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = TrustScoreCalculator;
}
if (typeof window !== 'undefined') {
    window.TrustScoreCalculator = TrustScoreCalculator;
}