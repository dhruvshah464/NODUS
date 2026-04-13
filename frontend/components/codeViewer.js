/**
 * NODUS - Code Viewer Component
 * Displays RTL code with syntax highlighting
 */

class CodeViewerComponent {
    constructor() {
        this.currentCode = '';
        this.initialCode = '';
        this.currentTab = 'final';
    }

    /**
     * Initialize code viewer
     */
    init() {
        // Setup tab switching
        const tabs = document.querySelectorAll('.code-tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });

        // Setup copy button
        const copyBtn = document.getElementById('copyCodeBtn');
        if (copyBtn) {
            copyBtn.addEventListener('click', () => this.copyCode());
        }

        // Setup download button
        const downloadBtn = document.getElementById('downloadCodeBtn');
        if (downloadBtn) {
            downloadBtn.addEventListener('click', () => this.downloadCode());
        }
    }

    /**
     * Update code display
     */
    updateCode(code, initialCode = null) {
        this.currentCode = code;
        if (initialCode) {
            this.initialCode = initialCode;
        }

        this.display();
    }

    /**
     * Display code with syntax highlighting
     */
    display() {
        const codeElement = document.getElementById('codeContent');
        if (!codeElement) return;

        let displayCode = this.currentCode;

        // Show appropriate version based on tab
        if (this.currentTab === 'diff' && this.initialCode) {
            // For diff view, show differences
            displayCode = this.generateDiffView();
        }

        // Set code content
        codeElement.textContent = displayCode;

        // Apply syntax highlighting
        hljs.highlightElement(codeElement);

        // Show code viewer
        this.showContainer();
    }

    /**
     * Generate a simple diff view
     */
    generateDiffView() {
        if (!this.initialCode) {
            return this.currentCode;
        }

        const initialLines = this.initialCode.split('\n');
        const currentLines = this.currentCode.split('\n');

        const diff = [];
        const maxLength = Math.max(initialLines.length, currentLines.length);

        for (let i = 0; i < maxLength; i++) {
            const initial = initialLines[i] || '';
            const current = currentLines[i] || '';

            if (initial !== current) {
                if (initial) {
                    diff.push(`- ${initial}`);
                }
                if (current) {
                    diff.push(`+ ${current}`);
                }
            } else if (initial) {
                diff.push(`  ${initial}`);
            }
        }

        return diff.join('\n');
    }

    /**
     * Switch between code tabs
     */
    switchTab(tabName) {
        this.currentTab = tabName;

        // Update tab buttons
        const tabs = document.querySelectorAll('.code-tab');
        tabs.forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.tab === tabName) {
                tab.classList.add('active');
            }
        });

        // Update display
        this.display();
    }

    /**
     * Copy code to clipboard
     */
    async copyCode() {
        try {
            await navigator.clipboard.writeText(this.currentCode);

            const btn = document.getElementById('copyCodeBtn');
            const originalText = btn.textContent;
            btn.textContent = '✓';

            setTimeout(() => {
                btn.textContent = originalText;
            }, 2000);
        } catch (error) {
            console.error('Failed to copy code:', error);
        }
    }

    /**
     * Download code as file
     */
    downloadCode() {
        const element = document.createElement('a');
        element.setAttribute(
            'href',
            'data:text/plain;charset=utf-8,' + encodeURIComponent(this.currentCode)
        );
        element.setAttribute('download', 'generated_rtl.v');
        element.style.display = 'none';

        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);
    }

    /**
     * Show code container
     */
    showContainer() {
        const container = document.getElementById('codeViewerContainer');
        if (container) {
            container.classList.remove('hidden');
            setTimeout(() => {
                container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }, 100);
        }
    }

    /**
     * Hide code container
     */
    hideContainer() {
        const container = document.getElementById('codeViewerContainer');
        if (container) {
            container.classList.add('hidden');
        }
    }
}

// Export for use in main app
const codeViewerComponent = new CodeViewerComponent();
