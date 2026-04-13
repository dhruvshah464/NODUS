/**
 * NODUS Timing Engine
 * Estimates critical path, combinational depth, and achievable frequency
 */

class TimingEngine {
    constructor() {
        // Typical FPGA timing parameters (in ns)
        this.fpgaTiming = {
            lutDelay: 0.3,         // Single LUT delay
            carryChainDelay: 0.05, // Fast carry chain per bit
            registerSetup: 0.1,
            registerHold: 0.05,
            clkToQ: 0.6,
            interconnect: 0.2      // Route delay (varies)
        };
    }

    /**
     * Analyze timing characteristics
     */
    analyzeDesign(code, specs) {
        const analysis = {
            combinationalDepth: this._estimateCombinationalDepth(code, specs),
            criticalPath: 0,
            maxFrequency: 0,
            operationTypes: this._identifyOperations(code),
            bottlenecks: []
        };

        // Calculate critical path
        analysis.criticalPath = this._calculateCriticalPath(code, specs);

        // Estimate maximum frequency
        analysis.maxFrequency = this._estimateMaxFrequency(analysis.criticalPath);

        // Identify timing bottlenecks
        analysis.bottlenecks = this._identifyBottlenecks(code, analysis);

        return analysis;
    }

    /**
     * Estimate combinational depth (levels of logic)
     */
    _estimateCombinationalDepth(code, specs) {
        const operationCount = (code.match(/[+\-*/&|^]/g) || []).length;
        const bitWidth = specs.bitWidth || 8;

        // Rough estimate: depth = log of operations
        let depth = 1;

        if (operationCount > 0) {
            // More operations = deeper path (simplified)
            depth = Math.ceil(Math.log2(operationCount + 1)) + 1;
        }

        if (specs.type === 'adder') {
            // Adders: depth depends on architecture
            // Carry propagate: O(n) delay
            // Carry lookahead: O(log n) delay
            depth = specs.features && specs.features.includes('cla') 
                ? Math.ceil(Math.log2(bitWidth)) 
                : bitWidth / 4;
        }

        if (specs.type === 'multiplier') {
            // Multipliers typically have more depth
            depth = (bitWidth / 4) + Math.ceil(Math.log2(bitWidth));
        }

        return depth;
    }

