/**
 * Fix Strategies - Define common fix patterns for verification failures
 * 
 * Handles issues like:
 * - Missing overflow handling
 * - Incorrect bit-widths
 * - Missing resets
 * - Pipeline issues
 * - Signal definition problems
 */

class FixStrategies {
    constructor() {
        this.strategies = {
            add_logic: this.addLogic.bind(this),
            modify_logic: this.modifyLogic.bind(this),
            fix_bitwidth: this.fixBitwidth.bind(this),
            add_reset: this.addReset.bind(this),
            pipeline_insert: this.pipelineInsert.bind(this),
            signal_definition_fix: this.signalDefinitionFix.bind(this)
        };
    }

    /**
     * Generate fix recommendations from verification failures
     * 
     * @param {Object} verificationResult - Result from orchestrator
     * @returns {Array<Object>} - Array of fix recommendations
     */
    analyzeFailures(verificationResult) {
        const fixes = [];

        if (!verificationResult || !verificationResult.results) {
            return fixes;
        }

        const results = verificationResult.results;

        // Analyze golden comparison failures
        if (results.golden && !results.golden.passed) {
            const goldenFixes = this.analyzeGoldenFailures(results.golden);
            fixes.push(...goldenFixes);
        }

        // Analyze property test failures
        if (results.properties && results.properties.stats) {
            const propertyFixes = this.analyzePropertyFailures(results.properties);
            fixes.push(...propertyFixes);
        }

        // Analyze constraint violations
        if (results.constraints && results.constraints.violations) {
            const constraintFixes = this.analyzeConstraintFailures(results.constraints);
            fixes.push(...constraintFixes);
        }

        return fixes;
    }

    /**
     * Analyze golden comparison failures
     */
    analyzeGoldenFailures(goldenResult) {
        const fixes = [];

        if (goldenResult.mismatchDetails && goldenResult.mismatchDetails.length > 0) {
            goldenResult.mismatchDetails.forEach(mismatch => {
                if (mismatch.aspect === 'port_count') {
                    fixes.push({
                        issue: 'Missing or extra ports',
                        fix_type: 'signal_definition_fix',
                        severity: 'high',
                        description: `Expected ${mismatch.expected} ports, got ${mismatch.actual}`,
                        action: 'Verify all input/output ports match specification'
                    });
                } else if (mismatch.aspect === 'logic_structure') {
                    fixes.push({
                        issue: 'Logic structure mismatch',
                        fix_type: 'modify_logic',
                        severity: 'high',
                        description: mismatch.description,
                        action: 'Review core logic blocks'
                    });
                }
            });
        }

        return fixes;
    }

    /**
     * Analyze property test failures
     */
    analyzePropertyFailures(propertyResult) {
        const fixes = [];
        const stats = propertyResult.stats;

        if (!stats) return fixes;

        const passRate = (stats.passed / stats.total) * 100;

        if (passRate < 100) {
            const failedCount = stats.total - stats.passed;

            // Check for specific property failures
            if (propertyResult.failedTests) {
                propertyResult.failedTests.forEach(test => {
                    if (test.includes('overflow')) {
                        fixes.push({
                            issue: 'Overflow handling failure',
                            fix_type: 'add_logic',
                            severity: 'high',
                            description: 'Design does not handle overflow correctly',
                            action: 'Add overflow detection and handling logic'
                        });
                    } else if (test.includes('boundary')) {
                        fixes.push({
                            issue: 'Boundary condition failure',
                            fix_type: 'modify_logic',
                            severity: 'medium',
                            description: test,
                            action: 'Review edge case handling'
                        });
                    }
                });
            } else {
                // Generic property failure fix
                fixes.push({
                    issue: `${failedCount} property tests failing (${passRate.toFixed(0)}% pass rate)`,
                    fix_type: 'modify_logic',
                    severity: 'medium',
                    description: `${stats.passed}/${stats.total} tests passing`,
                    action: 'Review failed test cases and logic'
                });
            }
        }

        return fixes;
    }

