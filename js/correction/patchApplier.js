/**
 * Patch Applier - Safe code modification system
 * 
 * Applies controlled patches to Verilog code without full regeneration
 * Uses structured regex/string operations similar to git diffs
 */

class PatchApplier {
    constructor() {
        this.patchHistory = [];
        this.maxUndoSteps = 10;
    }

    /**
     * Apply an array of patches to code
     * 
     * @param {String} code - Original Verilog code
     * @param {Array<Object>} patches - Array of patch operations
     * @returns {Object} - { success: boolean, code: string, changes: array, errors: array }
     */
    applyPatches(code, patches) {
        let modifiedCode = code;
        const changes = [];
        const errors = [];

        if (!patches || patches.length === 0) {
            return { success: true, code, changes, errors };
        }

        // Apply patches in order
        patches.forEach((patch, index) => {
            try {
                const result = this.applyPatch(modifiedCode, patch);
                
                if (result.success) {
                    modifiedCode = result.code;
                    changes.push({
                        index,
                        type: patch.type,
                        description: `Applied ${patch.type} patch`,
                        appliedAt: new Date().toISOString()
                    });
                } else {
                    errors.push({
                        index,
                        type: patch.type,
                        message: result.error,
                        patch: patch
                    });
                }
            } catch (error) {
                errors.push({
                    index,
                    type: patch.type,
                    message: error.message,
                    patch: patch
                });
            }
        });

        // Store in history
        this.patchHistory.push({
            originalCode: code,
            modifiedCode,
            patches,
            changes,
            errors,
            timestamp: new Date().toISOString()
        });

        // Keep history size manageable
        if (this.patchHistory.length > this.maxUndoSteps) {
            this.patchHistory.shift();
        }

        return {
            success: errors.length === 0,
            code: modifiedCode,
            changes,
            errors,
            patchesApplied: changes.length,
            patchesFailed: errors.length
        };
    }

