
document.addEventListener("DOMContentLoaded", () => {

  const API_URL = "http://127.0.0.1:3000/api/courses";;
  const MAX_IMAGE_SIZE = 500 * 1024;
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  const LIST_PAGE = "/member-3/my_course.html";

  const $ = id => document.getElementById(id);

  const form = $("courseForm");
  const dateInput = $("completionDate");
  const categorySelect = $("courseCategory");
  const otherCategoryInput = $("otherCategory");
  const imageInput = $("certificateImage");
  const message = $("courseMessage");
  const saveButton = $("saveCourseBtn");
  const cancelButton = $("cancelEditBtn");

  const standardCategories = [
    "Programming",
    "Web Development",
    "Mobile Development",
    "Database",
    "Cybersecurity",
    "Artificial Intelligence",
    "Data Science",
    "Business & Management",
    "Design & UI/UX"
  ];

  // Show or hide Other category input
  categorySelect.addEventListener("change", () => {

    if (categorySelect.value === "Other") {

      otherCategoryInput.hidden = false;
      otherCategoryInput.required = true;

    } else {

      otherCategoryInput.hidden = true;
      otherCategoryInput.required = false;
      otherCategoryInput.value = "";

    }

  });

  const editId = new URLSearchParams(location.search).get("edit");

  let oldCourse = null;

  // Get today's date
  function today() {

    const now = new Date();

    return new Date(
      now.getTime() - now.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 10);

  }

  dateInput.max = today();

  // Read API response
  async function readResponse(response) {

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong.");
    }

    return data;

  }

  // Show message
  function showMessage(text, error = false) {

    message.textContent = text;
    message.style.color = error ? "red" : "green";

  }

  // Read certificate image
  function readImage(file) {

    return new Promise((resolve, reject) => {

      const reader = new FileReader();

      reader.onload = () => resolve(reader.result);

      reader.onerror = () => {
        reject(new Error("Could not read the image."));
      };

      reader.readAsDataURL(file);

    });

  }

  // Check verification URL
  function validHttpUrl(value) {

    if (!value) return true;

    try {

      const url = new URL(value);

      return (
        url.protocol === "http:" ||
        url.protocol === "https:"
      );

    } catch {
      return false;
    }

  }

  // Load course data when editing
  async function loadCourse() {

    if (!editId) return;

    saveButton.disabled = true;

    try {

      const response = await fetch(
        `${API_URL}/${encodeURIComponent(editId)}`,
        {
          credentials: "include"
        }
      );

      oldCourse = await readResponse(response);

      $("formTitle").textContent = "Edit Course";
      saveButton.textContent = "Save Changes";
      cancelButton.hidden = false;

      $("courseName").value = oldCourse.name || "";
      $("courseProvider").value = oldCourse.provider || "";

      // Load category
      if (standardCategories.includes(oldCourse.category)) {

        categorySelect.value = oldCourse.category;

        otherCategoryInput.hidden = true;
        otherCategoryInput.required = false;

      } else {

        categorySelect.value = "Other";

        otherCategoryInput.hidden = false;
        otherCategoryInput.required = true;
        otherCategoryInput.value = oldCourse.category || "";

      }

      $("courseLevel").value = oldCourse.level || "";

      dateInput.value = oldCourse.completionDate || "";

      $("courseDuration").value =
        oldCourse.durationHours ?? "";

      $("courseDescription").value =
        oldCourse.description || "";

      $("verificationUrl").value =
        oldCourse.verificationUrl || "";

    } catch (error) {

      showMessage(error.message || "Could not load course.", true);

    } finally {

      saveButton.disabled = false;

    }

  }

  // Cancel editing
  cancelButton.addEventListener("click", () => {

    location.href = LIST_PAGE;

  });

  // Add or update course
  form.addEventListener("submit", async event => {

    event.preventDefault();

    showMessage("");

    const name = $("courseName").value.trim();
    const provider = $("courseProvider").value.trim();

    let category = categorySelect.value;

    // Get custom category
    if (category === "Other") {
      category = otherCategoryInput.value.trim();
    }

    const level = $("courseLevel").value;
    const completionDate = dateInput.value;

    const durationRaw =
      $("courseDuration").value.trim();

    const description =
      $("courseDescription").value.trim();

    const verificationUrl =
      $("verificationUrl").value.trim();

    const file = imageInput.files[0];

    // Required fields
    if (!name || !provider || !category || !level || !completionDate) {

      showMessage("Please fill in all required fields.", true);
      return;

    }

    // Check completion date
    if (completionDate > today()) {

      showMessage("Completion date cannot be in the future.", true);
      return;

    }

    // Check course duration
    if (
      durationRaw &&
      (
        !Number.isInteger(Number(durationRaw)) ||
        Number(durationRaw) < 1 ||
        Number(durationRaw) > 10000
      )
    ) {

      showMessage(
        "Duration must be a whole number between 1 and 10000 hours.",
        true
      );

      return;

    }

    // Check verification URL
    if (!validHttpUrl(verificationUrl)) {

      showMessage(
        "Enter a valid HTTP or HTTPS verification URL.",
        true
      );

      return;

    }

    // Check image type
    if (file && !allowedTypes.includes(file.type)) {

      showMessage(
        "Only JPG, PNG, or WebP images are allowed.",
        true
      );

      return;

    }

    // Check image size
    if (file && file.size > MAX_IMAGE_SIZE) {

      showMessage(
        "Image size must not exceed 500 KB.",
        true
      );

      return;

    }

    saveButton.disabled = true;

    try {

      // Keep old image if no new image is selected
      let certificateImage =
        oldCourse?.certificateImage || "";

      if (file) {
        certificateImage = await readImage(file);
      }

      // Course data
      const courseData = {

        name,
        provider,
        category,
        level,
        completionDate,

        durationHours: durationRaw
          ? Number(durationRaw)
          : null,

        description,
        certificateImage,
        verificationUrl

      };

      let response;

      // Update existing course
      if (oldCourse) {

        response = await fetch(
          `${API_URL}/${encodeURIComponent(editId)}`,
          {

            method: "PUT",

            credentials: "include",

            headers: {
              "Content-Type": "application/json"
            },

            body: JSON.stringify(courseData)

          }
        );

      } else {

        // Add new course
        response = await fetch(API_URL, {

          method: "POST",

          credentials: "include",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify(courseData)

        });

      }

      const result = await readResponse(response);

      showMessage(result.message || "Saved successfully.");

      // Go to My Courses page
      location.href = LIST_PAGE;

    } catch (error) {

      showMessage(
        error.message || "Could not save course.",
        true
      );

      saveButton.disabled = false;

    }

  });

  // Load course when editing
  loadCourse();

});
