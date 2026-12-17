
document.addEventListener("DOMContentLoaded", async () => {

    const API_BASE = "http://127.0.0.1:3000/api";
    const API_URL = `${API_BASE}/profile`;
    const SERVER_URL = "http://127.0.0.1:3000/";
    const COURSE_HOURS_GOAL = 40;

    // HTML Elements
    const studentName = document.getElementById("studentName");
    const studentId = document.getElementById("studentId");
    const faculty = document.getElementById("faculty");
    const department = document.getElementById("department");
    const academicYear = document.getElementById("academicYear");

    const studentImage = document.getElementById("studentImage");
    const studentInitials = document.getElementById("studentInitials");
    const headerAvatar = document.getElementById("headerAvatar");
    const dashboardStatus = document.getElementById("dashboardStatus");

    // KPI Elements
    const kpiCourses = document.getElementById("kpiCourses");
    const kpiCourseHours = document.getElementById("kpiCourseHours");
    const kpiSkills = document.getElementById("kpiSkills");
    const kpiSkillsBreakdown = document.getElementById("kpiSkillsBreakdown");
    const kpiPortfolio = document.getElementById("kpiPortfolio");
    const kpiPortfolioBreakdown = document.getElementById("kpiPortfolioBreakdown");
    const kpiExperience = document.getElementById("kpiExperience");
    const kpiExperienceBreakdown = document.getElementById("kpiExperienceBreakdown");

    // Progress Elements
    const overallScoreValue = document.getElementById("overallScoreValue");

    const chartInstances = {};

    // Display text safely
    function setText(element, value) {
        if (!element) return;

        element.textContent =
            value && String(value).trim() !== ""
                ? value
                : "--";
    }

    // Get student initials
    function getInitials(name) {
        if (!name || typeof name !== "string") {
            return "S";
        }

        const words = name.trim().split(/\s+/);

        return words
            .slice(0, 2)
            .map(word => word.charAt(0).toUpperCase())
            .join("");
    }

    // Display profile image
    function displayProfileImage(imagePath) {
        if (!imagePath) {
            return;
        }

        const imageURL = new URL(imagePath, SERVER_URL).href;

        studentImage.onload = () => {
            studentImage.hidden = false;
            studentInitials.hidden = true;
        };

        studentImage.onerror = () => {
            studentImage.hidden = true;
            studentInitials.hidden = false;
            console.error("Failed to load dashboard profile image.");
        };

        studentImage.src = imageURL;
    }

    // Fetch helper that redirects on 401 and returns JSON
    async function fetchJson(endpoint) {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            method: "GET",
            credentials: "include"
        });

        if (response.status === 401) {
            window.location.href = "login.html";
            return null;
        }

        if (!response.ok) {
            throw new Error(`Failed request to ${endpoint} (${response.status})`);
        }

        return response.json();
    }

    // Safe loader for optional secondary sections
    async function safeLoad(label, endpoint, fallback, failedSections) {
        try {
            const data = await fetchJson(endpoint);
            return data === null ? fallback : data;
        } catch (error) {
            console.warn(`Dashboard section "${label}" failed:`, error);
            failedSections.push(label);
            return fallback;
        }
    }

    // Update a single progress bar item
    function updateProgressBar(prefix, percent, detailText) {
        const clamped = Math.max(0, Math.min(100, Math.round(percent)));
        const bar = document.getElementById(`${prefix}ProgressBar`);
        const pct = document.getElementById(`${prefix}ProgressPercent`);
        const detail = document.getElementById(`${prefix}ProgressDetail`);

        if (bar) bar.style.width = `${clamped}%`;
        if (pct) pct.textContent = `${clamped}%`;
        if (detail) detail.textContent = detailText;

        return clamped;
    }

    // Render Chart.js chart, or lightweight Canvas fallback if Chart.js is unavailable
    function renderChart(canvasId, config) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;

        if (chartInstances[canvasId]) {
            chartInstances[canvasId].destroy();
        }

        if (typeof window.Chart === "function") {
            chartInstances[canvasId] = new window.Chart(canvas, config);
            return;
        }

        drawFallbackCanvas(canvas, config);
    }

    function drawFallbackCanvas(canvas, config) {
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const width = canvas.parentElement ? canvas.parentElement.clientWidth : 400;
        const height = canvas.parentElement ? canvas.parentElement.clientHeight : 240;
        canvas.width = width;
        canvas.height = height;
        ctx.clearRect(0, 0, width, height);

        const labels = (config.data && config.data.labels) || [];
        const dataset = (config.data && config.data.datasets && config.data.datasets[0]) || { data: [] };
        const values = dataset.data || [];
        const maxVal = Math.max(1, ...values);

        if (!labels.length) return;

        const padLeft = 36;
        const padBottom = 30;
        const padTop = 16;
        const chartW = Math.max(60, width - padLeft - 16);
        const chartH = Math.max(60, height - padTop - padBottom);
        const barW = Math.max(12, Math.min(36, (chartW / labels.length) * 0.55));
        const step = chartW / labels.length;

        ctx.font = "11px Arial, sans-serif";
        ctx.textAlign = "center";

        values.forEach((val, idx) => {
            const x = padLeft + idx * step + step / 2;
            const barH = (val / maxVal) * chartH;
            const y = padTop + chartH - barH;
            const color = Array.isArray(dataset.backgroundColor)
                ? dataset.backgroundColor[idx % dataset.backgroundColor.length]
                : (dataset.backgroundColor || "#2563eb");

            ctx.fillStyle = color;
            ctx.fillRect(x - barW / 2, y, barW, barH);

            ctx.fillStyle = "#153e68";
            ctx.fillText(String(val), x, Math.max(12, y - 4));

            ctx.fillStyle = "#64748b";
            const shortLabel = String(labels[idx]).slice(0, 9);
            ctx.fillText(shortLabel, x, height - 10);
        });
    }

    // Build timeline buckets for the last 6 months (or active months)
    function buildMonthlyTimeline(courses, trainings, achievements, portfolioItems) {
        const dated = [];

        courses.forEach(c => {
            if (c.completionDate) dated.push(c.completionDate);
        });
        trainings.forEach(t => {
            if (t.startDate) dated.push(t.startDate);
        });
        achievements.forEach(a => {
            if (a.date) dated.push(a.date);
        });
        portfolioItems.forEach(p => {
            if (p.createdAt) dated.push(p.createdAt);
        });

        const countsByMonth = {};
        dated.forEach(raw => {
            const d = new Date(raw);
            if (Number.isNaN(d.getTime())) return;
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
            countsByMonth[key] = (countsByMonth[key] || 0) + 1;
        });

        const keys = Object.keys(countsByMonth).sort().slice(-6);
        return {
            labels: keys,
            counts: keys.map(k => countsByMonth[k])
        };
    }

    // Render recent milestones list safely
    function renderRecentMilestones(courses, trainings, achievements, portfolioItems) {
        const list = document.getElementById("recentMilestones");
        if (!list) return;

        const events = [];

        courses.forEach(c => {
            events.push({
                type: "Course",
                title: c.name || "Untitled Course",
                meta: [c.provider, c.level].filter(Boolean).join(" · "),
                date: c.completionDate || ""
            });
        });

        trainings.forEach(t => {
            events.push({
                type: t.type === "internship" ? "Internship" : "Training",
                title: t.title || "Training Experience",
                meta: t.organization || "",
                date: t.endDate || t.startDate || ""
            });
        });

        achievements.forEach(a => {
            events.push({
                type: "Achievement",
                title: a.title || "Achievement",
                meta: a.category || "",
                date: a.date || ""
            });
        });

        portfolioItems.forEach(p => {
            events.push({
                type: p.type ? p.type.charAt(0).toUpperCase() + p.type.slice(1) : "Portfolio",
                title: p.title || "Portfolio Item",
                meta: p.originalFileName || p.description || "",
                date: p.createdAt ? p.createdAt.slice(0, 10) : ""
            });
        });

        events.sort((a, b) => {
            const ta = a.date ? new Date(a.date).getTime() : 0;
            const tb = b.date ? new Date(b.date).getTime() : 0;
            return tb - ta;
        });

        const top = events.slice(0, 5);
        list.replaceChildren();

        if (!top.length) {
            const empty = document.createElement("li");
            empty.className = "milestone-empty";
            empty.textContent = "No progress milestones recorded yet. Start by adding a course, skill, or project.";
            list.appendChild(empty);
            return;
        }

        top.forEach(item => {
            const li = document.createElement("li");
            li.className = "milestone-item";

            const left = document.createElement("div");
            left.className = "milestone-left";

            const badge = document.createElement("span");
            badge.className = "milestone-badge";
            badge.textContent = item.type;

            const textWrap = document.createElement("div");
            const title = document.createElement("div");
            title.className = "milestone-title";
            title.textContent = item.title;

            textWrap.appendChild(title);

            if (item.meta) {
                const meta = document.createElement("div");
                meta.className = "milestone-meta";
                meta.textContent = item.meta;
                textWrap.appendChild(meta);
            }

            left.appendChild(badge);
            left.appendChild(textWrap);

            const dateEl = document.createElement("span");
            dateEl.className = "milestone-date";
            dateEl.textContent = item.date || "No date";

            li.appendChild(left);
            li.appendChild(dateEl);
            list.appendChild(li);
        });
    }

    // Load student profile + progress analytics
    async function loadDashboard() {
        try {
            const data = await fetchJson("/profile");
            if (!data) return;

            if (!data.success || !data.profile) {
                throw new Error("Invalid profile response.");
            }

            const student = data.profile;

            // Student Name & Info
            const name = student.full_name || "Student";
            setText(studentName, name);
            setText(studentId, student.student_id);
            setText(faculty, student.faculty);
            setText(department, student.department);
            setText(academicYear, student.academic_year);

            // Student Initials & Avatar
            const initials = getInitials(name);
            studentInitials.textContent = initials;
            headerAvatar.textContent = initials;
            displayProfileImage(student.profile_image);

            // Load all student progress datasets in parallel using existing backend APIs
            const failedSections = [];
            const [
                coursesRaw,
                skillsRaw,
                trainingsRaw,
                achievementsRaw,
                linksRaw,
                academicRaw,
                personalRaw,
                workshopsRaw,
                seminarsRaw
            ] = await Promise.all([
                safeLoad("Courses", "/courses", [], failedSections),
                safeLoad("Skills", "/skills", [], failedSections),
                safeLoad("Trainings", "/trainings", [], failedSections),
                safeLoad("Achievements", "/achievements", [], failedSections),
                safeLoad("Links", "/links", [], failedSections),
                safeLoad("Academic Projects", "/portfolio/academic", { items: [] }, failedSections),
                safeLoad("Personal Projects", "/portfolio/personal", { items: [] }, failedSections),
                safeLoad("Workshops", "/portfolio/workshops", { items: [] }, failedSections),
                safeLoad("University Events", "/portfolio/seminars", { items: [] }, failedSections)
            ]);

            const courses = Array.isArray(coursesRaw) ? coursesRaw : [];
            const skills = Array.isArray(skillsRaw) ? skillsRaw : [];
            const trainings = Array.isArray(trainingsRaw) ? trainingsRaw : [];
            const achievements = Array.isArray(achievementsRaw) ? achievementsRaw : [];
            const links = Array.isArray(linksRaw) ? linksRaw : [];

            const academic = Array.isArray(academicRaw.items) ? academicRaw.items : [];
            const personal = Array.isArray(personalRaw.items) ? personalRaw.items : [];
            const workshops = Array.isArray(workshopsRaw.items) ? workshopsRaw.items : [];
            const seminars = Array.isArray(seminarsRaw.items) ? seminarsRaw.items : [];

            const projectsCount = academic.length + personal.length;
            const activitiesCount = workshops.length + seminars.length;
            const allPortfolio = [...academic, ...personal, ...workshops, ...seminars];

            // --- 1. KPI Summary Cards ---
            const totalHours = courses.reduce((sum, c) => sum + (Number(c.durationHours) || 0), 0);
            if (kpiCourses) kpiCourses.textContent = courses.length;
            if (kpiCourseHours) kpiCourseHours.textContent = `${totalHours} learning hours logged`;

            const techSkills = skills.filter(s => String(s.type).toLowerCase() === "technical").length;
            const softSkills = skills.filter(s => String(s.type).toLowerCase() === "soft").length;
            if (kpiSkills) kpiSkills.textContent = skills.length;
            if (kpiSkillsBreakdown) kpiSkillsBreakdown.textContent = `${techSkills} Technical · ${softSkills} Soft`;

            if (kpiPortfolio) kpiPortfolio.textContent = allPortfolio.length;
            if (kpiPortfolioBreakdown) kpiPortfolioBreakdown.textContent = `${projectsCount} Projects · ${activitiesCount} Activities`;

            if (kpiExperience) kpiExperience.textContent = achievements.length + trainings.length;
            if (kpiExperienceBreakdown) {
                kpiExperienceBreakdown.textContent = `${achievements.length} Achievements · ${trainings.length} Trainings`;
            }

            // --- 2. Progress Bars ---
            const profileFields = [
                student.full_name,
                student.student_id,
                student.faculty,
                student.department,
                student.academic_year,
                student.bio,
                student.profile_image,
                links.length > 0 ? "has-links" : ""
            ];
            const filledProfileFields = profileFields.filter(v => v && String(v).trim() !== "").length;
            const profilePct = updateProgressBar(
                "profile",
                (filledProfileFields / profileFields.length) * 100,
                `${filledProfileFields} / ${profileFields.length} profile fields & links completed`
            );

            const levelWeights = { beginner: 35, intermediate: 70, advanced: 100 };
            const skillsScoreSum = skills.reduce((sum, s) => {
                const key = String(s.level || "").trim().toLowerCase();
                return sum + (levelWeights[key] || 50);
            }, 0);
            const skillsAvg = skills.length ? skillsScoreSum / skills.length : 0;
            const skillsPct = updateProgressBar(
                "skills",
                skillsAvg,
                skills.length
                    ? `Average mastery across ${skills.length} recorded skill(s)`
                    : "No skills recorded yet"
            );

            const hoursPct = updateProgressBar(
                "courses",
                (totalHours / COURSE_HOURS_GOAL) * 100,
                `${totalHours} / ${COURSE_HOURS_GOAL} hours completed across ${courses.length} course(s)`
            );

            const activeAreas = [
                courses.length > 0,
                skills.length > 0,
                trainings.length > 0,
                achievements.length > 0,
                projectsCount > 0,
                activitiesCount > 0
            ].filter(Boolean).length;
            const portfolioPct = updateProgressBar(
                "portfolio",
                (activeAreas / 6) * 100,
                `${activeAreas} / 6 portfolio & experience areas active`
            );

            const overallPct = Math.round((profilePct + skillsPct + hoursPct + portfolioPct) / 4);
            if (overallScoreValue) overallScoreValue.textContent = `${overallPct}%`;

            // --- 3. Charts ---
            // Chart 1: Activity Timeline
            const timeline = buildMonthlyTimeline(courses, trainings, achievements, allPortfolio);
            const timelineEmptyMsg = document.getElementById("timelineEmptyMsg");
            if (!timeline.labels.length && timelineEmptyMsg) {
                timelineEmptyMsg.hidden = false;
            }
            renderChart("activityTimelineChart", {
                type: "line",
                data: {
                    labels: timeline.labels.length ? timeline.labels : ["No Data"],
                    datasets: [{
                        label: "Activities Logged",
                        data: timeline.counts.length ? timeline.counts : [0],
                        borderColor: "#153e68",
                        backgroundColor: "rgba(37, 99, 235, 0.14)",
                        borderWidth: 2.5,
                        tension: 0.35,
                        fill: true,
                        pointRadius: 4,
                        pointBackgroundColor: "#153e68"
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        y: { beginAtZero: true, ticks: { precision: 0 } }
                    }
                }
            });

            // Chart 2: Skills by Level
            const beginnerCount = skills.filter(s => String(s.level).toLowerCase() === "beginner").length;
            const intermediateCount = skills.filter(s => String(s.level).toLowerCase() === "intermediate").length;
            const advancedCount = skills.filter(s => String(s.level).toLowerCase() === "advanced").length;
            const skillsEmptyMsg = document.getElementById("skillsEmptyMsg");
            if (!skills.length && skillsEmptyMsg) {
                skillsEmptyMsg.hidden = false;
            }
            renderChart("skillsLevelChart", {
                type: "doughnut",
                data: {
                    labels: ["Beginner", "Intermediate", "Advanced"],
                    datasets: [{
                        data: [beginnerCount, intermediateCount, advancedCount],
                        backgroundColor: ["#93c5fd", "#2563eb", "#153e68"],
                        borderWidth: 0
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: "bottom" }
                    }
                }
            });

            // Chart 3: Record Breakdown
            renderChart("recordBreakdownChart", {
                type: "bar",
                data: {
                    labels: [
                        "Courses",
                        "Skills",
                        "Academic",
                        "Personal",
                        "Workshops",
                        "Events",
                        "Trainings",
                        "Awards",
                        "Links"
                    ],
                    datasets: [{
                        label: "Total Items",
                        data: [
                            courses.length,
                            skills.length,
                            academic.length,
                            personal.length,
                            workshops.length,
                            seminars.length,
                            trainings.length,
                            achievements.length,
                            links.length
                        ],
                        backgroundColor: [
                            "#153e68",
                            "#2563eb",
                            "#0d9488",
                            "#14b8a6",
                            "#f59e0b",
                            "#fbbf24",
                            "#6366f1",
                            "#ec4899",
                            "#64748b"
                        ],
                        borderRadius: 6
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        y: { beginAtZero: true, ticks: { precision: 0 } }
                    }
                }
            });

            // Chart 4: Courses by Category
            const categoryCounts = {};
            courses.forEach(c => {
                const cat = c.category && String(c.category).trim() ? c.category.trim() : "Other";
                categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
            });
            const catLabels = Object.keys(categoryCounts);
            const catValues = catLabels.map(k => categoryCounts[k]);
            const coursesEmptyMsg = document.getElementById("coursesEmptyMsg");
            if (!courses.length && coursesEmptyMsg) {
                coursesEmptyMsg.hidden = false;
            }
            renderChart("coursesCategoryChart", {
                type: "doughnut",
                data: {
                    labels: catLabels.length ? catLabels : ["No Courses"],
                    datasets: [{
                        data: catValues.length ? catValues : [1],
                        backgroundColor: catLabels.length
                            ? ["#153e68", "#2563eb", "#0d9488", "#f59e0b", "#6366f1", "#ec4899", "#84cc16"]
                            : ["#e2e8f0"],
                        borderWidth: 0
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: "bottom" }
                    }
                }
            });

            // --- 4. Recent Milestones ---
            renderRecentMilestones(courses, trainings, achievements, allPortfolio);

            // --- 5. Status Badge ---
            if (dashboardStatus) {
                if (failedSections.length) {
                    dashboardStatus.textContent = `Partial sync (${failedSections.length} section(s) unavailable)`;
                    dashboardStatus.classList.add("is-error");
                } else {
                    dashboardStatus.textContent = "All progress synced";
                    dashboardStatus.classList.remove("is-error");
                }
            }
        } catch (error) {
            console.error("Dashboard Error:", error);
            setText(studentName, "Unable to load profile");
            if (dashboardStatus) {
                dashboardStatus.textContent = "Unable to sync progress";
                dashboardStatus.classList.add("is-error");
            }
        }
    }

    loadDashboard();

});


