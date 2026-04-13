// NODUS Core JavaScript Module
// Performance-optimized core functionality with progressive enhancement

class NODUSCore {
    constructor() {
        this.isInitialized = false;
        this.performance = {
            isLowPowerMode: false,
            hasWebGL: false,
            hasWebGPU: false,
            devicePixelRatio: window.devicePixelRatio || 1,
            reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        };
        this.modules = new Map();
        this.observers = new Map();
        
        this.init();
    }

    async init() {
        if (this.isInitialized) return;
        
        try {
            // Detect capabilities
            await this.detectCapabilities();
            
            // Initialize performance monitoring
            this.initPerformanceMonitoring();
            
            // Setup core observers
            this.setupIntersectionObserver();
            this.setupResizeObserver();
            this.setupMutationObserver();
            
            // Initialize core animations
            this.initCoreAnimations();
            
            // Setup event listeners
            this.setupEventListeners();
            
            // Progressive enhancement
            this.progressiveEnhancement();
            
            this.isInitialized = true;
            this.emit('core:initialized');
            
            console.log('🚀 NODUS Core initialized successfully');
        } catch (error) {
            console.error('❌ NODUS Core initialization failed:', error);
        }
    }

    async detectCapabilities() {
        // WebGL detection
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        this.performance.hasWebGL = !!gl;
        
        // WebGPU detection
        this.performance.hasWebGPU = 'gpu' in navigator;
        
        // Performance detection
        this.performance.isLowPowerMode = this.detectLowPowerMode();
        
        // Memory detection
        const memInfo = navigator.deviceMemory || 4;
        this.performance.deviceMemory = memInfo;
        
        // Network detection
        const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        this.performance.connectionSpeed = connection?.effectiveType || 'unknown';
        
        // CPU core detection
        this.performance.cpuCores = navigator.hardwareConcurrency || 4;
        
        console.log('📊 Device capabilities:', this.performance);
    }

    detectLowPowerMode() {
        // Battery API detection
        if ('getBattery' in navigator) {
            navigator.getBattery().then(battery => {
                if (battery.level < 0.2 || !battery.charging) {
                    this.performance.isLowPowerMode = true;
                    this.emit('performance:lowPowerMode', true);
                }
            });
        }
        
        // Performance based detection
        const deviceMemory = navigator.deviceMemory || 4;
        const cpuCores = navigator.hardwareConcurrency || 4;
        const pixelRatio = window.devicePixelRatio || 1;
        
        return deviceMemory < 4 || cpuCores < 4 || pixelRatio > 2;
    }

    initPerformanceMonitoring() {
        // Frame rate monitoring
        let frameCount = 0;
        let lastTime = performance.now();
        
        const measureFrameRate = () => {
            frameCount++;
            const currentTime = performance.now();
            
            if (currentTime - lastTime >= 1000) {
                const fps = Math.round((frameCount * 1000) / (currentTime - lastTime));
                
                if (fps < 30 && !this.performance.isLowPowerMode) {
                    this.performance.isLowPowerMode = true;
                    this.emit('performance:lowPowerMode', true);
                    console.warn('⚡ Low performance detected, enabling power saving mode');
                }
                
                frameCount = 0;
                lastTime = currentTime;
            }
            
            if (!this.performance.reducedMotion) {
                requestAnimationFrame(measureFrameRate);
            }
        };
        
        requestAnimationFrame(measureFrameRate);
    }

