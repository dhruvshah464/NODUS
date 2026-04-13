/**
 * NODUS Constraint-Based Validation Engine
 * Validates bit-width consistency, pipeline correctness, and timing assumptions
 */

class ConstraintValidator {
    constructor() {
        this.constraints = {
            bitWidth: [],
            pipeline: [],
            timing: [],
            resource: []
        };
    }

    /**
     * Main validation flow
     */
    validate(code, specs) {
        const violations = [];

        // 1. Bit-width consistency checks
        const bitWidthViolations = this._validateBitWidth(code, specs);
        violations.push(...bitWidthViolations);

        // 2. Pipeline integrity checks
        const pipelineViolations = this._validatePipeline(code, specs);
        violations.push(...pipelineViolations);

        // 3. Timing assumption checks
        const timingViolations = this._validateTiming(code, specs);
        violations.push(...timingViolations);

        // 4. Resource availability checks
        const resourceViolations = this._validateResources(code, specs);
        violations.push(...resourceViolations);

        return {
            passed: violations.length === 0,
            violations,
            metrics: {
                totalViolations: violations.length,
                critical: violations.filter(v => v.severity === 'critical').length,
                warnings: violations.filter(v => v.severity === 'warning').length
            }
        };
    }

    /**
     * Validate bit-width consistency
     */
    _validateBitWidth(code, specs) {
        const violations = [];
        const targetBitWidth = specs.bitWidth || 8;

        // Extract all port declarations
        const portRegex = /\[(\d+):0\]/g;
        const declaredWidths = [];

        let match;
        while ((match = portRegex.exec(code)) !== null) {
            const width = parseInt(match[1]) + 1;
            declaredWidths.push(width);
        }

        // Check ports vs spec
        declaredWidths.forEach(width => {
            if (width !== targetBitWidth && width !== targetBitWidth + 1) {
                // Allow width+1 for carry/overflow
                violations.push({
                    constraint: 'bit-width-mismatch',
                    severity: 'warning',
                    message: `Port width ${width} doesn't match expected ${targetBitWidth}`,
                    recommendation: 'Verify port bit-widths match specification'
                });
            }
        });

        // Check for zero-width ports (invalid)
        if (code.includes('[0:-1]') || code.includes('[−1:0]')) {
            violations.push({
                constraint: 'invalid-bit-width',
                severity: 'critical',
                message: 'Zero-width or invalid port detected',
                recommendation: 'Fix port width declaration'
            });
        }

        // Check for bit-width truncation in operations
        if (specs.type === 'adder' || specs.type === 'multiplier') {
            const hasOutputWidthCheck = code.includes('[') && code.includes(']') && code.includes('output');

            if (!hasOutputWidthCheck) {
                violations.push({
                    constraint: 'output-width-undefined',
                    severity: 'warning',
                    message: 'Output width not explicitly defined',
                    recommendation: 'Explicitly declare output width'
                });
            }
        }

        return violations;
    }

    /**
     * Validate pipeline integrity
     */
    _validatePipeline(code, specs) {
        const violations = [];

        // Check for pipeline consistency
        const hasAlwaysBlock = /always\s+@/.test(code);
        const hasAssign = /assign/.test(code);

        if (hasAlwaysBlock && hasAssign) {
            violations.push({
                constraint: 'mixed-logic-style',
                severity: 'warning',
                message: 'Code mixes sequential (always) and combinational (assign) logic',
                recommendation: 'Use consistent logic style for clarity'
            });
        }

        // Check for synchronous design consistency
        const alwaysBlocks = code.match(/always\s+@/g) || [];
        const posedges = code.match(/posedge/g) || [];
        const negedges = code.match(/negedge/g) || [];

        if (posedges.length > 0 && negedges.length > 0) {
            violations.push({
                constraint: 'clock-edge-mixing',
                severity: 'warning',
                message: 'Design uses both rising and falling clock edges',
                recommendation: 'Standardize on single edge (typically posedge) for simplicity'
            });
        }

        // Check for proper register stage separation
        if (specs.features && specs.features.includes('pipeline')) {
            const pipelineStages = alwaysBlocks.length;

            if (pipelineStages < 2) {
                violations.push({
                    constraint: 'insufficient-pipeline-stages',
                    severity: 'warning',
                    message: `Pipelined design should have multiple register stages, found ${pipelineStages}`,
                    recommendation: 'Add more pipeline stages if high performance required'
                });
            }
        }

        // Check for proper synchronization
        const hasResetSync = /reset.{0,50}(?:if|case)/.test(code);
        if (!hasResetSync) {
            violations.push({
                constraint: 'async-reset-detected',
                severity: 'info',
                message: 'Asynchronous reset pattern detected',
                recommendation: 'Consider synchronous reset for better timing'
            });
        }

        return violations;
    }

