/**
 * Spec Builder
 * Converts parsed NLP output into structured design specifications
 * Provides validation and schema enforcement
 */

class SpecBuilder {
    constructor() {
        this.schema = this._defineSchema();
    }

    /**
     * Build design specification from parsed data
     */
    buildSpec(parsed, options = {}) {
        const spec = {
            id: this._generateId(),
            timestamp: new Date().toISOString(),
            version: '1.0',
            description: parsed.description,
            
            primary_component: {
                type: parsed.type,
                name: `${parsed.type}_${parsed.bitWidth}b`,
                bit_width: parsed.bitWidth,
                features: parsed.features || []
            },

            additional_components: parsed.additionalComponents || [],

            synthesis_targets: options.targets || ['xilinx-artix7', 'intel-cyclone5'],
            optimization_goals: options.goals || ['balanced'],
            
            metadata: {
                source: 'natural_language',
                complexity: parsed.complexity || 'simple',
                ai_model: 'llama-2-7b-chat',
                user_feedback: null
            }
        };

        // Validate against schema
        this._validate(spec);

        return spec;
    }

    /**
     * Build complex system specification
     */
    buildComplexSpec(complexParsed, options = {}) {
        return {
            id: this._generateId(),
            timestamp: new Date().toISOString(),
            version: '1.0',
            type: 'system',
            description: complexParsed.description,

            components: complexParsed.components.map(comp => ({
                name: comp.name,
                type: comp.type,
                bit_width: comp.bitWidth,
                role: this._inferComponentRole(comp.type)
            })),

            design_pattern: complexParsed.design_pattern,
            features: complexParsed.features || [],
            
            connectivity: {
                // Will be populated by design algorithm
                datapath: [],
                control_signals: []
            },

            synthesis_targets: options.targets || ['xilinx-artix7'],
            optimization_goals: options.goals || ['balanced'],

            metadata: {
                source: 'natural_language',
                complexity: 'complex'
            }
        };
    }

    /**
     * Infer component role in system
     */
    _inferComponentRole(componentType) {
        const roles = {
            'alu': 'computation',
            'adder': 'arithmetic',
            'multiplier': 'arithmetic',
            'memory': 'storage',
            'fsm': 'control',
            'counter': 'timing',
            'comparator': 'decision'
        };
        return roles[componentType] || 'functional';
    }

    /**
     * Validate spec against schema
     */
    _validate(spec) {
        if (!spec.primary_component || !spec.primary_component.type) {
            throw new Error('Invalid spec: missing primary_component.type');
        }

        if (spec.primary_component.bit_width < 1 || spec.primary_component.bit_width > 128) {
            throw new Error('Invalid bit_width: must be 1-128');
        }

        const validTypes = ['counter', 'adder', 'multiplier', 'alu', 'fsm', 'memory', 'comparator', 'divider', 'shifter'];
        if (!validTypes.includes(spec.primary_component.type)) {
            throw new Error(`Invalid component type: ${spec.primary_component.type}`);
        }

        return true;
    }

    /**
     * Convert spec to JSON schema format
     */
    toJSON(spec) {
        return JSON.stringify(spec, null, 2);
    }

    /**
     * Define JSON schema for specs
     */
    _defineSchema() {
        return {
            type: 'object',
            properties: {
                id: { type: 'string' },
                timestamp: { type: 'string' },
                version: { type: 'string' },
                description: { type: 'string' },
                primary_component: {
                    type: 'object',
                    properties: {
                        type: { type: 'string' },
                        name: { type: 'string' },
                        bit_width: { type: 'number' },
                        features: { type: 'array', items: { type: 'string' } }
                    }
                },
                synthesis_targets: { type: 'array' },
                optimization_goals: { type: 'array' },
                metadata: { type: 'object' }
            },
            required: ['primary_component', 'description']
        };
    }

    /**
     * Generate unique spec ID
     */
    _generateId() {
        return 'spec_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
    }

    /**
     * Load spec from JSON
     */
    fromJSON(jsonString) {
        try {
            return JSON.parse(jsonString);
        } catch (error) {
            throw new Error(`Invalid JSON spec: ${error.message}`);
        }
    }

    /**
     * Merge multiple specs (for complex designs)
     */
    mergeSpecs(specs) {
        if (specs.length === 0) {
            throw new Error('No specs to merge');
        }

        if (specs.length === 1) {
            return specs[0];
        }

        const merged = {
            id: this._generateId(),
            timestamp: new Date().toISOString(),
            version: '1.0',
            type: 'merged_system',
            description: specs.map(s => s.description).join(' + '),
            components: specs.flatMap(s => {
                const comps = [s.primary_component];
                if (s.additional_components) {
                    comps.push(...s.additional_components);
                }
                return comps;
            }),
            features: [...new Set(specs.flatMap(s => s.primary_component.features || []))],
            metadata: {
                source: 'merged',
                component_count: specs.length
            }
        };

        return merged;
    }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SpecBuilder;
}
if (typeof window !== 'undefined') {
    window.SpecBuilder = SpecBuilder;
}