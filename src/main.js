/**
 * MAGZS - Marcando a Geração
 * Main JavaScript with GSAP Animations
 */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './styles/main.css';

// Register GSAP plugins
gsap.registerPlugin(ScrollTrigger);

// ============================================
// DOM Elements
// ============================================
const loader = document.getElementById('loader');
const header = document.getElementById('header');
const nav = document.getElementById('nav');
const menuToggle = document.getElementById('menuToggle');
const cursor = document.getElementById('cursor');
const cursorDot = document.querySelector('.cursor-dot');
const cursorOutline = document.querySelector('.cursor-outline');
const canvas = document.getElementById('particleCanvas');
const easterEggModal = document.getElementById('easterEggModal');

// ============================================
// Loader Animation
// ============================================
function initLoader() {
    const letters = document.querySelectorAll('.loader-letter');
    const progress = document.querySelector('.loader-progress');
    const loaderText = document.querySelector('.loader-text');

    const tl = gsap.timeline({
        onComplete: () => {
            gsap.to(loader, {
                opacity: 0,
                duration: 0.5,
                onComplete: () => {
                    loader.style.display = 'none';
                    initPageAnimations();
                }
            });
        }
    });

    // Animate letters one by one
    tl.from(letters, {
        y: 50,
        opacity: 0,
        rotateX: -90,
        stagger: 0.1,
        duration: 0.6,
        ease: 'back.out(1.7)'
    })
    .to(progress, {
        width: '100%',
        duration: 1.5,
        ease: 'power2.inOut'
    }, '-=0.3')
    .from(loaderText, {
        opacity: 0,
        y: 20,
        duration: 0.5
    }, '-=1')
    .to(letters, {
        color: '#d4af37',
        stagger: 0.05,
        duration: 0.3
    }, '-=0.5');
}

// ============================================
// Page Animations
// ============================================
function initPageAnimations() {
    // Hero animations
    const heroTl = gsap.timeline();

    heroTl
        .from('.hero-badge', {
            y: -30,
            opacity: 0,
            duration: 0.8,
            ease: 'power3.out'
        })
        .from('.title-line', {
            y: 100,
            opacity: 0,
            stagger: 0.15,
            duration: 1,
            ease: 'power4.out'
        }, '-=0.4')
        .from('.hero-description', {
            y: 30,
            opacity: 0,
            duration: 0.8,
            ease: 'power3.out'
        }, '-=0.4')
        .from('.hero-buttons .btn', {
            y: 30,
            opacity: 0,
            stagger: 0.1,
            duration: 0.6,
            ease: 'power3.out'
        }, '-=0.4')
        .from('.hero-scroll', {
            opacity: 0,
            y: 20,
            duration: 0.6
        }, '-=0.2');

    // Scroll triggered animations
    initScrollAnimations();
}

