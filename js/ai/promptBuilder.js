/**
 * Prompt Builder
 * Constructs optimized prompts for Verilog code generation
 * Ensures consistent, high-quality AI output
 */

class PromptBuilder {
    constructor(options = {}) {
        this.model = options.model || 'llama';
        this.version = '1.0';
        this.constraints = {
            synthesizable: true,
            noSimulation: true,
            noTestbench: false
        };
    }

    /**
     * Build Verilog generation prompt from specs
     */
    buildVerilogPrompt(specs, options = {}) {
        const {
            type = 'counter',
            bitWidth = 8,
            features = [],
            description = ''
        } = specs;

        // System prompt for Verilog code generation
        const systemPrompt = `You are an expert Verilog HDL code generator. Your task is to generate clean, synthesizable Verilog code that:
- Follows IEEE 1364-2005 Verilog Syntax
- Is compatible with Xilinx, Intel, and generic FPGA toolchains
- Uses proper naming conventions (lowercase_with_underscores for signals, CamelCase for modules)
- Includes comments explaining key logic
- Avoids deprecated or synthesis-incompatible constructs
- Includes proper reset and clock handling

IMPORTANT: Generate ONLY the Verilog module code. No extra text, no explanation before/after.`;

        const userPrompt = this._buildUserPrompt(type, bitWidth, features, description);

        return {
            system: systemPrompt,
            user: userPrompt,
            fullPrompt: `${systemPrompt}\n\n${userPrompt}`
        };
    }

    /**
     * Build user-facing prompt part
     */
    _buildUserPrompt(type, bitWidth, features, description) {
        let prompt = `Generate a Verilog module for: ${description || type}\n\n`;

        prompt += `Specifications:\n`;
        prompt += `- Component Type: ${type}\n`;
        prompt += `- Bit Width: ${bitWidth}\n`;

        if (features.length > 0) {
            prompt += `- Features: ${features.join(', ')}\n`;
        }

        prompt += `\nRequirements:\n`;
        prompt += `- Module name: ${type}_${bitWidth}bit\n`;
        prompt += `- Standard inputs: clk, reset\n`;
        prompt += `- Proper always blocks for sequential logic\n`;
        prompt += `- Clean, readable code with proper indentation\n`;

        prompt += `\nGenerate ONLY the Verilog code:`;

        return prompt;
    }

    /**
     * Build testbench generation prompt
     */
    buildTestbenchPrompt(verilogCode, specs) {
        const systemPrompt = `You are an expert Verilog testbench writer. Generate comprehensive testbenches that:
- Test all module inputs and outputs
- Include reset sequences
- Generate meaningful test vectors
- Produce VCD-compatible output
- Are self-checking
Generate ONLY the Verilog testbench code. No explanations.`;

        const userPrompt = `Generate a testbench for this Verilog module:

\`\`\`verilog
${verilogCode}
\`\`\`

Specifications:
- Module type: ${specs.type}
- Bit width: ${specs.bitWidth}
- Features: ${specs.features.join(', ')}

Requirements:
- Test all input combinations
- Include timing verification
- Generate waveform data
- Test edge cases (reset, overflow, etc.)`;

        return {
            system: systemPrompt,
            user: userPrompt,
            fullPrompt: `${systemPrompt}\n\n${userPrompt}`
        };
    }

    /**
     * Build multi-component design prompt
     */
    buildComplexDesignPrompt(description, components) {
        const systemPrompt = `You are an expert RTL designer. Generate a complete Verilog design that integrates multiple components into a working system.
- Ensure proper signal connectivity
- Include controller/orchestrator logic
- Handle data flow between components
- Generate ONLY the top-level module code`;

        const componentsList = components
            .map(c => `- ${c.name} (${c.bitWidth}-bit ${c.type})`)
            .join('\n');

        const userPrompt = `Design a system: "${description}"

Required Components:
${componentsList}

Generate the top-level Verilog module that integrates these components with proper:
- Port definitions
- Internal signal routing
- Clock and reset distribution
- Data path connections`;

        return {
            system: systemPrompt,
            user: userPrompt,
            fullPrompt: `${systemPrompt}\n\n${userPrompt}`
        };
    }

    /**
     * Build optimization recommendation prompt
     */
    buildOptimizationPrompt(verilogCode, synthesisResults) {
        return `Analyze this Verilog code and synthesis results:

Code:
\`\`\`verilog
${verilogCode}
\`\`\`

Synthesis Results:
- LUTs: ${synthesisResults.luts}
- Flip-Flops: ${synthesisResults.flipFlops}
- Block RAM: ${synthesisResults.blockRam}
- Max Frequency: ${synthesisResults.maxFrequency} MHz

Suggest specific code optimizations to:
1. Reduce LUT usage
2. Improve timing closure
3. Reduce power consumption

Provide concrete code snippets for each suggestion.`;
    }

    /**
     * Validate prompt format
     */
    validatePrompt(prompt) {
        if (!prompt || typeof prompt !== 'string') {
            throw new Error('Prompt must be a non-empty string');
        }

        if (prompt.length < 20) {
            throw new Error('Prompt is too short (min 20 characters)');
        }

        if (prompt.length > 4096) {
            throw new Error('Prompt is too long (max 4096 characters)');
        }

        return true;
    }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PromptBuilder;
}
if (typeof window !== 'undefined') {
    window.PromptBuilder = PromptBuilder;
}