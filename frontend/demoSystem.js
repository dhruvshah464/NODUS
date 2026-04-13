/**
 * NODUS Demo System
 * Preloaded examples for instant viral demo
 */

class DemoSystem {
    constructor() {
        this.demos = this.initializeDemos();
    }

    /**
     * Initialize demo scenarios
     */
    initializeDemos() {
        return [
            {
                id: 'demo_counter',
                name: 'Counter (8-bit)',
                icon: '⏱️',
                description: '8-bit counter with reset and overflow detection',
                componentType: 'counter',
                specification: {
                    bitWidth: 8,
                    features: ['reset', 'overflow']
                },
                expectedScore: 96,
                duration: '3-5 seconds'
            },
            {
                id: 'demo_adder',
                name: 'Adder (32-bit)',
                icon: '➕',
                description: '32-bit pipelined adder with carry lookahead',
                componentType: 'adder',
                specification: {
                    bitWidth: 32,
                    features: ['carry', 'pipelined']
                },
                expectedScore: 94,
                duration: '3-8 seconds'
            },
            {
                id: 'demo_fsm',
                name: 'FSM (State Machine)',
                icon: '🔄',
                description: 'Simple 4-state finite state machine',
                componentType: 'fsm',
                specification: {
                    states: 4,
                    features: ['transitions', 'reset']
                },
                expectedScore: 88,
                duration: '5-10 seconds'
            }
        ];
    }

    /**
     * Get demo by ID
     */
    getDemo(demoId) {
        return this.demos.find(d => d.id === demoId);
    }

    /**
     * Get all demos
     */
    getAllDemos() {
        return this.demos;
    }

    /**
     * Generate simulated iteration flow
     */
    generateIterationFlow(demoId) {
        const demo = this.getDemo(demoId);
        if (!demo) return [];

        // Simulate realistic iteration progression
        const iterations = [];
        let currentScore = this.getInitialScore(demo.componentType);
        
        for (let i = 1; i <= 3; i++) {
            const scoreIncrease = this.getScoreIncrease(demo.componentType, i);
            currentScore = Math.min(100, currentScore + scoreIncrease);
            
            iterations.push({
                iteration: i,
                trustScore: currentScore,
                rating: this.getRating(currentScore),
                fixes: this.generateFixesForIteration(demo.componentType, i),
                rtl: this.generateRTLForIteration(demo.componentType, i)
            });

            if (currentScore >= demo.expectedScore) break;
        }

        return iterations;
    }

