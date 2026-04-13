/**
 * NODUS Verification Orchestrator (Section 2)
 * Coordinates all verification + constraint layers
 * Produces final Trust Score and comprehensive verification report
 */

class VerificationOrchestrator {
    constructor() {
        this.verificationChain = [
            'syntax',      // RuleValidator (existing from Section 1)
            'golden',      // GoldenComparator
            'properties',  // PropertyTester
            'constraints', // ConstraintValidator
            'timing',      // TimingEngine
            'area'         // AreaEstimator (+ power)
        ];

        this.results = {};
    }

    /**
     * Execute full verification pipeline
     */
    async verify(code, specs) {
        const startTime = performance.now();

        if (!code || !specs) {
            return {
                error: 'Invalid input: code and specs required',
                trustScore: 0
            };
        }

        try {
            // 1. Syntax Validation (RuleValidator)
            this.results.syntax = this._verifySyntax(code, specs);

            // If syntax fails, stop early
            if (!this.results.syntax.passed) {
                return this._finalizeResults(startTime, false);
            }

            // 2. Golden Comparison
            if (window.GoldenComparator) {
                const comparator = new window.GoldenComparator();
                this.results.golden = comparator.compare(code, specs);
            }

            // 3. Property-Based Testing
            if (window.PropertyTester) {
                const tester = new window.PropertyTester();
                const testSuite = tester.generateTestSuite(specs);
                const runResult = tester.runTests(code, testSuite.testCases);
                this.results.properties = {
                    testResults: runResult,
                    coverage: testSuite.coverage
                };
            }

            // 4. Constraint Validation
            if (window.ConstraintValidator) {
                const validator = new window.ConstraintValidator();
                this.results.constraints = validator.validate(code, specs);
            }

            // 5. Timing Analysis
            if (window.TimingEngine) {
                const timingEngine = new window.TimingEngine();
                const analysis = timingEngine.analyzeDesign(code, specs);
                this.results.timing = {
                    timing: timingEngine.generateReport(analysis),
                    analysis
                };
            }

            // 6. Area Estimation
            if (window.AreaEstimator) {
                const areaEstimator = new window.AreaEstimator();
                const analysis = areaEstimator.analyzeArea(code, specs);
                this.results.resources = {
                    area: areaEstimator.generateReport(analysis),
                    analysis
                };
            }

            // 7. Power Estimation (bonus)
            if (window.PowerEstimator) {
                const powerEstimator = new window.PowerEstimator();
                const analysis = powerEstimator.analyzePower(code, specs);
                this.results.power = {
                    power: powerEstimator.generateReport(analysis),
                    analysis
                };
            }

            // Calculate Trust Score
            if (window.TrustScoreCalculator) {
                const calculator = new window.TrustScoreCalculator();
                const trustScore = calculator.calculate(this.results);
                this.results.trustScore = trustScore;
            }

            return this._finalizeResults(startTime, true);

        } catch (error) {
            console.error('❌ Verification orchestration failed:', error);
            return {
                error: `Verification failed: ${error.message}`,
                trustScore: 0,
                results: this.results
            };
        }
    }

    /**
     * Verify syntax (using existing RuleValidator)
     */
    _verifySyntax(code, specs) {
        if (!window.RuleValidator) {
            return { passed: null, info: 'RuleValidator not available' };
        }

        const validator = new window.RuleValidator();
        return validator.validate(code, specs);
    }

    /**
     * Finalize verification results
     */
    _finalizeResults(startTime, success) {
        const verificationTime = performance.now() - startTime;

        return {
            success,
            verificationTimeMs: verificationTime.toFixed(0),
            results: this.results,
            trustScore: this.results.trustScore || { score: 0, rating: 'unknown' },
            report: this._generateFinalReport()
        };
    }

    /**
     * Generate comprehensive final report
     */
    _generateFinalReport() {
        const trustScore = this.results.trustScore;

        if (!trustScore) {
            return null;
        }

        const report = {
            title: 'NODUS Verification Report',
            timestamp: new Date().toISOString(),
            overallResult: trustScore.recommendation.status,
            trustScore: {
                score: trustScore.score,
                rating: trustScore.rating,
                recommendation: trustScore.recommendation
            },
            sections: this._generateReportSections(),
            summary: this._generateExecutiveSummary()
        };

        return report;
    }

