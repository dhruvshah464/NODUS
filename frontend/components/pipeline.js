/**
 * NODUS - Pipeline Visualization Component
 * Displays the generation/verification/fix pipeline with real-time updates
 */

class PipelineComponent {
    constructor() {
        this.stages = [
            { id: 'generate', label: 'Generate', icon: '⚙️' },
            { id: 'verify', label: 'Verify', icon: '✓' },
            { id: 'analyze', label: 'Analyze', icon: '🔍' },
            { id: 'fix', label: 'Fix', icon: '🔧' },
            { id: 'complete', label: 'Complete', icon: '✨' },
        ];
        this.currentStage = null;
        this.completedStages = new Set();
    }

    /**
     * Initialize pipeline visualization
     */
    init() {
        this.render();
    }

    /**
     * Render the pipeline UI
     */
    render() {
        const container = document.getElementById('pipeline');
        container.innerHTML = '';

        this.stages.forEach((stage, index) => {
            const nodeDiv = this.createNode(stage, index);
            container.appendChild(nodeDiv);

            // Add connector between stages
            if (index < this.stages.length - 1) {
                const connector = document.createElement('div');
                connector.className = 'pipeline-connector';
                container.appendChild(connector);
            }
        });
    }

    /**
     * Create a pipeline node element
     */
    createNode(stage, index) {
        const nodeDiv = document.createElement('div');
        nodeDiv.className = 'pipeline-node';
        nodeDiv.id = `pipeline-node-${stage.id}`;

        const iconDiv = document.createElement('div');
        iconDiv.className = 'pipeline-node-icon';
        iconDiv.innerHTML = stage.icon;

        const labelDiv = document.createElement('div');
        labelDiv.className = 'pipeline-node-label';
        labelDiv.textContent = stage.label;

        nodeDiv.appendChild(iconDiv);
        nodeDiv.appendChild(labelDiv);

        return nodeDiv;
    }

    /**
     * Update pipeline progress
     */
    setStage(stageId, status = 'active') {
        // Clear previous active stage
        const allNodes = document.querySelectorAll('.pipeline-node');
        allNodes.forEach(node => {
            node.classList.remove('active', 'completed');
        });

        // Update connectors
        const connectors = document.querySelectorAll('.pipeline-connector');
        connectors.forEach((connector, index) => {
            connector.classList.remove('active');
        });

        // Set current stage
        const node = document.getElementById(`pipeline-node-${stageId}`);
        if (node) {
            node.classList.add(status);

            // Mark all previous stages as completed
            const stageIndex = this.stages.findIndex(s => s.id === stageId);
            for (let i = 0; i < stageIndex; i++) {
                const prevNode = document.getElementById(`pipeline-node-${this.stages[i].id}`);
                if (prevNode) {
                    prevNode.classList.add('completed');
                }

                // Activate connector
                if (i < stageIndex - 1) {
                    connectors[i].classList.add('active');
                }
            }

            // Activate connector to current stage
            if (stageIndex > 0) {
                connectors[stageIndex - 1].classList.add('active');
            }
        }

        this.currentStage = stageId;
    }

    /**
     * Complete the pipeline
     */
    complete() {
        this.setStage('complete', 'completed');
    }
}

// Export for use in main app
const pipelineComponent = new PipelineComponent();
