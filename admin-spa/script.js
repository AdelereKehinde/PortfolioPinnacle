class AdminApp {
    constructor() {
        this.API_BASE = "http://localhost:8000/api";
        this.accessToken = localStorage.getItem("accessToken");
        this.currentTheme = localStorage.getItem("adminTheme") || "light";
        this.currentSection = "dashboard";
        this.init();
    }

    /** ---------------- INIT ---------------- **/
    init() {
        this.applyTheme(this.currentTheme);
        this.initializeEventListeners();

        if (this.accessToken) {
            this.displayDashboard();
            this.loadDashboardData();
        } else {
            this.displayLogin();
        }
    }

    /** ---------------- THEME ---------------- **/
    applyTheme(theme) {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("adminTheme", theme);
        this.currentTheme = theme;

        const toggleBtn = document.getElementById("themeToggle");
        if (toggleBtn) toggleBtn.textContent = theme === "light" ? "🌙" : "☀️";
    }

    /** ---------------- EVENT LISTENERS ---------------- **/
    initializeEventListeners() {
        document.getElementById("themeToggle")?.addEventListener("click", () => {
            const nextTheme = this.currentTheme === "light" ? "dark" : "light";
            this.applyTheme(nextTheme);
        });

        document.getElementById("loginForm")?.addEventListener("submit", (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        document.getElementById("logoutBtn")?.addEventListener("click", () => this.handleLogout());

        document.querySelectorAll(".nav-item").forEach((item) => {
            item.addEventListener("click", (e) => {
                e.preventDefault();
                this.displaySection(item.dataset.section);
            });
        });

        document.getElementById("saveProfile")?.addEventListener("click", () => this.updateProfile());

        document.getElementById("addProject")?.addEventListener("click", () => this.addProject());
        document.getElementById("addSkill")?.addEventListener("click", () => this.addSkill());
        document.getElementById("addExperience")?.addEventListener("click", () => this.addExperience());

        // Comment section submit event
        document.getElementById("commentForm")?.addEventListener("submit", (e) => {
        e.preventDefault();
        this.addComment();
});

    }

    
    /** ---------------- API REQUEST HANDLER ---------------- **/
    async request(url, options = {}) {
        const headers = {
            "Content-Type": "application/json",
            ...options.headers,
        };

        if (this.accessToken) headers.Authorization = `Bearer ${this.accessToken}`;

        try {
            const response = await fetch(`${this.API_BASE}${url}`, { ...options, headers });

            if (response.status === 401) {
                this.handleLogout();
                this.showToast("Session expired. Please log in again.", "warning");
                return null;
            }

            return response;
        } catch (error) {
            console.error("Request failed:", error);
            this.showToast("Network error. Please try again later.", "error");
            return null;
        }
    }

    /** ---------------- AUTH ---------------- **/
    async handleLogin() {
        const form = document.getElementById("loginForm");
        const formData = new FormData(form);

        const credentials = {
            email: formData.get("email"),
            password: formData.get("password"),
        };

        try {
            const response = await fetch(`${this.API_BASE}/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(credentials),
            });

            if (!response.ok) throw new Error("Invalid credentials");

            const data = await response.json();
            this.accessToken = data.access_token;
            localStorage.setItem("accessToken", data.access_token);

            this.showToast("Login successful!", "success");
            this.displayDashboard();
            this.loadDashboardData();
        } catch (error) {
            console.error("Login failed:", error);
            this.showToast("Login failed. Check your email or password.", "error");
        }
    }

    handleLogout() {
        this.accessToken = null;
        localStorage.removeItem("accessToken");
        this.displayLogin();
        this.showToast("Logged out successfully.", "info");
    }

    /** ---------------- DISPLAY HANDLERS ---------------- **/
    displayLogin() {
        document.getElementById("loginScreen").style.display = "flex";
        document.getElementById("dashboard").style.display = "none";
    }

    displayDashboard() {
        document.getElementById("loginScreen").style.display = "none";
        document.getElementById("dashboard").style.display = "grid";
    }

    displaySection(section) {
        document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
        document.querySelector(`[data-section="${section}"]`)?.classList.add("active");

        document.querySelectorAll(".content-section").forEach((s) => s.classList.remove("active"));
        document.getElementById(`${section}-section`)?.classList.add("active");

        const sectionTitle = document.getElementById("sectionTitle");
        sectionTitle.textContent = document.querySelector(`[data-section="${section}"]`)?.textContent.trim() || "";

        this.currentSection = section;

        switch (section) {
            case "dashboard":
                this.loadDashboardData();
                break;
            case "profile":
                this.loadProfile();
                break;
            case "projects":
                this.loadProjects();
                break;
            case "skills":
                this.loadSkills();
                break;
            case "experience":
                this.loadExperience();
                break;
        }
    }

    /** ---------------- LOAD DATA ---------------- **/
    async loadDashboardData() {
        try {
            const [projects, skills, experiences] = await Promise.all([
                this.request("/projects"),
                this.request("/skills"),
                this.request("/experiences"),
            ]);

            if (projects?.ok && skills?.ok && experiences?.ok) {
                const [projectsData, skillsData, experiencesData] = await Promise.all([
                    projects.json(),
                    skills.json(),
                    experiences.json(),
                ]);

                this.updateCounter("projectsCount", projectsData.length);
                this.updateCounter("skillsCount", skillsData.length);
                this.updateCounter("experienceCount", experiencesData.length);
                this.updateCounter("pendingComments", 0);
                this.updateCounter("unreadMessages", 0);
                this.updateCounter("subscribersCount", 0);
            }
        } catch (error) {
            console.error("Error loading dashboard data:", error);
        }
    }

    async loadProfile() {
        try {
            const response = await this.request("/profile");
            if (response?.ok) {
                const profile = await response.json();
                document.getElementById("profileName").value = profile.name || "";
                document.getElementById("profileHeadline").value = profile.headline || "";
                document.getElementById("profileBio").value = profile.bio || "";
                document.getElementById("profileLocation").value = profile.location || "";
                document.getElementById("profileEmail").value = profile.contact_email || "";
                document.getElementById("profilePhone").value = profile.phone || "";
                document.getElementById("profileSocial").value = JSON.stringify(profile.social_links || {}, null, 2);
            }
        } catch (error) {
            console.error("Error loading profile:", error);
        }
    }

    async updateProfile() {
        try {
            const form = document.getElementById("profileForm");
            const formData = new FormData(form);

            const profileData = {
                name: formData.get("name"),
                headline: formData.get("headline"),
                bio: formData.get("bio"),
                location: formData.get("location"),
                contact_email: formData.get("contact_email"),
                phone: formData.get("phone"),
                social_links: JSON.parse(formData.get("social_links") || "{}"),
            };

            const response = await this.request("/profile", {
                method: "PUT",
                body: JSON.stringify(profileData),
            });

            if (response?.ok) {
                this.showToast("Profile updated successfully!", "success");
            } else {
                throw new Error("Profile update failed");
            }
        } catch (error) {
            console.error("Error updating profile:", error);
            this.showToast("Error updating profile.", "error");
        }
    }

    async loadProjects() {
        await this.loadTable("/projects", "projectsTableBody", (p) => `
            <td>${p.title}</td>
            <td>${p.short_description}</td>
            <td>${p.tech_stack?.join(", ") || ""}</td>
            <td>${p.featured ? "Yes" : "No"}</td>
            <td>
                <button class="btn btn-primary">Edit</button>
                <button class="btn btn-secondary">Delete</button>
            </td>
        `);
    }

    async loadSkills() {
        await this.loadTable("/skills", "skillsTableBody", (s) => `
            <td>${s.name}</td>
            <td>${s.category}</td>
            <td>${s.proficiency}%</td>
            <td>
                <button class="btn btn-primary">Edit</button>
                <button class="btn btn-secondary">Delete</button>
            </td>
        `);
    }

    async loadExperience() {
        await this.loadTable("/experiences", "experienceTableBody", (exp) => {
            const start = new Date(exp.start_date).toLocaleDateString();
            const end = exp.end_date ? new Date(exp.end_date).toLocaleDateString() : "Present";
            return `
                <td>${exp.company}</td>
                <td>${exp.position}</td>
                <td>${start} - ${end}</td>
                <td>
                    <button class="btn btn-primary">Edit</button>
                    <button class="btn btn-secondary">Delete</button>
                </td>
            `;
        });
    }

    /** ---------------- HELPERS ---------------- **/
    async loadTable(endpoint, tableId, rowTemplate) {
        try {
            const response = await this.request(endpoint);
            if (response?.ok) {
                const data = await response.json();
                const tableBody = document.getElementById(tableId);
                tableBody.innerHTML = "";
                data.forEach((item) => {
                    const row = document.createElement("tr");
                    row.innerHTML = rowTemplate(item);
                    tableBody.appendChild(row);
                });
            }
        } catch (error) {
            console.error(`Error loading ${endpoint}:`, error);
        }
    }

    updateCounter(id, value) {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
    }

    addProject() {
        this.showToast("Add project feature coming soon!", "info");
    }

    addSkill() {
        this.showToast("Add skill feature coming soon!", "info");
    }

    addExperience() {
        this.showToast("Add experience feature coming soon!", "info");
    }

    /** ---------------- TOAST ---------------- **/
    showToast(message, type = "info") {
        const container = document.getElementById("toastContainer") || this.createToastContainer();
        const toast = document.createElement("div");
        toast.className = `toast ${type}`;

        const icons = {
            success: "✅",
            error: "❌",
            warning: "⚠️",
            info: "ℹ️",
        };

        toast.innerHTML = `
            <span class="toast-icon">${icons[type]}</span>
            <span class="toast-message">${message}</span>
            <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
        `;

        container.appendChild(toast);
        setTimeout(() => toast.remove(), 4500);
    }

    createToastContainer() {
        const container = document.createElement("div");
        container.id = "toastContainer";
        container.className = "toast-container";
        document.body.appendChild(container);
        return container;
    }

    /** ---------------- ADD NEW ITEMS ---------------- **/
async addProject() {
    const title = prompt("Enter project title:");
    const description = prompt("Enter short description:");
    const techStack = prompt("Enter tech stack (comma separated):");

    if (!title || !description) return this.showToast("Missing fields!", "warning");

    const response = await this.request("/projects", {
        method: "POST",
        body: JSON.stringify({
            title,
            short_description: description,
            tech_stack: techStack.split(",").map(t => t.trim()),
        }),
    });

    if (response?.ok) {
        this.showToast("Project added successfully!", "success");
        this.loadProjects();
    } else this.showToast("Failed to add project.", "error");
}

async addSkill() {
    const name = prompt("Enter skill name:");
    const category = prompt("Enter category (Frontend, Backend, etc.):");
    const proficiency = prompt("Enter proficiency %:");

    if (!name || !category || !proficiency) return this.showToast("Missing fields!", "warning");

    const response = await this.request("/skills", {
        method: "POST",
        body: JSON.stringify({ name, category, proficiency }),
    });

    if (response?.ok) {
        this.showToast("Skill added successfully!", "success");
        this.loadSkills();
    } else this.showToast("Failed to add skill.", "error");
}

async addExperience() {
    const company = prompt("Enter company name:");
    const position = prompt("Enter position:");
    const start_date = prompt("Enter start date (YYYY-MM-DD):");
    const end_date = prompt("Enter end date (YYYY-MM-DD) or leave blank if current:");

    if (!company || !position || !start_date) return this.showToast("Missing fields!", "warning");

    const response = await this.request("/experiences", {
        method: "POST",
        body: JSON.stringify({ company, position, start_date, end_date }),
    });

    if (response?.ok) {
        this.showToast("Experience added successfully!", "success");
        this.loadExperience();
    } else this.showToast("Failed to add experience.", "error");
}

/** ---------------- COMMENT SECTION ---------------- **/
async loadComments() {
    const response = await this.request("/comments");
    if (response?.ok) {
        const comments = await response.json();
        const container = document.getElementById("commentsContainer");
        container.innerHTML = "";
        comments.forEach((c) => {
            const div = document.createElement("div");
            div.className = "comment-card animate-comment";
            div.innerHTML = `
                <div class="comment-header">
                    <strong>${c.name}</strong> 
                    <span class="comment-date">${new Date(c.created_at).toLocaleString()}</span>
                </div>
                <p class="comment-body">${c.message}</p>
            `;
            container.appendChild(div);
        });
    }
}

async addComment() {
    const name = document.getElementById("commentName").value;
    const message = document.getElementById("commentMessage").value;

    if (!name || !message) return this.showToast("Please fill out all fields.", "warning");

    const response = await this.request("/comments", {
        method: "POST",
        body: JSON.stringify({ name, message }),
    });

    if (response?.ok) {
        this.showToast("Comment added successfully!", "success");
        document.getElementById("commentForm").reset();
        this.loadComments();
    } else this.showToast("Failed to post comment.", "error");
}


}
document.addEventListener("DOMContentLoaded", () => {
  fetch("http://localhost:8000/api/dashboard/stats")
    .then(res => res.json())
    .then(data => {
      console.log(data);
      document.getElementById("projectCount").textContent = data.total_projects;
      document.getElementById("skillCount").textContent = data.total_skills;
      document.getElementById("experienceCount").textContent = data.total_experiences;
    })
    .catch(err => console.error("Error fetching stats:", err));
});


const AdminAppInstance = new AdminApp();
window.AdminApp = AdminAppInstance;
