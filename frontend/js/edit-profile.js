
document.addEventListener("DOMContentLoaded", async () => {

    const API_URL = "http://127.0.0.1:3000/api/profile";
    const SERVER_URL = "http://127.0.0.1:3000/";

    const form = document.getElementById("editProfileForm");

    const imageInput = document.getElementById("profileImageInput");
    const imagePreview = document.getElementById("imagePreview");
    const imageInitials = document.getElementById("imageInitials");
    const removeImageButton = document.getElementById("removeImageButton");

    const saveButton = document.getElementById("saveButton");
    // const headerAvatar = document.querySelector(".navbar-user .user-icon");

    let originalImage = null;
    let selectedImage = null;


    // Get image URL
    const getImageURL = (imagePath) => {

        if (!imagePath) return null;

        return imagePath.startsWith("http")
            ? imagePath
            : SERVER_URL + imagePath.replace(/^\/+/, "");
    };


    // Display profile image or initials
    const displayImage = (imageURL, name = "S") => {

        if (imageURL) {

            imagePreview.src = imageURL;
            imagePreview.hidden = false;
            imageInitials.hidden = true;

        } else {

            imagePreview.hidden = true;
            imagePreview.src = "";
            imageInitials.hidden = false;

            imageInitials.textContent =
                name.trim().charAt(0).toUpperCase() || "S";
        }
    };


    // Load current profile data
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

        // Fill form fields
        document.getElementById("fullName").value =
            student.full_name || "";

        document.getElementById("email").value =
            student.email || "";

        document.getElementById("studentId").value =
            student.student_id || "";

        document.getElementById("faculty").value =
            student.faculty || "";

        document.getElementById("department").value =
            student.department || "";

        document.getElementById("academicYear").value =
            student.academic_year || "";

        document.getElementById("bio").value =
            student.bio || "";


        // Profile initials
        const initials = student.full_name
            ? student.full_name.trim().charAt(0).toUpperCase()
            : "S";

  
        // headerAvatar.textContent = initials;
        imageInitials.textContent = initials;

        // Current profile image
        originalImage = getImageURL(student.profile_image);

        displayImage(originalImage, student.full_name || "S");

    } catch (error) {

        console.error("Profile loading error:", error.name, error.message, error.stack);

        alert("Unable to load your profile. Please try again.");

        return;
    }


    // Preview selected image
    imageInput.addEventListener("change", () => {

        const file = imageInput.files[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {

            alert("Please choose a JPG, PNG or WEBP image.");

            imageInput.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {

            alert("Image size must not exceed 5MB.");

            imageInput.value = "";
            return;
        }

        selectedImage = file;

        const previewURL = URL.createObjectURL(file);

        displayImage(
            previewURL,
            document.getElementById("fullName").value || "S"
        );

        removeImageButton.hidden = false;
    });


    // Remove newly selected image and restore original
    removeImageButton.addEventListener("click", () => {

        selectedImage = null;
        imageInput.value = "";

        displayImage(
            originalImage,
            document.getElementById("fullName").value || "S"
        );

        removeImageButton.hidden = true;
    });


    // Update header initials when name changes
    document.getElementById("fullName").addEventListener("input", (event) => {

        const initials = event.target.value.trim()
            ? event.target.value.trim().charAt(0).toUpperCase()
            : "S";

        // headerAvatar.textContent = initials;

        if (!selectedImage && !originalImage) {
            imageInitials.textContent = initials;
        }
    });


    // Show message at the top of the page
    const showMessage = (text, type) => {

        let box = document.getElementById("topMessage");

        if (!box) {
            box = document.createElement("div");
            box.id = "topMessage";
            box.setAttribute("role", "alert");
            box.style.cssText =
                "position:fixed; top:20px; left:50%; transform:translateX(-50%); z-index:2000;";
            document.body.appendChild(box);
        }

        box.className = `alert alert-${type} shadow text-center`;
        box.textContent = text;
    };


    // Submit updated profile
    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        const fullName = document.getElementById("fullName").value.trim();
        const studentId = document.getElementById("studentId").value.trim();

        if (!fullName || !studentId) {
            showMessage("Full Name and Student ID are required.", "danger");
            return;
        }

        const formData = new FormData();

        formData.append("full_name", fullName);
        formData.append("student_id", studentId);
        formData.append("department", document.getElementById("department").value);
        formData.append("academic_year", document.getElementById("academicYear").value);
        formData.append("bio", document.getElementById("bio").value);

        if (selectedImage) {
            formData.append("profileImage", selectedImage);
        }

        let updateSuccessful = false;

        try {

            saveButton.disabled = true;
            saveButton.textContent = "Saving...";

            const response = await fetch(API_URL, {
                method: "PUT",
                credentials: "include",
                body: formData
            });

            if (response.status === 401) {
                window.location.href = "login.html";
                return;
            }

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Could not update profile");
            }

            updateSuccessful = true;

            showMessage("Edited successfully✅", "success");

            setTimeout(() => {
                window.location.href = "profile.html";
            }, 2000);

        } catch (error) {

            console.error("Profile update error:", error);

            showMessage(error.message || "Something went wrong. Please try again.", "danger");

        } finally {

            if (!updateSuccessful) {
                saveButton.disabled = false;
                saveButton.textContent = "Save Changes";
            }
        }

    });

});