    /**
     * Calculate critical path delay in nanoseconds
     */
    _calculateCriticalPath(code, specs) {
        const depth = this._estimateCombinationalDepth(code, specs);
        const operationCount = (code.match(/[+\-*/&|^]/g) || []).length;

        let pathDelay = 0;

        // Base path through LUTs
        pathDelay += depth * this.fpgaTiming.lutDelay;

        // Carry chain optimization for adders
        if (specs.type === 'adder' && operationCount > 0) {
            // Carry chain is fast
            pathDelay += (specs.bitWidth || 8) * this.fpgaTiming.carryChainDelay;
            pathDelay -= depth * (this.fpgaTiming.lutDelay - this.fpgaTiming.carryChainDelay);
        }

        // Multiplier worst case
        if (specs.type === 'multiplier') {
            pathDelay = (specs.bitWidth || 8) * this.fpgaTiming.lutDelay * Math.log2(specs.bitWidth || 8);
        }

        // Add interconnect delay
        pathDelay += this.fpgaTiming.interconnect * (depth || 1);

        // Add register timing
        if (/always\s+@\s*\(posedge/.test(code)) {
            pathDelay += this.fpgaTiming.clkToQ + this.fpgaTiming.registerSetup;
        }

        return pathDelay;
    }

    /**
     * Estimate maximum achievable frequency
     */
    _estimateMaxFrequency(criticalPathDelay) {
        if (criticalPathDelay <= 0) return 500; // Default MHz

        // Frequency = 1 / (critical path delay in seconds)
        const periodNs = criticalPathDelay + 0.5; // Add margin
        const frequencyMHz = 1000 / periodNs;

        return Math.floor(frequencyMHz);
    }

    /**
     * Identify operation types in code
     */
    _identifyOperations(code) {
        return {
            addition: (code.match(/\+/g) || []).length,
            subtraction: (code.match(/-/g) || []).length,
            multiplication: (code.match(/\*/g) || []).length,
            division: (code.match(/\//g) || []).length,
            logic: (code.match(/[&|^]/g) || []).length,
            shift: (code.match(/<<|>>/g) || []).length,
            comparison: (code.match(/==|!=|<|>|<=|>=/g) || []).length
        };
    }

    /**
     * Identify timing bottlenecks
     */
    _identifyBottlenecks(code, analysis) {
        const bottlenecks = [];

        if (analysis.combinationalDepth > 5) {
            bottlenecks.push({
                type: 'deep-logic',
                message: `Deep combinational logic (depth: ${analysis.combinationalDepth})`,
                impact: 'LowFrequency',
                recommendation: 'Reduce depth using pipelining'
            });
        }

        if (analysis.operationTypes.multiplication > 0) {
            bottlenecks.push({
                type: 'multiplication',
                message: 'Multiplication operation detected (slow)',
                impact: 'ModerateDelay',
                recommendation: 'Use DSP blocks for multipliers'
            });
        }

        if (analysis.maxFrequency < 50) {
            bottlenecks.push({
                type: 'low-frequency',
                message: `Estimated max frequency (${analysis.maxFrequency} MHz) is low`,
                impact: 'Performance',
                recommendation: 'Optimize logic or increase clock period'
            });
        }

        return bottlenecks;
    }

    /**
     * Generate timing report
     */
    generateReport(analysis) {
        return {
            timing: {
                criticalPathNs: analysis.criticalPath.toFixed(2),
                maxFrequencyMHz: analysis.maxFrequency,
                period: (1000 / analysis.maxFrequency).toFixed(2)
            },
            characteristics: {
                combinationalDepth: analysis.combinationalDepth,
                operations: analysis.operationTypes
            },
            bottlenecks: analysis.bottlenecks,
            recommendation: analysis.maxFrequency > 200 
                ? 'GoodTiming: Achieves >200 MHz' 
                : 'SlowTiming: Consider optimization'
        };
    }
}

/**
 * NODUS Area Estimator
 * Approximates gate count and FPGA resource usage
 */

class AreaEstimator {
    constructor() {
        this.resourceCosts = {
            adder: { bits: 1, lutPerBit: 0.6, ffPerBit: 0 },
            multiplier: { bits: 1, lutPerBit: 8, ffPerBit: 0 },  // Very expensive
            logic: { bits: 1, lutPerBit: 0.5, ffPerBit: 0 },
            register: { bits: 1, lutPerBit: 0, ffPerBit: 1 },
            memory: { bitsPerBRAM: 36864 }
        };
    }

    /**
     * Estimate area requirements
     */
    analyzeArea(code, specs) {
        const analysis = {
            gateCount: this._estimateGateCount(code, specs),
            lutCount: this._estimateLUTCount(code, specs),
            ffCount: this._estimateFlipFlopCount(code, specs),
            bramCount: this._estimateBRAMCount(code, specs),
            dspCount: this._estimateDSPCount(code, specs),
            totalResourceUsage: 0
        };

        // Calculate total resource usage (rough normalization)
        analysis.totalResourceUsage = this._calculateResourceUsage(analysis);

        return analysis;
    }

    /**
     * Estimate gate count (in thousands of gates)
     */
    _estimateGateCount(code, specs) {
        const bitWidth = specs.bitWidth || 8;
        const operationCount = (code.match(/[+\-*/&|^]/g) || []).length;

        let gates = 0;

        // Addition typically ~5-10 gates per bit
        const adders = (code.match(/\+/g) || []).length;
        gates += adders * bitWidth * 8;

        // Multiplication: very expensive (~40 gates per bit^2)
        const multipliers = (code.match(/\*/g) || []).length;
        gates += multipliers * bitWidth * bitWidth * 10;

        // Logic operations: ~2 gates per bit
        const logicOps = (code.match(/[&|^]/g) || []).length;
        gates += logicOps * bitWidth * 2;

        // Control logic and comparators
        gates += (code.match(/if|case|==|!=|<|>/ g) || []).length * 10;

        // Registers
        gates += (code.match(/reg\s+/g) || []).length * bitWidth * 4;

        return gates / 1000; // Convert to thousands
    }

    /**
     * Estimate LUT count (FPGA-specific)
     */
    _estimateLUTCount(code, specs) {
        const bitWidth = specs.bitWidth || 8;

        let luts = 0;

        switch (specs.type) {
            case 'adder':
                // Adders: ~2 LUTs per carry chain (optimized)
                luts = (bitWidth / 2) + 2;
                break;

            case 'multiplier':
                // Multipliers: expensive in LUTs (~5 per bit)
                luts = bitWidth * bitWidth / 3.5;
                break;

            case 'counter':
                // Counters: ~1 LUT per bit
                luts = bitWidth + 2;
                break;

            case 'comparator':
                // Comparators: ~1 LUT per bit
                luts = bitWidth + 1;
                break;

            case 'alu':
                // ALU: varies by operation count
                const ops = (code.match(/case|if/g) || []).length;
                luts = (bitWidth * 2) + (ops * 3);
                break;

            case 'memory':
                // Memory uses BRAM, not LUTs
                luts = 0;
                break;

            default:
                // Generic: 2 LUTs per operation per bit
                const opCount = (code.match(/[+\-*/&|^]/g) || []).length;
                luts = bitWidth * opCount * 0.5;
        }

        return Math.ceil(luts);
    }

    /**
     * Estimate flip-flop count
     */
    _estimateFlipFlopCount(code, specs) {
        const bitWidth = specs.bitWidth || 8;

        // Count flip-flops from registers
        const regMatches = code.match(/reg\s+\[?(\d+)?:?(\d+)?\]?\s+\w+/g) || [];

        let ffs = 0;

        regMatches.forEach(match => {
            // Extract bit width from match
            const widthMatch = match.match(/\[(\d+):0\]/);
            const width = widthMatch ? parseInt(widthMatch[1]) + 1 : bitWidth;
            ffs += width;
        });

        // Add implicit FFs from sequential logic
        if (/always\s+@\s*\(posedge/.test(code)) {
            ffs += bitWidth * 0.3; // Rough estimate for implicit state
        }

        return Math.ceil(ffs);
    }

    /**
     * Estimate BRAM usage
     */
    _estimateBRAMCount(code, specs) {
        const memMatch = code.match(/reg\s*\[\d+:\d+\]\s*\w+\s*\[\d+:\d+\]/);

        if (!memMatch) return 0;

        // Extract depth and width
        const matches = memMatch[0].match(/\[(\d+):0\]/g);
        if (matches.length < 2) return 0;

        const width = parseInt(matches[0].match(/\d+/)[0]) + 1;
        const depth = parseInt(matches[1].match(/\d+/)[0]) + 1;

        const totalBits = width * depth;
        const bramBits = 36864; // Typical BRAM

        return Math.ceil(totalBits / bramBits);
    }

    /**
     * Estimate DSP block usage
     */
    _estimateDSPCount(code, specs) {
        if (specs.type === 'multiplier') {
            // Each DSP block can handle ~18x25 multiplier
            const bitWidth = specs.bitWidth || 8;
            return Math.ceil((bitWidth / 18) * 1); // Conservative
        }

        const multipliers = (code.match(/\*/g) || []).length;
        return multipliers * 0.5; // Some multipliers might use DSP
    }

    /**
     * Calculate total normalized resource usage
     */
    _calculateResourceUsage(analysis) {
        // Normalize resources to a 0-100 scale
        const maxLuts = 20800;
        const maxFFs = 41600;
        const maxBRAM = 365;
        const maxDSP = 90;

        const lutUsage = (analysis.lutCount / maxLuts) * 25;
        const ffUsage = (analysis.ffCount / maxFFs) * 25;
        const bramUsage = (analysis.bramCount / maxBRAM) * 25;
        const dspUsage = (analysis.dspCount / maxDSP) * 25;

        return Math.min(100, Math.max(lutUsage, ffUsage, bramUsage, dspUsage));
    }

    /**
     * Generate area report
     */
    generateReport(analysis) {
        return {
            resources: {
                luts: analysis.lutCount,
                flipFlops: analysis.ffCount,
                bram: analysis.bramCount,
                dsp: analysis.dspCount
            },
            estimates: {
                gateCount: analysis.gateCount.toFixed(1),
                resourceUsage: analysis.totalResourceUsage.toFixed(1) + '%'
            },
            recommendation: analysis.totalResourceUsage > 80
                ? 'HighResourceUsage: May not fit in smaller FPGAs'
                : 'GoodArea: Efficient use of FPGA resources'
        };
    }
}

/**
 * NODUS Power Estimator
 * Estimates static and dynamic power consumption
 */

class PowerEstimator {
    constructor() {
        this.powerParams = {
            staticPowerPerMW: 50,      // mW per MHz (typical)
            dynamicPowerPerBit: 0.001, // mW per bit per MHz
            activityFactor: 0.2        // Average toggle rate
        };
    }

    /**
     * Estimate power consumption
     */
    analyzePower(code, specs, frequency = 100) {
        const analysis = {
            staticPower: this._estimateStaticPower(specs),
            dynamicPower: this._estimateDynamicPower(code, specs, frequency),
            totalPower: 0,
            powerBreakdown: {}
        };

        analysis.totalPower = analysis.staticPower + analysis.dynamicPower;

        // Breakdown by component
        analysis.powerBreakdown = {
            logic: this._estimateLogicPower(code, frequency),
            memory: this._estimateMemoryPower(code, frequency),
            io: this._estimateIOPower(code, frequency)
        };

        return analysis;
    }

    /**
     * Estimate static power (leakage)
     */
    _estimateStaticPower(specs) {
        const baseStaticPower = 100; // mW baseline for FPGA

        // Additional power for larger designs
        const componentCost = {
            'adder': 10,
            'multiplier': 30,
            'memory': 50,
            'fsm': 15,
            'comparator': 8,
            'shifter': 12
        };

        const additionalPower = componentCost[specs.type.toLowerCase()] || 15;

        return baseStaticPower + additionalPower;
    }

    /**
     * Estimate dynamic power
     */
    _estimateDynamicPower(code, specs, frequency) {
        const bitWidth = specs.bitWidth || 8;
        const operationCount = (code.match(/[+\-*/&|^]/g) || []).length;

        // Dynamic power proportional to switching activity
        const baseDynamicPower = frequency * (bitWidth / 8) * this.powerParams.dynamicPowerPerBit * this.powerParams.activityFactor;
        const operationDynamicPower = operationCount * frequency * (bitWidth / 8) * 0.5;

        return baseDynamicPower + operationDynamicPower;
    }

    /**
     * Logic power consumption
     */
    _estimateLogicPower(code, frequency) {
        const logicOps = (code.match(/[+\-*/&|^]/g) || []).length;
        return logicOps * frequency * 1.5; // mW
    }

    /**
     * Memory power consumption
     */
    _estimateMemoryPower(code, frequency) {
        if (!code.includes('mem')) return 0;

        // Memory is significant power consumer
        return frequency * 5; // mW
    }

    /**
     * I/O power consumption
     */
    _estimateIOPower(code, frequency) {
        const portCount = (code.match(/input|output/g) || []).length;
        return portCount * frequency * 0.5; // mW
    }

    /**
     * Generate power report
     */
    generateReport(analysis) {
        return {
            powerConsumption: {
                staticMW: analysis.staticPower.toFixed(1),
                dynamicMW: analysis.dynamicPower.toFixed(1),
                totalMW: analysis.totalPower.toFixed(1)
            },
            breakdown: {
                logic: analysis.powerBreakdown.logic.toFixed(1),
                memory: analysis.powerBreakdown.memory.toFixed(1),
                io: analysis.powerBreakdown.io.toFixed(1)
            },
            recommendation: analysis.totalPower > 500
                ? 'HighPower: Consider thermal management'
                : 'LowPower: Suitable for battery-powered applications'
        };
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { TimingEngine, AreaEstimator, PowerEstimator };
}
if (typeof window !== 'undefined') {
    window.TimingEngine = TimingEngine;
    window.AreaEstimator = AreaEstimator;
    window.PowerEstimator = PowerEstimator;
}