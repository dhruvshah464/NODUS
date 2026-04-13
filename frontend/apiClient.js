/**
 * NODUS - API Client
 * Handles all communication with the backend
 */

class APIClient {
    constructor(baseURL = 'http://localhost:3001') {
        this.baseURL = baseURL;
        this.timeout = 180000; // 3 minutes timeout
    }

    /**
     * Make an API request
     */
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        try {
            const response = await fetch(url, {
                method: options.method || 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers,
                },
                body: options.body ? JSON.stringify(options.body) : undefined,
                signal: controller.signal,
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(
                    errorData.message || `HTTP ${response.status}: ${response.statusText}`
                );
            }

            return await response.json();
        } catch (error) {
            clearTimeout(timeoutId);

            if (error.name === 'AbortError') {
                throw new Error('Request timeout - backend may be unresponsive');
            }

            throw error;
        }
    }

    /**
     * Check backend health
     */
    async checkHealth() {
        try {
            const response = await this.request('/health');
            return response.status === 'ok';
        } catch (error) {
            console.warn('Backend health check failed:', error);
            return false;
        }
    }

    /**
     * Run full correction pipeline
     * Main endpoint used by frontend
     */
    async runFullPipeline(config) {
        const {
            componentType = 'component',
            specification = {},
            maxIterations = 3,
            targetScore = 90,
            verbose = false,
        } = config;

        return this.request('/api/pipeline/full', {
            method: 'POST',
            body: {
                componentType,
                specification,
                maxIterations,
                targetScore,
                verbose,
            },
        });
    }

    /**
     * Generate RTL code
     */
    async generate(config) {
        const { componentType = 'component', specification = {} } = config;

        return this.request('/api/generate', {
            method: 'POST',
            body: { componentType, specification },
        });
    }

    /**
     * Verify RTL code
     */
    async verify(config) {
        const { rtl, componentType, specification } = config;

        return this.request('/api/verify', {
            method: 'POST',
            body: { rtl, componentType, specification },
        });
    }

    /**
     * Fix issues in RTL code
     */
    async fix(config) {
        const { rtl, componentType, verificationResult, iterationNumber } = config;

        return this.request('/api/fix', {
            method: 'POST',
            body: { rtl, componentType, verificationResult, iterationNumber },
        });
    }
}

// Export for use in other modules
const apiClient = new APIClient();