    /**
     * Apply a single patch operation
     */
    applyPatch(code, patch) {
        try {
            switch (patch.type) {
                case 'replace':
                    return this.replacePatch(code, patch);
                case 'insert':
                    return this.insertPatch(code, patch);
                case 'remove':
                    return this.removePatch(code, patch);
                case 'regex_replace':
                    return this.regexReplacePatch(code, patch);
                default:
                    return { success: false, error: `Unknown patch type: ${patch.type}` };
            }
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Replace patch - Find and replace exact text
     */
    replacePatch(code, patch) {
        const { search, replace } = patch;

        if (!search || !replace) {
            return { success: false, error: 'Missing search or replace in patch' };
        }

        // Check if search exists
        if (!code.includes(search)) {
            return { success: false, error: `Search string not found: "${search.substring(0, 50)}..."` };
        }

        // Only replace first occurrence to be safe
        const newCode = code.replace(search, replace);

        if (newCode === code) {
            return { success: false, error: 'Replacement did not change code' };
        }

        return { success: true, code: newCode };
    }

    /**
     * Regex replace patch - Use regex for flexible replacement
     */
    regexReplacePatch(code, patch) {
        const { pattern, flags = 'g', replace } = patch;

        if (!pattern) {
            return { success: false, error: 'Missing regex pattern' };
        }

        try {
            const regex = new RegExp(pattern, flags);
            const newCode = code.replace(regex, replace);

            if (newCode === code) {
                return { success: false, error: `Regex pattern not found: ${pattern}` };
            }

            return { success: true, code: newCode };
        } catch (error) {
            return { success: false, error: `Invalid regex: ${error.message}` };
        }
    }

    /**
     * Insert patch - Insert text at specific locations
     */
    insertPatch(code, patch) {
        const { location, content } = patch;

        if (!location || !content) {
            return { success: false, error: 'Missing location or content in insert patch' };
        }

        let newCode = code;

        switch (location) {
            case 'after_ports':
                // Insert after module closing paren
                newCode = code.replace(/\)(\s*;)/, content + ')$1');
                break;

            case 'after_port_declaration':
                // Insert after first module port section
                newCode = code.replace(/(endmodule)/, content + '\n$1');
                break;

            case 'in_always_block':
                // Insert inside first always block
                newCode = code.replace(/always\s*@[^d]*\[^b]*begin\s*/, (match) => {
                    return match + content + '\n    ';
                });
                break;

            case 'before_endmodule':
                // Insert before endmodule
                newCode = code.replace(/(endmodule)/, content + '\n$1');
                break;

            default:
                return { success: false, error: `Unknown insert location: ${location}` };
        }

        if (newCode === code) {
            return { success: false, error: `Insert location not found: ${location}` };
        }

        return { success: true, code: newCode };
    }

    /**
     * Remove patch - Remove specific text
     */
    removePatch(code, patch) {
        const { search } = patch;

        if (!search) {
            return { success: false, error: 'Missing search string in remove patch' };
        }

        if (!code.includes(search)) {
            return { success: false, error: `Text to remove not found: "${search.substring(0, 50)}..."` };
        }

        const newCode = code.replace(search, '');
        return { success: true, code: newCode };
    }

    /**
     * Undo last patch
     */
    undo() {
        if (this.patchHistory.length === 0) {
            return null;
        }

        const lastPatch = this.patchHistory.pop();
        return lastPatch.originalCode;
    }

    /**
     * Get patch history
     */
    getHistory() {
        return this.patchHistory.map(entry => ({
            timestamp: entry.timestamp,
            patchesAttempted: entry.patches.length,
            patchesApplied: entry.changes.length,
            patchesFailed: entry.errors.length,
            codeLength: entry.modifiedCode.length
        }));
    }

    /**
     * Clear history
     */
    clearHistory() {
        this.patchHistory = [];
    }

    /**
     * Validate that patched code is still valid Verilog
     * Basic checks only - not comprehensive syntax validation
     */
    validateCode(code) {
        const issues = [];

        // Check for module declaration
        if (!code.includes('module ')) {
            issues.push('Missing module declaration');
        }

        // Check for endmodule
        if (!code.includes('endmodule')) {
            issues.push('Missing endmodule');
        }

        // Check for matching parentheses
        const openParens = (code.match(/\(/g) || []).length;
        const closeParens = (code.match(/\)/g) || []).length;
        if (openParens !== closeParens) {
            issues.push(`Mismatched parentheses: ${openParens} open, ${closeParens} close`);
        }

        // Check for matching brackets
        const openBrackets = (code.match(/\[/g) || []).length;
        const closeBrackets = (code.match(/\]/g) || []).length;
        if (openBrackets !== closeBrackets) {
            issues.push(`Mismatched brackets: ${openBrackets} open, ${closeBrackets} close`);
        }

        // Check for unmatched keywords
        const beginCount = (code.match(/\bbegin\b/g) || []).length;
        const endCount = (code.match(/\bend\b/g) || []).length;
        if (beginCount !== endCount) {
            issues.push(`Mismatched begin/end: ${beginCount} begin, ${endCount} end`);
        }

        return {
            valid: issues.length === 0,
            issues
        };
    }

    /**
     * Suggest next patch based on common issues
     */
    suggestPatch(code, issue) {
        const suggestions = [];

        if (issue.includes('overflow')) {
            suggestions.push({
                type: 'replace',
                description: 'Add overflow output to adder',
                search: /assign\s+sum\s*=\s*a\s*\+\s*b\s*;/,
                replace: 'assign {overflow, sum} = a + b;'
            });
        }

        if (issue.includes('bitwidth') || issue.includes('width')) {
            suggestions.push({
                type: 'regex_replace',
                description: 'Standardize to 8-bit width',
                pattern: /\[\d+:0\]/g,
                flags: 'g',
                replace: '[7:0]'
            });
        }

        if (issue.includes('reset')) {
            suggestions.push({
                type: 'insert',
                description: 'Add reset signal to ports',
                location: 'after_ports',
                content: ', input reset'
            });
        }

        return suggestions;
    }

    /**
     * Diff two code versions (simple line-based diff)
     */
    diff(originalCode, newCode) {
        const originalLines = originalCode.split('\n');
        const newLines = newCode.split('\n');

        const diffs = [];

        // Simple line-based diff (not optimized, but clear)
        const maxLen = Math.max(originalLines.length, newLines.length);

        for (let i = 0; i < maxLen; i++) {
            if (originalLines[i] !== newLines[i]) {
                diffs.push({
                    line: i + 1,
                    type: originalLines[i] === undefined ? 'add' : newLines[i] === undefined ? 'remove' : 'change',
                    original: originalLines[i] || '',
                    modified: newLines[i] || ''
                });
            }
        }

        return {
            totalLines: maxLen,
            changes: diffs.length,
            diffs
        };
    }
}

// Export for use in Node.js (server) or browser
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PatchApplier;
} else if (typeof window !== 'undefined') {
    window.PatchApplier = PatchApplier;
}
