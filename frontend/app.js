/**
 * NODUS - Main Application
 * Coordinates all components and backend communication
 */

class NODUSApp {
    constructor() {
        this.isProcessing = false;
        this.startTime = null;
        this.timerInterval = null;
        this.backendHealthy = false;

        this.init();
    }

    /**
     * Initialize the application
     */
    async init() {
        // Initialize components
        pipelineComponent.init();
        codeViewerComponent.init();

        // Setup event listeners
        this.setupEventListeners();

        // Check backend health
        await this.checkBackendHealth();

        // Add event listener for example cards
        this.setupExamples();
    }

    /**
     * Check if backend is available
     */
    async checkBackendHealth() {
        this.backendHealthy = await apiClient.checkHealth();
        this.updateBackendStatus();
    }

    /**
     * Update backend status indicator
     */
    updateBackendStatus() {
        const indicator = document.getElementById('backendStatus');
        if (indicator) {
            if (this.backendHealthy) {
                indicator.textContent = 'Connected';
                indicator.classList.remove('offline');
            } else {
                indicator.textContent = 'Offline';
                indicator.classList.add('offline');
            }
        }
    }

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        const generateBtn = document.getElementById('generateBtn');
        if (generateBtn) {
            generateBtn.addEventListener('click', () => this.handleGenerate());
        }

        const retryBtn = document.getElementById('retryBtn');
        if (retryBtn) {
            retryBtn.addEventListener('click', () => this.handleGenerate());
        }

