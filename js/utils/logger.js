/**
 * Utilities
 * Logger and common validators
 */

class Logger {
    constructor(level = 'info') {
        this.levels = { debug: 0, info: 1, warn: 2, error: 3 };
        this.level = this.levels[level] || 1;
        this.logs = [];
    }

    log(level, message, data = null) {
        if (this.levels[level] < this.level) return;

        const entry = {
            timestamp: new Date().toISOString(),
            level,
            message,
            data
        };

        this.logs.push(entry);

        const prefix = level.toUpperCase();
        console.log(`[${entry.timestamp}] ${prefix}: ${message}`, data || '');
    }

    debug(message, data) { this.log('debug', message, data); }
    info(message, data) { this.log('info', message, data); }
    warn(message, data) { this.log('warn', message, data); }
    error(message, data) { this.log('error', message, data); }

    getLogs(level = null) {
        if (!level) return this.logs;
        return this.logs.filter(l => l.level === level);
    }

    clear() {
        this.logs = [];
    }
}

class Validators {
    /**
     * Validate chip description
     */
    static validateDescription(description) {
        if (!description || typeof description !== 'string') {
            throw new Error('Description must be a non-empty string');
        }

        if (description.length < 10) {
            throw new Error('Description too short (min 10 characters)');
        }

        if (description.length > 1000) {
            throw new Error('Description too long (max 1000 characters)');
        }

        return true;
    }

    /**
     * Validate Verilog module name
     */
    static validateModuleName(name) {
        if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
            throw new Error('Invalid module name. Must start with letter or underscore, alphanumeric only.');
        }

        if (this._isVerilogKeyword(name)) {
            throw new Error(`${name} is a reserved Verilog keyword`);
        }

        return true;
    }

    /**
     * Validate bit width
     */
    static validateBitWidth(bitWidth) {
        if (!Number.isInteger(bitWidth) || bitWidth < 1 || bitWidth > 128) {
            throw new Error('Bit width must be an integer between 1 and 128');
        }
        return true;
    }

    /**
     * Validate port name
     */
    static validatePortName(name) {
        return this.validateModuleName(name);
    }

    /**
     * Validate feature
     */
    static validateFeature(feature) {
        const validFeatures = [
            'pipelined', 'overflow', 'saturation', 'reset',
            'enable', 'interrupt', 'dma', 'priority_encode'
        ];

        if (!validFeatures.includes(feature)) {
            throw new Error(`Unknown feature: ${feature}`);
        }

        return true;
    }

    /**
     * Validate synthesis target
     */
    static validateTarget(target) {
        const validTargets = [
            'xilinx-artix7', 'xilinx-kintex7', 'xilinx-zynq',
            'intel-cyclone5', 'intel-arria10',
            'generic'
        ];

        if (!validTargets.includes(target)) {
            throw new Error(`Unknown synthesis target: ${target}`);
        }

        return true;
    }

    /**
     * Check if keyword is reserved in Verilog
     */
    static _isVerilogKeyword(word) {
        const keywords = [
            'module', 'endmodule', 'input', 'output', 'inout', 'reg', 'wire',
            'always', 'begin', 'end', 'if', 'else', 'case', 'default',
            'for', 'while', 'function', 'task', 'posedge', 'negedge',
            'assign', 'parameter', 'localparam', 'real', 'integer'
        ];

        return keywords.includes(word.toLowerCase());
    }

    /**
     * Batch validate specs
     */
    static validateSpecs(specs) {
        const errors = [];

        try {
            this.validateDescription(specs.description);
        } catch (e) {
            errors.push(`Description: ${e.message}`);
        }

        try {
            this.validateBitWidth(specs.bitWidth);
        } catch (e) {
            errors.push(`BitWidth: ${e.message}`);
        }

        if (specs.features && Array.isArray(specs.features)) {
            specs.features.forEach(f => {
                try {
                    this.validateFeature(f);
                } catch (e) {
                    errors.push(`Feature '${f}': ${e.message}`);
                }
            });
        }

        return {
            valid: errors.length === 0,
            errors
        };
    }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Logger, Validators };
}
if (typeof window !== 'undefined') {
    window.Logger = Logger;
    window.Validators = Validators;
}