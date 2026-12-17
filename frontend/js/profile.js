
document.addEventListener("DOMContentLoaded", async () => {

    const API_URL = "http://127.0.0.1:3000/api/profile";

    const setText = (id, value) => {

        const element = document.getElementById(id);

        if (!element) return;

        const hasValue =
            value !== null &&
            value !== undefined &&
            String(value).trim() !== "";

        element.textContent = hasValue
            ? value
            : "Not added yet";

        element.classList.toggle("empty-value", !hasValue);
    };


    try {

        const response = await fetch(API_URL, {
            method: "GET",
            credentials: "include"
        });

        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Could not load profile");
        }

        const student = result.profile;


        // Personal Information
        setText("studentName", student.full_name);
        setText("fullName", student.full_name);
        setText("email", student.email);
        setText("studentId", student.student_id);
        setText("studentIdInfo", student.student_id);
        setText("faculty", student.faculty);
        setText("department", student.department);
        setText("academicYear", student.academic_year);
        setText("bio", student.bio || "No introduction added yet.");


        // Profile Tags
        setText("facultyTag", student.faculty || "Faculty not added");

        setText(
            "departmentTag",
            student.department || "Department not added"
        );


        // Initials
        const initials = student.full_name
            ? student.full_name.trim().charAt(0).toUpperCase()
            : "S";

        // document.getElementById("profileInitials").textContent = initials;
        // document.getElementById("headerAvatar").textContent = initials;
const profileInitials = document.getElementById("profileInitials");
const headerAvatar = document.getElementById("headerAvatar");

if (profileInitials) {
    profileInitials.textContent = initials;
}

if (headerAvatar) {
    headerAvatar.textContent = initials;
}

        // Profile Picture
        if (student.profile_image) {

            const image = document.getElementById("profileImage");
            const initialsElement = document.getElementById("profileInitials");

            const imagePath = student.profile_image;

            const imageURL = imagePath.startsWith("http")
                ? imagePath
                : `http://127.0.0.1:3000/${imagePath.replace(/^\/+/, "")}`;

            image.hidden = true;

            image.onload = () => {

                image.hidden = false;
                initialsElement.hidden = true;

                console.log("Profile image loaded successfully.");

            };

            image.onerror = () => {

                image.hidden = true;
                initialsElement.hidden = false;

                console.error("Failed to load profile image:", imageURL);

            };

            image.src = imageURL;

        } else {

            document.getElementById("profileImage").hidden = true;
            document.getElementById("profileInitials").hidden = false;

        }


    } catch (error) {

        console.error("Profile loading error:", error);

        alert("Unable to load your profile. Please try again.");

    }

});