    /**
     * Validate timing assumptions
     */
    _validateTiming(code, specs) {
        const violations = [];

        // Check for combinational path depth
        const operatorCount = (code.match(/[+\-*/&|^]/g) || []).length;

        if (operatorCount > 10) {
            violations.push({
                constraint: 'deep-combinational-path',
                severity: 'warning',
                message: `Many combinational operators (${operatorCount}) may create long delay paths`,
                recommendation: 'Consider pipelining for better timing'
            });
        }

        // Check for appropriate clock constraints
        if (/always\s+@\s*\(posedge\s+clk/.test(code)) {
            // Good: synchronous design
        } else if (/always\s+@\s*\(\*\)/.test(code)) {
            violations.push({
                constraint: 'combinational-logic',
                severity: 'info',
                message: 'Combinational logic detected (no clock)',
                recommendation: 'Specify timing constraints for combinational cloud'
            });
        }

        // Check for proper hold time paths
        const blockingAssignment = /=/; //non-blocking is <=
        const nonBlockingAssignment = /<=/;

        if (blockingAssignment.test(code) && /always\s+@/.test(code)) {
            violations.push({
                constraint: 'blocking-assignment-in-sequential',
                severity: 'warning',
                message: 'Blocking assignment in sequential block may cause timing issues',
                recommendation: 'Use non-blocking (<=) assignments in always@(posedge) blocks'
            });
        }

        return violations;
    }

    /**
     * Validate resource availability
     */
    _validateResources(code, specs) {
        const violations = [];
        const bitWidth = specs.bitWidth || 8;

        // Estimate LUT usage
        const estimatedLUTs = this._estimateLUTs(code, bitWidth);
        if (estimatedLUTs > 20800) { // Typical FPGA limit
            violations.push({
                constraint: 'excessive-resource-usage',
                severity: 'warning',
                message: `Estimated LUT usage (${estimatedLUTs}) exceeds typical FPGA limit`,
                recommendation: 'Consider optimization or larger FPGA device'
            });
        }

        // Check for excessive block RAM usage
        if (code.includes('mem') && code.includes('reg')) {
            const memSize = this._estimateMemory(code);

            if (memSize > 365) { // Typical BRAM limit
                violations.push({
                    constraint: 'excessive-memory-usage',
                    severity: 'warning',
                    message: `Memory usage (${memSize} blocks) exceeds typical limit`,
                    recommendation: 'Consider external memory for large memories'
                });
            }
        }

        // Check for DSP usage
        if (code.includes('*') && (specs.type === 'multiplier' || specs.type === 'alu')) {
            const estimatedDSP = Math.ceil(bitWidth / 18);

            if (estimatedDSP > 90) {
                violations.push({
                    constraint: 'excessive-dsp-usage',
                    severity: 'warning',
                    message: `DSP usage (${estimatedDSP} blocks) may exceed limits`,
                    recommendation: 'Use LUT-based multipliers or distributed arithmetic'
                });
            }
        }

        return violations;
    }

    /**
     * Estimate LUT usage (simplified)
     */
    _estimateLUTs(code, bitWidth) {
        // Rough estimation based on code complexity
        let luts = 0;

        // Count logic operations
        const addCount = (code.match(/\+/g) || []).length;
        const mulCount = (code.match(/\*/g) || []).length;
        const logicCount = (code.match(/[&|^]/g) || []).length;

        luts += addCount * (bitWidth / 4);
        luts += mulCount * (bitWidth * bitWidth / 16);
        luts += logicCount * (bitWidth / 6);

        // Add for control logic
        luts += (code.match(/if|case|always/g) || []).length * 5;

        return Math.ceil(luts);
    }

    /**
     * Estimate memory usage (simplified)
     */
    _estimateMemory(code) {
        const memMatch = code.match(/reg\s*\[\d+:\d+\]\s*\w+\s*\[\d+:\d+\]/);

        if (!memMatch) return 0;

        // Extract memory dimensions
        const depthMatch = memMatch[0].match(/\[(\d+):\d+\]/);
        const widthMatch = memMatch[0].match(/\[\d+:(\d+)\]/);

        if (depthMatch && widthMatch) {
            const depth = parseInt(depthMatch[1]) + 1;
            const width = parseInt(widthMatch[1]) + 1;
            const sizeInBits = depth * width;

            // Estimate BRAM blocks (typical block is 36Kb = 36864 bits)
            return Math.ceil(sizeInBits / 36864);
        }

        return 0;
    }

    /**
     * Generate detailed constraint report
     */
    generateReport(validationResult) {
        if (!validationResult) return null;

        const report = {
            status: validationResult.passed ? 'PASS' : 'FAIL',
            violations: validationResult.violations.length,
            critical: validationResult.metrics.critical,
            warnings: validationResult.metrics.warnings,
            details: this._categorizeViolations(validationResult.violations),
            recommendation: this._getConstraintRecommendation(validationResult)
        };

        return report;
    }

    /**
     * Categorize violations by type
     */
    _categorizeViolations(violations) {
        return {
            bitWidth: violations.filter(v => v.constraint.includes('bit-width')),
            pipeline: violations.filter(v => v.constraint.includes('pipeline') || v.constraint.includes('logic-style')),
            timing: violations.filter(v => v.constraint.includes('timing') || v.constraint.includes('assignment')),
            resource: violations.filter(v => v.constraint.includes('resource') || v.constraint.includes('usage'))
        };
    }

    /**
     * Get recommendation based on validation result
     */
    _getConstraintRecommendation(result) {
        const critical = result.metrics.critical;
        const warnings = result.metrics.warnings;

        if (critical === 0 && warnings === 0) {
            return 'AllConstraintsMet: Design meets all specifications. Ready for synthesis.';
        } else if (critical === 0 && warnings <= 3) {
            return 'WarningsOnly: Minor issues found. Safe to proceed with caution.';
        } else if (critical > 0) {
            return `CriticalViolations: ${critical} critical issue(s) found. Must be fixed before synthesis.`;
        } else {
            return 'ReviewRecommended: Multiple warnings. Review before synthesis.';
        }
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = ConstraintValidator;
}
if (typeof window !== 'undefined') {
    window.ConstraintValidator = ConstraintValidator;
}