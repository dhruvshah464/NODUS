/**
 * NODUS - Trust Score Dashboard Component
 * Displays verification results with animated metrics
 */

class TrustScoreComponent {
    constructor() {
        this.score = 0;
        this.metrics = {
            syntax: 0,
            logic: 0,
            constraints: 0,
            coverage: 0,
        };
    }

    /**
     * Get rating based on score
     */
    getRating(score) {
        if (score >= 90) return 'EXCELLENT';
        if (score >= 80) return 'GOOD';
        if (score >= 70) return 'ACCEPTABLE';
        if (score >= 50) return 'POOR';
        return 'CRITICAL';
    }

    /**
     * Get CSS class for rating
     */
    getRatingClass(score) {
        if (score >= 90) return 'excellent';
        if (score >= 80) return 'good';
        if (score >= 70) return 'acceptable';
        if (score >= 50) return 'warning';
        return 'error';
    }

    /**
     * Update trust score display
     */
    update(trustScore, metrics = {}) {
        this.score = trustScore.score || 0;
        this.metrics = {
            syntax: metrics.syntax || 0,
            logic: metrics.logic || 0,
            constraints: metrics.constraints || 0,
            coverage: metrics.coverage || 0,
        };

        this.render();
    }

    /**
     * Animate score counter
     */
    animateCounter(element, targetValue) {
        const duration = 1000;
        const startTime = Date.now();
        const startValue = 0;

        const animate = () => {
            const now = Date.now();
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);

            const currentValue = Math.floor(startValue + (targetValue - startValue) * progress);
            element.textContent = currentValue;

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        animate();
    }

    /**
     * Render the score display
     */
    render() {
        // Update score value with animation
        const scoreElement = document.getElementById('scoreValue');
        this.animateCounter(scoreElement, this.score);

        // Update rating
        const ratingElement = document.getElementById('scoreRating');
        ratingElement.textContent = this.getRating(this.score);
        ratingElement.className = `score-rating ${this.getRatingClass(this.score)}`;

        // Update metric bars
        this.updateMetricBar('syntax', this.metrics.syntax);
        this.updateMetricBar('logic', this.metrics.logic);
        this.updateMetricBar('constraints', this.metrics.constraints);
        this.updateMetricBar('coverage', this.metrics.coverage);
    }

    /**
     * Update individual metric bar
     */
    updateMetricBar(metricName, value) {
        const fillElement = document.getElementById(`${metricName}Score`);
        const valueElement = document.getElementById(`${metricName}Value`);

        if (fillElement) {
            // Animate bar width
            setTimeout(() => {
                fillElement.style.width = `${value}%`;
            }, 100);
        }

        if (valueElement) {
            valueElement.textContent = `${Math.round(value)}%`;
        }
    }

    /**
     * Show results in a modal or section
     */
    display() {
        const container = document.getElementById('trustScoreContainer');
        if (container) {
            container.classList.remove('hidden');
            setTimeout(() => {
                container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }, 100);
        }
    }

    /**
     * Hide results
     */
    hide() {
        const container = document.getElementById('trustScoreContainer');
        if (container) {
            container.classList.add('hidden');
        }
    }
}

// Export for use in main app
const trustScoreComponent = new TrustScoreComponent();