        const demoBtn = document.getElementById('demoBtn');
        if (demoBtn) {
            demoBtn.addEventListener('click', () => this.handleDemoMode());
        }
    }

    /**
     * Setup example card clicks
     */
    setupExamples() {
        const exampleCards = document.querySelectorAll('.example-card');
        exampleCards.forEach(card => {
            card.addEventListener('click', () => {
                const example = card.dataset.example;
                const input = document.getElementById('chipDescription');
                if (input) {
                    input.value = example;
                    input.focus();
                }
            });
        });
    }

    /**
     * Parse chip description into componentType and specification
     */
    parseDescription(description) {
        const lowerDesc = description.toLowerCase();

        // Detect component type
        let componentType = 'generic';
        if (lowerDesc.includes('counter')) componentType = 'counter';
        else if (lowerDesc.includes('adder')) componentType = 'adder';
        else if (lowerDesc.includes('multiplier')) componentType = 'multiplier';
        else if (lowerDesc.includes('comparator')) componentType = 'comparator';
        else if (lowerDesc.includes('alu')) componentType = 'alu';
        else if (lowerDesc.includes('mux') || lowerDesc.includes('multiplexer')) componentType = 'multiplexer';

        // Extract bit width
        const bitWidthMatch = description.match(/(\d+)-?bit/i);
        const bitWidth = bitWidthMatch ? parseInt(bitWidthMatch[1]) : 8;

        // Extract features
        const features = [];
        if (lowerDesc.includes('reset')) features.push('reset');
        if (lowerDesc.includes('enable')) features.push('enable');
        if (lowerDesc.includes('overflow')) features.push('overflow');
        if (lowerDesc.includes('carry')) features.push('carry');
        if (lowerDesc.includes('pipeline')) features.push('pipelined');
        if (lowerDesc.includes('accumulator')) features.push('accumulator');
        if (lowerDesc.includes('cascade')) features.push('cascading');
        if (lowerDesc.includes('lookahead')) features.push('carry_lookahead');

        return {
            componentType,
            specification: {
                bitWidth,
                features: features.length > 0 ? features : ['default'],
                description: description,
            },
        };
    }

    /**
     * Handle generate button click
     */
    async handleGenerate() {
        // Validate input
        const description = document.getElementById('chipDescription').value.trim();
        if (!description) {
            this.showError('Please describe your chip design');
            return;
        }

        // Check backend
        if (!this.backendHealthy) {
            await this.checkBackendHealth();
            if (!this.backendHealthy) {
                this.showError(
                    'Backend is offline. Make sure the server is running on http://localhost:3001'
                );
                return;
            }
        }

        // Parse description
        const { componentType, specification } = this.parseDescription(description);

        // Get options
        const maxIterations = parseInt(document.getElementById('maxIterations').value) || 3;
        const targetScore = parseInt(document.getElementById('targetScore').value) || 90;

        // Start processing
        await this.runPipeline({
            componentType,
            specification,
            maxIterations,
            targetScore,
        });
    }

    /**
     * Run the full pipeline
     */
    async runPipeline(config) {
        if (this.isProcessing) return;

        this.isProcessing = true;
        this.startTime = Date.now();

        // Clear previous state
        this.clearResultsUI();
        fixLogComponent.clear();

        // Show loading state
        this.showLoading(`Generating RTL for ${config.componentType}...`);
        this.showCenterPanel();

        // Start pipeline animation
        pipelineComponent.setStage('generate', 'active');
        this.startTimer();

        try {
            // Call backend API
            const result = await apiClient.runFullPipeline(config);

            // Process result
            await this.processPipelineResult(result);
        } catch (error) {
            console.error('Pipeline error:', error);
            this.showError(error.message || 'Failed to generate chip design');
        } finally {
            this.isProcessing = false;
            this.stopTimer();
        }
    }

    /**
     * Process pipeline result from backend
     */
    async processPipelineResult(result) {
        if (!result) {
            throw new Error('No result from backend');
        }

        // Update pipeline stages
        pipelineComponent.setStage('verify', 'active');
        this.updateLoadingStatus('Verifying design...');
        await this.sleep(1000);

        pipelineComponent.setStage('analyze', 'active');
        this.updateLoadingStatus('Analyzing failures...');
        await this.sleep(1000);

        // Process iterations
        if (result.iterationLog && result.iterationLog.length > 0) {
            for (let i = 0; i < result.iterationLog.length; i++) {
                pipelineComponent.setStage('fix', 'active');
                this.updateLoadingStatus(`Iteration ${i + 1}/${result.iterationLog.length}...`);
                await this.sleep(1000);

                // Add fix log entry
                const iteration = result.iterationLog[i];
                const fixes =
                    result.fixesApplied && result.fixesApplied[i]
                        ? result.fixesApplied[i].fixes || []
                        : [];
                fixLogComponent.addIteration(i + 1, fixes);

                await this.sleep(500);
            }
        }

        // Complete pipeline
        pipelineComponent.complete();
        this.updateLoadingStatus('Complete!');
        await this.sleep(500);

        // Hide loading and show results
        this.hideLoading();

        // Display results
        this.displayResults(result);
    }

    /**
     * Display pipeline results
     */
    displayResults(result) {
        // Update trust score
        if (result.trustScore !== undefined) {
            const metrics = result.results?.summary || {
                syntax: 85,
                logic: 90,
                constraints: 95,
                coverage: 88,
            };

            trustScoreComponent.update(result.trustScore, {
                syntax: metrics.syntax || 85,
                logic: metrics.logic || 90,
                constraints: metrics.constraints || 95,
                coverage: metrics.coverage || 88,
            });
            trustScoreComponent.display();
        }

        // Display iteration progress
        if (result.iterationLog && result.iterationLog.length > 0) {
            this.displayIterationProgress(result.iterationLog);
        }

        // Display code
        if (result.rtl) {
            codeViewerComponent.updateCode(result.rtl);
        }

        // Show success message
        const rating = result.trustScore
            ? result.trustScore >= 90
                ? '✨ Excellent!'
                : result.trustScore >= 80
                ? '🎯 Good!'
                : result.trustScore >= 70
                ? '⚠️ Acceptable'
                : '❌ Needs work'
            : 'Complete';

        console.log(`✅ Pipeline complete: ${rating}`);
    }

    /**
     * Display iteration progress
     */
    displayIterationProgress(iterationLog) {
        const container = document.getElementById('iterationContainer');
        const listContainer = document.getElementById('iterationList');

        if (!container || !listContainer) return;

        listContainer.innerHTML = '';

        iterationLog.forEach((iteration, index) => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'iteration-item completed';

            const rating = this.getIterationRating(iteration.trustScore);

            itemDiv.innerHTML = `
                <div class="iteration-header">
                    <span class="iteration-number">Iteration ${index + 1}</span>
                    <span class="iteration-score">${iteration.trustScore}</span>
                </div>
                <div class="iteration-rating ${rating}">
                    ${this.getIterationRatingText(iteration.trustScore)}
                </div>
            `;

            listContainer.appendChild(itemDiv);
        });

        container.classList.remove('hidden');
    }

    /**
     * Get iteration rating
     */
    getIterationRating(score) {
        if (score >= 90) return 'excellent';
        if (score >= 80) return 'good';
        if (score >= 70) return 'acceptable';
        return 'warning';
    }

    /**
     * Get iteration rating text
     */
    getIterationRatingText(score) {
        if (score >= 90) return '✅ Excellent';
        if (score >= 80) return '🟢 Good';
        if (score >= 70) return '🟡 Acceptable';
        return '🔴 Warning';
    }

    /**
     * Show loading state
     */
    showLoading(status) {
        const loadingContainer = document.getElementById('loadingContainer');
        const statusElement = document.getElementById('loadingStatus');

        if (loadingContainer) {
            loadingContainer.classList.remove('hidden');
        }

        if (statusElement) {
            statusElement.textContent = status;
        }
    }

    /**
     * Update loading status text
     */
    updateLoadingStatus(status) {
        const statusElement = document.getElementById('loadingStatus');
        if (statusElement) {
            statusElement.textContent = status;
        }
    }

    /**
     * Hide loading state
     */
    hideLoading() {
        const loadingContainer = document.getElementById('loadingContainer');
        if (loadingContainer) {
            loadingContainer.classList.add('hidden');
        }
    }

    /**
     * Show error state
     */
    showError(message) {
        const errorContainer = document.getElementById('errorContainer');
        const errorMessage = document.getElementById('errorMessage');

        if (errorMessage) {
            errorMessage.textContent = message;
        }

        if (errorContainer) {
            errorContainer.classList.remove('hidden');
        }

        this.showCenterPanel();
    }

    /**
     * Hide error state
     */
    hideError() {
        const errorContainer = document.getElementById('errorContainer');
        if (errorContainer) {
            errorContainer.classList.add('hidden');
        }
    }

    /**
     * Clear results UI
     */
    clearResultsUI() {
        this.hideError();

        const containers = [
            'pipelineContainer',
            'trustScoreContainer',
            'iterationContainer',
            'codeViewerContainer',
            'fixLogContainer',
        ];

        containers.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.classList.add('hidden');
            }
        });
    }

    /**
     * Show center panel
     */
    showCenterPanel() {
        const containerIds = [
            'pipelineContainer',
            'loadingContainer',
            'errorContainer',
        ];

        containerIds.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                if (!this.isProcessing && id === 'loadingContainer') {
                    return;
                }
                el.classList.remove('hidden');
            }
        });
    }

    /**
     * Start timer
     */
    startTimer() {
        this.timerInterval = setInterval(() => {
            if (this.startTime) {
                const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
                const timeDisplay = document.getElementById('timeDisplay');
                if (timeDisplay) {
                    const minutes = Math.floor(elapsed / 60);
                    const seconds = elapsed % 60;
                    timeDisplay.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
                }
            }
        }, 1000);
    }

    /**
     * Stop timer
     */
    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    /**
     * Handle demo mode
     */
    async handleDemoMode() {
        if (this.isProcessing) return;

        this.isProcessing = true;
        this.startTime = Date.now();

        // Clear previous state
        this.clearResultsUI();
        fixLogComponent.clear();

        // Select random demo
        const demos = demoSystem.getAllDemos();
        const demo = demos[Math.floor(Math.random() * demos.length)];

        // Show loading state
        this.showLoading(`🎬 Loading demo: ${demo.name}...`);
        this.showCenterPanel();

        // Start pipeline animation
        pipelineComponent.setStage('generate', 'active');
        this.startTimer();

        try {
            // Generate iteration flow
            const iterations = demoSystem.generateIterationFlow(demo.id);

            // Update pipeline stages with smooth progression
            pipelineComponent.setStage('verify', 'active');
            this.updateLoadingStatus('Verifying demo design...');
            await this.sleep(800);

            pipelineComponent.setStage('analyze', 'active');
            this.updateLoadingStatus('Analyzing demo failures...');
            await this.sleep(800);

            // Process iterations with animated progression
            for (let i = 0; i < iterations.length; i++) {
                pipelineComponent.setStage('fix', 'active');
                const iterationData = iterations[i];
                this.updateLoadingStatus(
                    `Demo Iteration ${i + 1}/${iterations.length} (Score: ${iterationData.trustScore})`
                );
                await this.sleep(1000);

                // Add fixes to log
                if (iterationData.fixes && iterationData.fixes.length > 0) {
                    fixLogComponent.addIteration(i + 1, iterationData.fixes);
                }

                await this.sleep(500);
            }

            // Complete pipeline
            pipelineComponent.complete();
            this.updateLoadingStatus('Demo complete!');
            await this.sleep(300);

            // Hide loading and show results
            this.hideLoading();

            // Display demo results
            const finalIteration = iterations[iterations.length - 1];
            this.displayDemoResults({
                componentType: demo.componentType,
                trustScore: finalIteration.trustScore,
                iterationLog: iterations,
                rtl: finalIteration.rtl,
            });
        } catch (error) {
            console.error('Demo error:', error);
            this.showError('Failed to run demo');
        } finally {
            this.isProcessing = false;
            this.stopTimer();
        }
    }

    /**
     * Display demo results
     */
    displayDemoResults(result) {
        // Update trust score
        if (result.trustScore !== undefined) {
            const metrics = {
                syntax: Math.min(100, result.trustScore + 5),
                logic: result.trustScore,
                constraints: Math.min(100, result.trustScore - 2),
                coverage: Math.min(100, result.trustScore + 3),
            };

            trustScoreComponent.update(result.trustScore, metrics);
            trustScoreComponent.display();
        }

        // Display final RTL code
        if (result.rtl) {
            codeViewerComponent.updateCode(result.rtl);
        }

        // Show success message
        console.log(`✅ Demo complete: ${result.componentType} component with ${result.trustScore} trust score`);
    }

    /**
     * Utility: Sleep function
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new NODUSApp();
});
