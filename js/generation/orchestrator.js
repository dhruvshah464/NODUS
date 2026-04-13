/**
 * NODUS Generation Orchestrator
 * Coordinates 3-layer generation system:
 * Layer 1: TemplateEngine (deterministic correct code)
 * Layer 2: LLMEnhancer (safe improvements)
 * Layer 3: RuleValidator (HARD GATE validation)
 */

class GenerationOrchestrator {
    constructor(options = {}) {
        this.options = {
            enableLLMEnhance: options.enableLLMEnhance !== false,
            strictValidation: options.strictValidation !== false,
            fallbackOnValidationError: options.fallbackOnValidationError !== false,
            ...options
        };

        this.stats = {
            totalGenerated: 0,
            templateUsed: 0,
            enhancedCount: 0,
            validatedPassed: 0,
            validatedFailed: 0
        };

        this.logger = options.logger || console;
    }

    /**
     * Main generation pipeline
     */
    async generate(input, context = {}) {
        const startTime = performance.now();

        try {
            // 1. Parse input (description or specs)
            const specs = this._parseInput(input, context);

            // 2. Layer 1: Generate from template
            const templateOutput = this._layer1TemplateGeneration(specs);

            // 3. Layer 2: Enhance with LLM (optional)
            let enhancedOutput = templateOutput;
            if (this.options.enableLLMEnhance && context.enhancerAvailable) {
                enhancedOutput = await this._layer2LLMEnhancement(templateOutput, input, specs, context);
            }

            // 4. Layer 3: Validate (HARD GATE)
            const validationReport = this._layer3Validation(enhancedOutput, specs);

            if (!validationReport.passed) {
                if (this.options.fallbackOnValidationError) {
                    this.logger.warn('⚠️ Enhanced code failed validation, falling back to template');
                    enhancedOutput = templateOutput;
                    // Re-validate template
                    const templateValidation = this._layer3Validation(templateOutput, specs);

                    if (!templateValidation.passed) {
                        throw new Error('Template validation failed - critical generation error');
                    }
                } else {
                    throw new Error(`Validation failed: ${validationReport.failureMode || 'Unknown error'}`);
                }
            }

            // 5. Build result
            const result = {
                code: enhancedOutput,
                specs,
                layer: enhancedOutput === templateOutput ? 'template' : 'enhanced',
                validation: validationReport,
                metrics: {
                    generationTime: performance.now() - startTime,
                    codeLength: enhancedOutput.length,
                    lineCount: enhancedOutput.split('\n').length
                }
            };

            this._recordStats(result);
            return result;

        } catch (error) {
            this.logger.error('❌ Generation failed:', error.message);
            return {
                error: error.message,
                code: null,
                specs: input,
                layer: 'error',
                metrics: {
                    generationTime: performance.now() - startTime
                }
            };
        }
    }

    /**
     * Layer 1: Template Generation
     */
    _layer1TemplateGeneration(specs) {
        if (!window.TemplateEngine) {
            throw new Error('TemplateEngine not available');
        }

        const engine = new window.TemplateEngine();

        try {
            const result = engine.generate(specs);

            if (!result || !result.code) {
                throw new Error('Template generation returned empty code');
            }

            this.logger.log(`✅ Layer 1: Template generated (${specs.type || 'unknown'})`);
            return result.code;

        } catch (error) {
            this.logger.error('❌ Layer 1 template generation failed:', error.message);
            throw error;
        }
    }

    /**
     * Layer 2: LLM Enhancement (safe improvements only)
     */
    async _layer2LLMEnhancement(templateCode, originalInput, specs, context) {
        if (!window.LLMEnhancer) {
            this.logger.warn('⚠️ LLMEnhancer not available, skipping Layer 2');
            return templateCode;
        }

        try {
            const enhancer = new window.LLMEnhancer(context.modelClient);
            const enhanced = await enhancer.enhance(
                { code: templateCode },
                originalInput,
                specs
            );

            if (!enhanced || !enhanced.code) {
                this.logger.warn('⚠️ Layer 2: Enhancement failed, keeping template');
                return templateCode;
            }

            const changedLines = this._countChangedLines(templateCode, enhanced.code);

            this.logger.log(`✅ Layer 2: Code enhanced (${changedLines} changes)`);
            this.stats.enhancedCount++;

            return enhanced.code;

        } catch (error) {
            this.logger.error('⚠️ Layer 2 enhancement error:', error.message);
            // Don't throw - Layer 2 is optional
            return templateCode;
        }
    }