/* ==========================================================
   Portfolio sections (merged from the old Professional Profile page)
   Skills, courses, training, projects, activities, achievements, links
========================================================== */
document.addEventListener("DOMContentLoaded", () => {

    const API = "http://127.0.0.1:3000/api";

    const status = document.getElementById("profileStatus");

    const counters = {
        skills: document.getElementById("skillsCount"),
        courses: document.getElementById("coursesCount"),
        projects: document.getElementById("projectsCount"),
        achievements: document.getElementById("achievementsCount")
    };

    const sections = {
        skills: document.getElementById("skillsSection"),
        courses: document.getElementById("coursesSection"),
        experience: document.getElementById("experienceSection"),
        projects: document.getElementById("projectsSection"),
        activities: document.getElementById("activitiesSection"),
        achievements: document.getElementById("achievementsSection"),
        links: document.getElementById("linksSection")
    };

    // Build elements safely (textContent only)
    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null && text !== "") node.textContent = text;
        return node;
    }

    function showEmpty(container, message) {
        container.replaceChildren(el("p", "empty-message", message));
    }

    // Fetch JSON with the login session; null when the user is not logged in
    async function getJson(path) {
        const response = await fetch(`${API}${path}`, { credentials: "include" });

        if (response.status === 401) {
            window.location.href = "login.html";
            return null;
        }

        if (!response.ok) {
            throw new Error(`Request failed (${response.status})`);
        }

        return response.json();
    }

    function itemCard(title, lines, date) {
        const card = el("article", "profile-item");
        card.appendChild(el("h4", "", title));
        lines.forEach(line => { if (line) card.appendChild(el("p", "", line)); });
        if (date) card.appendChild(el("span", "item-date", date));
        return card;
    }

    function renderGrid(container, cards, emptyMessage) {
        if (cards.length === 0) {
            showEmpty(container, emptyMessage);
            return;
        }
        const grid = el("div", "profile-grid");
        cards.forEach(card => grid.appendChild(card));
        container.replaceChildren(grid);
    }

    // ---------- Skills ----------
    function renderSkills(skills) {
        counters.skills.textContent = skills.length;

        if (skills.length === 0) {
            showEmpty(sections.skills, "No skills added yet.");
            return;
        }

        const list = el("div", "skills-list");
        skills.forEach(skill => {
            const badge = el("span", "skill-badge", skill.name || "Skill");
            if (skill.level) badge.appendChild(el("small", "", `· ${skill.level}`));
            list.appendChild(badge);
        });
        sections.skills.replaceChildren(list);
    }

    // ---------- Courses ----------
    function renderCourses(courses) {
        counters.courses.textContent = courses.length;

        const cards = courses.map(course => {
            const card = itemCard(
                course.name || "Course",
                [
                    course.provider ? `🏫 ${course.provider}` : "",
                    [course.category, course.level].filter(Boolean).join(" · "),
                    course.description
                ],
                course.completionDate
            );

            // Only allow http(s) links
            if (/^https?:\/\//i.test(course.verificationUrl || "")) {
                const link = el("a", "profile-inline-link", "View verification");
                link.href = course.verificationUrl;
                link.target = "_blank";
                link.rel = "noopener noreferrer";
                card.appendChild(link);
            }
            return card;
        });

        renderGrid(sections.courses, cards, "No courses or certifications added yet.");
    }

    // ---------- Training & Internships ----------
    function renderTrainings(trainings) {
        const cards = trainings.map(item => itemCard(
            item.title || "Training",
            [
                item.type ? item.type.charAt(0).toUpperCase() + item.type.slice(1) : "",
                item.organization ? `🏢 ${item.organization}` : "",
                item.skills ? `Skills gained: ${item.skills}` : "",
                item.description
            ],
            [item.startDate, item.endDate].filter(Boolean).join(" → ")
        ));

        renderGrid(sections.experience, cards, "No training or internships added yet.");
    }

    // ---------- Portfolio (projects / workshops / events) ----------
    function portfolioCard(item) {
        const card = itemCard(
            item.title || "Untitled",
            [item.description, item.experience ? `Experience: ${item.experience}` : ""],
            item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ""
        );

        if (item.fileUrl) {
            const link = el("a", "profile-inline-link", "Open attachment");
            link.href = `http://127.0.0.1:3000${item.fileUrl}`;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            card.appendChild(link);
        }
        return card;
    }

    function renderProjects(academic, personal) {
        const all = [...academic, ...personal];
        counters.projects.textContent = all.length;
        renderGrid(sections.projects, all.map(portfolioCard), "No projects added yet.");
    }

    function renderActivities(workshops, seminars) {
        const all = [...workshops, ...seminars];
        renderGrid(sections.activities, all.map(portfolioCard), "No workshops or university events added yet.");
    }

    // ---------- Achievements ----------
    function renderAchievements(achievements) {
        counters.achievements.textContent = achievements.length;

        const cards = achievements.map(item => itemCard(
            item.title || "Achievement",
            [item.category, item.description],
            item.date
        ));

        renderGrid(sections.achievements, cards, "No awards or achievements added yet.");
    }

    // ---------- Professional links ----------
    const linkNames = {
        linkedin: "LinkedIn",
        github: "GitHub",
        behance: "Behance",
        portfolio: "Portfolio"
    };

    function renderLinks(links) {
        const list = el("div", "profile-links");

        links.forEach(item => {
            if (!/^https?:\/\//i.test(item.url || "")) return;

            const link = el("a", "profile-link", linkNames[item.platform] || item.platform || "Link");
            link.href = item.url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            list.appendChild(link);
        });

        if (!list.children.length) {
            showEmpty(sections.links, "No professional links added yet.");
            return;
        }

        sections.links.replaceChildren(list);
    }

    // ---------- Load everything (each section independent) ----------
    const failed = [];

    async function load(name, task) {
        try {
            await task();
        } catch (error) {
            console.error(`${name} loading error:`, error);
            failed.push(name);
        }
    }

    async function loadAll() {
        await Promise.all([
            load("skills", async () => {
                const data = await getJson("/skills");
                if (data) renderSkills(Array.isArray(data) ? data : []);
            }),
            load("courses", async () => {
                const data = await getJson("/courses");
                if (data) renderCourses(Array.isArray(data) ? data : []);
            }),
            load("training", async () => {
                const data = await getJson("/trainings");
                if (data) renderTrainings(Array.isArray(data) ? data : []);
            }),
            load("portfolio", async () => {
                const types = ["academic", "personal", "workshops", "seminars"];
                const results = await Promise.all(types.map(type => getJson(`/portfolio/${type}`)));
                if (results.some(result => !result)) return;
                const [academic, personal, workshops, seminars] = results.map(result => result.items || []);
                renderProjects(academic, personal);
                renderActivities(workshops, seminars);
            }),
            load("achievements", async () => {
                const data = await getJson("/achievements");
                if (data) renderAchievements(Array.isArray(data) ? data : []);
            }),
            load("links", async () => {
                const data = await getJson("/links");
                if (data) renderLinks(Array.isArray(data) ? data : []);
            })
        ]);

        if (failed.length) {
            status.textContent = `Some sections could not be loaded (${failed.join(", ")}). Check that the backend is running.`;
        }
    }

    loadAll();
});