// ============================================
// Scroll Animations
// ============================================
function initScrollAnimations() {
    // Header background on scroll
    ScrollTrigger.create({
        start: 'top -100',
        onUpdate: (self) => {
            if (self.scroll() > 100) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
        }
    });

    // Section headers
    gsap.utils.toArray('.section-header').forEach(header => {
        gsap.from(header.children, {
            scrollTrigger: {
                trigger: header,
                start: 'top 80%',
                toggleActions: 'play none none reverse'
            },
            y: 50,
            opacity: 0,
            stagger: 0.2,
            duration: 0.8,
            ease: 'power3.out'
        });
    });

    // Sobre section
    gsap.from('.sobre-content', {
        scrollTrigger: {
            trigger: '.sobre-grid',
            start: 'top 80%',
            toggleActions: 'play none none none'
        },
        x: -50,
        opacity: 0,
        duration: 1,
        ease: 'power3.out',
        immediateRender: false
    });

    gsap.from('.sobre-image', {
        scrollTrigger: {
            trigger: '.sobre-grid',
            start: 'top 80%',
            toggleActions: 'play none none none'
        },
        x: 50,
        opacity: 0,
        duration: 1,
        ease: 'power3.out',
        immediateRender: false
    });

    // Value items
    gsap.from('.value-item', {
        scrollTrigger: {
            trigger: '.sobre-values',
            start: 'top 85%',
            toggleActions: 'play none none none'
        },
        y: 30,
        opacity: 0,
        stagger: 0.15,
        duration: 0.6,
        ease: 'power3.out',
        immediateRender: false
    });

    // Verse banner
    gsap.from('.verse', {
        scrollTrigger: {
            trigger: '.verse-banner',
            start: 'top 85%',
            toggleActions: 'play none none none'
        },
        scale: 0.9,
        opacity: 0,
        duration: 1,
        ease: 'power3.out',
        immediateRender: false
    });

    // Event cards
    gsap.from('.evento-card', {
        scrollTrigger: {
            trigger: '.eventos-grid',
            start: 'top 80%',
            toggleActions: 'play none none none'
        },
        y: 60,
        opacity: 0,
        stagger: 0.15,
        duration: 0.8,
        ease: 'power3.out',
        immediateRender: false
    });

    // Ministry cards
    gsap.from('.ministerio-card', {
        scrollTrigger: {
            trigger: '.ministerios-grid',
            start: 'top 80%',
            toggleActions: 'play none none none'
        },
        y: 60,
        opacity: 0,
        stagger: 0.1,
        duration: 0.6,
        ease: 'power3.out',
        immediateRender: false
    });

    // Gallery items
    gsap.from('.galeria-item', {
        scrollTrigger: {
            trigger: '.galeria-grid',
            start: 'top 80%',
            toggleActions: 'play none none none'
        },
        scale: 0.8,
        opacity: 0,
        stagger: 0.1,
        duration: 0.6,
        ease: 'back.out(1.7)',
        immediateRender: false
    });

    // CTA section
    gsap.from('.cta-content', {
        scrollTrigger: {
            trigger: '.cta-section',
            start: 'top 80%',
            toggleActions: 'play none none none'
        },
        y: 50,
        opacity: 0,
        duration: 1,
        ease: 'power3.out',
        immediateRender: false
    });

    // Contact section
    gsap.from('.info-card', {
        scrollTrigger: {
            trigger: '.contato-grid',
            start: 'top 80%',
            toggleActions: 'play none none none'
        },
        x: -30,
        opacity: 0,
        stagger: 0.15,
        duration: 0.6,
        ease: 'power3.out',
        immediateRender: false
    });

    gsap.from('.contato-form', {
        scrollTrigger: {
            trigger: '.contato-grid',
            start: 'top 80%',
            toggleActions: 'play none none none'
        },
        x: 30,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
        immediateRender: false
    });

    // Parallax effects
    gsap.to('.image-decoration', {
        scrollTrigger: {
            trigger: '.sobre-image',
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1
        },
        y: -50,
        rotation: 10
    });
}

// ============================================
// Custom Cursor
// ============================================
function initCursor() {
    if (!cursor || window.innerWidth < 1024) return;

    let mouseX = 0, mouseY = 0;
    let cursorX = 0, cursorY = 0;

    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
    });

    // Smooth cursor follow
    gsap.ticker.add(() => {
        cursorX += (mouseX - cursorX) * 0.2;
        cursorY += (mouseY - cursorY) * 0.2;

        gsap.set(cursorDot, { x: mouseX, y: mouseY });
        gsap.set(cursorOutline, { x: cursorX, y: cursorY });
    });

    // Hover effects
    document.querySelectorAll('a, button, [data-magnetic]').forEach(el => {
        el.addEventListener('mouseenter', () => {
            gsap.to(cursorOutline, { scale: 1.5, duration: 0.3 });
            gsap.to(cursorDot, { scale: 0.5, duration: 0.3 });
        });

        el.addEventListener('mouseleave', () => {
            gsap.to(cursorOutline, { scale: 1, duration: 0.3 });
            gsap.to(cursorDot, { scale: 1, duration: 0.3 });
        });
    });
}

// ============================================
// Magnetic Effect
// ============================================
function initMagnetic() {
    document.querySelectorAll('[data-magnetic]').forEach(el => {
        el.addEventListener('mousemove', (e) => {
            const rect = el.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;

            gsap.to(el, {
                x: x * 0.3,
                y: y * 0.3,
                duration: 0.3,
                ease: 'power2.out'
            });
        });

        el.addEventListener('mouseleave', () => {
            gsap.to(el, {
                x: 0,
                y: 0,
                duration: 0.5,
                ease: 'elastic.out(1, 0.5)'
            });
        });
    });
}