    /**
     * Layer 3: Rule Validation (HARD GATE)
     */
    _layer3Validation(code, specs) {
        if (!window.RuleValidator) {
            throw new Error('RuleValidator not available');
        }

        try {
            const validator = new window.RuleValidator();
            const report = validator.validate(code, specs);

            if (report.passed) {
                this.logger.log('✅ Layer 3: Code passed all validation rules');
                this.stats.validatedPassed++;
            } else {
                this.logger.error('❌ Layer 3: Code failed validation');
                this.logger.error(validator.reportFailure(report));
                this.stats.validatedFailed++;
            }

            return report;

        } catch (error) {
            this.logger.error('❌ Layer 3 validation error:', error.message);
            throw error;
        }
    }

    /**
     * Parse input to specs
     */
    _parseInput(input, context) {
        // If input is already specs object
        if (input && typeof input === 'object' && input.type) {
            return input;
        }

        // If input is a description string
        if (typeof input === 'string') {
            // Use NLP parser if available
            if (window.NLPParser && !context.skipNLP) {
                try {
                    const parser = new window.NLPParser();
                    const parsed = parser.parse(input);

                    if (window.SpecBuilder) {
                        const specBuilder = new window.SpecBuilder();
                        return specBuilder.buildSpec(parsed);
                    }

                    return parsed;
                } catch (error) {
                    this.logger.warn('NLP parsing failed, using defaults:', error.message);
                }
            }

            // Fallback: Simple extraction
            return this._simpleSpecExtraction(input);
        }

        throw new Error('Invalid input format');
    }

    /**
     * Simple spec extraction (fallback)
     */
    _simpleSpecExtraction(description) {
        const description_lower = description.toLowerCase();

        // Detect component type
        let type = 'counter'; // default

        if (description_lower.includes('adder')) type = 'adder';
        if (description_lower.includes('multiplier')) type = 'multiplier';
        if (description_lower.includes('alu')) type = 'alu';
        if (description_lower.includes('fsm') || description_lower.includes('state')) type = 'fsm';
        if (description_lower.includes('memory') || description_lower.includes('ram')) type = 'memory';
        if (description_lower.includes('comparator') || description_lower.includes('compare')) type = 'comparator';
        if (description_lower.includes('shift') || description_lower.includes('barrel')) type = 'shifter';

        // Detect bit width
        let bitWidth = 8; // default
        const bitMatch = description.match(/(\d+)[ -]?(bit|b)/i);
        if (bitMatch) {
            bitWidth = parseInt(bitMatch[1]);
        }

        // Detect features
        const features = [];
        if (description_lower.includes('reset')) features.push('reset');
        if (description_lower.includes('enable')) features.push('enable');
        if (description_lower.includes('flag')) features.push('flags');
        if (description_lower.includes('overflow')) features.push('overflow');
        if (description_lower.includes('carry')) features.push('carry');

        return {
            type,
            bitWidth,
            features
        };
    }

    /**
     * Count changed lines
     */
    _countChangedLines(original, enhanced) {
        const origLines = original.split('\n');
        const enhLines = enhanced.split('\n');

        let changes = 0;
        const maxLines = Math.max(origLines.length, enhLines.length);

        for (let i = 0; i < maxLines; i++) {
            if ((origLines[i] || '') !== (enhLines[i] || '')) {
                changes++;
            }
        }

        return changes;
    }

    /**
     * Record stats
     */
    _recordStats(result) {
        this.stats.totalGenerated++;
        if (result.layer === 'template') {
            this.stats.templateUsed++;
        }
    }

    /**
     * Get current stats
     */
    getStats() {
        return {
            ...this.stats,
            successRate: this.stats.totalGenerated > 0
                ? ((this.stats.totalGenerated - (this.stats.validatedFailed || 0)) / this.stats.totalGenerated * 100).toFixed(1) + '%'
                : 'N/A'
        };
    }

    /**
     * Reset stats
     */
    resetStats() {
        this.stats = {
            totalGenerated: 0,
            templateUsed: 0,
            enhancedCount: 0,
            validatedPassed: 0,
            validatedFailed: 0
        };
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = GenerationOrchestrator;
}
if (typeof window !== 'undefined') {
    window.GenerationOrchestrator = GenerationOrchestrator;
}