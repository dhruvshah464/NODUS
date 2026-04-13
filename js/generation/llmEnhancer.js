/**
 * NODUS Generation Layer 2: LLM Enhancer
 * Improves templates via LLM but ONLY in safe zones
 * Core logic is always from templates (never touched by LLM)
 */

class LLMEnhancer {
    constructor(modelClient, promptBuilder) {
        this.modelClient = modelClient;
        this.promptBuilder = promptBuilder;
        this.maxEnhancements = 3; // Limit changes
    }

    /**
     * Enhance template with LLM suggestions (SAFELY)
     */
    async enhance(templateOutput, userDescription, specs) {
        // LLM can ONLY enhance non-critical sections:
        // ✅ Can improve: Comments, signal names, documentation
        // ❌ CANNOT touch: Module structure, port definitions, core logic

        try {
            const enhancementPrompt = this._buildSafePrompt(
                templateOutput.code,
                userDescription,
                specs
            );

            console.log('🎯 Requesting LLM enhancements (non-critical zones only)...');
            const llmOutput = await this.modelClient.generateCode(enhancementPrompt);

            // Parse LLM output (strict parsing)
            const enhancements = this._parseEnhancements(llmOutput);

            // Apply ONLY safe enhancements
            let enhancedCode = templateOutput.code;
            for (const enhancement of enhancements) {
                enhancedCode = this._applySafeEnhancement(enhancedCode, enhancement);
            }

            return {
                code: enhancedCode,
                enhancements: enhancements.length,
                source: 'template_enhanced',
                baseTemplate: templateOutput.componentType,
                ...templateOutput
            };

        } catch (error) {
            console.warn('⚠️ LLM enhancement failed, using template as-is:', error.message);
            return templateOutput; // Fallback to pure template
        }
    }

    /**
     * Build prompt that RESTRICTS LLM to safe zones
     */
    _buildSafePrompt(templateCode, userDescription, specs) {
        return `You are a Verilog enhancement tool. Your job is to IMPROVE the following template WITHOUT breaking it.

CRITICAL RULES:
1. DO NOT modify: module definition, port declarations, always blocks, assign statements
2. DO NOT add new ports or change signal names
3. DO NOT remove or replace core logic

You MAY ONLY:
1. Improve comments and documentation
2. Add descriptive parameter comments
3. Fix formatting/style
4. Add helpful signal/state comments

Original template:
\`\`\`verilog
${templateCode}
\`\`\`

User description: "${userDescription}"
Target optimization: ${specs.optimize || 'balanced'}

Respond with ONLY these JSON-formatted improvements:
[
  { "type": "comment", "line": <line_number>, "text": "..." },
  { "type": "documentation", "location": "header", "text": "..." }
]

If no improvements needed, respond with: []

Do NOT include any explanatory text or markdown.`;
    }

    /**
     * Parse LLM output (STRICT)
     */
    _parseEnhancements(llmOutput) {
        try {
            // Extract JSON array from LLM response
            const jsonMatch = llmOutput.match(/\[[\s\S]*\]/);
            if (!jsonMatch) return [];

            const enhancements = JSON.parse(jsonMatch[0]);

            // Validate enhancement format
            return enhancements.filter(e => {
                // Only allow safe types
                if (!['comment', 'documentation', 'parameter'].includes(e.type)) {
                    console.warn(`⚠️ Rejecting unsafe enhancement type: ${e.type}`);
                    return false;
                }

                // Validate structure
                if (!e.text || typeof e.text !== 'string') {
                    return false;
                }

                // Reject enhancements that modify core sections
                if (e.text.includes('always @') || e.text.includes('assign')) {
                    console.warn('⚠️ Rejecting logic modification attempt');
                    return false;
                }

                return true;
            });

        } catch (error) {
            console.warn('⚠️ Failed to parse LLM enhancements:', error.message);
            return [];
        }
    }

    /**
     * Apply enhancement SAFELY to code
     */
    _applySafeEnhancement(code, enhancement) {
        if (enhancement.type === 'comment') {
            // Add comment at specified line (safe)
            return this._addComment(code, enhancement.line, enhancement.text);
        }

        if (enhancement.type === 'documentation') {
            // Update header documentation (safe)
            if (enhancement.location === 'header') {
                return this._updateHeader(code, enhancement.text);
            }
        }

        return code; // Default: don't modify
    }

    /**
     * Add comment at line (SAFE - non-functional)
     */
    _addComment(code, lineNum, text) {
        const lines = code.split('\n');
        const commentText = `// ${text}`;

        if (lineNum < lines.length) {
            lines.splice(lineNum, 0, commentText);
        }

        return lines.join('\n');
    }

    /**
     * Update header documentation (SAFE - documentation only)
     */
    _updateHeader(code, text) {
        // Replace only the documentation header block
        const lines = code.split('\n');

        // Find existing header (/* ... */)
        let startIdx = 0;
        let endIdx = 0;

        for (let i = 0; i < lines.length; i++) {
            if (lines[i].includes('/*')) startIdx = i;
            if (lines[i].includes('*/')) {
                endIdx = i;
                break;
            }
        }

        if (startIdx < endIdx) {
            const newHeader = `/**\n * ${text}\n */`;
            lines.splice(startIdx, endIdx - startIdx + 1, newHeader);
        }

        return lines.join('\n');
    }

    /**
     * Can use LLM for optimization hints (analyzed by human)
     */
    async getOptimizationHints(templateCode, specs) {
        try {
            const prompt = `Analyze this Verilog template and suggest optimizations (DO NOT modify code):

\`\`\`verilog
${templateCode}
\`\`\`

Current optimization goal: ${specs.optimize || 'balanced'}
Bit width: ${specs.bitWidth}

Respond with JSON:
{
  "hints": [
    { "category": "timing|area|power", "suggestion": "...", "impact": "high|medium|low" }
  ]
}`;

            const response = await this.modelClient.generateCode(prompt);
            const jsonMatch = response.match(/\{[\s\S]*\}/);

            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }

            return { hints: [] };

        } catch (error) {
            console.warn('⚠️ Optimization hints failed:', error.message);
            return { hints: [] };
        }
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = LLMEnhancer;
}
if (typeof window !== 'undefined') {
    window.LLMEnhancer = LLMEnhancer;
}