    setupIntersectionObserver() {
        // Scroll reveal observer
        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                    
                    // Trigger text animations
                    if (entry.target.hasAttribute('data-text-animation')) {
                        entry.target.classList.add('animated');
                    }
                    
                    // Trigger counter animations
                    if (entry.target.hasAttribute('data-counter')) {
                        this.animateCounter(entry.target);
                    }
                    
                    revealObserver.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        });

        // Observe scroll reveal elements
        document.querySelectorAll('[data-scroll-reveal]').forEach(el => {
            revealObserver.observe(el);
        });

        // Observe text animation elements
        document.querySelectorAll('[data-text-animation]').forEach(el => {
            revealObserver.observe(el);
        });

        // Observe counter elements
        document.querySelectorAll('[data-counter]').forEach(el => {
            revealObserver.observe(el);
        });

        this.observers.set('reveal', revealObserver);
    }

    setupResizeObserver() {
        if ('ResizeObserver' in window) {
            const resizeObserver = new ResizeObserver(entries => {
                entries.forEach(entry => {
                    this.emit('resize:element', {
                        element: entry.target,
                        size: entry.contentRect
                    });
                });
            });

            // Observe hero container for responsive adjustments
            const heroContainer = document.querySelector('.hero-container');
            if (heroContainer) {
                resizeObserver.observe(heroContainer);
            }

            this.observers.set('resize', resizeObserver);
        }
    }

    setupMutationObserver() {
        const mutationObserver = new MutationObserver(mutations => {
            mutations.forEach(mutation => {
                if (mutation.type === 'childList') {
                    mutation.addedNodes.forEach(node => {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            this.initializeNewElement(node);
                        }
                    });
                }
            });
        });

        mutationObserver.observe(document.body, {
            childList: true,
            subtree: true
        });

        this.observers.set('mutation', mutationObserver);
    }

    initializeNewElement(element) {
        // Initialize scroll reveal for new elements
        if (element.hasAttribute('data-scroll-reveal')) {
            this.observers.get('reveal')?.observe(element);
        }

        // Initialize 3D effects for new elements
        if (element.classList.contains('card-3d')) {
            this.init3DCard(element);
        }

        // Initialize ripple effects for new buttons
        if (element.hasAttribute('data-ripple')) {
            this.initRippleEffect(element);
        }
    }

    initCoreAnimations() {
        // Initialize text animations
        setTimeout(() => {
            document.querySelectorAll('[data-text-animation]').forEach(el => {
                if (this.isElementInViewport(el)) {
                    el.classList.add('animated');
                }
            });
        }, 100);

        // Initialize 3D cards
        document.querySelectorAll('.card-3d').forEach(card => {
            this.init3DCard(card);
        });

        // Initialize ripple effects
        document.querySelectorAll('[data-ripple]').forEach(button => {
            this.initRippleEffect(button);
        });

        // Initialize magnetic hover effects
        this.initMagneticHover();
    }

    init3DCard(card) {
        if (this.performance.isLowPowerMode || this.performance.reducedMotion) {
            return;
        }

        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            
            const rotateX = (y - centerY) / 10;
            const rotateY = (centerX - x) / 10;
            
            card.style.transform = `translateZ(20px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = '';
        });
    }

    initRippleEffect(element) {
        element.addEventListener('click', (e) => {
            const ripple = document.createElement('span');
            const rect = element.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;
            
            ripple.className = 'ripple';
            ripple.style.cssText = `
                width: ${size}px;
                height: ${size}px;
                left: ${x}px;
                top: ${y}px;
            `;
            
            element.appendChild(ripple);
            
            setTimeout(() => {
                ripple.remove();
            }, 600);
        });
    }

    initMagneticHover() {
        if (this.performance.isLowPowerMode || this.performance.reducedMotion) {
            return;
        }

        document.querySelectorAll('.magnetic-hover').forEach(element => {
            element.addEventListener('mousemove', (e) => {
                const rect = element.getBoundingClientRect();
                const x = e.clientX - rect.left - rect.width / 2;
                const y = e.clientY - rect.top - rect.height / 2;
                
                const maxMove = 10;
                const moveX = (x / rect.width) * maxMove;
                const moveY = (y / rect.height) * maxMove;
                
                element.style.setProperty('--mouse-x', `${moveX}px`);
                element.style.setProperty('--mouse-y', `${moveY}px`);
            });

            element.addEventListener('mouseleave', () => {
                element.style.setProperty('--mouse-x', '0px');
                element.style.setProperty('--mouse-y', '0px');
            });
        });
    }

    animateCounter(element) {
        const target = parseInt(element.getAttribute('data-counter'));
        const duration = 2000;
        const start = performance.now();
        
        const updateCounter = (currentTime) => {
            const elapsed = currentTime - start;
            const progress = Math.min(elapsed / duration, 1);
            const current = Math.floor(target * this.easeOutCubic(progress));
            
            if (target >= 1000000) {
                element.textContent = (current / 1000000).toFixed(1) + 'M+';
            } else if (target >= 1000) {
                element.textContent = (current / 1000).toFixed(0) + 'K+';
            } else {
                element.textContent = current + '+';
            }
            
            if (progress < 1) {
                requestAnimationFrame(updateCounter);
            }
        };
        
        requestAnimationFrame(updateCounter);
    }

    easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    }

    isElementInViewport(element) {
        const rect = element.getBoundingClientRect();
        return (
            rect.top >= 0 &&
            rect.left >= 0 &&
            rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
            rect.right <= (window.innerWidth || document.documentElement.clientWidth)
        );
    }

    setupEventListeners() {
        // Window events
        window.addEventListener('resize', this.throttle(() => {
            this.emit('resize', {
                width: window.innerWidth,
                height: window.innerHeight
            });
        }, 100));

        window.addEventListener('scroll', this.throttle(() => {
            this.emit('scroll', {
                scrollY: window.scrollY,
                scrollX: window.scrollX
            });
        }, 16));

        // Visibility change
        document.addEventListener('visibilitychange', () => {
            this.emit('visibility:change', {
                hidden: document.hidden
            });
        });

        // Page lifecycle
        window.addEventListener('beforeunload', () => {
            this.cleanup();
        });

        // Reduced motion preference change
        const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        mediaQuery.addListener((e) => {
            this.performance.reducedMotion = e.matches;
            this.emit('performance:reducedMotion', e.matches);
        });
    }

    progressiveEnhancement() {
        // Enhanced features for capable devices
        if (this.performance.hasWebGL && !this.performance.isLowPowerMode) {
            this.loadModule('webgl-effects');
        }

        if (this.performance.deviceMemory >= 4 && !this.performance.isLowPowerMode) {
            this.loadModule('3d-animations');
        }

        // Always load performance module
        this.loadModule('performance');
    }

    async loadModule(moduleName) {
        if (this.modules.has(moduleName)) {
            return this.modules.get(moduleName);
        }

        try {
            const module = await import(`./modules/${moduleName}.js`);
            this.modules.set(moduleName, module);
            
            if (module.default && typeof module.default.init === 'function') {
                await module.default.init(this);
            }
            
            this.emit(`module:loaded:${moduleName}`, module);
            return module;
        } catch (error) {
            console.warn(`⚠️ Failed to load module ${moduleName}:`, error);
            return null;
        }
    }

    // Event system
    emit(eventName, data = null) {
        const event = new CustomEvent(`nodus:${eventName}`, {
            detail: data
        });
        document.dispatchEvent(event);
    }

    on(eventName, callback) {
        document.addEventListener(`nodus:${eventName}`, callback);
    }

    off(eventName, callback) {
        document.removeEventListener(`nodus:${eventName}`, callback);
    }

    // Utility functions
    throttle(func, delay) {
        let timeoutId;
        let lastExecTime = 0;
        return function (...args) {
            const currentTime = Date.now();
            if (currentTime - lastExecTime > delay) {
                func.apply(this, args);
                lastExecTime = currentTime;
            } else {
                clearTimeout(timeoutId);
                timeoutId = setTimeout(() => func.apply(this, args), delay);
            }
        };
    }

    debounce(func, delay) {
        let timeoutId;
        return function (...args) {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => func.apply(this, args), delay);
        };
    }

    // Performance utilities
    scheduleWork(callback, priority = 'normal') {
        if ('scheduler' in window && 'postTask' in scheduler) {
            return scheduler.postTask(callback, { priority });
        } else if ('requestIdleCallback' in window && priority === 'low') {
            return requestIdleCallback(callback);
        } else {
            return setTimeout(callback, 0);
        }
    }

    measurePerformance(name, fn) {
        const start = performance.now();
        const result = fn();
        const end = performance.now();
        
        console.log(`⏱️ ${name}: ${(end - start).toFixed(2)}ms`);
        
        if (end - start > 16) {
            console.warn(`🐌 Slow operation detected: ${name}`);
        }
        
        return result;
    }

    // Cleanup
    cleanup() {
        // Clean up observers
        this.observers.forEach(observer => {
            observer.disconnect();
        });
        
        // Clean up modules
        this.modules.forEach(module => {
            if (module.default && typeof module.default.cleanup === 'function') {
                module.default.cleanup();
            }
        });
        
        this.emit('core:cleanup');
    }

    // API
    get isReady() {
        return this.isInitialized;
    }

    get capabilities() {
        return { ...this.performance };
    }

    getModule(name) {
        return this.modules.get(name);
    }
}

// Initialize NODUS Core
const nodus = new NODUSCore();

// Global API
window.NODUS = nodus;

// Export for modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = NODUSCore;
}
