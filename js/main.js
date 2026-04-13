// NODUS Website JavaScript
// Modern ES6+ with advanced animations and interactions

class NODUSWebsite {
    constructor() {
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.initializeAnimations();
        this.setupParticleSystem();
        this.setupScrollEffects();
        this.setupCodeEditor();
        this.setupNavigation();
        this.setupFormHandlers();
        this.initializeCounters();
        this.setupCopyButtons();
    }

    setupEventListeners() {
        // Wait for DOM to be fully loaded
        document.addEventListener('DOMContentLoaded', () => {
            console.log('NODUS Website initialized');
        });

        // Window resize handler
        window.addEventListener('resize', this.handleResize.bind(this));
        
        // Scroll handler with throttling
        window.addEventListener('scroll', this.throttle(this.handleScroll.bind(this), 16));
    }

    // Utility: Throttle function for performance
    throttle(func, delay) {
        let timeoutId;
        let lastExecTime = 0;
        return function(...args) {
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

    // Particle System for Hero Background
    setupParticleSystem() {
        const particleContainer = document.getElementById('particleSystem');
        if (!particleContainer) return;

        const particles = [];
        const particleCount = 50;

        // Create particle canvas
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        particleContainer.appendChild(canvas);

        // Set canvas size
        const resizeCanvas = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        // Particle class
        class Particle {
            constructor() {
                this.reset();
            }

            reset() {
                this.x = Math.random() * canvas.width;
                this.y = Math.random() * canvas.height;
                this.vx = (Math.random() - 0.5) * 0.5;
                this.vy = (Math.random() - 0.5) * 0.5;
                this.life = Math.random() * 100 + 100;
                this.maxLife = this.life;
                this.size = Math.random() * 2 + 1;
            }

            update() {
                this.x += this.vx;
                this.y += this.vy;
                this.life--;

                // Wrap around edges
                if (this.x < 0) this.x = canvas.width;
                if (this.x > canvas.width) this.x = 0;
                if (this.y < 0) this.y = canvas.height;
                if (this.y > canvas.height) this.y = 0;

                // Reset when life ends
                if (this.life <= 0) {
                    this.reset();
                }
            }

            draw() {
                const alpha = this.life / this.maxLife;
                ctx.save();
                ctx.globalAlpha = alpha * 0.5;
                
                // Create gradient for particle
                const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
                gradient.addColorStop(0, '#00d4ff');
                gradient.addColorStop(1, 'transparent');
                
                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }

        // Initialize particles
        for (let i = 0; i < particleCount; i++) {
            particles.push(new Particle());
        }

        // Animation loop
        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            particles.forEach(particle => {
                particle.update();
                particle.draw();
            });

            // Draw connections between nearby particles
            this.drawConnections(ctx, particles);
            
            requestAnimationFrame(animate);
        };
        animate();
    }

    drawConnections(ctx, particles) {
        const maxDistance = 100;
        
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                if (distance < maxDistance) {
                    const alpha = (1 - distance / maxDistance) * 0.2;
                    ctx.save();
                    ctx.globalAlpha = alpha;
                    ctx.strokeStyle = '#4a9eff';
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.stroke();
                    ctx.restore();
                }
            }
        }
    }

    // Circuit Pattern Animation
    initializeAnimations() {
        // Animate circuit traces in hero chip
        this.animateCircuitTraces();
        
        // Animate feature cards on scroll
        this.setupScrollAnimations();
        
        // Animate workflow steps
        this.animateWorkflowSteps();
        
        // Animate statistics counters
        this.setupCounterAnimations();
    }

    animateCircuitTraces() {
        const circuitTraces = document.querySelectorAll('.circuit-traces path');
        circuitTraces.forEach((path, index) => {
            const length = path.getTotalLength();
            path.style.strokeDasharray = length;
            path.style.strokeDashoffset = length;
            
            setTimeout(() => {
                path.style.transition = 'stroke-dashoffset 2s ease-in-out';
                path.style.strokeDashoffset = 0;
            }, index * 300);
        });
    }

