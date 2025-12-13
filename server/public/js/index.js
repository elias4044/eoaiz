// Check for auth cookie and update buttons
async function checkAuth() {
    const userInfo = await getUserInfo();
    const isAuthenticated = userInfo !== null;
    
    // Update navigation button
    const authButton = document.getElementById('authButton');
    const buttonText = document.getElementById('buttonText');
    
    if (isAuthenticated) {
        buttonText.textContent = 'Dashboard';
        authButton.onclick = () => {
            window.location.href = '/dashboard'; // Replace with your dashboard URL
        };
    } else {
        buttonText.textContent = 'Login with Discord';
        authButton.onclick = () => {
            window.location.href = '/login'; 
        };
    }

    // Update hero title
    const heroTitle = document.querySelector('.hero-title');

    if (isAuthenticated) {
        heroTitle.innerHTML = 'Welcome back <span class="gradient-text">'+userInfo.user.global_name+'</span>!';
    }


    
    // Update hero CTA
    const heroCTA = document.getElementById('heroCTA');
    const heroCTAText = document.getElementById('heroCTAText');
    
    if (isAuthenticated) {
        heroCTAText.textContent = 'Open Dashboard';
        heroCTA.onclick = () => {
            window.location.href = '/dashboard';
        };
    } else {
        heroCTAText.textContent = 'Get Started';
        heroCTA.onclick = () => {
            window.location.href = '/auth/discord';
        };
    }
    
    // Update final CTA
    const finalCTA = document.getElementById('finalCTA');
    const finalCTAText = document.getElementById('finalCTAText');
    
    if (isAuthenticated) {
        finalCTAText.textContent = 'Go to Dashboard';
        finalCTA.onclick = () => {
            window.location.href = '/dashboard';
        };
    } else {
        finalCTAText.textContent = 'Add to Discord';
        finalCTA.onclick = () => {
            window.location.href = '/auth/discord';
        };
    }
}

// Helper function to get cookie
async function getUserInfo() {
    const res = await fetch('/api/user');
    if (!res.ok) return null;
    return await res.json(); 
}

// Animated counter for stats
function animateCounter(element) {
    const target = parseInt(element.getAttribute('data-target'));
    const duration = 2000;
    const increment = target / (duration / 16);
    let current = 0;
    
    const updateCounter = () => {
        current += increment;
        if (current < target) {
            element.textContent = Math.floor(current).toLocaleString();
            requestAnimationFrame(updateCounter);
        } else {
            element.textContent = target.toLocaleString();
        }
    };
    
    updateCounter();
}

// Intersection Observer for scroll animations
const observerOptions = {
    threshold: 0.2,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('animated');
            
            // Animate counters when stats section is visible
            if (entry.target.classList.contains('stat-number')) {
                animateCounter(entry.target);
            }
        }
    });
}, observerOptions);

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Add parallax effect to floating elements
function parallaxEffect() {
    const scrolled = window.pageYOffset;
    const parallaxElements = document.querySelectorAll('.floating-element');
    
    parallaxElements.forEach((element, index) => {
        const speed = 0.5 + (index * 0.1);
        const yPos = -(scrolled * speed);
        element.style.transform = `translateY(${yPos}px)`;
    });
}

// Add scroll event listener for parallax
let ticking = false;
window.addEventListener('scroll', () => {
    if (!ticking) {
        window.requestAnimationFrame(() => {
            parallaxEffect();
            ticking = false;
        });
        ticking = true;
    }
});

// Add navbar background on scroll
window.addEventListener('scroll', () => {
    const nav = document.querySelector('.nav');
    if (window.scrollY > 50) {
        nav.style.background = 'rgba(255, 255, 255, 0.95)';
        nav.style.boxShadow = '0 2px 16px rgba(0, 0, 0, 0.08)';
    } else {
        nav.style.background = 'rgba(255, 255, 255, 0.8)';
        nav.style.boxShadow = 'none';
    }
});

// Initialize on page load
document.addEventListener('DOMContentLoaded', async () => {
    // Check authentication status
    await checkAuth();
    
    // Set up scroll animations
    document.querySelectorAll('.feature-card, .stat-number').forEach(element => {
        element.classList.add('animate-on-scroll');
        observer.observe(element);
    });
    
    // Add hover effect to feature cards
    document.querySelectorAll('.feature-card').forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.borderColor = 'var(--primary)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.borderColor = 'var(--border)';
        });
    });
    
    // Add click ripple effect to buttons
    document.querySelectorAll('button').forEach(button => {
        button.addEventListener('click', function(e) {
            const ripple = document.createElement('span');
            const rect = this.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;
            
            ripple.style.width = ripple.style.height = size + 'px';
            ripple.style.left = x + 'px';
            ripple.style.top = y + 'px';
            ripple.style.position = 'absolute';
            ripple.style.borderRadius = '50%';
            ripple.style.background = 'rgba(255, 255, 255, 0.5)';
            ripple.style.pointerEvents = 'none';
            ripple.style.animation = 'ripple 0.6s ease-out';
            
            this.style.position = 'relative';
            this.style.overflow = 'hidden';
            this.appendChild(ripple);
            
            setTimeout(() => ripple.remove(), 600);
        });
    });
});

// Add ripple animation
const style = document.createElement('style');
style.textContent = `
    @keyframes ripple {
        from {
            transform: scale(0);
            opacity: 1;
        }
        to {
            transform: scale(2);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);