// ============================================
// Tilt Effect
// ============================================
function initTilt() {
    document.querySelectorAll('[data-tilt]').forEach(el => {
        const maxTilt = el.dataset.tiltMax || 10;

        el.addEventListener('mousemove', (e) => {
            const rect = el.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width;
            const y = (e.clientY - rect.top) / rect.height;

            const tiltX = (y - 0.5) * maxTilt;
            const tiltY = (x - 0.5) * -maxTilt;

            gsap.to(el, {
                rotateX: tiltX,
                rotateY: tiltY,
                transformPerspective: 1000,
                duration: 0.3,
                ease: 'power2.out'
            });
        });

        el.addEventListener('mouseleave', () => {
            gsap.to(el, {
                rotateX: 0,
                rotateY: 0,
                duration: 0.5,
                ease: 'power2.out'
            });
        });
    });
}

// ============================================
// Particle Canvas
// ============================================
function initParticles() {
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let particles = [];
    const particleCount = 60;

    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    class Particle {
        constructor() {
            this.reset();
        }

        reset() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.size = Math.random() * 3 + 1;
            this.speedX = (Math.random() - 0.5) * 0.5;
            this.speedY = (Math.random() - 0.5) * 0.5;
            this.opacity = Math.random() * 0.5 + 0.1;
        }

        update() {
            this.x += this.speedX;
            this.y += this.speedY;

            if (this.x < 0 || this.x > canvas.width) this.speedX *= -1;
            if (this.y < 0 || this.y > canvas.height) this.speedY *= -1;
        }

        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(212, 175, 55, ${this.opacity})`;
            ctx.fill();
        }
    }

    function init() {
        particles = [];
        for (let i = 0; i < particleCount; i++) {
            particles.push(new Particle());
        }
    }

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        particles.forEach(particle => {
            particle.update();
            particle.draw();
        });

        // Draw connections
        particles.forEach((a, i) => {
            particles.slice(i + 1).forEach(b => {
                const dx = a.x - b.x;
                const dy = a.y - b.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < 150) {
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.strokeStyle = `rgba(212, 175, 55, ${0.1 * (1 - dist / 150)})`;
                    ctx.stroke();
                }
            });
        });

        requestAnimationFrame(animate);
    }

    resize();
    init();
    animate();

    window.addEventListener('resize', () => {
        resize();
        init();
    });
}

// ============================================
// Mobile Menu
// ============================================
function initMobileMenu() {
    if (!menuToggle) return;

    menuToggle.addEventListener('click', () => {
        nav.classList.toggle('mobile-open');
        menuToggle.classList.toggle('active');
        document.body.style.overflow = nav.classList.contains('mobile-open') ? 'hidden' : '';

        if (nav.classList.contains('mobile-open')) {
            gsap.from('.nav-link', {
                y: 30,
                opacity: 0,
                stagger: 0.1,
                duration: 0.5,
                ease: 'power3.out'
            });
        }
    });

    // Close menu on link click
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            nav.classList.remove('mobile-open');
            menuToggle.classList.remove('active');
            document.body.style.overflow = '';
        });
    });
}

// ============================================
// Smooth Scroll
// ============================================
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = document.querySelector(link.getAttribute('href'));

            if (target) {
                const headerHeight = header.offsetHeight;
                const targetPosition = target.offsetTop - headerHeight;

                gsap.to(window, {
                    scrollTo: { y: targetPosition, autoKill: false },
                    duration: 1,
                    ease: 'power3.inOut'
                });
            }
        });
    });
}

// ============================================
// Active Nav Link
// ============================================
function initActiveNav() {
    const sections = document.querySelectorAll('section[id]');

    ScrollTrigger.create({
        trigger: 'body',
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: () => {
            let current = '';
            const scrollY = window.scrollY + 200;

            sections.forEach(section => {
                const sectionTop = section.offsetTop;
                const sectionHeight = section.offsetHeight;

                if (scrollY >= sectionTop && scrollY < sectionTop + sectionHeight) {
                    current = section.getAttribute('id');
                }
            });

            document.querySelectorAll('.nav-link').forEach(link => {
                link.classList.remove('active');
                if (link.getAttribute('href') === `#${current}`) {
                    link.classList.add('active');
                }
            });
        }
    });
}

