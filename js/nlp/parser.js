/**
 * Advanced NLP Parser
 * Parses natural language descriptions into structured chip specifications
 * Handles complex multi-component designs
 */

class NLPParser {
    constructor() {
        this.componentPatterns = {
            counter: { pattern: /counter|count/i, type: 'counter' },
            adder: { pattern: /adder|add|addition/i, type: 'adder' },
            multiplier: { pattern: /multiplier|multiply/i, type: 'multiplier' },
            divider: { pattern: /divider|divide|division/i, type: 'divider' },
            alu: { pattern: /alu|arithmetic.*logic|arithmetic logic unit/i, type: 'alu' },
            fsm: { pattern: /state.*machine|fsm|state machine|controller/i, type: 'fsm' },
            memory: { pattern: /memory|ram|rom|register file|cache/i, type: 'memory' },
            comparator: { pattern: /compar|equal|greater|less|equal/i, type: 'comparator' },
            shifter: { pattern: /shift|rotate|barrel/i, type: 'shifter' }
        };

        this.featurePatterns = {
            pipelined: /pipelin/i,
            overflow: /overflow/i,
            underflow: /underflow/i,
            saturation: /saturat/i,
            reset: /reset/i,
            enable: /enable/i,
            async_reset: /async.*reset|asynchronous\s+reset/i,
            interrupt: /interrupt/i,
            dma: /dma|direct.*memory/i,
            priority_encode: /priority|encode/i
        };
    }

    /**
     * Parse natural language description into specs
     */
    parse(description) {
        const specs = {
            components: [],
            bitWidth: 8,
            features: [],
            description: description,
            complexity: 'simple'
        };

        // Extract bit width
        specs.bitWidth = this._extractBitWidth(description);

        // Extract components
        specs.components = this._extractComponents(description);

        // If no components detected, try generic parsing
        if (specs.components.length === 0) {
            const component = this._detectSingleComponent(description);
            if (component) {
                specs.components.push(component);
            }
        }

        // Extract features
        specs.features = this._extractFeatures(description);

        // Determine complexity
        specs.complexity = specs.components.length > 1 ? 'complex' : 'simple';

        // Validate specs
        this._validateSpecs(specs);

        return specs;
    }

    /**
     * Extract bit width from description
     */
    _extractBitWidth(description) {
        const matches = description.match(/(\d+)\s*[-]?\s*bit/gi);

        if (matches) {
            // Get the first/most specific match
            const nums = matches[0].match(/\d+/);
            return parseInt(nums[0]);
        }

        // Check for common patterns
        if (/word|double|quad/i.test(description)) {
            return 32;
        }
        if (/byte/i.test(description)) {
            return 8;
        }

        return 8; // Default
    }

    /**
     * Extract multiple components
     */
    _extractComponents(description) {
        const components = [];
        const sentences = description.split(/[,;.]/);

        sentences.forEach((sentence, idx) => {
            // Check for "with" keyword for additional components
            if (sentence.includes(' with ')) {
                const parts = sentence.split(' with ');
                parts.forEach((part, partIdx) => {
                    const comp = this._detectSingleComponent(part);
                    if (comp && !components.some(c => c.type === comp.type)) {
                        components.push(comp);
                    }
                });
            } else {
                const comp = this._detectSingleComponent(sentence);
                if (comp && !components.some(c => c.type === comp.type)) {
                    components.push(comp);
                }
            }
        });

        return components;
    }

    /**
     * Detect single component type
     */
    _detectSingleComponent(text) {
        for (const [key, config] of Object.entries(this.componentPatterns)) {
            if (config.pattern.test(text)) {
                const bitWidth = this._extractBitWidth(text) || 8;
                return {
                    name: `${config.type}_${bitWidth}bit`,
                    type: config.type,
                    bitWidth: bitWidth,
                    features: []
                };
            }
        }
        return null;
    }

    /**
     * Extract features from description
     */
    _extractFeatures(description) {
        const features = [];

        for (const [feature, pattern] of Object.entries(this.featurePatterns)) {
            if (pattern.test(description)) {
                features.push(feature);
            }
        }

        return features;
    }

    /**
     * Validate extracted specifications
     */
    _validateSpecs(specs) {
        if (!specs.components || specs.components.length === 0) {
            throw new Error('Could not identify any digital components. Please specify counter, adder, multiplier, ALU, FSM, memory, comparator, or shifter.');
        }

        if (specs.bitWidth < 1 || specs.bitWidth > 128) {
            throw new Error('Bit width must be between 1 and 128');
        }

        return true;
    }

    /**
     * Create structured spec for code generation
     */
    createCodeSpec(parsedSpecs) {
        const primary = parsedSpecs.components[0];

        return {
            type: primary.type,
            bitWidth: primary.bitWidth,
            features: parsedSpecs.features,
            description: parsedSpecs.description,
            additionalComponents: parsedSpecs.components.slice(1),
            complexity: parsedSpecs.complexity
        };
    }

    /**
     * Parse for multi-component system design
     */
    parseForComplexDesign(description) {
        const specs = this.parse(description);

        if (specs.complexity === 'simple') {
            return null; // Not a complex design
        }

        return {
            description: description,
            components: specs.components,
            features: specs.features,
            design_pattern: this._inferDesignPattern(description, specs.components)
        };
    }

    /**
     * Infer overall design pattern
     */
    _inferDesignPattern(description, components) {
        if (description.toLowerCase().includes('pipeline')) {
            return 'pipelined';
        }
        if (description.toLowerCase().includes('parallel')) {
            return 'parallel';
        }
        if (components.length > 2) {
            return 'hierarchical';
        }
        return 'sequential';
    }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
    module.exports = NLPParser;
}
if (typeof window !== 'undefined') {
    window.NLPParser = NLPParser;
}