    setupScrollAnimations() {
        // Intersection Observer for scroll animations
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animate-in');
                }
            });
        }, observerOptions);

        // Observe elements with animation data attributes
        document.querySelectorAll('[data-aos]').forEach(el => {
            observer.observe(el);
        });

        // Add CSS class for animations
        this.addAnimationStyles();
    }

    addAnimationStyles() {
        const style = document.createElement('style');
        style.textContent = `
            [data-aos] {
                opacity: 0;
                transform: translateY(30px);
                transition: all 0.6s ease-out;
            }
            [data-aos].animate-in {
                opacity: 1;
                transform: translateY(0);
            }
            [data-aos="fade-up"] {
                transform: translateY(30px);
            }
            [data-aos="fade-left"] {
                transform: translateX(-30px);
            }
            [data-aos="fade-right"] {
                transform: translateX(30px);
            }
            [data-aos="zoom-in"] {
                transform: scale(0.9);
            }
            [data-aos].animate-in {
                transform: translateY(0) translateX(0) scale(1);
            }
        `;
        document.head.appendChild(style);
    }

    animateWorkflowSteps() {
        const steps = document.querySelectorAll('.workflow-step');
        steps.forEach((step, index) => {
            step.style.animationDelay = `${index * 0.2}s`;
        });
    }

    // Navigation functionality
    setupNavigation() {
        const navToggle = document.getElementById('navToggle');
        const navMenu = document.getElementById('navMenu');
        const navLinks = document.querySelectorAll('.nav-link');

        // Mobile menu toggle
        if (navToggle && navMenu) {
            navToggle.addEventListener('click', () => {
                navToggle.classList.toggle('active');
                navMenu.classList.toggle('active');
            });
        }

        // Smooth scrolling for navigation links
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                const href = link.getAttribute('href');
                if (href.startsWith('#')) {
                    e.preventDefault();
                    const target = document.querySelector(href);
                    if (target) {
                        this.smoothScrollTo(target);
                        // Close mobile menu if open
                        navMenu.classList.remove('active');
                        navToggle.classList.remove('active');
                    }
                }
            });
        });

        // Navbar background on scroll
        this.setupNavbarScroll();
    }

    setupNavbarScroll() {
        const navbar = document.querySelector('.navbar');
        window.addEventListener('scroll', () => {
            if (window.scrollY > 100) {
                navbar.style.background = 'rgba(13, 17, 23, 0.98)';
                navbar.style.backdropFilter = 'blur(20px)';
            } else {
                navbar.style.background = 'rgba(13, 17, 23, 0.95)';
                navbar.style.backdropFilter = 'blur(10px)';
            }
        });
    }

    smoothScrollTo(target) {
        const targetPosition = target.offsetTop - 80; // Account for navbar height
        const startPosition = window.pageYOffset;
        const distance = targetPosition - startPosition;
        const duration = 1000;
        let start = null;

        const animation = (currentTime) => {
            if (start === null) start = currentTime;
            const timeElapsed = currentTime - start;
            const run = this.easeInOutCubic(timeElapsed, startPosition, distance, duration);
            window.scrollTo(0, run);
            if (timeElapsed < duration) requestAnimationFrame(animation);
        };

        requestAnimationFrame(animation);
    }

    easeInOutCubic(t, b, c, d) {
        t /= d / 2;
        if (t < 1) return c / 2 * t * t * t + b;
        t -= 2;
        return c / 2 * (t * t * t + 2) + b;
    }

    // Code Editor functionality
    setupCodeEditor() {
        const tabs = document.querySelectorAll('.tab');
        const tabContents = document.querySelectorAll('.tab-content');
        const runButton = document.getElementById('runSimulation');

        // Tab switching
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const targetTab = tab.getAttribute('data-tab');
                
                // Remove active class from all tabs and contents
                tabs.forEach(t => t.classList.remove('active'));
                tabContents.forEach(content => content.classList.remove('active'));
                
                // Add active class to clicked tab and corresponding content
                tab.classList.add('active');
                const targetContent = document.getElementById(`${targetTab}-content`);
                if (targetContent) {
                    targetContent.classList.add('active');
                }
            });
        });

        // Simulation runner
        if (runButton) {
            runButton.addEventListener('click', () => {
                this.runSimulation();
            });
        }

        // Syntax highlighting for code blocks
        this.setupSyntaxHighlighting();
    }

    runSimulation() {
        const statusElement = document.getElementById('simulationStatus');
        const logContent = document.getElementById('logContent');
        const waveformSvg = document.querySelector('.waveform-svg');

        if (!statusElement || !logContent) return;

        // Update status
        statusElement.innerHTML = `
            <span class="status-indicator" style="background: #d29922;"></span>
            <span class="status-text">Running...</span>
        `;

        // Clear log
        logContent.innerHTML = '';

        // Simulate compilation and execution
        const logs = [
            { time: '0ns', message: 'Compilation started...' },
            { time: '5ns', message: 'Parsing Verilog files...' },
            { time: '10ns', message: 'Building simulation model...' },
            { time: '15ns', message: 'Starting simulation...' },
            { time: '20ns', message: 'Reset asserted' },
            { time: '30ns', message: 'Reset deasserted' },
            { time: '40ns', message: 'Counter incremented to 1' },
            { time: '50ns', message: 'Counter incremented to 2' },
            { time: '60ns', message: 'Counter incremented to 3' },
            { time: '70ns', message: 'Simulation completed successfully' }
        ];

        // Animate log entries
        logs.forEach((log, index) => {
            setTimeout(() => {
                const logEntry = document.createElement('div');
                logEntry.className = 'log-entry';
                logEntry.innerHTML = `
                    <span class="log-time">${log.time}:</span>
                    <span class="log-message">${log.message}</span>
                `;
                logContent.appendChild(logEntry);
                logContent.scrollTop = logContent.scrollHeight;
            }, index * 200);
        });

        // Animate waveform
        setTimeout(() => {
            this.animateWaveform(waveformSvg);
        }, 1000);

        // Update final status
        setTimeout(() => {
            statusElement.innerHTML = `
                <span class="status-indicator" style="background: #238636;"></span>
                <span class="status-text">Completed</span>
            `;
        }, logs.length * 200);
    }

    animateWaveform(svg) {
        if (!svg) return;

        const paths = svg.querySelectorAll('path');
        paths.forEach((path, index) => {
            const length = path.getTotalLength();
            path.style.strokeDasharray = length;
            path.style.strokeDashoffset = length;
            
            setTimeout(() => {
                path.style.transition = 'stroke-dashoffset 1.5s ease-in-out';
                path.style.strokeDashoffset = 0;
            }, index * 100);
        });
    }

    setupSyntaxHighlighting() {
        // Basic syntax highlighting for Verilog
        const codeBlocks = document.querySelectorAll('.verilog');
        
        codeBlocks.forEach(block => {
            let html = block.innerHTML;
            
            // Keywords
            html = html.replace(/\b(module|endmodule|input|output|reg|wire|always|begin|end|if|else|posedge|negedge)\b/g, 
                '<span style="color: #4a9eff; font-weight: 600;">$1</span>');
            
            // Comments
            html = html.replace(/(\/\/.*$)/gm, '<span style="color: #6e7681; font-style: italic;">$1</span>');
            
            // Strings
            html = html.replace(/(".*?")/g, '<span style="color: #00d4ff;">$1</span>');
            
            // Numbers
            html = html.replace(/\b(\d+('b[01]+|'h[0-9a-fA-F]+|'d\d+)?)\b/g, 
                '<span style="color: #c0c0c0;">$1</span>');
            
            block.innerHTML = html;
        });
    }

    // Counter animations for statistics
    setupCounterAnimations() {
        const counters = document.querySelectorAll('.stat-number');
        
        const animateCounter = (counter) => {
            const target = parseInt(counter.textContent.replace(/[^\d]/g, ''));
            const duration = 2000;
            const start = Date.now();
            const suffix = counter.textContent.replace(/[\d]/g, '');
            
            const updateCounter = () => {
                const elapsed = Date.now() - start;
                const progress = Math.min(elapsed / duration, 1);
                const current = Math.floor(target * this.easeOutCubic(progress));
                
                counter.textContent = current + suffix;
                
                if (progress < 1) {
                    requestAnimationFrame(updateCounter);
                }
            };
            
            updateCounter();
        };

        // Trigger animation when counters come into view
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    animateCounter(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        });

        counters.forEach(counter => observer.observe(counter));
    }

    easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    }

    initializeCounters() {
        // This will be called when counters become visible
        // Implementation is in setupCounterAnimations
    }

    // Copy to clipboard functionality
    setupCopyButtons() {
        const copyButtons = document.querySelectorAll('.copy-btn');
        
        copyButtons.forEach(button => {
            button.addEventListener('click', async () => {
                const targetId = button.getAttribute('data-copy');
                const targetElement = document.getElementById(targetId);
                
                if (targetElement) {
                    const text = targetElement.textContent;
                    
                    try {
                        await navigator.clipboard.writeText(text);
                        
                        // Visual feedback
                        const originalIcon = button.innerHTML;
                        button.innerHTML = '<i class="fas fa-check"></i>';
                        button.style.color = '#238636';
                        
                        setTimeout(() => {
                            button.innerHTML = originalIcon;
                            button.style.color = '';
                        }, 2000);
                        
                    } catch (err) {
                        console.error('Failed to copy text: ', err);
                        
                        // Fallback for older browsers
                        const textArea = document.createElement('textarea');
                        textArea.value = text;
                        document.body.appendChild(textArea);
                        textArea.select();
                        document.execCommand('copy');
                        document.body.removeChild(textArea);
                        
                        // Visual feedback
                        button.innerHTML = '<i class="fas fa-check"></i>';
                        setTimeout(() => {
                            button.innerHTML = '<i class="fas fa-copy"></i>';
                        }, 2000);
                    }
                }
            });
        });
    }

    // Form handlers
    setupFormHandlers() {
        // Newsletter signup
        const newsletterForm = document.querySelector('.newsletter-form');
        if (newsletterForm) {
            newsletterForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleNewsletterSignup(newsletterForm);
            });
        }

        // CTA buttons
        const getStartedBtn = document.getElementById('getStartedBtn');
        const requestDemoBtn = document.getElementById('requestDemoBtn');

        if (getStartedBtn) {
            getStartedBtn.addEventListener('click', () => {
                this.handleGetStarted();
            });
        }

        if (requestDemoBtn) {
            requestDemoBtn.addEventListener('click', () => {
                this.handleRequestDemo();
            });
        }
    }

    handleNewsletterSignup(form) {
        const input = form.querySelector('.newsletter-input');
        const button = form.querySelector('.newsletter-btn');
        
        if (!input.value || !this.isValidEmail(input.value)) {
            this.showNotification('Please enter a valid email address', 'error');
            return;
        }

        // Simulate API call
        button.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        button.disabled = true;

        setTimeout(() => {
            this.showNotification('Successfully subscribed to newsletter!', 'success');
            input.value = '';
            button.innerHTML = '<i class="fas fa-arrow-right"></i>';
            button.disabled = false;
        }, 1500);
    }

    handleGetStarted() {
        // Simulate account creation flow
        this.showNotification('Redirecting to sign up...', 'info');
        
        // In a real application, this would redirect to sign up page
        setTimeout(() => {
            window.open('https://app.nodus.dev/signup', '_blank');
        }, 1000);
    }

    handleRequestDemo() {
        // Simulate demo request
        this.showNotification('Demo request submitted!', 'success');
        
        // In a real application, this would open a demo scheduling modal
        setTimeout(() => {
            window.open('https://calendly.com/nodus-demo', '_blank');
        }, 1000);
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <i class="fas fa-${this.getNotificationIcon(type)}"></i>
            <span>${message}</span>
            <button class="notification-close">
                <i class="fas fa-times"></i>
            </button>
        `;

        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: var(--radius-lg);
            padding: var(--spacing-md) var(--spacing-lg);
            color: var(--text-primary);
            display: flex;
            align-items: center;
            gap: var(--spacing-sm);
            z-index: 10000;
            transform: translateX(100%);
            transition: transform 0.3s ease-in-out;
            box-shadow: var(--shadow-xl);
            min-width: 300px;
        `;

        // Type-specific styles
        if (type === 'success') {
            notification.style.borderColor = '#238636';
        } else if (type === 'error') {
            notification.style.borderColor = '#da3633';
        } else if (type === 'warning') {
            notification.style.borderColor = '#d29922';
        } else {
            notification.style.borderColor = '#4a9eff';
        }

        document.body.appendChild(notification);

        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);

        // Close button functionality
        const closeBtn = notification.querySelector('.notification-close');
        closeBtn.addEventListener('click', () => {
            this.closeNotification(notification);
        });

        // Auto close after 5 seconds
        setTimeout(() => {
            this.closeNotification(notification);
        }, 5000);
    }

    getNotificationIcon(type) {
        switch (type) {
            case 'success': return 'check-circle';
            case 'error': return 'exclamation-circle';
            case 'warning': return 'exclamation-triangle';
            default: return 'info-circle';
        }
    }

    closeNotification(notification) {
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }

    // Scroll effects
    setupScrollEffects() {
        // Parallax effect for hero section
        window.addEventListener('scroll', () => {
            const scrolled = window.pageYOffset;
            const heroBackground = document.querySelector('.hero-background');
            const heroContent = document.querySelector('.hero-content');
            
            if (heroBackground) {
                heroBackground.style.transform = `translateY(${scrolled * 0.5}px)`;
            }
            
            if (heroContent) {
                heroContent.style.transform = `translateY(${scrolled * 0.1}px)`;
            }
        });

        // Progress indicator
        this.setupScrollProgress();
    }

    setupScrollProgress() {
        // Create progress bar
        const progressBar = document.createElement('div');
        progressBar.className = 'scroll-progress';
        progressBar.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 0%;
            height: 3px;
            background: linear-gradient(90deg, var(--accent-cyan), var(--accent-blue));
            z-index: 10001;
            transition: width 0.1s ease-out;
        `;
        document.body.appendChild(progressBar);

        // Update progress on scroll
        window.addEventListener('scroll', () => {
            const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
            const scrolled = window.pageYOffset;
            const progress = (scrolled / scrollHeight) * 100;
            progressBar.style.width = `${progress}%`;
        });
    }

    // Handle window resize
    handleResize() {
        // Update particle system canvas size
        const canvas = document.querySelector('#particleSystem canvas');
        if (canvas) {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        }
    }

    // Handle scroll events
    handleScroll() {
        // This is called by the throttled scroll handler
        // Already implemented in setupScrollEffects
    }
}

// Utility functions for animations and effects
class AnimationUtils {
    static createRippleEffect(element, event) {
        const rect = element.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = event.clientX - rect.left - size / 2;
        const y = event.clientY - rect.top - size / 2;
        
        const ripple = document.createElement('span');
        ripple.style.cssText = `
            position: absolute;
            width: ${size}px;
            height: ${size}px;
            left: ${x}px;
            top: ${y}px;
            background: rgba(0, 212, 255, 0.3);
            border-radius: 50%;
            transform: scale(0);
            animation: ripple 0.6s linear;
            pointer-events: none;
        `;
        
        element.style.position = 'relative';
        element.style.overflow = 'hidden';
        element.appendChild(ripple);
        
        setTimeout(() => {
            ripple.remove();
        }, 600);
    }

    static addRippleToButtons() {
        document.querySelectorAll('.btn').forEach(button => {
            button.addEventListener('click', function(e) {
                AnimationUtils.createRippleEffect(this, e);
            });
        });
    }
}

// Add ripple animation CSS
const rippleStyle = document.createElement('style');
rippleStyle.textContent = `
    @keyframes ripple {
        to {
            transform: scale(4);
            opacity: 0;
        }
    }
`;
document.head.appendChild(rippleStyle);

// Initialize the website when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new NODUSWebsite();
    AnimationUtils.addRippleToButtons();
});

// Export for potential module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { NODUSWebsite, AnimationUtils };
}