    /**
     * Generate report sections
     */
    _generateReportSections() {
        const sections = {};

        if (this.results.syntax) {
            sections.syntax = {
                title: '1. Syntax & Structure Validation',
                status: this.results.syntax.passed ? 'PASS' : 'FAIL',
                details: this.results.syntax
            };
        }

        if (this.results.golden) {
            sections.golden = {
                title: '2. Golden Reference Comparison',
                status: this.results.golden.passed ? 'MATCH' : 'MISMATCH',
                details: this.results.golden
            };
        }

        if (this.results.properties) {
            sections.properties = {
                title: '3. Property-Based Testing',
                status: this.results.properties.testResults.passed === this.results.properties.testResults.total ? 'ALL_PASS' : 'SOME_FAIL',
                stats: {
                    total: this.results.properties.testResults.total,
                    passed: this.results.properties.testResults.passed,
                    failed: this.results.properties.testResults.failed,
                    passRate: `${((this.results.properties.testResults.passed / this.results.properties.testResults.total) * 100).toFixed(1)}%`
                }
            };
        }

        if (this.results.constraints) {
            sections.constraints = {
                title: '4. Constraint Validation',
                status: this.results.constraints.passed ? 'PASS' : 'FAIL',
                violations: this.results.constraints.metrics.totalViolations,
                critical: this.results.constraints.metrics.critical
            };
        }

        if (this.results.timing) {
            sections.timing = {
                title: '5. Timing Analysis',
                maxFrequency: this.results.timing.analysis.maxFrequency,
                criticalPath: this.results.timing.analysis.criticalPath.toFixed(2),
                bottlenecks: this.results.timing.analysis.bottlenecks.length
            };
        }

        if (this.results.resources) {
            sections.area = {
                title: '6. Area & Resource Estimation',
                luts: this.results.resources.analysis.lutCount,
                flipFlops: this.results.resources.analysis.ffCount,
                brams: this.results.resources.analysis.bramCount,
                usage: `${this.results.resources.analysis.totalResourceUsage.toFixed(1)}%`
            };
        }

        if (this.results.power) {
            sections.power = {
                title: '7. Power Estimation',
                static: this.results.power.analysis.staticPower.toFixed(1),
                dynamic: this.results.power.analysis.dynamicPower.toFixed(1),
                total: this.results.power.analysis.totalPower.toFixed(1)
            };
        }

        return sections;
    }

    /**
     * Generate executive summary
     */
    _generateExecutiveSummary() {
        const trustScore = this.results.trustScore;

        return {
            overallTrust: trustScore.score,
            rating: trustScore.rating,
            recommendation: trustScore.recommendation.message,
            nextSteps: trustScore.recommendation.action,
            riskLevel: trustScore.recommendation.risk,
            keyMetrics: {
                functionalCorrectness: this.results.golden ? (this.results.golden.passed ? 'Verified' : 'Issue Found') : 'Unknown',
                propertyTestCoverage: this.results.properties ? `${((this.results.properties.testResults.passed / this.results.properties.testResults.total) * 100).toFixed(0)}% pass` : 'Not tested',
                constraintCompliance: this.results.constraints ? (this.results.constraints.passed ? 'Met' : `${this.results.constraints.metrics.critical} critical issues`) : 'Not checked',
                timing: this.results.timing ? `${this.results.timing.analysis.maxFrequency} MHz achievable` : 'Not analyzed',
                area: this.results.resources ? `${this.results.resources.analysis.totalResourceUsage.toFixed(1)}% resource usage` : 'Not estimated'
            }
        };
    }

    /**
     * Get verification status (for UI)
     */
    getStatus() {
        return {
            trustScore: this.results.trustScore ? this.results.trustScore.score : 0,
            rating: this.results.trustScore ? this.results.trustScore.rating : 'unknown',
            recommendation: this.results.trustScore ? this.results.trustScore.recommendation.status : 'UNKNOWN',
            completed: {
                syntax: !!this.results.syntax,
                golden: !!this.results.golden,
                properties: !!this.results.properties,
                constraints: !!this.results.constraints,
                timing: !!this.results.timing,
                area: !!this.results.resources,
                power: !!this.results.power
            }
        };
    }

    /**
     * Clear results
     */
    reset() {
        this.results = {};
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = VerificationOrchestrator;
}
if (typeof window !== 'undefined') {
    window.VerificationOrchestrator = VerificationOrchestrator;
}