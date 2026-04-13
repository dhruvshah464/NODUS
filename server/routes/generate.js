/**
 * POST /api/generate
 * Generate Verilog RTL from component specifications
 */

const express = require('express');
const router = express.Router();

// Import generation modules (from SECTION 1)
// These would be loaded from the browser context or reimplemented in Node.js
const generationTemplates = require('./generationTemplates.js');

/**
 * POST /api/generate
 * 
 * Request body:
 * {
 *   componentType: "counter|adder|multiplier|alu|fsm|memory|comparator|shifter",
 *   specification: {
 *     bitWidth: 8,
 *     features: ["overflow", "enable", "reset"],
 *     pipelineStages: 1,
 *     outputFormat: "rtl"
 *   },
 *   enhancementLevel: "none|light|standard" (optional)
 * }
 * 
 * Response:
 * {
 *   success: true,
 *   rtl: "module counter_8bit...",
 *   componentType: "counter",
 *   metadata: {...},
 *   timestamp: "2026-04-13T..."
 * }
 */
router.post('/', async (req, res) => {
    try {
        const { componentType, specification, enhancementLevel = 'standard' } = req.body;

        // Validate input
        if (!componentType) {
            return res.status(400).json({
                error: 'Missing componentType',
                supportedTypes: ['counter', 'adder', 'multiplier', 'alu', 'fsm', 'memory', 'comparator', 'shifter']
            });
        }

        if (!specification) {
            return res.status(400).json({
                error: 'Missing specification object'
            });
        }

        console.log(`🔧 Generating ${componentType} (${specification.bitWidth}-bit)`);

        // Generate from templates (SECTION 1)
        const rtl = generationTemplates.generateFromTemplate(componentType, specification);

        if (!rtl) {
            return res.status(400).json({
                error: `Unknown component type: ${componentType}`
            });
        }

        // Optional: Apply enhancements via light LLM inference
        let enhancedRtl = rtl;
        if (enhancementLevel === 'light' || enhancementLevel === 'standard') {
            // In production, would call LLM enhancement (from SECTION 1)
            // For now, just use base template
            enhancedRtl = rtl;
        }

        // Validate syntax (SECTION 1)
        const syntaxValidation = validateSyntax(enhancedRtl);
        if (!syntaxValidation.valid) {
            return res.status(400).json({
                error: 'Generated RTL has syntax errors',
                details: syntaxValidation.errors
            });
        }

        // Success response
        return res.json({
            success: true,
            rtl: enhancedRtl,
            componentType,
            specification,
            enhancementLevel,
            metadata: {
                codeLength: enhancedRtl.length,
                lineCount: enhancedRtl.split('\n').length,
                generatedAt: new Date().toISOString()
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Generation error:', error);
        res.status(500).json({
            error: error.message || 'Generation failed'
        });
    }
});

/**
 * POST /api/generate/from-template
 * Direct template generation (simpler endpoint)
 */
router.post('/from-template', (req, res) => {
    try {
        const { componentType, bitWidth = 8, features = [] } = req.body;

        const specification = {
            bitWidth,
            features,
            pipelineStages: 1,
            outputFormat: 'rtl'
        };

        const rtl = generationTemplates.generateFromTemplate(componentType, specification);

        if (!rtl) {
            return res.status(400).json({
                error: `Unknown component: ${componentType}`
            });
        }

        return res.json({
            success: true,
            rtl,
            componentType,
            bitWidth
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

/**
 * Basic Verilog syntax validation
 */
function validateSyntax(code) {
    const errors = [];

    // Check for module declaration
    if (!code.includes('module ')) {
        errors.push('Missing module declaration');
    }

    // Check for endmodule
    if (!code.includes('endmodule')) {
        errors.push('Missing endmodule');
    }

    // Check for matching parentheses
    const openParens = (code.match(/\(/g) || []).length;
    const closeParens = (code.match(/\)/g) || []).length;
    if (openParens !== closeParens) {
        errors.push(`Mismatched parentheses: ${openParens} open, ${closeParens} close`);
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

module.exports = router;