    /**
     * Generate RTL code for iteration
     */
    generateRTLForIteration(componentType, iteration) {
        const rtlSnippets = {
            counter: [
                `// Iteration 1: Basic counter with overflow detection\nmodule counter_8bit (\n  input clk, rst,\n  output reg [7:0] count,\n  output overflow\n);\n  always @(posedge clk) begin\n    if (rst) count <= 8'b0;\n    else count <= count + 1;\n  end\n  assign overflow = (count == 8'hFF);\nendmodule`,
                `// Iteration 2: Counter with pipeline optimization\nmodule counter_8bit (\n  input clk, rst,\n  output reg [7:0] count,\n  output overflow\n);\n  reg overflow_r;\n  always @(posedge clk) begin\n    if (rst) begin\n      count <= 8'b0;\n      overflow_r <= 1'b0;\n    end else begin\n      overflow_r <= (count == 8'hFE);\n      count <= count + 1;\n    end\n  end\n  assign overflow = overflow_r;\nendmodule`,
                `// Iteration 3: Optimized counter with async reset\nmodule counter_8bit (\n  input clk, arst_n,\n  output reg [7:0] count,\n  output overflow\n);\n  reg overflow_r;\n  always @(posedge clk or negedge arst_n) begin\n    if (~arst_n) begin\n      count <= 8'b0;\n      overflow_r <= 1'b0;\n    end else begin\n      overflow_r <= (count == 8'hFE);\n      count <= count + 1;\n    end\n  end\n  assign overflow = overflow_r;\nendmodule`
            ],
            adder: [
                `// Iteration 1: 32-bit adder with carry detection\nmodule adder_32bit (\n  input [31:0] a, b,\n  output [31:0] sum,\n  output carry_out\n);\n  assign {carry_out, sum} = a + b;\nendmodule`,
                `// Iteration 2: Pipelined 32-bit adder\nmodule adder_32bit_pipe (\n  input clk, rst,\n  input [31:0] a, b,\n  output reg [31:0] sum,\n  output reg carry_out\n);\n  reg [32:0] result;\n  always @(posedge clk) begin\n    if (rst) begin\n      sum <= 32'b0;\n      carry_out <= 1'b0;\n    end else begin\n      result <= a + b;\n      sum <= result[31:0];\n      carry_out <= result[32];\n    end\n  end\nendmodule`,
                `// Iteration 3: Optimized pipelined adder with constraints\nmodule adder_32bit_opt (\n  input clk, rst,\n  input [31:0] a, b,\n  output reg [31:0] sum,\n  output reg carry_out\n);\n  reg [32:0] result;\n  (* max_delay = \"2ns\" *) reg [32:0] result_d1;\n  \n  always @(posedge clk) begin\n    if (rst) begin\n      result_d1 <= 33'b0;\n      sum <= 32'b0;\n      carry_out <= 1'b0;\n    end else begin\n      result_d1 <= a + b;\n      sum <= result_d1[31:0];\n      carry_out <= result_d1[32];\n    end\n  end\nendmodule`
            ],
            fsm: [
                `// Iteration 1: 4-state FSM with transitions\nmodule fsm_4state (\n  input clk, rst, trigger,\n  output reg [1:0] state,\n  output ready\n);\n  parameter IDLE=2'b00, BUSY=2'b01, DONE=2'b10, ERROR=2'b11;\n  \n  always @(posedge clk) begin\n    if (rst) state <= IDLE;\n    else case(state)\n      IDLE: if (trigger) state <= BUSY;\n      BUSY: state <= DONE;\n      DONE: state <= IDLE;\n      ERROR: state <= IDLE;\n    endcase\n  end\n  assign ready = (state == DONE);\nendmodule`,
                `// Iteration 2: FSM with output signal definitions\nmodule fsm_4state_opt (\n  input clk, rst, trigger,\n  output reg [1:0] state,\n  output reg ready, valid,\n  output reg [7:0] data\n);\n  parameter IDLE=2'b00, BUSY=2'b01, DONE=2'b10, ERROR=2'b11;\n  \n  always @(posedge clk) begin\n    if (rst) begin\n      state <= IDLE;\n      ready <= 1'b0;\n      valid <= 1'b0;\n    end else case(state)\n      IDLE: begin ready <= 1'b0; if (trigger) state <= BUSY; end\n      BUSY: begin valid <= 1'b0; state <= DONE; end\n      DONE: begin ready <= 1'b1; valid <= 1'b1; state <= IDLE; end\n      ERROR: begin ready <= 1'b0; state <= IDLE; end\n    endcase\n  end\nendmodule`,
                `// Iteration 3: FSM with dead state verification\nmodule fsm_4state_verified (\n  input clk, rst, trigger,\n  output reg [1:0] state,\n  output reg ready, valid,\n  output reg [7:0] data\n);\n  parameter IDLE=2'b00, BUSY=2'b01, DONE=2'b10, ERROR=2'b11;\n  \n  always @(posedge clk) begin\n    if (rst) begin\n      state <= IDLE;\n      ready <= 1'b0;\n      valid <= 1'b0;\n      data <= 8'b0;\n    end else case(state)\n      IDLE: begin \n        ready <= 1'b0; \n        valid <= 1'b0;\n        if (trigger) state <= BUSY; \n      end\n      BUSY: begin \n        valid <= 1'b0;\n        data <= 8'hAA;\n        state <= DONE; \n      end\n      DONE: begin \n        ready <= 1'b1; \n        valid <= 1'b1; \n        state <= IDLE; \n      end\n      default: state <= IDLE;\n    endcase\n  end\nendmodule`
            ]
        };

        const snippets = rtlSnippets[componentType] || [];
        return snippets[Math.min(iteration - 1, snippets.length - 1)] || 'module generated_design();\n// RTL code will be generated here\nendmodule';
    }