    /**
     * Analyze constraint violations
     */
    analyzeConstraintFailures(constraintResult) {
        const fixes = [];

        if (!constraintResult.violations) return fixes;

        constraintResult.violations.forEach(violation => {
            if (violation.category === 'bit_width') {
                fixes.push({
                    issue: 'Bit-width inconsistency',
                    fix_type: 'fix_bitwidth',
                    severity: violation.severity === 'CRITICAL' ? 'high' : 'medium',
                    description: violation.description,
                    action: violation.recommendation
                });
            } else if (violation.category === 'timing') {
                fixes.push({
                    issue: 'Timing violation',
                    fix_type: 'pipeline_insert',
                    severity: violation.severity === 'CRITICAL' ? 'high' : 'medium',
                    description: violation.description,
                    action: violation.recommendation || 'Add pipeline stage to break critical path'
                });
            } else if (violation.category === 'resources') {
                fixes.push({
                    issue: 'Resource constraint violation',
                    fix_type: 'modify_logic',
                    severity: 'medium',
                    description: violation.description,
                    action: violation.recommendation || 'Optimize design to reduce resource usage'
                });
            } else {
                fixes.push({
                    issue: violation.description,
                    fix_type: 'modify_logic',
                    severity: violation.severity === 'CRITICAL' ? 'high' : 'medium',
                    description: violation.description,
                    action: violation.recommendation || 'Address constraint violation'
                });
            }
        });

        return fixes;
    }

    /**
     * Add logic - Insert new logic blocks
     * Returns patch operations
     */
    addLogic(context) {
        const { code, component, issue } = context;
        const patches = [];

        if (issue.includes('overflow')) {
            // Add overflow output if missing
            if (!code.includes('overflow') && component === 'adder') {
                patches.push({
                    type: 'insert',
                    location: 'after_ports',
                    content: ',\n    output overflow'
                });

                patches.push({
                    type: 'replace',
                    search: /assign\s+{?([a-zA-Z_][a-zA-Z0-9_]*),?\s*([a-zA-Z_][a-zA-Z0-9_]*)\}?\s*=\s*([^;]+);/,
                    replace: (match, p1, p2, expr) => {
                        return `assign {overflow, sum} = ${expr};`;
                    }
                });
            }
        }

        if (issue.includes('carry')) {
            // Add carry output logic
            if (!code.includes('carry_out') && !code.includes('carry')) {
                patches.push({
                    type: 'replace',
                    search: /assign\s+sum\s*=\s*a\s*\+\s*b\s*;/,
                    replace: 'assign {carry_out, sum} = a + b;'
                });
            }
        }

        return patches;
    }

    /**
     * Modify logic - Change existing logic
     */
    modifyLogic(context) {
        const { code, component, issue } = context;
        const patches = [];

        if (issue.includes('boundary') || issue.includes('edge case')) {
            // Add explicit boundary checking
            patches.push({
                type: 'replace',
                search: /always\s+@\(posedge\s+clk\)\s+(.*?)\n(\s*)(.*?)end/,
                replace: 'always @(posedge clk)\n$2if (!reset) begin\n$2  // Main logic\n$2  $3\n$2end'
            });
        }

        return patches;
    }

    /**
     * Fix bit-width - Correct port declarations
     */
    fixBitwidth(context) {
        const { code, component, issue } = context;
        const patches = [];

        // Extract mentioned widths from issue description
        const widthMatch = issue.match(/(\d+)-?bit/g);
        if (widthMatch && widthMatch.length > 0) {
            const targetWidth = parseInt(widthMatch[0]);
            
            // Fix inconsistent bus widths
            patches.push({
                type: 'replace',
                search: /input\s+\[(\d+):0\]\s+([a-zA-Z_][a-zA-Z0-9_]*)/g,
                replace: (match, bits, name) => {
                    return `input [${targetWidth - 1}:0] ${name}`;
                }
            });

            patches.push({
                type: 'replace',
                search: /output\s+\[(\d+):0\]\s+([a-zA-Z_][a-zA-Z0-9_]*)/g,
                replace: (match, bits, name) => {
                    return `output [${targetWidth - 1}:0] ${name}`;
                }
            });
        }

        return patches;
    }