/* ============================================================================
   Original dashboard.js (kept as comment per user request - do not delete)
============================================================================
document.addEventListener("DOMContentLoaded", async () => {

    const API_URL = "http://127.0.0.1:3000/api/profile";
    const SERVER_URL = "http://127.0.0.1:3000/";

    // HTML Elements
    const studentName = document.getElementById("studentName");
    const studentId = document.getElementById("studentId");
    const faculty = document.getElementById("faculty");
    const department = document.getElementById("department");
    const academicYear = document.getElementById("academicYear");

    const studentImage = document.getElementById("studentImage");
    const studentInitials = document.getElementById("studentInitials");
    const headerAvatar = document.getElementById("headerAvatar");

    


    // Display text safely
    function setText(element, value) {
        if (!element) return;

        element.textContent =
            value && String(value).trim() !== ""
                ? value
                : "--";
    }


    // Get student initials
    function getInitials(name) {

        if (!name || typeof name !== "string") {
            return "S";
        }

        const words = name.trim().split(/\s+/);

        return words
            .slice(0, 2)
            .map(word => word.charAt(0).toUpperCase())
            .join("");
    }


    // Display profile image
    function displayProfileImage(imagePath) {

        if (!imagePath) {
            return;
        }

        const imageURL = new URL(imagePath, SERVER_URL).href;

        studentImage.onload = () => {
            studentImage.hidden = false;
            studentInitials.hidden = true;
        };

        studentImage.onerror = () => {
            studentImage.hidden = true;
            studentInitials.hidden = false;

            console.error("Failed to load dashboard profile image.");
        };

        studentImage.src = imageURL;
    }



    // Load student profile
    async function loadDashboard() {

        try {

            const response = await fetch(API_URL, {
                method: "GET",
                credentials: "include"
            });


            // Redirect if the session has expired
            if (response.status === 401) {
                window.location.href = "login.html";
                return;
            }


            if (!response.ok) {
                throw new Error("Failed to load student profile.");
            }


            const data = await response.json();

            if (!data.success || !data.profile) {
                throw new Error("Invalid profile response.");
            }


            const student = data.profile;


            // Student Name
            const name = student.full_name || "Student";

            setText(studentName, name);


            // Student Information
            setText(studentId, student.student_id);
            setText(faculty, student.faculty);
            setText(department, student.department);
            setText(academicYear, student.academic_year);


            // Student Initials
            const initials = getInitials(name);

            studentInitials.textContent = initials;
            headerAvatar.textContent = initials;


            // Profile Image
            displayProfileImage(student.profile_image);

        } catch (error) {

            console.error("Dashboard Error:", error);

            setText(studentName, "Unable to load profile");

        }

    }


    loadDashboard();

});
============================================================================ */