    /**
     * Get initial score for component type
     */
    getInitialScore(componentType) {
        const baseScores = {
            counter: 60,
            adder: 65,
            fsm: 55,
            multiplier: 50
        };
        return baseScores[componentType] || 55;
    }

    /**
     * Get score increase for iteration
     */
    getScoreIncrease(componentType, iteration) {
        // Diminishing returns pattern
        const increases = [20, 15, 8, 4, 2];
        return increases[iteration - 1] || 1;
    }

    /**
     * Get rating for score
     */
    getRating(score) {
        if (score >= 90) return 'excellent';
        if (score >= 80) return 'good';
        if (score >= 70) return 'acceptable';
        return 'warning';
    }

    /**
     * Generate fixes for iteration
     */
    generateFixesForIteration(componentType, iteration) {
        const fixes = {
            counter: [
                [
                    {
                        issue: 'Missing overflow detection',
                        fixType: 'add_logic',
                        why: 'Overflow occurs when count exceeds 8-bit maximum (255)',
                        impact: '+15 trust score',
                        confidence: 'High'
                    },
                    {
                        issue: 'Incomplete property coverage',
                        fixType: 'add_logic',
                        why: 'Properties verify counter increments correctly in all states',
                        impact: '+5 trust score',
                        confidence: 'High'
                    }
                ],
                [
                    {
                        issue: 'Reset signal timing',
                        fixType: 'pipeline_insert',
                        why: 'Synchronous reset prevents metastability issues',
                        impact: '+8 trust score',
                        confidence: 'Medium'
                    }
                ],
                []
            ],
            adder: [
                [
                    {
                        issue: 'Missing carry output',
                        fixType: 'add_logic',
                        why: 'Carry-out indicates when sum exceeds 32-bit range',
                        impact: '+12 trust score',
                        confidence: 'High'
                    },
                    {
                        issue: 'Pipeline stage alignment',
                        fixType: 'adjust_width',
                        why: 'Each pipeline stage must pass aligned signals',
                        impact: '+8 trust score',
                        confidence: 'High'
                    }
                ],
                [
                    {
                        issue: 'Constraint verification',
                        fixType: 'add_logic',
                        why: 'Timing constraints ensure adder meets clock frequency',
                        impact: '+6 trust score',
                        confidence: 'Medium'
                    }
                ],
                []
            ],
            fsm: [
                [
                    {
                        issue: 'Missing state transition conditions',
                        fixType: 'add_logic',
                        why: 'Clear conditions prevent ambiguous state transitions',
                        impact: '+18 trust score',
                        confidence: 'High'
                    }
                ],
                [
                    {
                        issue: 'Output signal definitions',
                        fixType: 'add_logic',
                        why: 'Each state needs defined output values',
                        impact: '+10 trust score',
                        confidence: 'Medium'
                    }
                ],
                [
                    {
                        issue: 'Dead state analysis',
                        fixType: 'add_logic',
                        why: 'Verify all states are reachable',
                        impact: '+4 trust score',
                        confidence: 'Low'
                    }
                ]
            ]
        };

        return (fixes[componentType]?.[iteration - 1] || []).map(fix => ({
            ...fix,
            applied: true
        }));
    }

    /**
     * Get demo statistics
     */
    getStatistics() {
        return {
            totalDemos: this.demos.length,
            averageExpectedScore: Math.round(
                this.demos.reduce((sum, d) => sum + d.expectedScore, 0) / this.demos.length
            ),
            demoNames: this.demos.map(d => d.name)
        };
    }
}

// Export as singleton
const demoSystem = new DemoSystem();
