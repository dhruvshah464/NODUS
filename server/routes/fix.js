/**
 * POST /api/fix
 * Apply corrections/patches to Verilog code
 */

const express = require('express');
const router = express.Router();

/**
 * POST /api/fix
 * 
 * Request body:
 * {
 *   rtl: "module counter_8bit...",
 *   componentType: "counter",
 *   verificationResult: {...},  // From verification step
 *   iterationNumber: 1
 * }
 * 
 * Response:
 * {
 *   success: true,
 *   rtl: "module counter_8bit_fixed...",
 *   fixes: [
 *     { issue: "...", fixType: "...", applied: true }
 *   ],
 *   patchesApplied: 2,
 *   codeChangesSummary: {...}
 * }
 */
router.post('/', async (req, res) => {
    try {
        const { rtl, componentType, verificationResult, iterationNumber = 1 } = req.body;

        // Validate input
        if (!rtl) {
            return res.status(400).json({
                error: 'Missing RTL code'
            });
        }

        if (!verificationResult) {
            return res.status(400).json({
                error: 'Missing verificationResult'
            });
        }

        console.log(`🔧 Iteration ${iterationNumber}: Analyzing failures and generating fixes...`);

        // Extract fixes from verification failures
        const fixes = extractFixes(verificationResult);

        if (fixes.length === 0) {
            return res.json({
                success: true,
                rtl,
                message: 'No fixes needed',
                fixes: [],
                patchesApplied: 0,
                iterations: iterationNumber
            });
        }

        console.log(`   Identified ${fixes.length} fixes`);

        // Generate patches
        const patches = generatePatches(rtl, componentType, fixes);
        console.log(`   Generated ${patches.length} patches`);

        // Apply patches
        const patchResult = applyPatches(rtl, patches);

        return res.json({
            success: patchResult.success,
            rtl: patchResult.code,
            fixes: fixes.map(f => ({
                issue: f.issue,
                fixType: f.fix_type,
                severity: f.severity
            })),
            patchesApplied: patches.length,
            patchesSuccessful: patchResult.patchesApplied,
            patchesFailed: patchResult.patchesFailed,
            codeChangesSummary: {
                originalLength: rtl.length,
                newLength: patchResult.code.length,
                change: patchResult.code.length - rtl.length,
                linesChanged: calculateLineChanges(rtl, patchResult.code)
            },
            iterations: iterationNumber,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Fix error:', error);
        res.status(500).json({
            error: error.message || 'Fix operation failed'
        });
    }
});

/**
 * Extract fixes from verification failures
 */
function extractFixes(verificationResult) {
    const fixes = [];

    if (!verificationResult.results) return fixes;

    const results = verificationResult.results;

    // Golden comparison failures
    if (results.golden && !results.golden.passed) {
        fixes.push({
            issue: 'Golden reference mismatch',
            fix_type: 'modify_logic',
            severity: 'high',
            details: results.golden.mismatchDetails || []
        });
    }

    // Property test failures
    if (results.properties && results.properties.stats) {
        const stats = results.properties.stats;
        if (stats.passed < stats.total) {
            fixes.push({
                issue: `Property tests failing (${stats.passed}/${stats.total} pass)`,
                fix_type: 'add_logic',
                severity: 'medium',
                details: { passed: stats.passed, total: stats.total }
            });
        }
    }

    // Constraint violations
    if (results.constraints && results.constraints.violations && results.constraints.violations.length > 0) {
        results.constraints.violations.forEach(violation => {
            fixes.push({
                issue: violation.description,
                fix_type: mapViolationToFixType(violation.category),
                severity: violation.severity === 'CRITICAL' ? 'high' : 'medium',
                category: violation.category
            });
        });
    }

    // Timing issues
    if (results.timing && results.timing.bottlenecks && results.timing.bottlenecks.length > 0) {
        fixes.push({
            issue: 'Critical path timing issue',
            fix_type: 'pipeline_insert',
            severity: 'medium',
            details: results.timing.bottlenecks
        });
    }

    return fixes;
}

/**
 * Map constraint violation category to fix type
 */
function mapViolationToFixType(category) {
    const mapping = {
        'bit_width': 'fix_bitwidth',
        'timing': 'pipeline_insert',
        'resources': 'modify_logic',
        'pipeline': 'pipeline_insert'
    };
    return mapping[category] || 'modify_logic';
}

/**
 * Generate patches from fixes
 */
function generatePatches(rtl, componentType, fixes) {
    const patches = [];

    fixes.forEach(fix => {
        switch (fix.fix_type) {
            case 'add_logic':
                patches.push(...generateAddLogicPatch(rtl, fix));
                break;
            case 'modify_logic':
                patches.push(...generateModifyLogicPatch(rtl, fix));
                break;
            case 'fix_bitwidth':
                patches.push(...generateBitwidthPatch(rtl, fix));
                break;
            case 'pipeline_insert':
                patches.push(...generatePipelinePatch(rtl, fix));
                break;
            default:
                break;
        }
    });

    return patches;
}

/**
 * Generate "add logic" patches
 */
function generateAddLogicPatch(rtl, fix) {
    const patches = [];

    if (fix.issue.includes('overflow')) {
        patches.push({
            type: 'replace',
            search: /assign\s+sum\s*=\s*a\s*\+\s*b\s*;/,
            replace: 'assign {overflow, sum} = a + b;'
        });
    }

    if (fix.issue.includes('Property')) {
        patches.push({
            type: 'replace',
            search: /always\s+@\(posedge\s+clk\)/,
            replace: 'always @(posedge clk) begin\n    if (!reset)'
        });
    }

    return patches;
}

/**
 * Generate "modify logic" patches
 */
function generateModifyLogicPatch(rtl, fix) {
    return [];
}

/**
 * Generate bit-width fix patches
 */
function generateBitwidthPatch(rtl, fix) {
    return [];
}

/**
 * Generate pipeline insertion patches
 */
function generatePipelinePatch(rtl, fix) {
    return [];
}

/**
 * Apply patches
 */
function applyPatches(rtl, patches) {
    let code = rtl;
    let successful = 0;
    let failed = 0;

    patches.forEach(patch => {
        if (patch.type === 'replace' && patch.search && patch.replace) {
            const newCode = code.replace(patch.search, patch.replace);
            if (newCode !== code) {
                code = newCode;
                successful++;
            } else {
                failed++;
            }
        }
    });

    return {
        success: failed === 0,
        code,
        patchesApplied: successful,
        patchesFailed: failed
    };
}

/**
 * Calculate line changes
 */
function calculateLineChanges(original, modified) {
    const origLines = original.split('\n').length;
    const modLines = modified.split('\n').length;
    return modLines - origLines;
}

module.exports = router;