// ============================================
// Form Handling
// ============================================
function initForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const phoneInput = document.getElementById('telefone');

    // Phone mask
    if (phoneInput) {
        phoneInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length > 11) value = value.slice(0, 11);

            if (value.length > 2) {
                value = `(${value.slice(0, 2)}) ${value.slice(2)}`;
            }
            if (value.length > 10) {
                value = `${value.slice(0, 10)}-${value.slice(10)}`;
            }

            e.target.value = value;
        });
    }

    // Form submit
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const btn = form.querySelector('button[type="submit"]');
        const originalHTML = btn.innerHTML;

        // Success animation
        gsap.to(btn, {
            scale: 0.95,
            duration: 0.1,
            yoyo: true,
            repeat: 1,
            onComplete: () => {
                btn.innerHTML = `
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                    Mensagem Enviada!
                `;
                btn.disabled = true;
                btn.style.background = '#10b981';

                // Confetti effect
                createConfetti();

                setTimeout(() => {
                    form.reset();
                    btn.innerHTML = originalHTML;
                    btn.disabled = false;
                    btn.style.background = '';
                }, 3000);
            }
        });
    });
}

// ============================================
// Confetti Effect
// ============================================
function createConfetti() {
    const colors = ['#d4af37', '#ffffff', '#10b981'];

    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement('div');
        confetti.style.cssText = `
            position: fixed;
            width: 10px;
            height: 10px;
            background: ${colors[Math.floor(Math.random() * colors.length)]};
            left: ${Math.random() * 100}vw;
            top: -20px;
            pointer-events: none;
            z-index: 9999;
            border-radius: ${Math.random() > 0.5 ? '50%' : '0'};
        `;
        document.body.appendChild(confetti);

        gsap.to(confetti, {
            y: window.innerHeight + 100,
            x: (Math.random() - 0.5) * 200,
            rotation: Math.random() * 720,
            duration: Math.random() * 2 + 2,
            ease: 'power1.out',
            onComplete: () => confetti.remove()
        });
    }
}

// ============================================
// Konami Code Easter Egg
// ============================================
function initKonamiCode() {
    const konamiCode = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    let konamiIndex = 0;

    document.addEventListener('keydown', (e) => {
        if (e.key === konamiCode[konamiIndex]) {
            konamiIndex++;
            if (konamiIndex === konamiCode.length) {
                activateEasterEgg();
                konamiIndex = 0;
            }
        } else {
            konamiIndex = 0;
        }
    });
}

function activateEasterEgg() {
    if (!easterEggModal) return;

    easterEggModal.style.display = 'flex';

    gsap.from('.easter-egg-content', {
        scale: 0,
        rotation: 360,
        duration: 0.8,
        ease: 'back.out(1.7)'
    });

    // Rainbow text effect
    const text = document.querySelector('.easter-egg-text');
    if (text) {
        gsap.to(text, {
            backgroundPosition: '200% center',
            duration: 2,
            repeat: -1,
            ease: 'linear'
        });
    }

    createConfetti();
}

window.closeEasterEgg = function() {
    gsap.to('.easter-egg-content', {
        scale: 0,
        duration: 0.3,
        onComplete: () => {
            easterEggModal.style.display = 'none';
        }
    });
};

// ============================================
// Secret Click Easter Egg
// ============================================
function initSecretClick() {
    const trigger = document.getElementById('easterEgg');
    if (!trigger) return;

    let clickCount = 0;

    trigger.addEventListener('click', () => {
        clickCount++;
        if (clickCount >= 5) {
            activateEasterEgg();
            clickCount = 0;
        }
    });
}

// ============================================
// Text Scramble Effect (on hover)
// ============================================
function initTextScramble() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

    document.querySelectorAll('.logo-text').forEach(el => {
        const originalText = el.textContent;

        el.addEventListener('mouseenter', () => {
            let iteration = 0;

            const interval = setInterval(() => {
                el.textContent = originalText
                    .split('')
                    .map((char, i) => {
                        if (i < iteration) return originalText[i];
                        return chars[Math.floor(Math.random() * chars.length)];
                    })
                    .join('');

                iteration += 1/3;

                if (iteration >= originalText.length) {
                    clearInterval(interval);
                    el.textContent = originalText;
                }
            }, 30);
        });
    });
}

// ============================================
// Initialize Everything
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    // Start loader
    initLoader();

    // Initialize features
    initCursor();
    initMagnetic();
    initTilt();
    initParticles();
    initMobileMenu();
    initActiveNav();
    initForm();
    initKonamiCode();
    initSecretClick();
    initTextScramble();
});

// Make cursor visible
if (window.innerWidth >= 1024) {
    document.body.style.cursor = 'none';
}
