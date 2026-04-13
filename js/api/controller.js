/**
 * REST API Layer
 * Handles HTTP requests for chip generation workflow
 */

class APIController {
    constructor(nlpParser, specBuilder, codeGenerator, validator, feedbackCollector) {
        this.nlpParser = nlpParser;
        this.specBuilder = specBuilder;
        this.codeGenerator = codeGenerator;
        this.validator = validator;
        this.feedbackCollector = feedbackCollector;
        this.sessions = new Map();
    }

    /**
     * POST /api/generate-chip
     * Generate Verilog from natural language description
     */
    async generateChip(description, options = {}) {
        const sessionId = this._generateSessionId();

        try {
            console.log(`[${sessionId}] 🚀 Starting chip generation...`);

            // Step 1: Parse NLP
            const parsed = this.nlpParser.parse(description);
            console.log(`[${sessionId}] ✅ NLP parsing complete`);

            // Step 2: Build spec
            const codeSpec = this.specBuilder.buildSpec(parsed, options);
            console.log(`[${sessionId}] ✅ Spec generated: ${codeSpec.primary_component.type}`);

            // Step 3: Generate code
            const generatedCode = await this.codeGenerator.generateModule(codeSpec);
            console.log(`[${sessionId}] ✅ Code generated (${generatedCode.split('\n').length} lines)`);

            // Step 4: Validate
            const validation = this.validator.validateVerilogSyntax(generatedCode);
            const synthesizable = this.validator.checkSynthesizability(generatedCode);

            console.log(`[${sessionId}] ✅ Validation: ${validation.isValid ? 'PASS' : 'FAIL'}`);

            // Step 5: Generate testbench
            const testbench = await this.codeGenerator.generateTestbench(generatedCode, codeSpec);

            const result = {
                sessionId,
                success: true,
                specId: codeSpec.id,
                generatedCode,
                testbench,
                validation: {
                    syntaxValid: validation.isValid,
                    isSynthesizable: synthesizable.isSynthesizable,
                    errors: validation.errors,
                    warnings: [...validation.warnings, ...synthesizable.issues]
                },
                estimatedResources: this._estimateResources(codeSpec),
                timestamp: new Date().toISOString()
            };

            // Store session
            this.sessions.set(sessionId, result);

            return result;

        } catch (error) {
            console.error(`[${sessionId}] ❌ Error:`, error.message);
            return {
                sessionId,
                success: false,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    /**
     * POST /api/simulate
     * Run simulation on generated code
     */
    async simulate(sessionId, testVectors = {}) {
        try {
            const session = this.sessions.get(sessionId);
            if (!session) {
                throw new Error(`Session not found: ${sessionId}`);
            }

            console.log(`[${sessionId}] 🔄 Starting simulation...`);

            // Run simulation
            const simulation = new SimulationAbstraction();
            const results = await simulation.runSimulation(
                session.generatedCode,
                session.testbench
            );

            const waveform = simulation.generateWaveform(results);

            console.log(`[${sessionId}] ✅ Simulation complete`);

            return {
                sessionId,
                success: true,
                simulationResults: results,
                waveform,
                timestamp: new Date().toISOString()
            };

        } catch (error) {
            console.error(`[${sessionId}] ❌ Simulation error:`, error.message);
            return {
                sessionId,
                success: false,
                error: error.message
            };
        }
    }

    /**
     * GET /api/status/:sessionId
     * Check generation status
     */
    getStatus(sessionId) {
        const session = this.sessions.get(sessionId);

        if (!session) {
            return { sessionId, status: 'NOT_FOUND' };
        }

        return {
            sessionId,
            status: 'COMPLETE',
            componentType: session.specId,
            codeLines: session.generatedCode.split('\n').length,
            validationPassed: session.validation.syntaxValid,
            timestamp: session.timestamp
        };
    }

    /**
     * POST /api/feedback
     * Collect user feedback for model improvement
     */
    async submitFeedback(sessionId, feedback) {
        try {
            const session = this.sessions.get(sessionId);
            if (!session) {
                throw new Error(`Session not found: ${sessionId}`);
            }

            const feedbackEntry = {
                sessionId,
                specId: session.specId,
                generatedCode: session.generatedCode,
                rating: feedback.rating, // 1-5
                comments: feedback.comments,
                corrections: feedback.corrections, // User-corrected code
                timestamp: new Date().toISOString()
            };

            // Store feedback
            await this.feedbackCollector.collect(feedbackEntry);

            console.log(`[${sessionId}] 📊 Feedback received, rating: ${feedback.rating}/5`);

            return {
                success: true,
                message: 'Feedback recorded',
                sessionId
            };

        } catch (error) {
            console.error('Feedback submission error:', error.message);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Estimate resource utilization
     */
    _estimateResources(codeSpec) {
        const baseResources = {
            counter: { luts: 12, ffs: 8, bram: 0 },
            adder: { luts: 25, ffs: 0, bram: 0 },
            multiplier: { luts: 150, ffs: 64, bram: 0 },
            alu: { luts: 45, ffs: 16, bram: 0 }
        };

        const resources = baseResources[codeSpec.primary_component.type] || { luts: 20, ffs: 10, bram: 0 };
        const scaling = codeSpec.primary_component.bit_width / 8;

        return {
            luts: Math.ceil(resources.luts * scaling),
            flipFlops: Math.ceil(resources.ffs * scaling),
            blockRam: resources.bram,
            estimatedFrequency: 300 - (scaling * 50)
        };
    }

    /**
     * Generate session ID
     */
    _generateSessionId() {
        return 'sess_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
    }

    /**
     * Get all sessions (admin)
     */
    getAllSessions() {
        return Array.from(this.sessions.entries()).map(([id, data]) => ({
            sessionId: id,
            timestamp: data.timestamp,
            componentType: data.specId
        }));
    }

    /**
     * Clear old sessions
     */
    cleanupSessions(maxAge = 3600000) { // 1 hour default
        const now = Date.now();
        for (const [sessionId, data] of this.sessions.entries()) {
            const sessionAge = now - new Date(data.timestamp).getTime();
            if (sessionAge > maxAge) {
                this.sessions.delete(sessionId);
            }
        }
    }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
    module.exports = APIController;
}
if (typeof window !== 'undefined') {
    window.APIController = APIController;
}