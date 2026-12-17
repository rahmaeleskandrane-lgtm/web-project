
document.addEventListener("DOMContentLoaded", function () {

    const API_URL = "http://127.0.0.1:3000/api/skills";

    const skillForm = document.getElementById("skill-form");
    const skillName = document.getElementById("skill-name");
    const skillType = document.getElementById("skill-type");
    const skillLevel = document.getElementById("skill-level");

    const technicalList = document.getElementById("technical-skills-list");
    const softList = document.getElementById("soft-skills-list");

    const totalCount = document.getElementById("total-count");
    const technicalCount = document.getElementById("technical-count");
    const softCount = document.getElementById("soft-count");

    const formTitle = document.getElementById("form-title");
    const submitBtn = document.getElementById("submit-btn");

    const levelPercentages = {
        Beginner: 25,
        Intermediate: 50,
        Advanced: 75,
        Expert: 100
    };

    let skills = [];
    let editingId = null;

    // Get skills from backend
    async function loadSkills() {

        try {

            const response = await fetch(API_URL, {
                credentials: "include"
            });

            if (!response.ok) {
                throw new Error("Failed to load skills");
            }

            skills = await response.json();

            renderSkills();

        } catch (error) {

            console.error(error);
            alert("Could not load skills. Make sure the backend server is running.");

        }
    }

    // Update statistics
    function updateStatistics() {

        const technicalSkills = skills.filter(function (skill) {
            return skill.type === "Technical";
        });

        const softSkills = skills.filter(function (skill) {
            return skill.type === "Soft";
        });

        totalCount.textContent = skills.length;
        technicalCount.textContent = technicalSkills.length;
        softCount.textContent = softSkills.length;
    }

    // Prevent HTML injection
    function escapeHTML(value) {

        return String(value).replace(/[&<>"']/g, function (character) {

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

    // Display skills
    function renderSkills() {

        technicalList.innerHTML = "";
        softList.innerHTML = "";

        if (skills.length === 0) {

            technicalList.innerHTML =
                '<p class="empty-message">No technical skills added yet.</p>';

            softList.innerHTML =
                '<p class="empty-message">No soft skills added yet.</p>';
        }

        skills.forEach(function (skill) {

            const skillCard = document.createElement("div");
            skillCard.className = "skill-card";

            const percentage = levelPercentages[skill.level] || 25;

            skillCard.innerHTML = `
                <h4>${escapeHTML(skill.name)}</h4>

                <p class="skill-level">
                    Level: ${escapeHTML(skill.level)}
                </p>

                <div class="progress-container">
                    <div class="progress-bar"
                         style="width: ${percentage}%">
                    </div>
                </div>

                <div class="skill-actions">
                    <button type="button" class="edit-btn" data-id="${escapeHTML(skill.id)}">
                        Edit
                    </button>

                    <button type="button" class="delete-btn" data-id="${escapeHTML(skill.id)}">
                        Delete
                    </button>
                </div>
            `;

            if (skill.type === "Technical") {
                technicalList.appendChild(skillCard);
            } else {
                softList.appendChild(skillCard);
            }

        });

        updateStatistics();
    }

    // Reset form
    function resetForm() {

        skillForm.reset();

        editingId = null;

        formTitle.textContent = "Add New Skill";
        submitBtn.textContent = "Add Skill";
    }

    // Add or update skill
    skillForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const name = skillName.value.trim();
        const type = skillType.value;
        const level = skillLevel.value;

        if (name === "") {
            alert("Please enter a skill name.");
            return;
        }

        // Check maximum length
        if (name.length > 50) {
            alert("Skill name must not exceed 50 characters.");
            return;
        }

        // Prevent links
        const linkPattern = /(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|io|dev|edu|gov|co|eg)\b)/i;

        if (linkPattern.test(name)) {
            alert("Links are not allowed in skill names.");
            return;
        }

        // Check for duplicate skills
        const duplicate = skills.some(function (skill) {

            return skill.name.toLowerCase() === name.toLowerCase()
                && skill.type === type
                && skill.id !== editingId;

        });

        if (duplicate) {
            alert("This skill already exists in this category.");
            return;
        }

        const skillData = {
            name: name,
            type: type,
            level: level
        };

        try {

            submitBtn.disabled = true;

            let response;

            if (editingId !== null) {

                // Update skill
                response = await fetch(`${API_URL}/${editingId}`, {
                    method: "PUT",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(skillData)
                });

            } else {

                // Add new skill
                response = await fetch(API_URL, {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(skillData)
                });

            }

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Something went wrong");
            }

            await loadSkills();
            resetForm();

            alert(result.message);

        } catch (error) {

            console.error(error);
            alert(error.message || "Could not save skill.");

        } finally {

            submitBtn.disabled = false;

        }

    });

    // Edit and Delete buttons
    document.addEventListener("click", async function (event) {

        const target = event.target;

        // Edit skill
        if (target.classList.contains("edit-btn")) {

            const skillId = target.dataset.id;

            const selectedSkill = skills.find(function (skill) {
                return skill.id === skillId;
            });

            if (selectedSkill) {

                skillName.value = selectedSkill.name;
                skillType.value = selectedSkill.type;
                skillLevel.value = selectedSkill.level;

                editingId = skillId;

                formTitle.textContent = "Edit Skill";
                submitBtn.textContent = "Update Skill";

                skillForm.scrollIntoView({
                    behavior: "smooth"
                });
            }
        }

        // Delete skill
        if (target.classList.contains("delete-btn")) {

            const skillId = target.dataset.id;

            const confirmDelete = confirm(
                "Are you sure you want to delete this skill?"
            );

            if (confirmDelete) {

                try {

                    const response = await fetch(`${API_URL}/${skillId}`, {
                        method: "DELETE",
                        credentials: "include"
                    });

                    const result = await response.json();

                    if (!response.ok) {
                        throw new Error(result.message || "Could not delete skill");
                    }

                    if (editingId === skillId) {
                        resetForm();
                    }

                    await loadSkills();

                    alert(result.message);

                } catch (error) {

                    console.error(error);
                    alert(error.message || "Could not delete skill.");

                }
            }
        }

    });

    // Initial display
    loadSkills();

});
