
document.addEventListener("DOMContentLoaded", function () {

    const LOGOUT_URL = "http://127.0.0.1:3000/api/auth/logout";
    const USER_URL = "http://127.0.0.1:3000/api/auth/me";
    const PROFILE_URL = "../frontend/profile.html";

    // Sidebar menu items
    const menuItems = [
        { title: "Dashboard", link: "../frontend/dashboard.html", icon: "🏠" },
        { title: "Personal Profile", link: "../frontend/profile.html", icon: "👤" },
        { section: "Skills & Achievements" },
        { title: "Skills", link: "../member2/skills.html", icon: "💻" },
        { title: "Achievements", link: "../member2/achievements.html", icon: "🏆" },
        { section: "Courses & Experience" },
        { title: "Courses & Certifications", link: "../member-3/my_course.html", icon: "📚" },
        { title: "Training & Internships", link: "../member-4/training.html", icon: "🎓" },
        { section: "Projects & Activities" },
        { title: "Projects & Activities", link: "../member-5/portfolio.html?section=academic", icon: "📁" },
        // { title: "Personal Projects", link: "../member-5/portfolio.html?section=personal", icon: "🖥️" },
        // { title: "Workshops", link: "../member-5/portfolio.html?section=workshops", icon: "🎤" },
        // { title: "University Events", link: "../member-5/portfolio.html?section=seminars", icon: "📅" },
        // { title: "Professional Profile", link: "../member-6/student-profile.html", icon: "🌟" },
        { title: "Professional Links", link: "../member-6/professional-links.html", icon: "🔗" },
        { title: "Logout", action: "logout", icon: "🚪" }
    ];

    const appLayout = document.querySelector(".app-layout");
    const mainContent = document.querySelector(".main-content");

    if (!appLayout || !mainContent) {
        console.error("Sidebar needs .app-layout and .main-content");
        return;
    }

    // Get the current page title before replacing the old navbar
    const oldNavbar = mainContent.querySelector(".navbar");
    const pageHeader = mainContent.querySelector(".page-header");

    const pageHeading =
        mainContent.querySelector("#formTitle") ||
        (pageHeader && pageHeader.querySelector("h1")) ||
        (oldNavbar && oldNavbar.querySelector("h1, h2"));

    const pageTitle = pageHeading
        ? pageHeading.textContent.trim()
        : document.title.split("|")[0].trim();

    // Create the shared navbar
    const navbar = document.createElement("header");
    navbar.className = "navbar";

    navbar.innerHTML = `
        <div class="navbar-left">
            <button
                class="menu-toggle"
                type="button"
                aria-label="Toggle sidebar"
                aria-expanded="false"
            >☰</button>

            <div class="navbar-brand">
                <div class="university-name">Port Said University</div>
                <div class="current-page-title"></div>
            </div>
        </div>

        <a class="navbar-user" href="${PROFILE_URL}" aria-label="Open personal profile">
            <span class="user-icon">👤</span>
            <span class="student-name">Student</span>
        </a>
    `;

    navbar.querySelector(".current-page-title").textContent = pageTitle;

    // Preserve the dynamic form title element if it exists
    if (pageHeading && pageHeading.id === "formTitle") {
        navbar.querySelector(".current-page-title").replaceWith(pageHeading);
        pageHeading.className = "current-page-title";
    }

    if (oldNavbar) {
        oldNavbar.replaceWith(navbar);
    } else {
        mainContent.prepend(navbar);
    }

    // Load logged-in student's name
    async function loadStudentName() {
        try {
            const response = await fetch(USER_URL, {
                method: "GET",
                credentials: "include"
            });

            if (!response.ok) return;

            const result = await response.json();
            const user = result.user || result.data?.user || result.data || result;

            const name =
                user.full_name ||
                user.fullName ||
                user.name ||
                user.username;

            if (name) {
                navbar.querySelector(".student-name").textContent = name;
            }

        } catch (error) {
            console.error("Could not load student name:", error);
        }
    }

    loadStudentName();

    // Create sidebar only if it does not already exist
    let sidebar = appLayout.querySelector(".sidebar");

    if (!sidebar) {
        sidebar = document.createElement("aside");
        sidebar.className = "sidebar";

        sidebar.innerHTML = `
            <div class="sidebar-logo">PSU Student Record</div>
            <nav class="sidebar-menu"></nav>
        `;

        const menu = sidebar.querySelector(".sidebar-menu");

        const currentURL = new URL(window.location.href);
        const currentPage = currentURL.pathname.split("/").pop();
        const currentSection = currentURL.searchParams.get("section");

        menuItems.forEach(item => {

            if (item.section) {
                const heading = document.createElement("p");
                heading.className = "sidebar-section-title";
                heading.textContent = item.section;
                menu.appendChild(heading);
                return;
            }

            const link = document.createElement("a");

            link.href = item.action === "logout" ? "#" : item.link;

            link.innerHTML = `
                <span class="sidebar-icon">${item.icon}</span>
                <span>${item.title}</span>
            `;

            // Highlight active page
            if (item.link) {
                const itemURL = new URL(item.link, window.location.href);
                const itemPage = itemURL.pathname.split("/").pop();

                if (currentPage === itemPage) {
                    let isActive = true;

                    if (itemPage === "portfolio.html") {
                        isActive =
                            currentSection === itemURL.searchParams.get("section");
                    }

                    if (isActive) {
                        link.classList.add("active");
                        link.setAttribute("aria-current", "page");
                    }
                }
            }

            // Logout
            if (item.action === "logout") {
                link.addEventListener("click", async function (event) {
                    event.preventDefault();

                    try {
                        link.style.pointerEvents = "none";
                        link.style.opacity = "0.6";

                        const response = await fetch(LOGOUT_URL, {
                            method: "POST",
                            credentials: "include"
                        });

                        const result = await response.json();

                        if (response.ok && result.success) {
                            window.location.href = "../frontend/login.html";
                        } else {
                            throw new Error(result.message || "Logout failed.");
                        }

                    } catch (error) {
                        console.error("Logout error:", error);
                        alert("Could not logout. Please try again.");

                        link.style.pointerEvents = "auto";
                        link.style.opacity = "1";
                    }
                });
            }

            menu.appendChild(link);
        });

        appLayout.insertBefore(sidebar, mainContent);
    }

    // Sidebar toggle
    const toggleButton = navbar.querySelector(".menu-toggle");

    appLayout.classList.add("sidebar-closed");

    toggleButton.addEventListener("click", function () {
        const isClosed = appLayout.classList.toggle("sidebar-closed");

        toggleButton.setAttribute(
            "aria-expanded",
            String(!isClosed)
        );
    });

});