    /**
     * Add reset - Ensure proper reset handling
     */
    addReset(context) {
        const { code, component } = context;
        const patches = [];

        if (!code.includes('reset')) {
            // Add reset to ports
            patches.push({
                type: 'replace',
                search: /\(([^)]*)\)/,
                replace: (match, ports) => {
                    if (!ports.includes('reset')) {
                        return `(${ports.trim()},\n    input reset`;
                    }
                    return match;
                }
            });

            // Add reset logic to always block
            patches.push({
                type: 'replace',
                search: /always\s+@\(posedge\s+clk\)/,
                replace: 'always @(posedge clk) begin\n    if (reset)\n        // reset logic\n    else'
            });
        }

        return patches;
    }

    /**
     * Pipeline insert - Add pipeline stages for timing
     */
    pipelineInsert(context) {
        const { code, component } = context;
        const patches = [];

        // Add registered intermediate values for deep combinational logic
        patches.push({
            type: 'replace',
            search: /always\s+@\(posedge\s+clk\)/,
            replace: 'always @(posedge clk) begin\n    // Pipeline stage\n    temp1 <= input1;\n    temp2 <= temp1;'
        });

        return patches;
    }

    /**
     * Signal definition fix - Fix missing signal declarations
     */
    signalDefinitionFix(context) {
        const { code, component } = context;
        const patches = [];

        // Extract undefined signal patterns
        const usedSignals = this.extractUsedSignals(code);
        const declaredSignals = this.extractDeclaredSignals(code);

        const undefinedSignals = usedSignals.filter(sig => !declaredSignals.includes(sig));

        undefinedSignals.forEach(signal => {
            // Add signal declaration after module declaration
            patches.push({
                type: 'insert',
                location: 'after_port_declaration',
                content: `\n    wire ${signal};`
            });
        });

        return patches;
    }

    /**
     * Extract signals used in code
     */
    extractUsedSignals(code) {
        const signals = new Set();
        
        // Match typical signal usage patterns
        const patterns = [
            /assign\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*=/,  // Assign targets
            /<=?\s+([a-zA-Z_][a-zA-Z0-9_]*)/,          // Assignments
            /=\s*([a-zA-Z_][a-zA-Z0-9_]*)[,;]/         // EQ assignments
        ];

        patterns.forEach(pattern => {
            let match;
            const regex = new RegExp(pattern, 'g');
            while ((match = regex.exec(code)) !== null) {
                signals.add(match[1]);
            }
        });

        return Array.from(signals);
    }

    /**
     * Extract declared signals from code
     */
    extractDeclaredSignals(code) {
        const signals = new Set();
        
        // Match declarations
        const declaredPattern = /(?:input|output|wire|reg)\s+(?:\[\d+:\d+\])?\s+([a-zA-Z_][a-zA-Z0-9_,\s]*)/g;
        let match;

        while ((match = declaredPattern.exec(code)) !== null) {
            const names = match[1].split(',').map(s => s.trim());
            names.forEach(name => {
                if (name) signals.add(name.split('(')[0].trim());
            });
        }

        return Array.from(signals);
    }

    /**
     * Get the appropriate strategy function
     */
    getStrategy(fixType) {
        return this.strategies[fixType] || null;
    }

    /**
     * Apply strategy context
     */
    applyStrategy(fixType, context) {
        const strategy = this.getStrategy(fixType);
        if (!strategy) {
            console.warn(`Unknown fix type: ${fixType}`);
            return [];
        }
        return strategy(context);
    }

    /**
     * Priority sort fixes - apply critical fixes first
     */
    prioritizeFixes(fixes) {
        const priorityMap = { high: 0, medium: 1, low: 2 };
        return fixes.sort((a, b) => {
            const aPriority = priorityMap[a.severity] ?? 2;
            const bPriority = priorityMap[b.severity] ?? 2;
            return aPriority - bPriority;
        });
    }
}

// Export for use in Node.js (server) or browser
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FixStrategies;
} else if (typeof window !== 'undefined') {
    window.FixStrategies = FixStrategies;
}
