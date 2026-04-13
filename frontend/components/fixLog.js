/**
 * NODUS - Auto-Fix Log Component
 * Displays fixes applied during each iteration
 */

class FixLogComponent {
    constructor() {
        this.fixLog = [];
    }

    /**
     * Add iteration to fix log
     */
    addIteration(iterationNumber, fixes) {
        this.fixLog.push({
            iteration: iterationNumber,
            fixes: fixes,
            timestamp: Date.now(),
        });

        this.render();
    }

    /**
     * Clear fix log
     */
    clear() {
        this.fixLog = [];
        this.render();
    }

    /**
     * Render the fix log
     */
    render() {
        const container = document.getElementById('fixLog');
        if (!container) return;

        container.innerHTML = '';

        this.fixLog.forEach((entry, index) => {
            const iterationDiv = this.createIterationElement(entry);
            container.appendChild(iterationDiv);
        });

        this.showContainer();
    }

    /**
     * Create iteration element
     */
    createIterationElement(entry) {
        const div = document.createElement('div');
        div.className = 'fix-iteration';

        // Header
        const headerDiv = document.createElement('div');
        headerDiv.className = 'fix-iteration-header';
        headerDiv.innerHTML = `Iteration ${entry.iteration}`;

        // Fixes list
        const listDiv = document.createElement('div');
        listDiv.className = 'fix-list';

        if (entry.fixes && entry.fixes.length > 0) {
            entry.fixes.forEach(fix => {
                const fixDiv = this.createFixElement(fix);
                listDiv.appendChild(fixDiv);
            });
        } else {
            const noFixDiv = document.createElement('div');
            noFixDiv.className = 'fix-item';
            noFixDiv.innerHTML = '<div class="fix-item-icon">✓</div><div class="fix-item-content"><div class="fix-item-issue">No issues found</div></div>';
            listDiv.appendChild(noFixDiv);
        }

        div.appendChild(headerDiv);
        div.appendChild(listDiv);

        return div;
    }

    /**
     * Create fix element with enhanced WHY + IMPACT + CONFIDENCE
     */
    createFixElement(fix) {
        const div = document.createElement('div');
        div.className = 'fix-item';

        // Icon
        const icon = document.createElement('div');
        icon.className = 'fix-item-icon';
        icon.textContent = '🔧';

        // Content container
        const content = document.createElement('div');
        content.className = 'fix-item-content';

        // Issue (problem)
        const issue = document.createElement('div');
        issue.className = 'fix-item-issue';
        issue.textContent = fix.issue || 'Unknown issue';

        // Why (engineering reasoning)
        if (fix.why) {
            const why = document.createElement('div');
            why.className = 'fix-item-why';
            why.innerHTML = `<span class="fix-label">🧠 Why:</span> ${fix.why}`;
            content.appendChild(why);
        }

        // Impact (quantified improvement)
        if (fix.impact) {
            const impact = document.createElement('div');
            impact.className = 'fix-item-impact';
            impact.innerHTML = `<span class="fix-label">📈 Impact:</span> <span class="impact-value">${fix.impact}</span>`;
            content.appendChild(impact);
        }

        // Confidence badge
        if (fix.confidence) {
            const confidence = document.createElement('div');
            confidence.className = `fix-item-confidence confidence-${fix.confidence.toLowerCase()}`;
            confidence.textContent = `${fix.confidence} Confidence`;
            content.appendChild(confidence);
        }

        content.insertBefore(issue, content.firstChild);
        div.appendChild(icon);
        div.appendChild(content);

        return div;
    }

    /**
     * Show fix log container
     */
    showContainer() {
        const container = document.getElementById('fixLogContainer');
        if (container) {
            container.classList.remove('hidden');
        }
    }

    /**
     * Hide fix log container
     */
    hideContainer() {
        const container = document.getElementById('fixLogContainer');
        if (container) {
            container.classList.add('hidden');
        }
    }
}

// Export for use in main app
const fixLogComponent = new FixLogComponent();
