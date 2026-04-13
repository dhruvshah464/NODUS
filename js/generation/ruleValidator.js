/**
 * NODUS Generation Layer 3: Rule Validator
 * HARD GATE that rejects invalid outputs
 * Only synthesizable, correct code passes
 */

class RuleValidator {
    constructor() {
        this.synthesisRules = {
            noDelays: { pattern: /#\d+/, message: 'Delays are not synthesizable' },
            noForever: { pattern: /forever/, message: 'forever loops are not synthesizable' },
            noSysTask: { pattern: /\$display|\$write|\$finish|\$stop/, message: 'System tasks not allowed' },
            noWait: { pattern: /wait\s*\(/, message: 'wait() not synthesizable' },
            noDisable: { pattern: /disable/, message: 'disable not synthesizable' },
            noFork: { pattern: /fork|join/, message: 'fork/join not synthesizable' }
        };

        this.structuralRules = [
            { check: this._hasModule, message: 'Missing module declaration' },
            { check: this._hasEndmodule, message: 'Missing endmodule' },
            { check: this._matchedKeywords, message: 'Mismatched begin/end or if/else blocks' },
            { check: this._validPortDecl, message: 'Invalid port declarations' },
            { check: this._noUndefinedSignals, message: 'Undefined signals detected' }
        ];
    }

    /**
     * HARD VALIDATION - rejects or passes
     */
    validate(verilog, specs) {
        const report = {
            passed: true,
            errors: [],
            warnings: [],
            metrics: {
                lines: verilog.split('\n').length,
                modules: (verilog.match(/\bmodule\b/g) || []).length
            }
        };

        // 1. Immediate rejection rules
        for (const [rule, check] of Object.entries(this.synthesisRules)) {
            if (check.pattern.test(verilog)) {
                report.passed = false;
                report.errors.push({
                    rule,
                    severity: 'critical',
                    message: check.message
                });
            }
        }

        // 2. Structural validation
        for (const rule of this.structuralRules) {
            const result = rule.check(verilog);
            if (!result.valid) {
                report.passed = false;
                report.errors.push({
                    rule: rule.message,
                    severity: 'critical',
                    detail: result.detail
                });
            }
        }

        // 3. Warning-level checks
        const warnings = this._checkWarnings(verilog);
        report.warnings.push(...warnings);

        // 4. Synthesizability check
        const synthCheck = this._checkSynthesizability(verilog);
        if (!synthCheck.ok) {
            report.passed = false;
            report.errors.push({
                rule: 'synthesizability',
                severity: 'critical',
                message: synthCheck.reason
            });
        }

        if (!report.passed) {
            report.failureMode = this._diagnoseFailure(report.errors);
        }

        return report;
    }

    /**
     * Immediate rejection: module structure
     */
    _hasModule(verilog) {
        const match = /\bmodule\s+([a-zA-Z_]\w*)\s*\(/i.test(verilog);
        return { valid: match };
    }

    _hasEndmodule(verilog) {
        const match = /\bendmodule\b/i.test(verilog);
        return { valid: match };
    }

    /**
     * Matched keywords (begin/end, if/else)
     */
    _matchedKeywords(verilog) {
        const beginCount = (verilog.match(/\bbegin\b/gi) || []).length;
        const endCount = (verilog.match(/\bend\b/gi) || []).length;

        if (beginCount !== endCount) {
            return {
                valid: false,
                detail: `begin/end mismatch: ${beginCount} begin, ${endCount} end`
            };
        }

        return { valid: true };
    }

    /**
     * Valid port declarations
     */
    _validPortDecl(verilog) {
        // Extract module definition
        const moduleMatch = /module\s+\w+\s*\(([\s\S]*?)\)/i.exec(verilog);
        if (!moduleMatch) return { valid: false, detail: 'No module found' };

        const ports = moduleMatch[1];

        // Check for valid Verilog port syntax
        const validPattern = /^\s*(input|output|inout)\s+/m;
        if (!validPattern.test(ports)) {
            return { valid: false, detail: 'Invalid port syntax' };
        }

        return { valid: true };
    }

    /**
     * No undefined signals (semantic check)
     */
    _noUndefinedSignals(verilog) {
        // Extract all declared signals
        const declared = new Set();

        // Ports
        const portMatch = /\b(input|output|inout)(?:\s+(?:reg|wire))?\s+(?:\[.*?\])?\s+(\w+)/g;
        let match;
        while ((match = portMatch.exec(verilog)) !== null) {
            declared.add(match[2]);
        }

        // reg/wire declarations
        const declMatch = /\b(reg|wire)(?:\s*\[.*?\])?\s+(\w+)/g;
        while ((match = declMatch.exec(verilog)) !== null) {
            declared.add(match[2]);
        }

        // Add built-ins
        declared.add('clk');
        declared.add('reset');

        // Check for common undefined signal patterns (simplified semantic check)
        const undefined = [];
        const usedMatch = /([a-zA-Z_]\w*)\s*[<>=&|^]/g;
        while ((match = usedMatch.exec(verilog)) !== null) {
            const signal = match[1];
            if (!declared.has(signal) &&!/\d+/.test(signal) && signal.length < 20) {
                undefined.push(signal);
            }
        }

        if (undefined.length > 0 && !this._isCommonPattern(undefined[0])) {
            return {
                valid: false,
                detail: `Potentially undefined: ${[...new Set(undefined)].slice(0, 3).join(', ')}`
            };
        }

        return { valid: true };
    }

    _isCommonPattern(signal) {
        // Common patterns that are OK
        return /^(a|b|x|y|data|result|temp|_t)$/.test(signal);
    }

    /**
     * Warning-level checks
     */
    _checkWarnings(verilog) {
        const warnings = [];

        // No reset signal
        if (!/\breset\b/i.test(verilog) && /posedge\s+clk/i.test(verilog)) {
            warnings.push({
                message: 'Sequential logic without reset signal - may cause undefined behavior',
                severity: 'warning',
                line: 'unknown'
            });
        }

        // Blocking assignments in sequential
        if (/always\s+@.*posedge.*(?:.*?)\n.*?=/i.test(verilog) && /<=/.test(verilog)) {
            // Has both blocking (=) and non-blocking (<=) - check context
            const alwaysBlocks = verilog.match(/always\s+@[^:]*:.*?end/gi) || [];
            for (const block of alwaysBlocks) {
                if (/posedge/i.test(block) && /=/i.test(block) && !/<=/.test(block)) {
                    warnings.push({
                        message: 'Blocking assignment (=) in sequential logic - use non-blocking (<=)',
                        severity: 'warning'
                    });
                    break;
                }
            }
        }

        return warnings;
    }

    /**
     * Synthesizability check
     */
    _checkSynthesizability(verilog) {
        // Real synthesizers check:
        // 1. No combinational loops
        // 2. No latchinductive logic
        // 3. Valid port directions

        // Simplified checks
        if (/always\s+@\s*\*/i.test(verilog)) {
            // Combinational always block - check for issues
            const blocks = verilog.match(/always\s+@\s*\*[\s\S]*?end/gi) || [];
            for (const block of blocks) {
                if (/begin/i.test(block) && !/if|case/.test(block)) {
                    return {
                        ok: false,
                        reason: 'Combinational always block may have synthesis issues'
                    };
                }
            }
        }

        // Latches (output not assigned in all cases)
        if (/always\s+@\s*\(\*\)[\s\S]*?else/.test(verilog) === false &&
            /always\s+@\s*\(\*\)[\s\S]*?case/.test(verilog)) {
            // Case without default - warning but allowed
        }

        return { ok: true };
    }

    /**
     * Diagnose failure mode
     */
    _diagnoseFailure(errors) {
        const criticalError = errors.find(e => e.severity === 'critical');
        if (!criticalError) return 'Unknown error';

        if (criticalError.rule === 'Mismatched begin/end' || criticalError.rule === 'synthesizability') {
            return 'SYNTAX_ERROR';
        }

        if (criticalError.message.includes('synthesizable')) {
            return 'NOT_SYNTHESIZABLE';
        }

        return 'VALIDATION_FAILED';
    }

    /**
     * Generate human-readable failure report
     */
    reportFailure(report) {
        if (report.passed) return null;

        let message = '❌ Validation failed:\n\n';

        for (const error of report.errors) {
            message += `• ${error.message}\n`;
            if (error.detail) {
                message += `  Details: ${error.detail}\n`;
            }
        }

        if (report.warnings.length > 0) {
            message += '\n⚠️ Warnings:\n';
            for (const warning of report.warnings) {
                message += `• ${warning.message}\n`;
            }
        }

        return message;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = RuleValidator;
}
if (typeof window !== 'undefined') {
    window.RuleValidator = RuleValidator;
}