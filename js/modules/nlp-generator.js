/**
 * AI-Powered Natural Language Chip Design Generator
 * Handles NLP parsing and Verilog code generation from natural language descriptions
 */

class NLPGenerator {
    constructor() {
        this.isGenerating = false;
        this.templates = {
            counter: {
                pattern: /counter|count/i,
                generate: (specs) => this.generateCounter(specs)
            },
            adder: {
                pattern: /adder|add/i,
                generate: (specs) => this.generateAdder(specs)
            },
            multiplier: {
                pattern: /multiplier|multiply/i,
                generate: (specs) => this.generateMultiplier(specs)
            },
            alu: {
                pattern: /alu|arithmetic.*logic/i,
                generate: (specs) => this.generateALU(specs)
            }
        };
    }

    /**
     * Parse natural language description and extract specifications
     */
    parseDescription(description) {
        const specs = {
            type: 'unknown',
            bitWidth: 8,
            features: [],
            inputs: [],
            outputs: []
        };

        // Extract bit width
        const bitMatch = description.match(/(\d+)[-\s]*bit/i);
        if (bitMatch) {
            specs.bitWidth = parseInt(bitMatch[1]);
        }

        // Detect component type
        for (const [type, template] of Object.entries(this.templates)) {
            if (template.pattern.test(description)) {
                specs.type = type;
                break;
            }
        }

        // Extract features
        if (/pipelin/i.test(description)) specs.features.push('pipelined');
        if (/overflow/i.test(description)) specs.features.push('overflow_detection');
        if (/saturat/i.test(description)) specs.features.push('saturation');
        if (/reset/i.test(description)) specs.features.push('reset');
        if (/enable/i.test(description)) specs.features.push('enable');

        return specs;
    }

    /**
     * Generate Verilog code based on specifications
     */
    async generateCode(description) {
        this.isGenerating = true;

        try {
            const specs = this.parseDescription(description);

            if (specs.type === 'unknown') {
                throw new Error('Could not identify the type of digital circuit from the description. Please specify if you want a counter, adder, multiplier, or ALU.');
            }

            const template = this.templates[specs.type];
            const code = template.generate(specs);

            // Simulate processing time
            await this.delay(2000);

            return {
                code,
                specs,
                synthesisResults: this.generateMockSynthesisResults(specs)
            };

        } finally {
            this.isGenerating = false;
        }
    }

    /**
     * Generate counter Verilog code
     */
    generateCounter(specs) {
        const { bitWidth, features } = specs;
        let code = `module counter (
    input clk,
    input reset,${features.includes('enable') ? '\n    input enable,' : ''}
    output reg [${bitWidth-1}:0] count
);

always @(posedge clk${features.includes('reset') ? ' or posedge reset' : ''}) begin
    if (reset) begin
        count <= ${bitWidth}'b0;
    end else${features.includes('enable') ? ' if (enable)' : ''} begin
        count <= count + 1'b1;
    end
end

endmodule`;

        return code;
    }

    /**
     * Generate adder Verilog code
     */
    generateAdder(specs) {
        const { bitWidth, features } = specs;
        let code = `module adder (
    input [${bitWidth-1}:0] a,
    input [${bitWidth-1}:0] b,
    input cin,
    output [${bitWidth-1}:0] sum,${features.includes('overflow_detection') ? '\n    output overflow,' : ''}
    output cout
);

assign {cout, sum} = a + b + cin;${features.includes('overflow_detection') ? `

assign overflow = (a[${bitWidth-1}] & b[${bitWidth-1}] & ~sum[${bitWidth-1}]) | (~a[${bitWidth-1}] & ~b[${bitWidth-1}] & sum[${bitWidth-1}]);` : ''}

endmodule`;

        return code;
    }

    /**
     * Generate multiplier Verilog code
     */
    generateMultiplier(specs) {
        const { bitWidth, features } = specs;
        const resultWidth = bitWidth * 2;
        let code = `module multiplier (
    input [${bitWidth-1}:0] a,
    input [${bitWidth-1}:0] b,
    input clk,
    input reset,
    input start,
    output reg [${resultWidth-1}:0] result,
    output reg done
);

reg [${resultWidth-1}:0] product;
reg [${bitWidth-1}:0] multiplicand;
reg [${bitWidth-1}:0] multiplier;
reg [${bitWidth}:0] count;

always @(posedge clk or posedge reset) begin
    if (reset) begin
        product <= ${resultWidth}'b0;
        multiplicand <= ${bitWidth}'b0;
        multiplier <= ${bitWidth}'b0;
        count <= ${bitWidth+1}'b0;
        done <= 1'b0;
        result <= ${resultWidth}'b0;
    end else begin
        if (start && !done) begin
            if (count == 0) begin
                multiplicand <= a;
                multiplier <= b;
                product <= ${resultWidth}'b0;
                count <= ${bitWidth+1}'b1;
            end else if (count <= ${bitWidth}) begin
                if (multiplier[0]) begin
                    product <= product + (multiplicand << (count - 1));
                end
                multiplier <= multiplier >> 1;
                count <= count + 1;
            end else begin
                result <= product;
                done <= 1'b1;
            end
        end
    end
end

endmodule`;

        return code;
    }

    /**
     * Generate ALU Verilog code
     */
    generateALU(specs) {
        const { bitWidth, features } = specs;
        let code = `module alu (
    input [${bitWidth-1}:0] a,
    input [${bitWidth-1}:0] b,
    input [2:0] opcode,
    output reg [${bitWidth-1}:0] result,${features.includes('overflow_detection') ? '\n    output reg overflow,' : ''}
    output reg zero,
    output reg carry
);

always @(*) begin
    case (opcode)
        3'b000: begin // ADD
            {carry, result} = a + b;
            overflow = (${bitWidth}'b0); // Simplified
        end
        3'b001: begin // SUB
            {carry, result} = a - b;
            overflow = (${bitWidth}'b0); // Simplified
        end
        3'b010: begin // AND
            result = a & b;
            carry = 1'b0;
            overflow = 1'b0;
        end
        3'b011: begin // OR
            result = a | b;
            carry = 1'b0;
            overflow = 1'b0;
        end
        3'b100: begin // XOR
            result = a ^ b;
            carry = 1'b0;
            overflow = 1'b0;
        end
        3'b101: begin // NOT
            result = ~a;
            carry = 1'b0;
            overflow = 1'b0;
        end
        default: begin
            result = ${bitWidth}'b0;
            carry = 1'b0;
            overflow = 1'b0;
        end
    endcase
    
    zero = (result == ${bitWidth}'b0);
end

endmodule`;

        return code;
    }

    /**
     * Generate mock synthesis results
     */
    generateMockSynthesisResults(specs) {
        const baseResources = {
            counter: { luts: 12, ffs: 8, bram: 0 },
            adder: { luts: 25, ffs: 0, bram: 0 },
            multiplier: { luts: 150, ffs: 64, bram: 0 },
            alu: { luts: 45, ffs: 16, bram: 0 }
        };

        const resources = baseResources[specs.type] || { luts: 20, ffs: 10, bram: 0 };
        const scaled = specs.bitWidth > 8 ? Math.ceil(resources.luts * (specs.bitWidth / 8)) : resources.luts;

        return {
            luts: scaled,
            flipFlops: resources.ffs,
            blockRam: resources.bram,
            dsp48: 0,
            maxFrequency: 150 + Math.random() * 50,
            setupTime: 1.2 + Math.random() * 0.5,
            holdTime: 0.3 + Math.random() * 0.2
        };
    }

    /**
     * Utility delay function
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Export for use in other modules
window.NLPGenerator = NLPGenerator;