
document.addEventListener("DOMContentLoaded", function () {

    const API_URL = "http://127.0.0.1:3000/api/achievements";

    const achievementForm = document.getElementById("achievement-form");

    const titleInput = document.getElementById("achievement-title");
    const categoryInput = document.getElementById("achievement-category");
    const dateInput = document.getElementById("achievement-date");
    const descriptionInput = document.getElementById("achievement-description");

    const achievementsList = document.getElementById("achievements-list");

    const totalAchievements = document.getElementById("total-achievements");
    const honorsCount = document.getElementById("honors-count");
    const awardsCount = document.getElementById("awards-count");

    const formTitle = document.getElementById("form-title");
    const submitBtn = document.getElementById("submit-btn");

    let achievements = [];
    let editingId = null;

    // Get today's date
    function getTodayDate() {

        const today = new Date();

        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, "0");
        const day = String(today.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    // Prevent selecting future dates
    dateInput.max = getTodayDate();

    // Check for links
    function containsLink(value) {

        const linkPattern =
            /(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|io|dev|edu|gov|co|eg)\b)/i;

        return linkPattern.test(value);
    }

    // Load achievements from backend
    async function loadAchievements() {

        try {

            const response = await fetch(API_URL, {
                credentials: "include"
            });

            if (!response.ok) {
                throw new Error("Failed to load achievements");
            }

            achievements = await response.json();

            renderAchievements();

        } catch (error) {

            console.error(error);
            alert("Could not load achievements. Make sure the backend is running.");

        }
    }

    // Update statistics
    function updateStatistics() {

        const honors = achievements.filter(function (achievement) {
            return achievement.category === "Honor";
        });

        const awards = achievements.filter(function (achievement) {
            return achievement.category === "Award";
        });

        totalAchievements.textContent = achievements.length;
        honorsCount.textContent = honors.length;
        awardsCount.textContent = awards.length;
    }

    // Prevent HTML injection
    function escapeHTML(value) {

        return String(value || "").replace(/[&<>"']/g, function (character) {

            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[character];
        });
    }

    // Display achievements
    function renderAchievements() {

        achievementsList.innerHTML = "";

        if (achievements.length === 0) {

            achievementsList.innerHTML = `
                <p class="empty-message">
                    No achievements added yet.
                </p>
            `;
        }

        achievements.forEach(function (achievement) {

            const card = document.createElement("div");
            card.className = "achievement-card";

            card.innerHTML = `
                <h3>${escapeHTML(achievement.title)}</h3>

                <span class="achievement-category">
                    ${escapeHTML(achievement.category)}
                </span>

                <p class="achievement-date">
                    Date: ${escapeHTML(achievement.date)}
                </p>

                <p class="achievement-description">
                    ${escapeHTML(achievement.description)}
                </p>

                <div class="achievement-actions">

                    <button
                        type="button"
                        class="edit-btn"
                        data-id="${escapeHTML(achievement.id)}">
                        Edit
                    </button>

                    <button
                        type="button"
                        class="delete-btn"
                        data-id="${escapeHTML(achievement.id)}">
                        Delete
                    </button>

                </div>
            `;

            achievementsList.appendChild(card);

        });

        updateStatistics();
    }

    // Reset form
    function resetForm() {

        achievementForm.reset();

        editingId = null;

        formTitle.textContent = "Add New Achievement";
        submitBtn.textContent = "Add Achievement";

    }

    // Add or update achievement
    achievementForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const title = titleInput.value.trim();
        const category = categoryInput.value;
        const date = dateInput.value;
        const description = descriptionInput.value.trim();

        if (title === "" || date === "" || description === "") {

            alert("Please fill in all fields.");
            return;

        }

        // Check title length
        if (title.length > 100) {

            alert("Achievement title must not exceed 100 characters.");
            return;

        }

        // Check description length
        if (description.length > 500) {

            alert("Description must not exceed 500 characters.");
            return;

        }

        // Prevent links in title
        if (containsLink(title)) {

            alert("Links are not allowed in achievement titles.");
            return;

        }

        // Prevent links in description
        if (containsLink(description)) {

            alert("Links are not allowed in descriptions.");
            return;

        }

        // Prevent future dates
        if (date > getTodayDate()) {

            alert("Future dates are not allowed.");
            dateInput.value = "";
            return;

        }

        const achievementData = {
            title: title,
            category: category,
            date: date,
            description: description
        };

        try {

            submitBtn.disabled = true;

            let response;

            if (editingId !== null) {

                // Update achievement
                response = await fetch(`${API_URL}/${editingId}`, {
                    method: "PUT",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(achievementData)
                });

            } else {

                // Add achievement
                response = await fetch(API_URL, {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(achievementData)
                });

            }

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Could not save achievement");
            }

            await loadAchievements();

            resetForm();

            alert(result.message);

        } catch (error) {

            console.error(error);
            alert(error.message || "Something went wrong.");

        } finally {

            submitBtn.disabled = false;

        }

    });

    // Edit and Delete buttons
    document.addEventListener("click", async function (event) {

        const target = event.target;

        // Edit achievement
        if (target.classList.contains("edit-btn")) {

            const achievementId = target.dataset.id;

            const selectedAchievement = achievements.find(function (achievement) {
                return achievement.id === achievementId;
            });

            if (selectedAchievement) {

                titleInput.value = selectedAchievement.title;
                categoryInput.value = selectedAchievement.category;
                dateInput.value = selectedAchievement.date;
                descriptionInput.value = selectedAchievement.description;

                editingId = achievementId;

                formTitle.textContent = "Edit Achievement";
                submitBtn.textContent = "Update Achievement";

                achievementForm.scrollIntoView({
                    behavior: "smooth"
                });

            }
        }

        // Delete achievement
        if (target.classList.contains("delete-btn")) {

            const achievementId = target.dataset.id;

            const confirmDelete = confirm(
                "Are you sure you want to delete this achievement?"
            );

            if (confirmDelete) {

                try {

                    const response = await fetch(`${API_URL}/${achievementId}`, {
                        method: "DELETE",
                        credentials: "include"
                    });

                    const result = await response.json();

                    if (!response.ok) {
                        throw new Error(result.message || "Could not delete achievement");
                    }

                    if (editingId === achievementId) {
                        resetForm();
                    }

                    await loadAchievements();

                } catch (error) {

                    console.error(error);
                    alert(error.message || "Could not delete achievement.");

                }
            }
        }

    });

    // Initial display
    loadAchievements();

});
