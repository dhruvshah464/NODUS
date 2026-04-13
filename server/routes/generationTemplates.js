/**
 * Generation Templates - Basic RTL templates for common components
 * 
 * These are from SECTION 1 (Generation)
 * In production, would load from actual generation modules
 */

const templates = {
    counter: (bitWidth = 8) => `module counter_${bitWidth}bit (
    input clk,
    input reset,
    input enable,
    output reg [${bitWidth - 1}:0] count
);

always @(posedge clk) begin
    if (reset)
        count <= ${bitWidth}'b0;
    else if (enable)
        count <= count + 1'b1;
end

endmodule`,

    adder: (bitWidth = 8) => `module adder_${bitWidth}bit (
    input [${bitWidth - 1}:0] a,
    input [${bitWidth - 1}:0] b,
    input carry_in,
    output [${bitWidth - 1}:0] sum,
    output carry_out
);

assign {carry_out, sum} = a + b + carry_in;

endmodule`,

    multiplier: (bitWidth = 8) => `module multiplier_${bitWidth}bit (
    input [${bitWidth - 1}:0] a,
    input [${bitWidth - 1}:0] b,
    output [${2 * bitWidth - 1}:0] product
);

assign product = a * b;

endmodule`,

    alu: (bitWidth = 8) => `module alu_${bitWidth}bit (
    input [${bitWidth - 1}:0] a,
    input [${bitWidth - 1}:0] b,
    input [2:0] opcode,
    output reg [${bitWidth - 1}:0] result
);

always @(*) begin
    case(opcode)
        3'b000: result = a + b;           // ADD
        3'b001: result = a - b;           // SUB
        3'b010: result = a & b;           // AND
        3'b011: result = a | b;           // OR
        3'b100: result = a ^ b;           // XOR
        3'b101: result = a << 1;          // SHL
        3'b110: result = a >> 1;          // SHR
        3'b111: result = a * b;           // MUL
        default: result = ${bitWidth}'b0;
    endcase
end

endmodule`,

    comparator: (bitWidth = 8) => `module comparator_${bitWidth}bit (
    input [${bitWidth - 1}:0] a,
    input [${bitWidth - 1}:0] b,
    output eq,
    output lt
);

assign eq = (a == b);
assign lt = (a < b);

endmodule`,

    shifter: (bitWidth = 8) => `module shifter_${bitWidth}bit (
    input [${bitWidth - 1}:0] data_in,
    input [2:0] shift_amount,
    input direction,  // 0=left, 1=right
    output [${bitWidth - 1}:0] data_out
);

assign data_out = direction ? (data_in >> shift_amount) : (data_in << shift_amount);

endmodule`
};

/**
 * Generate RTL from template
 */
function generateFromTemplate(componentType, specification) {
    const template = templates[componentType];
    
    if (!template) {
        return null;
    }

    const bitWidth = specification.bitWidth || 8;
    return template(bitWidth);
}

module.exports = {
    generateFromTemplate,
    templates
};
