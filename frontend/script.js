class PortfolioApp {
    constructor() {
        this.API_BASE = 'http://localhost:8000/api';
        this.currentTheme = localStorage.getItem('theme') || 'dark';
        this.init();
    }

    init() {
        this.setTheme(this.currentTheme);
        this.setupEventListeners();
        this.loadData();
        this.setupIntersectionObserver();
    }

    setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        this.currentTheme = theme;
    }

    setupEventListeners() {
        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => {
            const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
            this.setTheme(newTheme);
        });

        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const target = document.querySelector(link.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth' });
                }
            });
        });

        // Mobile menu toggle
        document.querySelector('.nav-toggle').addEventListener('click', () => {
            document.querySelector('.nav-menu').classList.toggle('active');
        });

        // Contact form
        document.getElementById('contactForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.submitContactForm();
        });

        // Subscribe form
        document.getElementById('subscribeForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.submitSubscribeForm();
        });

        // Project filters
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.filterProjects(btn.dataset.filter);
            });
        });

        // Modal close
        document.querySelector('.modal-close').addEventListener('click', () => {
            this.closeModal();
        });

        // View work button
        document.getElementById('viewWorkBtn').addEventListener('click', () => {
            document.getElementById('projects').scrollIntoView({ behavior: 'smooth' });
        });

        // Hire me button
        document.getElementById('hireMeBtn').addEventListener('click', () => {
            document.getElementById('contact').scrollIntoView({ behavior: 'smooth' });
        });

        // Download CV
        document.getElementById('downloadCV').addEventListener('click', () => {
            this.downloadCV();
        });

        // Close modal on outside click
        document.getElementById('projectModal').addEventListener('click', (e) => {
            if (e.target.id === 'projectModal') {
                this.closeModal();
            }
        });
    }

    setupIntersectionObserver() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('fade-in');
                    
                    // Animate skill bars when skills section is visible
                    if (entry.target.id === 'skills') {
                        this.animateSkillBars();
                    }
                }
            });
        }, { threshold: 0.1 });

        document.querySelectorAll('section').forEach(section => {
            observer.observe(section);
        });
    }

    async loadData() {
        try {
            await Promise.all([
                this.loadProfile(),
                this.loadProjects(),
                this.loadSkills(),
                this.loadExperience()
            ]);
            
            // Hide loading screen
            setTimeout(() => {
                document.getElementById('loadingScreen').style.opacity = '0';
                setTimeout(() => {
                    document.getElementById('loadingScreen').style.display = 'none';
                }, 500);
            }, 1000);
            
        } catch (error) {
            console.error('Error loading data:', error);
            this.showToast('Error loading portfolio data', 'error');
        }
    }

    async loadProfile() {
        try {
            const response = await fetch(`${this.API_BASE}/profile`);
            if (!response.ok) throw new Error('Failed to load profile');
            
            const profile = await response.json();
            
            // Update profile information
            document.getElementById('profileName').textContent = profile.name || 'DevVoyager';
            document.getElementById('profileEmail').textContent = profile.contact_email || 'adelerekehinde01@gmail.com';
            document.getElementById('profilePhone').textContent = profile.phone || '09052510910';
            document.getElementById('aboutBio').textContent = profile.bio || 'I\'m a passionate full-stack developer with 5+ years of experience building web applications.';
            
            // Update contact section
            document.getElementById('contactEmail').textContent = profile.contact_email || 'adelerekehinde01@gmail.com';
            document.getElementById('contactPhone').textContent = profile.phone || '09052510910';
            document.getElementById('contactLocation').textContent = profile.location || 'Nigeria OgunState';
            
            // Update avatar if exists
            if (profile.avatar_url) {
                const avatar = document.createElement('img');
                avatar.src = profile.avatar_url;
                avatar.alt = profile.name;
                avatar.style.cssText = 'width: 150px; height: 150px; border-radius: 50%; object-fit: cover; margin-bottom: 2rem;';
                document.querySelector('.hero-content').prepend(avatar);
            }
        } catch (error) {
            console.error('Error loading profile:', error);
        }
    }

    async loadProjects() {
        try {
            const response = await fetch(`${this.API_BASE}/projects`);
            if (!response.ok) throw new Error('Failed to load projects');
            
            const projects = await response.json(); // FastAPI returns array directly
            
            const grid = document.getElementById('projectsGrid');
            grid.innerHTML = '';
            
            if (projects.length === 0) {
                grid.innerHTML = '<p class="no-projects">No projects found. Check back soon!</p>';
                return;
            }
            
            projects.forEach(project => { // No .results needed
                const projectCard = this.createProjectCard(project);
                grid.appendChild(projectCard);
            });
        } catch (error) {
            console.error('Error loading projects:', error);
            this.showToast('Error loading projects', 'error');
        }
    }

    createProjectCard(project) {
        const card = document.createElement('div');
        card.className = 'project-card';
        card.setAttribute('data-categories', project.tech_stack?.join(' ') || '');
        
        // Create gradient based on tech stack
        const gradient = this.generateProjectGradient(project.tech_stack);
        
        card.innerHTML = `
            <div class="project-image" style="background: ${gradient}">
                ${project.images && project.images.length > 0 ? 
                    `<img src="${project.images[0].image_url}" alt="${project.images[0].alt_text || project.title}" loading="lazy">` : 
                    ''
                }
            </div>
            <div class="project-content">
                <h3 class="project-title">${project.title}</h3>
                <p class="project-description">${project.short_description}</p>
                <div class="project-tech">
                    ${project.tech_stack?.map(tech => 
                        `<span class="tech-tag">${tech}</span>`
                    ).join('') || ''}
                </div>
                <div class="project-links">
                    ${project.repo_url ? `<a href="${project.repo_url}" target="_blank" class="project-link">GitHub</a>` : ''}
                    ${project.live_url ? `<a href="${project.live_url}" target="_blank" class="project-link">Live Demo</a>` : ''}
                </div>
            </div>
        `;
        
        card.addEventListener('click', () => {
            this.openProjectModal(project);
        });
        
        // Add hover animation
        card.addEventListener('mouseenter', () => {
            card.style.transform = 'translateY(-10px) scale(1.02)';
        });
        
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'translateY(0) scale(1)';
        });
        
        return card;
    }

    generateProjectGradient(techStack) {
        const gradients = [
            'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
            'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
            'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)'
        ];
        
        if (!techStack || techStack.length === 0) {
            return gradients[0];
        }
        
        // Generate consistent gradient based on tech stack
        const hash = techStack.join('').split('').reduce((a, b) => {
            a = ((a << 5) - a) + b.charCodeAt(0);
            return a & a;
        }, 0);
        
        return gradients[Math.abs(hash) % gradients.length];
    }

    async loadSkills() {
        try {
            const response = await fetch(`${this.API_BASE}/skills`);
            if (!response.ok) throw new Error('Failed to load skills');
            
            const skills = await response.json(); // Direct array
            
            const categories = {
                frontend: document.getElementById('frontendSkills'),
                backend: document.getElementById('backendSkills'),
                database: document.getElementById('databaseSkills'),
                mobile: document.getElementById('mobileSkills')
            };
            
            // Clear existing skills
            Object.values(categories).forEach(container => {
                if (container) container.innerHTML = '';
            });
            
            if (skills.length === 0) {
                Object.values(categories).forEach(container => {
                    if (container) container.innerHTML = '<p class="no-skills">No skills added yet.</p>';
                });
                return;
            }
            
            skills.forEach(skill => { // No .results
                const skillElement = this.createSkillElement(skill);
                const container = categories[skill.category];
                if (container) {
                    container.appendChild(skillElement);
                }
            });
        } catch (error) {
            console.error('Error loading skills:', error);
            this.showToast('Error loading skills', 'error');
        }
    }

    createSkillElement(skill) {
        const element = document.createElement('div');
        element.className = 'skill-item';
        element.setAttribute('data-skill', skill.name.toLowerCase());
        
        element.innerHTML = `
            <div class="skill-header">
                <span class="skill-name">${skill.name}</span>
                <span class="skill-percentage">${skill.proficiency}%</span>
            </div>
            <div class="skill-bar">
                <div class="skill-progress" data-proficiency="${skill.proficiency}"></div>
            </div>
        `;
        
        return element;
    }

    animateSkillBars() {
        const skillBars = document.querySelectorAll('.skill-progress');
        skillBars.forEach(bar => {
            const proficiency = bar.getAttribute('data-proficiency');
            bar.style.width = '0%';
            
            setTimeout(() => {
                bar.style.width = `${proficiency}%`;
                bar.style.transition = 'width 1.5s cubic-bezier(0.4, 0, 0.2, 1)';
            }, 100);
        });
    }

    async loadExperience() {
        try {
            const response = await fetch(`${this.API_BASE}/experiences`);
            if (!response.ok) throw new Error('Failed to load experiences');
            
            const experiences = await response.json(); // Direct array
            
            const timeline = document.getElementById('experienceTimeline');
            timeline.innerHTML = '';
            
            if (experiences.length === 0) {
                timeline.innerHTML = '<p class="no-experience">No experience added yet.</p>';
                return;
            }
            
            experiences.forEach(exp => { // No .results
                const experienceElement = this.createExperienceElement(exp);
                timeline.appendChild(experienceElement);
            });
        } catch (error) {
            console.error('Error loading experience:', error);
            this.showToast('Error loading experience', 'error');
        }
    }

    createExperienceElement(experience) {
        const element = document.createElement('div');
        element.className = 'timeline-item';
        
        const startDate = new Date(experience.start_date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short'
        });
        
        const endDate = experience.end_date 
            ? new Date(experience.end_date).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short'
            })
            : 'Present';
        
        element.innerHTML = `
            <div class="timeline-content">
                <div class="experience-period">${startDate} - ${endDate}</div>
                <h3 class="experience-company">${experience.company}</h3>
                <div class="experience-position">${experience.position}</div>
                <p class="experience-description">${experience.description}</p>
                ${experience.logo_url ? `<img src="${experience.logo_url}" alt="${experience.company} logo" class="company-logo">` : ''}
            </div>
        `;
        
        return element;
    }

    filterProjects(filter) {
        const projects = document.querySelectorAll('.project-card');
        let visibleCount = 0;
        
        projects.forEach(project => {
            const categories = project.getAttribute('data-categories') || '';
            const shouldShow = filter === 'all' || 
                             categories.toLowerCase().includes(filter.toLowerCase());
            
            if (shouldShow) {
                project.style.display = 'block';
                visibleCount++;
                
                // Add staggered animation
                setTimeout(() => {
                    project.style.opacity = '1';
                    project.style.transform = 'translateY(0)';
                }, visibleCount * 100);
            } else {
                project.style.display = 'none';
                project.style.opacity = '0';
                project.style.transform = 'translateY(20px)';
            }
        });
        
        // Show message if no projects match filter
        const grid = document.getElementById('projectsGrid');
        const noProjectsMsg = grid.querySelector('.no-projects-filter');
        
        if (visibleCount === 0) {
            if (!noProjectsMsg) {
                const msg = document.createElement('p');
                msg.className = 'no-projects-filter';
                msg.textContent = `No projects found in ${filter} category.`;
                grid.appendChild(msg);
            }
        } else if (noProjectsMsg) {
            noProjectsMsg.remove();
        }
    }

    openProjectModal(project) {
        const modal = document.getElementById('projectModal');
        const content = document.getElementById('projectModalContent');
        
        content.innerHTML = `
            <div class="project-modal-header">
                <h2>${project.title}</h2>
                ${project.featured ? '<span class="featured-badge">Featured</span>' : ''}
            </div>
            
            <div class="project-modal-images">
                ${project.images && project.images.length > 0 ? 
                    project.images.map(img => 
                        `<img src="${img.image_url}" alt="${img.alt_text || project.title}" loading="lazy">`
                    ).join('') : 
                    '<div class="no-image-placeholder">No images available</div>'
                }
            </div>
            
            <div class="project-modal-content">
                <p class="project-modal-description">${project.detailed_description || project.short_description}</p>
                
                <div class="project-modal-tech">
                    <h4>Technologies Used:</h4>
                    <div class="tech-tags">
                        ${project.tech_stack?.map(tech => 
                            `<span class="tech-tag">${tech}</span>`
                        ).join('') || '<span>No technologies specified</span>'}
                    </div>
                </div>
                
                <div class="project-modal-links">
                    ${project.repo_url ? 
                        `<a href="${project.repo_url}" target="_blank" class="btn btn-primary">
                            <span>👨‍💻</span> View Code
                        </a>` : ''}
                    ${project.live_url ? 
                        `<a href="${project.live_url}" target="_blank" class="btn btn-secondary">
                            <span>🚀</span> Live Demo
                        </a>` : ''}
                </div>
                
                <div class="project-meta">
                    <span class="project-date">Created: ${new Date(project.created_at).toLocaleDateString()}</span>
                    ${project.updated_at ? 
                        `<span class="project-updated">Updated: ${new Date(project.updated_at).toLocaleDateString()}</span>` : ''}
                </div>
            </div>
        `;
        
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
        
        // Add image gallery functionality
        this.setupImageGallery();
    }

    setupImageGallery() {
        const images = document.querySelectorAll('.project-modal-images img');
        if (images.length > 1) {
            images.forEach((img, index) => {
                img.style.cursor = 'pointer';
                img.addEventListener('click', () => {
                    this.showFullscreenImage(img.src, img.alt);
                });
            });
        }
    }

    showFullscreenImage(src, alt) {
        const overlay = document.createElement('div');
        overlay.className = 'image-overlay';
        overlay.innerHTML = `
            <div class="fullscreen-image">
                <span class="close-fullscreen">&times;</span>
                <img src="${src}" alt="${alt}">
            </div>
        `;
        
        document.body.appendChild(overlay);
        
        overlay.querySelector('.close-fullscreen').addEventListener('click', () => {
            overlay.remove();
        });
        
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.remove();
            }
        });
    }

    closeModal() {
        const modal = document.getElementById('projectModal');
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
        
        // Remove any fullscreen image overlays
        const overlays = document.querySelectorAll('.image-overlay');
        overlays.forEach(overlay => overlay.remove());
    }

    async submitContactForm() {
        const form = document.getElementById('contactForm');
        const formData = new FormData(form);
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        
        const data = {
            name: formData.get('name'),
            email: formData.get('email'),
            subject: formData.get('subject'),
            message: formData.get('message')
        };
        
        // Validate form
        if (!data.name || !data.email || !data.subject || !data.message) {
            this.showToast('Please fill in all fields', 'error');
            return;
        }
        
        if (!this.isValidEmail(data.email)) {
            this.showToast('Please enter a valid email address', 'error');
            return;
        }
        
        try {
            // Show loading state
            submitBtn.textContent = 'Sending...';
            submitBtn.disabled = true;
            
            const response = await fetch(`${this.API_BASE}/messages`, { // No trailing slash
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                this.showToast('Message sent successfully! I\'ll get back to you soon.', 'success');
                form.reset();
            } else {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Failed to send message');
            }
        } catch (error) {
            console.error('Error sending message:', error);
            this.showToast(error.message || 'Error sending message. Please try again.', 'error');
        } finally {
            // Reset button state
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    }

    async submitContactForm() {
    const form = document.getElementById('contactForm');
    const formData = new FormData(form);
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    
    const data = {
        name: formData.get('name'),
        email: formData.get('email'),
        subject: formData.get('subject'),
        message: formData.get('message')
    };
    
    try {
        submitBtn.textContent = 'Sending...';
        submitBtn.disabled = true;
        
        const response = await fetch(`${this.API_BASE}/messages`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        console.log('Response status:', response.status); // Debug log
        
        if (response.ok) {
            this.showToast('Message sent successfully! I\'ll get back to you soon.', 'success');
            form.reset();
        } else {
            // More detailed error handling
            let errorMessage = 'Failed to send message';
            try {
                const errorData = await response.json();
                errorMessage = errorData.detail || errorMessage;
            } catch (parseError) {
                errorMessage = `Server error: ${response.status} ${response.statusText}`;
            }
            throw new Error(errorMessage);
        }
    } catch (error) {
        console.error('Error sending message:', error);
        this.showToast(error.message || 'Error sending message. Please try again.', 'error');
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}


    // ===============================
// COMMENTS SECTION
// ===============================
async loadComments() {
  const res = await fetch(`${this.API_BASE}/comments`);
  const comments = await res.json();
  const container = document.getElementById("commentsContainer");
  container.innerHTML = "";
  comments.forEach(c => {
    if (!c.approved) return;
    const div = document.createElement("div");
    div.className = "comment-card";
    div.innerHTML = `
      <strong>${c.name}</strong> <em>${new Date(c.created_at).toLocaleDateString()}</em>
      <p>${c.message}</p>
    `;
    container.appendChild(div);
  });
}



async submitComment() {
  const name = document.getElementById("commentName").value;
  const email = document.getElementById("commentEmail").value;
  const message = document.getElementById("commentMessage").value;

  const res = await fetch(`${this.API_BASE}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, message })
  });

  if (res.ok) {
    this.showToast("✅ Comment submitted for approval!", "success");
    document.getElementById("commentForm").reset();
  } else {
    this.showToast("Failed to submit comment", "error");
  }
}

    async downloadCV() {
        try {
            // First get profile to check if resume exists
            const profileResponse = await fetch(`${this.API_BASE}/profile`);
            if (profileResponse.ok) {
                const profile = await profileResponse.json();
                
                if (profile.resume_url) {
                    // Open resume in new tab
                    window.open(profile.resume_url, '_blank');
                    this.showToast('Opening resume...', 'success');
                } else {
                    this.showToast('Resume not available yet', 'info');
                }
            } else {
                this.showToast('Unable to download resume at this time', 'error');
            }
        } catch (error) {
            console.error('Error downloading CV:', error);
            this.showToast('Error downloading resume', 'error');
        }
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icons = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        };
        
        toast.innerHTML = `
            <span class="toast-icon">${icons[type]}</span>
            <span class="toast-message">${message}</span>
            <button class="toast-close">&times;</button>
        `;
        
        container.appendChild(toast);
        
        // Add entrance animation
        setTimeout(() => {
            toast.style.transform = 'translateX(0)';
            toast.style.opacity = '1';
        }, 10);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            toast.style.transform = 'translateX(100%)';
            toast.style.opacity = '0';
            setTimeout(() => {
                if (toast.parentElement) {
                    toast.remove();
                }
            }, 300);
        }, 5000);
        
        // Close button
        toast.querySelector('.toast-close').addEventListener('click', () => {
            toast.style.transform = 'translateX(100%)';
            toast.style.opacity = '0';
            setTimeout(() => {
                if (toast.parentElement) {
                    toast.remove();
                }
            }, 300);
        });
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new PortfolioApp();
});



// Add enhanced animations
document.addEventListener('DOMContentLoaded', () => {
    // Floating animation for hero shapes
    const shapes = document.querySelectorAll('.shape');
    shapes.forEach((shape, index) => {
        shape.style.animationDelay = `${index * 2}s`;
    });
    
    // Typewriter effect for hero title
    const heroTitle = document.querySelector('.hero-title .name');
    if (heroTitle) {
        const text = heroTitle.textContent;
        heroTitle.textContent = '';
        let i = 0;
        
        const typeWriter = () => {
            if (i < text.length) {
                heroTitle.textContent += text.charAt(i);
                i++;
                setTimeout(typeWriter, 100);
            }
        };
        
        // Start typing after a delay
        setTimeout(typeWriter, 1000);
    }
});

fetch("http://localhost:8000/api/projects")
  .then(res => res.json())
  .then(projects => {
    const container = document.getElementById("projectsContainer");
    container.innerHTML = projects.map(p => `
      <div class="project-card">
        <h3>${p.title}</h3>
        <p>${p.description}</p>
      </div>
    `).join("");
  });

fetch("http://localhost:8000/api/skills")
  .then(res => res.json())
  .then(skills => {
    const list = document.getElementById("skillsList");
    list.innerHTML = skills.map(s => `<li>${s.name}</li>`).join("");
  });

fetch("http://localhost:8000/api/experiences")
  .then(res => res.json())
  .then(experiences => {
    const expContainer = document.getElementById("experienceContainer");
    expContainer.innerHTML = experiences.map(e => `
      <div class="exp-card">
        <h4>${e.role} @ ${e.company}</h4>
        <p>${e.start_date} - ${e.end_date || "Present"}</p>
        <p>${e.description}</p>
      </div>
    `).join("");
  });
