/**
 * Demo Page Interactive Module
 * Handles interactive demo environment, code editor, synthesis simulation, and 3D visualizations
 */

(function() {
    'use strict';
    
    // Module state
    let isInitialized = false;
    let currentTab = 'editor';
    let codeEditor = null;
    let synthesisSimulation = null;
    let waveformCanvas = null;
    let animationFrameId = null;
    
    // Demo state
    const demoState = {
        isCodeChanged: false,
        isSynthesisRunning: false,
        isVerificationRunning: false,
        synthesisResults: null,
        verificationResults: null
    };
    
    // Code templates
    const codeTemplates = {
        counter: `module counter (
    input clk,
    input reset,
    output reg [7:0] count
);

always @(posedge clk or posedge reset) begin
    if (reset) begin
        count <= 8'b0;
    end else begin
        count <= count + 1;
    end
end

endmodule`,
        
        alu: `module alu (
    input [7:0] a,
    input [7:0] b,
    input [2:0] op,
    output reg [7:0] result,
    output reg zero_flag
);

always @(*) begin
    case (op)
        3'b000: result = a + b;    // ADD
        3'b001: result = a - b;    // SUB
        3'b010: result = a & b;    // AND
        3'b011: result = a | b;    // OR
        3'b100: result = a ^ b;    // XOR
        3'b101: result = ~a;       // NOT
        3'b110: result = a << 1;   // SHL
        3'b111: result = a >> 1;   // SHR
        default: result = 8'b0;
    endcase
    
    zero_flag = (result == 8'b0);
end

endmodule`,
        
        fsm: `module state_machine (
    input clk,
    input reset,
    input start,
    input done,
    output reg busy,
    output reg complete
);

typedef enum logic [1:0] {
    IDLE,
    RUNNING,
    DONE
} state_t;

state_t current_state, next_state;

always @(posedge clk or posedge reset) begin
    if (reset)
        current_state <= IDLE;
    else
        current_state <= next_state;
end

always @(*) begin
    next_state = current_state;
    busy = 1'b0;
    complete = 1'b0;
    
    case (current_state)
        IDLE: begin
            if (start)
                next_state = RUNNING;
        end
        
        RUNNING: begin
            busy = 1'b1;
            if (done)
                next_state = DONE;
        end
        
        DONE: begin
            complete = 1'b1;
            if (!start)
                next_state = IDLE;
        end
    endcase
end

endmodule`,
        
        memory: `module memory (
    input clk,
    input [7:0] addr,
    input [31:0] data_in,
    input we,
    output reg [31:0] data_out
);

reg [31:0] mem [0:255];

always @(posedge clk) begin
    if (we) begin
        mem[addr] <= data_in;
    end
    data_out <= mem[addr];
end

endmodule`
    };
    
    /**
     * Initialize the demo page module
     */
    function init() {
        if (isInitialized) return;
        
        console.log('🚀 Initializing Demo Page Module');
        
        // Initialize components
        initializeTabSystem();
        initializeCodeEditor();
        initializeTemplates();
        initializeSynthesis();
        initializeVerification();
        initializeVisualization();
        initializeStatsAnimation();
        initializeNLPGenerator();
        setupEventListeners();
        
        isInitialized = true;
        console.log('✅ Demo Page Module initialized successfully');
    }
    
    /**
     * Initialize tab system
     */
    function initializeTabSystem() {
        const tabButtons = document.querySelectorAll('.tab-button');
        const tabPanes = document.querySelectorAll('.tab-pane');
        
        tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                const tabId = button.dataset.tab;
                switchTab(tabId);
            });
        });
    }
    
    /**
     * Switch between tabs
     */
    function switchTab(tabId) {
        if (currentTab === tabId) return;
        
        // Update button states
        document.querySelectorAll('.tab-button').forEach(button => {
            button.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
        
        // Update tab panes
        document.querySelectorAll('.tab-pane').forEach(pane => {
            pane.classList.remove('active');
        });
        document.getElementById(`${tabId}-tab`).classList.add('active');
        
        currentTab = tabId;
        
        // Initialize tab-specific functionality
        switch (tabId) {
            case 'editor':
                focusCodeEditor();
                break;
            case 'synthesis':
                updateSynthesisDisplay();
                break;
            case 'verification':
                updateWaveformDisplay();
                break;
            case 'visualization':
                update3DVisualization();
                break;
        }
        
        console.log(`📋 Switched to ${tabId} tab`);
    }
    
    /**
     * Initialize code editor
     */
    function initializeCodeEditor() {
        const codeInput = document.getElementById('code-input');
        const lineNumbers = document.getElementById('line-numbers');
        const syntaxHighlight = document.getElementById('syntax-highlight');
        
        if (!codeInput) return;
        
        codeEditor = {
            input: codeInput,
            lineNumbers: lineNumbers,
            syntaxHighlight: syntaxHighlight
        };
        
        // Setup editor events
        codeInput.addEventListener('input', handleCodeChange);
        codeInput.addEventListener('scroll', syncScroll);
        codeInput.addEventListener('keydown', handleKeyDown);
        
        // Initial syntax highlighting
        updateSyntaxHighlighting();
        updateLineNumbers();
        
        console.log('📝 Code editor initialized');
    }
    
    /**
     * Handle code changes
     */
    function handleCodeChange() {
        if (!codeEditor) return;
        
        demoState.isCodeChanged = true;
        updateSyntaxHighlighting();
        updateLineNumbers();
        updateStatusBar();
        
        // Clear previous synthesis results
        if (demoState.synthesisResults) {
            demoState.synthesisResults = null;
            updateSynthesisDisplay();
        }
    }
    
    /**
     * Sync scroll between editor elements
     */
    function syncScroll() {
        if (!codeEditor) return;
        
        const scrollTop = codeEditor.input.scrollTop;
        codeEditor.lineNumbers.scrollTop = scrollTop;
        codeEditor.syntaxHighlight.scrollTop = scrollTop;
    }
    
    /**
     * Handle special key combinations
     */
    function handleKeyDown(event) {
        if (event.ctrlKey || event.metaKey) {
            switch (event.key) {
                case 's':
                    event.preventDefault();
                    saveCode();
                    break;
                case 'f':
                    event.preventDefault();
                    formatCode();
                    break;
                case 'Enter':
                    event.preventDefault();
                    runSynthesis();
                    break;
            }
        }
        
        // Auto-indent on Enter
        if (event.key === 'Enter') {
            setTimeout(() => {
                const cursorPos = codeEditor.input.selectionStart;
                const textBeforeCursor = codeEditor.input.value.substring(0, cursorPos);
                const lastLine = textBeforeCursor.split('\n').pop();
                const indent = lastLine.match(/^\s*/)[0];
                
                const newValue = codeEditor.input.value.substring(0, cursorPos) + 
                                indent + 
                                codeEditor.input.value.substring(cursorPos);
                
                codeEditor.input.value = newValue;
                codeEditor.input.selectionStart = codeEditor.input.selectionEnd = cursorPos + indent.length;
                
                handleCodeChange();
            }, 0);
        }
    }
    
    /**
     * Update syntax highlighting
     */
    function updateSyntaxHighlighting() {
        if (!codeEditor || !codeEditor.syntaxHighlight) return;
        
        const code = codeEditor.input.value;
        const highlighted = highlightVerilog(code);
        codeEditor.syntaxHighlight.innerHTML = highlighted;
    }
    
    /**
     * Highlight Verilog code
     */
    function highlightVerilog(code) {
        // Keywords
        const keywords = /\b(module|endmodule|input|output|reg|wire|always|if|else|begin|end|case|endcase|default|for|while|assign|parameter)\b/g;
        
        // Numbers
        const numbers = /\b\d+'[bdhox][0-9a-fA-F_]+|\b\d+\b/g;
        
        // Strings
        const strings = /"([^"\\]|\\.)*"/g;
        
        // Comments
        const comments = /\/\/.*$/gm;
        
        let highlighted = code
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(comments, '<span class="comment">$&</span>')
            .replace(strings, '<span class="string">$&</span>')
            .replace(keywords, '<span class="keyword">$&</span>')
            .replace(numbers, '<span class="number">$&</span>');
        
        return highlighted;
    }
    
    /**
     * Update line numbers
     */
    function updateLineNumbers() {
        if (!codeEditor || !codeEditor.lineNumbers) return;
        
        const lines = codeEditor.input.value.split('\n');
        const lineNumbersHtml = lines.map((_, index) => 
            `<div class="line-number">${index + 1}</div>`
        ).join('');
        
        codeEditor.lineNumbers.innerHTML = lineNumbersHtml;
    }
    
    /**
     * Update status bar
     */
    function updateStatusBar() {
        const statusBar = document.querySelector('.status-bar');
        if (!statusBar) return;
        
        const cursorPos = codeEditor.input.selectionStart;
        const textBeforeCursor = codeEditor.input.value.substring(0, cursorPos);
        const lines = textBeforeCursor.split('\n');
        const currentLine = lines.length;
        const currentColumn = lines[lines.length - 1].length + 1;
        
        const positionStatus = statusBar.querySelector('.status-item');
        if (positionStatus) {
            positionStatus.textContent = `Line ${currentLine}, Column ${currentColumn}`;
        }
        
        // Update error status
        const errorStatus = statusBar.querySelector('.status-success');
        if (errorStatus) {
            if (demoState.isCodeChanged) {
                errorStatus.textContent = '⚠ Unsaved Changes';
                errorStatus.className = 'status-item status-warning';
            } else {
                errorStatus.textContent = '✓ No Errors';
                errorStatus.className = 'status-item status-success';
            }
        }
    }
    
    /**
     * Initialize templates
     */
    function initializeTemplates() {
        const templateItems = document.querySelectorAll('.template-item');
        
        templateItems.forEach(item => {
            item.addEventListener('click', () => {
                const templateType = item.dataset.template;
                loadTemplate(templateType);
            });
        });
    }
    
    /**
     * Load code template
     */
    function loadTemplate(templateType) {
        if (!codeEditor || !codeTemplates[templateType]) return;
        
        codeEditor.input.value = codeTemplates[templateType];
        handleCodeChange();
        focusCodeEditor();
        
        // Show visual feedback
        const templateItem = document.querySelector(`[data-template="${templateType}"]`);
        if (templateItem) {
            templateItem.style.transform = 'scale(0.95)';
            setTimeout(() => {
                templateItem.style.transform = '';
            }, 150);
        }
        
        console.log(`📄 Loaded ${templateType} template`);
    }
    
    /**
     * Save code
     */
    function saveCode() {
        demoState.isCodeChanged = false;
        updateStatusBar();
        
        // Visual feedback
        const saveBtn = document.getElementById('save-btn');
        if (saveBtn) {
            saveBtn.style.background = '#00ff88';
            saveBtn.style.color = '#0a0a0a';
            setTimeout(() => {
                saveBtn.style.background = '';
                saveBtn.style.color = '';
            }, 1000);
        }
        
        console.log('💾 Code saved');
    }
    
    /**
     * Format code
     */
    function formatCode() {
        if (!codeEditor) return;
        
        // Simple Verilog formatting
        let code = codeEditor.input.value;
        
        // Add proper indentation
        const lines = code.split('\n');
        let indentLevel = 0;
        const indentSize = 4;
        
        const formattedLines = lines.map(line => {
            const trimmedLine = line.trim();
            
            if (trimmedLine.includes('end') || trimmedLine.includes('endmodule') || trimmedLine.includes('endcase')) {
                indentLevel = Math.max(0, indentLevel - 1);
            }
            
            const formattedLine = ' '.repeat(indentLevel * indentSize) + trimmedLine;
            
            if (trimmedLine.includes('begin') || trimmedLine.includes('module') || trimmedLine.includes('case')) {
                indentLevel++;
            }
            
            return formattedLine;
        });
        
        codeEditor.input.value = formattedLines.join('\n');
        handleCodeChange();
        
        console.log('✨ Code formatted');
    }
    
    /**
     * Focus code editor
     */
    function focusCodeEditor() {
        if (codeEditor && codeEditor.input) {
            codeEditor.input.focus();
        }
    }
    
    /**
     * Initialize synthesis simulation
     */
    function initializeSynthesis() {
        const synthesizeBtn = document.getElementById('synthesize-btn');
        const runSynthesisBtn = document.getElementById('run-synthesis');
        
        if (synthesizeBtn) {
            synthesizeBtn.addEventListener('click', runSynthesis);
        }
        
        if (runSynthesisBtn) {
            runSynthesisBtn.addEventListener('click', runSynthesis);
        }
    }
    
    /**
     * Run synthesis simulation with 3-layer validation
     */
    function runSynthesis() {
        if (demoState.isSynthesisRunning) return;
        
        if (!codeEditor || !codeEditor.input) return;
        
        const verilogCode = codeEditor.input.value.trim();
        if (!verilogCode) {
            alert('Please enter or generate Verilog code first');
            return;
        }

        console.log('⚡ Starting synthesis with validation');
        
        demoState.isSynthesisRunning = true;
        updateSynthesisStatus('running', 'Validating and synthesizing...');
        
        // Switch to synthesis tab if not already there
        if (currentTab !== 'synthesis') {
            switchTab('synthesis');
        }
        
        // Simulate synthesis process with validation
        setTimeout(() => {
            _runSynthesisWithValidation(verilogCode);
        }, 1000 + Math.random() * 1500);
    }

    /**
     * Internal: Run synthesis with 3-layer validation
     */
    function _runSynthesisWithValidation(verilogCode) {
        try {
            // Phase 1: Validate code with RuleValidator
            let validationReport = null;
            let codeToSynthesize = verilogCode;

            if (window.RuleValidator) {
                const validator = new window.RuleValidator();
                validationReport = validator.validate(verilogCode, {});

                if (!validationReport.passed) {
                    console.warn('⚠️ Code validation warnings/errors:');
                    validator.reportFailure(validationReport);

                    // Still allow synthesis with warnings
                    if (validationReport.errors.length > 0) {
                        updateSynthesisStatus('warning', '⚠️ Validation Issues Detected');
                        demoState.validationReport = validationReport;
                    }
                }
            }

            // Phase 2: Simulate synthesis results
            const results = {
                resources: {
                    luts: Math.floor(Math.random() * 50) + 10,
                    flipFlops: Math.floor(Math.random() * 30) + 5,
                    blockRAM: Math.floor(Math.random() * 3),
                    dsp48: Math.floor(Math.random() * 2)
                },
                timing: {
                    maxFrequency: `${(100 + Math.random() * 200).toFixed(1)} MHz`,
                    setupTime: `${(Math.random() * 2).toFixed(2)} ns`,
                    holdTime: `${(Math.random() * 0.5).toFixed(2)} ns`
                },
                validation: validationReport || {
                    passed: true,
                    errors: [],
                    warnings: []
                }
            };

            demoState.synthesisResults = results;
            demoState.isSynthesisRunning = false;

            // Determine status based on validation
            if (validationReport && !validationReport.passed && validationReport.errors.length > 0) {
                updateSynthesisStatus('error', 'Synthesis Failed - Validation Errors');
                console.error('❌ Synthesis failed due to validation errors');
            } else {
                updateSynthesisStatus('success', 'Synthesis Complete ✓');
                console.log('✅ Synthesis completed successfully');
            }

            animateResourceBars();
            updateTimingResults();
            displayValidationResults(results.validation);

        } catch (error) {
            console.error('❌ Synthesis error:', error);
            updateSynthesisStatus('error', `Synthesis Failed: ${error.message}`);
            demoState.isSynthesisRunning = false;
        }
    }

    /**
     * Display validation results
     */
    function displayValidationResults(validationReport) {
        if (!validationReport) return;

        const validationDisplay = document.querySelector('.validation-results');
        if (!validationDisplay) return;

        let html = '<div class="validation-details">';

        if (validationReport.passed) {
            html += '<p class="validation-success">✅ All validation checks passed</p>';
        } else {
            if (validationReport.errors.length > 0) {
                html += '<p class="validation-error-title">❌ Errors:</p><ul class="validation-errors">';
                validationReport.errors.forEach(error => {
                    html += `<li>${error.message}${error.detail ? ` - ${error.detail}` : ''}</li>`;
                });
                html += '</ul>';
            }
        }

        if (validationReport.warnings && validationReport.warnings.length > 0) {
            html += '<p class="validation-warning-title">⚠️ Warnings:</p><ul class="validation-warnings">';
            validationReport.warnings.forEach(warning => {
                html += `<li>${warning.message}</li>`;
            });
            html += '</ul>';
        }

        html += '</div>';
        validationDisplay.innerHTML = html;
    }
    
    /**
     * Update synthesis status
     */
    function updateSynthesisStatus(status, text) {
        const statusIndicator = document.querySelector('.status-indicator');
        const statusText = document.querySelector('.status-text');
        
        if (statusIndicator) {
            statusIndicator.className = `status-indicator status-${status}`;
        }
        
        if (statusText) {
            statusText.textContent = text;
        }
    }
    
    /**
     * Animate resource utilization bars
     */
    function animateResourceBars() {
        if (!demoState.synthesisResults) return;
        
        const resourceFills = document.querySelectorAll('.resource-fill');
        const resourceValues = document.querySelectorAll('.resource-value');
        const resources = demoState.synthesisResults.resources;
        
        const resourceData = [
            { key: 'luts', max: 20800, name: 'LUTs' },
            { key: 'flipFlops', max: 41600, name: 'Flip-Flops' },
            { key: 'blockRAM', max: 365, name: 'Block RAM' },
            { key: 'dsp48', max: 90, name: 'DSP48' }
        ];
        
        resourceFills.forEach((fill, index) => {
            if (resourceData[index]) {
                const data = resourceData[index];
                const used = resources[data.key];
                const percentage = (used / data.max) * 100;
                
                setTimeout(() => {
                    fill.style.width = `${Math.min(percentage, 100)}%`;
                    if (resourceValues[index]) {
                        resourceValues[index].textContent = `${used} / ${data.max.toLocaleString()}`;
                    }
                }, index * 200);
            }
        });
    }
    
    /**
     * Update timing results
     */
    function updateTimingResults() {
        if (!demoState.synthesisResults) return;
        
        const timingValues = document.querySelectorAll('.timing-value');
        const timing = demoState.synthesisResults.timing;
        
        const timingData = [timing.maxFrequency, timing.setupTime, timing.holdTime];
        
        timingValues.forEach((value, index) => {
            if (timingData[index]) {
                setTimeout(() => {
                    value.textContent = timingData[index];
                }, 500 + index * 200);
            }
        });
    }
    
    /**
     * Update synthesis display
     */
    function updateSynthesisDisplay() {
        if (!demoState.synthesisResults) {
            // Reset display
            document.querySelectorAll('.resource-fill').forEach(fill => {
                fill.style.width = '0%';
            });
            document.querySelectorAll('.timing-value').forEach(value => {
                value.textContent = '--';
            });
            updateSynthesisStatus('idle', 'Ready');
        }
    }
    
    /**
     * Initialize verification
     */
    function initializeVerification() {
        const runVerificationBtn = document.getElementById('run-verification');
        
        if (runVerificationBtn) {
            runVerificationBtn.addEventListener('click', runVerification);
        }
        
        // Initialize waveform canvas
        initializeWaveformCanvas();
    }
    
    /**
     * Initialize waveform canvas
     */
    function initializeWaveformCanvas() {
        const canvas = document.getElementById('waveform-canvas');
        if (!canvas) return;
        
        waveformCanvas = canvas.getContext('2d');
        
        // Set canvas size
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;
        
        // Draw empty waveform
        drawEmptyWaveform();
    }
    
    /**
     * Draw empty waveform
     */
    function drawEmptyWaveform() {
        if (!waveformCanvas) return;
        
        const canvas = waveformCanvas.canvas;
        const ctx = waveformCanvas;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Grid
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        
        // Vertical lines
        for (let x = 0; x < canvas.width; x += 50) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvas.height);
            ctx.stroke();
        }
        
        // Horizontal lines
        for (let y = 0; y < canvas.height; y += 40) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
            ctx.stroke();
        }
        
        // Signal separators
        ctx.strokeStyle = 'rgba(0, 245, 255, 0.3)';
        ctx.lineWidth = 1;
        
        for (let i = 1; i < 3; i++) {
            const y = (canvas.height / 3) * i;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
            ctx.stroke();
        }
    }
    
    /**
     * Run verification
     */
    function runVerification() {
        if (demoState.isVerificationRunning) return;

        if (!codeEditor || !codeEditor.input) return;

        const verilogCode = codeEditor.input.value.trim();
        if (!verilogCode) {
            alert('Please enter or generate Verilog code first');
            return;
        }

        console.log('🧪 Starting advanced verification pipeline');

        demoState.isVerificationRunning = true;
        updateVerificationStatus('running', 'Running comprehensive verification...');

        // Switch to verification tab if not already there
        if (currentTab !== 'verification') {
            switchTab('verification');
        }

        // Run verification in background
        setTimeout(async () => {
            await _runAdvancedVerification(verilogCode);
        }, 500);
    }

    /**
     * Internal: Run advanced verification pipeline
     */
    async function _runAdvancedVerification(verilogCode) {
        try {
            // Use VerificationOrchestrator for full pipeline
            if (window.verificationOrchestrator) {
                console.log('🔐 Using Advanced Verification Pipeline (Section 2)');

                // Need specs - extract from code or use default
                const specs = _extractSpecsFromCode(verilogCode);

                // Run full verification
                const verificationResult = await window.verificationOrchestrator.verify(verilogCode, specs);

                if (verificationResult.error) {
                    updateVerificationStatus('error', `❌ Verification failed: ${verificationResult.error}`);
                    demoState.isVerificationRunning = false;
                    return;
                }

                // Store results
                demoState.verificationResults = verificationResult;

                // Display comprehensive results
                displayVerificationResults(verificationResult);

                // Update status based on trust score
                const trustScore = verificationResult.trustScore;
                if (trustScore.score >= 95) {
                    updateVerificationStatus('success', `✅ Excellent Verification (Trust: ${trustScore.score})`);
                } else if (trustScore.score >= 80) {
                    updateVerificationStatus('warning', `⚠️ Good Verification (Trust: ${trustScore.score})`);
                } else if (trustScore.score >= 60) {
                    updateVerificationStatus('warning', `⚠️ Acceptable - Review Recommended (Trust: ${trustScore.score})`);
                } else {
                    updateVerificationStatus('error', `❌ Verification Failed (Trust: ${trustScore.score})`);
                }

                console.log('✅ Verification complete:', verificationResult);

            } else {
                // Fallback: Simple verification without full pipeline
                console.log('📦 Using Basic Verification (Section 1 only)');

                if (window.RuleValidator) {
                    const validator = new window.RuleValidator();
                    const specs = _extractSpecsFromCode(verilogCode);
                    const report = validator.validate(verilogCode, specs);

                    demoState.verificationResults = {
                        results: { syntax: report },
                        trustScore: { score: report.passed ? 80 : 40, rating: report.passed ? 'good' : 'risky' }
                    };

                    displaySimpleVerificationResults(report);
                    updateVerificationStatus('success', report.passed ? '✅ Validation Passed' : '❌ Validation Failed');
                }
            }

        } catch (error) {
            console.error('❌ Verification error:', error);
            updateVerificationStatus('error', `❌ ${error.message}`);
        } finally {
            demoState.isVerificationRunning = false;
        }
    }

    /**
     * Extract specs from Verilog code (for verification)
     */
    function _extractSpecsFromCode(code) {
        // Simple extraction - detect component type from code
        let type = 'unknown';
        let bitWidth = 8;

        if (code.includes('counter')) type = 'counter';
        if (code.includes('adder')) type = 'adder';
        if (code.includes('multiplier')) type = 'multiplier';
        if (code.includes('alu')) type = 'alu';
        if (code.includes('fsm')) type = 'fsm';
        if (code.includes('memory') || code.includes('mem')) type = 'memory';
        if (code.includes('comparator')) type = 'comparator';
        if (code.includes('shifter')) type = 'shifter';

        // Try to extract bit width
        const bitMatchArray = code.match(/\[(\d+):\d+\]/);
        if (bitMatchArray) {
            bitWidth = parseInt(bitMatchArray[1]) + 1;
        }

        return { type, bitWidth, features: [] };
    }

    /**
     * Update verification status
     */
    function updateVerificationStatus(status, text) {
        const statusIndicator = document.querySelector('.verification-status-indicator');
        const statusText = document.querySelector('.verification-status-text');

        if (statusIndicator) {
            statusIndicator.className = `status-indicator status-${status}`;
        }

        if (statusText) {
            statusText.textContent = text;
        }
    }

    /**
     * Display comprehensive verification results
     */
    function displayVerificationResults(verificationResult) {
        const resultsPanel = document.querySelector('.verification-results-panel');
        if (!resultsPanel) return;

        const trustScore = verificationResult.trustScore;
        const report = verificationResult.report;

        let html = `
            <div class="verification-comprehensive">
                <h3 class="trust-score-header">
                    Trust Score: ${trustScore.score}
                    <span class="trust-rating ${trustScore.rating}">${trustScore.rating.toUpperCase()}</span>
                </h3>
                
                <div class="recommendation ${trustScore.recommendation.status}">
                    <strong>${trustScore.recommendation.status}</strong>
                    <p>${trustScore.recommendation.message}</p>
                    <p class="action">→ ${trustScore.recommendation.action}</p>
                </div>
                
                <div class="scores-breakdown">
                    <h4>Verification Breakdown:</h4>
                    <ul>
        `;

        // Add score breakdown
        for (const [category, score] of Object.entries(trustScore.breakdown)) {
            const scoreClass = score >= 80 ? 'excellent' : score >= 60 ? 'good' : 'poor';
            html += `<li>${category}: <span class="score ${scoreClass}">${score.toFixed(0)}/100</span></li>`;
        }

        html += `
                    </ul>
                </div>
                
                <div class="verification-sections">
        `;

        // Add detailed sections
        if (report && report.sections) {
            for (const [key, section] of Object.entries(report.sections)) {
                const statusClass = section.status.includes('PASS') ? 'pass' : section.status.includes('MATCH') ? 'pass' : 'issue';
                html += `
                    <div class="verification-section ${statusClass}">
                        <h5>${section.title}</h5>
                        <p class="status">${section.status}</p>
                `;

                if (section.stats) {
                    html += `<p class="stats">Passed: ${section.stats.passed}/${section.stats.total} (${section.stats.passRate})</p>`;
                }

                html += `</div>`;
            }
        }

        html += `
                </div>
            </div>
        `;

        resultsPanel.innerHTML = html;
    }

    /**
     * Display simple verification results (fallback)
     */
    function displaySimpleVerificationResults(report) {
        const resultsPanel = document.querySelector('.verification-results-panel');
        if (!resultsPanel) return;

        let html = `
            <div class="verification-simple">
                <h4>${report.passed ? '✅ Validation Passed' : '❌ Validation Failed'}</h4>
        `;

        if (report.errors && report.errors.length > 0) {
            html += '<strong>Errors:</strong><ul>';
            report.errors.forEach(error => {
                html += `<li>${error.message}${error.detail ? ` - ${error.detail}` : ''}</li>`;
            });
            html += '</ul>';
        }

        if (report.warnings && report.warnings.length > 0) {
            html += '<strong>Warnings:</strong><ul>';
            report.warnings.forEach(warning => {
                html += `<li>${warning.message}</li>`;
            });
            html += '</ul>';
        }

        html += '</div>';
        resultsPanel.innerHTML = html;
    }
    
    /**
     * Draw waveforms
     */
    function drawWaveforms() {
        if (!waveformCanvas) return;
        
        const canvas = waveformCanvas.canvas;
        const ctx = waveformCanvas;
        
        drawEmptyWaveform();
        
        // Draw clock signal
        drawClockSignal(ctx, canvas.width, canvas.height / 3 * 0.5, 0);
        
        // Draw reset signal
        drawDigitalSignal(ctx, canvas.width, canvas.height / 3 * 1.5, generateResetPattern());
        
        // Draw count signal
        drawBusSignal(ctx, canvas.width, canvas.height / 3 * 2.5, generateCountPattern());
    }
    
    /**
     * Draw clock signal
     */
    function drawClockSignal(ctx, width, y, startTime) {
        ctx.strokeStyle = '#00f5ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        const period = 40;
        let currentY = y + 15;
        let currentX = 0;
        
        ctx.moveTo(0, currentY);
        
        while (currentX < width) {
            // Low period
            ctx.lineTo(currentX + period/2, currentY);
            ctx.lineTo(currentX + period/2, y - 15);
            currentY = y - 15;
            
            // High period
            ctx.lineTo(currentX + period, currentY);
            ctx.lineTo(currentX + period, y + 15);
            currentY = y + 15;
            
            currentX += period;
        }
        
        ctx.stroke();
    }
    
    /**
     * Draw digital signal
     */
    function drawDigitalSignal(ctx, width, y, pattern) {
        ctx.strokeStyle = '#ff6b35';
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        let currentX = 0;
        let currentY = pattern[0] ? y - 15 : y + 15;
        
        ctx.moveTo(0, currentY);
        
        for (let i = 0; i < pattern.length && currentX < width; i++) {
            const segmentWidth = width / pattern.length;
            const targetY = pattern[i] ? y - 15 : y + 15;
            
            if (targetY !== currentY) {
                ctx.lineTo(currentX, currentY);
                ctx.lineTo(currentX, targetY);
                currentY = targetY;
            }
            
            currentX += segmentWidth;
            ctx.lineTo(currentX, currentY);
        }
        
        ctx.stroke();
    }
    
    /**
     * Draw bus signal
     */
    function drawBusSignal(ctx, width, y, values) {
        ctx.strokeStyle = '#00ff88';
        ctx.lineWidth = 2;
        
        for (let i = 0; i < values.length; i++) {
            const x = (width / values.length) * i;
            const nextX = (width / values.length) * (i + 1);
            
            // Draw trapezoid for bus
            ctx.beginPath();
            ctx.moveTo(x + 5, y - 15);
            ctx.lineTo(nextX - 5, y - 15);
            ctx.lineTo(nextX, y);
            ctx.lineTo(nextX - 5, y + 15);
            ctx.lineTo(x + 5, y + 15);
            ctx.lineTo(x, y);
            ctx.closePath();
            ctx.stroke();
            
            // Draw value text
            ctx.fillStyle = '#00ff88';
            ctx.font = '10px JetBrains Mono';
            ctx.textAlign = 'center';
            ctx.fillText(values[i].toString(16).toUpperCase(), x + (nextX - x) / 2, y + 3);
        }
    }
    
    /**
     * Generate reset pattern
     */
    function generateResetPattern() {
        return [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    }
    
    /**
     * Generate count pattern
     */
    function generateCountPattern() {
        const values = [];
        for (let i = 0; i < 16; i++) {
            if (i < 2) {
                values.push(0); // Reset period
            } else {
                values.push(i - 2); // Counting
            }
        }
        return values;
    }
    
    /**
     * Update waveform display
     */
    function updateWaveformDisplay() {
        if (waveformCanvas) {
            drawEmptyWaveform();
        }
    }
    
    /**
     * Initialize 3D visualization
     */
    function initializeVisualization() {
        const viewModeInputs = document.querySelectorAll('input[name="view-mode"]');
        const zoomSlider = document.getElementById('zoom-slider');
        const layerToggles = document.querySelectorAll('.layer-toggles input[type="checkbox"]');
        
        viewModeInputs.forEach(input => {
            input.addEventListener('change', update3DVisualization);
        });
        
        if (zoomSlider) {
            zoomSlider.addEventListener('input', handleZoomChange);
        }
        
        layerToggles.forEach(toggle => {
            toggle.addEventListener('change', update3DVisualization);
        });
    }
    
    /**
     * Update 3D visualization
     */
    function update3DVisualization() {
        const viewMode = document.querySelector('input[name="view-mode"]:checked')?.value || 'schematic';
        const zoomLevel = document.getElementById('zoom-slider')?.value || 1;
        
        console.log(`🔬 3D Visualization: ${viewMode} mode, zoom: ${zoomLevel}`);
        
        // In a real implementation, this would update WebGL content
        const placeholder = document.querySelector('.circuit-placeholder');
        if (placeholder) {
            placeholder.innerHTML = `
                <div class="placeholder-icon">🔬</div>
                <p>3D Circuit Visualization</p>
                <p class="placeholder-subtitle">Mode: ${viewMode.charAt(0).toUpperCase() + viewMode.slice(1)}</p>
                <p class="placeholder-subtitle">Zoom: ${(zoomLevel * 100).toFixed(0)}%</p>
            `;
        }
    }
    
    /**
     * Handle zoom change
     */
    function handleZoomChange(event) {
        const zoomLevel = event.target.value;
        update3DVisualization();
        
        // Visual feedback
        const vizDisplay = document.querySelector('.viz-display');
        if (vizDisplay) {
            vizDisplay.style.transform = `scale(${zoomLevel})`;
        }
    }
    
    /**
     * Initialize stats animation
     */
    function initializeStatsAnimation() {
        const statNumbers = document.querySelectorAll('.stat-number');
        
        statNumbers.forEach((stat, index) => {
            const targetValue = parseInt(stat.dataset.count);
            animateNumber(stat, 0, targetValue, 2000, index * 200);
        });
    }
    
    /**
     * Animate number counter
     */
    function animateNumber(element, start, end, duration, delay) {
        setTimeout(() => {
            const startTime = performance.now();
            
            function updateNumber(currentTime) {
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / duration, 1);
                
                // Easing function
                const easedProgress = 1 - Math.pow(1 - progress, 3);
                
                const currentValue = Math.floor(start + (end - start) * easedProgress);
                element.textContent = currentValue.toLocaleString();
                
                if (progress < 1) {
                    requestAnimationFrame(updateNumber);
                }
            }
            
            requestAnimationFrame(updateNumber);
        }, delay);
    }
    
    /**
     * Initialize NLP Generator, 3-Layer Generation System, and Advanced Verification
     */
    function initializeNLPGenerator() {
        // Load all Phase 2 modules if not already loaded
        const modulesToLoad = [
            { path: '../js/ai/modelClient.js', name: 'AIModelClient' },
            { path: '../js/ai/promptBuilder.js', name: 'PromptBuilder' },
            { path: '../js/ai/codeGenerator.js', name: 'CodeGenerator' },
            { path: '../js/nlp/parser.js', name: 'NLPParser' },
            { path: '../js/nlp/specBuilder.js', name: 'SpecBuilder' },
            { path: '../js/verification/validator.js', name: 'VerilogValidator' },
            { path: '../js/api/controller.js', name: 'APIController' },
            { path: '../js/feedback/feedbackCollector.js', name: 'FeedbackCollector' },
            { path: '../js/utils/logger.js', name: 'Logger' },
            // SECTION 1: 3-Layer Generation System modules
            { path: '../js/generation/templateEngine.js', name: 'TemplateEngine' },
            { path: '../js/generation/llmEnhancer.js', name: 'LLMEnhancer' },
            { path: '../js/generation/ruleValidator.js', name: 'RuleValidator' },
            { path: '../js/generation/orchestrator.js', name: 'GenerationOrchestrator' },
            // SECTION 2: Advanced Verification System modules
            { path: '../js/verification/goldenComparator.js', name: 'GoldenComparator' },
            { path: '../js/verification/propertyTester.js', name: 'PropertyTester' },
            { path: '../js/verification/constraintValidator.js', name: 'ConstraintValidator' },
            { path: '../js/constraints/estimators.js', name: 'TimingEngine' },
            { path: '../js/verification/trustScoreCalculator.js', name: 'TrustScoreCalculator' },
            { path: '../js/verification/orchestrator.js', name: 'VerificationOrchestrator' }
        ];

        let loadedCount = 0;

        modulesToLoad.forEach(module => {
            if (!window[module.name] && typeof require === 'undefined') {
                // Browser mode - load script
                const script = document.createElement('script');
                script.src = module.path;
                script.onload = () => {
                    loadedCount++;
                    if (loadedCount === modulesToLoad.length) {
                        _initializeAISystem();
                    }
                };
                script.onerror = () => {
                    console.warn(`Failed to load ${module.name}, using fallback mode`);
                };
                document.head.appendChild(script);
            }
        });

        // If all modules already loaded or in Node.js mode
        if (loadedCount === 0) {
            _initializeAISystem();
        }

        console.log('🤖 NLP Generator initialized');
    }

    function _initializeAISystem() {
        if (!window.AIModelClient) return;

        try {
            // Initialize AI system
            window.nlpParser = new NLPParser();
            window.specBuilder = new SpecBuilder();
            window.modelClient = new AIModelClient({
                apiKey: '',
                primaryModel: 'meta-llama/Llama-2-7b-chat-hf',
                fallbackModel: 'bigcode/starcoder-small'
            });
            window.promptBuilder = new PromptBuilder();

            // Create validator
            const ValidatorModule = window.VerilogValidator || window.validator;
            if (ValidatorModule && ValidatorModule.VerilogValidator) {
                window.verilogValidator = new ValidatorModule.VerilogValidator();
            } else if (ValidatorModule) {
                window.verilogValidator = new ValidatorModule();
            }

            window.codeGenerator = new CodeGenerator(
                window.modelClient,
                window.promptBuilder,
                window.verilogValidator
            );

            window.feedbackCollector = new (FeedbackCollector || window.FeedbackCollector)();

            // Initialize 3-Layer Generation System
            if (window.GenerationOrchestrator) {
                window.generationOrchestrator = new GenerationOrchestrator({
                    enableLLMEnhance: true,
                    strictValidation: true,
                    fallbackOnValidationError: true,
                    logger: console
                });
                console.log('✅ Generation Orchestrator initialized - 3-Layer System active');
            }

            // Initialize Section 2: Advanced Verification System
            if (window.VerificationOrchestrator) {
                window.verificationOrchestrator = new VerificationOrchestrator();
                console.log('✅ Verification Orchestrator initialized - Advanced Trust Layer active');
            }

            console.log('✅ AI System fully initialized with verification pipeline');
        } catch (error) {
            console.warn('⚠️  Could not initialize full AI system:', error.message);
            console.log('📦 Using fallback mode for demonstration');
        }
    }
    
    /**
     * Initialize NLP Generator
     */
    
    /**
     * Handle chip generation from natural language
     */
    async function handleGenerateChip() {
        const descriptionInput = document.getElementById('chip-description');
        const generateBtn = document.getElementById('generate-chip-btn');
        const statusElement = document.getElementById('ai-status');
        
        if (!descriptionInput || !generateBtn || !statusElement) return;
        
        const description = descriptionInput.value.trim();
        if (!description) {
            statusElement.textContent = 'Please enter a description of your chip design.';
            statusElement.style.color = '#ff6b6b';
            return;
        }
        
        // Disable button and show loading
        generateBtn.disabled = true;
        generateBtn.innerHTML = '<span class="btn-icon">⏳</span><span class="btn-text">Generating...</span>';
        statusElement.textContent = 'AI is analyzing your description and generating Verilog code...';
        statusElement.style.color = '#00f5ff';
        
        try {
            let result;

            // Use 3-Layer Generation System if available (Production)
            if (window.generationOrchestrator) {
                console.log('🚀 Using 3-Layer Generation System');

                const context = {
                    enhancerAvailable: !!window.LLMEnhancer,
                    modelClient: window.modelClient
                };

                result = await window.generationOrchestrator.generate(description, context);

                if (result.error) {
                    throw new Error(result.error);
                }

                if (codeEditor && codeEditor.input) {
                    codeEditor.input.value = result.code;
                    handleCodeChange();
                }

                // Display validation results
                const layer = result.layer === 'enhanced' ? 'enhanced with AI' : 'template-based';
                const validationStatus = result.validation.passed ? '✅ PASSED' : '❌ FAILED';
                
                statusElement.innerHTML = `
                    ✅ Code generated using ${layer} generation (${validationStatus} validation)<br/>
                    <small>Generation time: ${result.metrics.generationTime.toFixed(0)}ms | Lines: ${result.metrics.lineCount}</small>
                `;
                statusElement.style.color = '#00ff88';

                // Log stats
                console.log('📊 Generation Stats:', window.generationOrchestrator.getStats());

            } else if (window.nlpParser && window.codeGenerator) {
                // Fallback 1: Use basic AI system (without 3-layer validation)
                console.log('📦 Using Production AI System (no 3-layer validation)');

                const parsed = window.nlpParser.parse(description);
                const codeSpec = window.specBuilder.buildSpec(parsed);
                result = await window.codeGenerator.generateModule(codeSpec);

                if (codeEditor && codeEditor.input) {
                    codeEditor.input.value = result;
                    handleCodeChange();
                }

                statusElement.textContent = '✅ Code generated using Hugging Face AI model!';
                statusElement.style.color = '#00ff88';

            } else {
                // Fallback 2: Use mock generator
                console.log('📦 Using Mock AI System');

                if (!window.NLPGenerator) {
                    window.NLPGenerator = NLPGenerator;
                }

                if (!window.nlpGenerator) {
                    window.nlpGenerator = new window.NLPGenerator();
                }

                const mockResult = await window.nlpGenerator.generateCode(description);

                if (codeEditor && codeEditor.input) {
                    codeEditor.input.value = mockResult.code;
                    handleCodeChange();
                }

                demoState.synthesisResults = mockResult.synthesisResults;
                updateSynthesisDisplay();

                statusElement.textContent = `✅ Generated ${mockResult.specs.type} (mock AI)`;
                statusElement.style.color = '#00ff88';
            }

            // Switch to synthesis tab
            switchTab('synthesis');
            
        } catch (error) {
            console.error('❌ Chip generation failed:', error);
            statusElement.textContent = `❌ ${error.message}`;
            statusElement.style.color = '#ff6b6b';
        } finally {
            // Re-enable button
            generateBtn.disabled = false;
            generateBtn.innerHTML = '<span class="btn-icon">🤖</span><span class="btn-text">Generate Verilog</span>';
        }
    }
    
    /**
     * Setup event listeners
     */
    function setupEventListeners() {
        // Action buttons
        const saveBtn = document.getElementById('save-btn');
        const formatBtn = document.getElementById('format-btn');
        const generateBtn = document.getElementById('generate-chip-btn');
        
        if (saveBtn) saveBtn.addEventListener('click', saveCode);
        if (formatBtn) formatBtn.addEventListener('click', formatCode);
        if (generateBtn) generateBtn.addEventListener('click', handleGenerateChip);
        
        // CTA buttons
        const startTrialBtn = document.getElementById('start-trial-btn');
        const contactSalesBtn = document.getElementById('contact-sales-btn');
        
        if (startTrialBtn) {
            startTrialBtn.addEventListener('click', () => {
                console.log('🚀 Starting free trial');
                // Implement trial signup
            });
        }
        
        if (contactSalesBtn) {
            contactSalesBtn.addEventListener('click', () => {
                console.log('📞 Contacting sales');
                // Implement contact form
            });
        }
        
        // Window resize handler
        window.addEventListener('resize', handleResize);
    }
    
    /**
     * Handle window resize
     */
    function handleResize() {
        // Resize waveform canvas
        const canvas = document.getElementById('waveform-canvas');
        if (canvas && waveformCanvas) {
            canvas.width = canvas.offsetWidth;
            canvas.height = canvas.offsetHeight;
            
            if (demoState.verificationResults) {
                drawWaveforms();
            } else {
                drawEmptyWaveform();
            }
        }
    }
    
    /**
     * Cleanup function
     */
    function cleanup() {
        console.log('🧹 Cleaning up Demo Page Module');
        
        if (animationFrameId) {
            cancelAnimationFrame(animationFrameId);
        }
        
        // Remove event listeners
        window.removeEventListener('resize', handleResize);
        
        isInitialized = false;
    }
    
    // Public API
    window.DemoPage = {
        init,
        cleanup,
        switchTab,
        loadTemplate,
        runSynthesis,
        runVerification,
        state: () => ({ ...demoState })
    };
    
    // Auto-initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
    
    // Cleanup on page unload
    window.addEventListener('beforeunload', cleanup);
    
})();
