
document.addEventListener("DOMContentLoaded", () => {
  const API_URL = "http://127.0.0.1:3000/api/courses";

  const details = document.getElementById("courseDetails");
  const message = document.getElementById("detailsMessage");

  const params = new URLSearchParams(location.search);
  const id = params.get("id");

  // Escape text before displaying it
  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  // Validate verification URL
  function getVerifyLink(value) {
    try {
      if (value) {
        const url = new URL(value);

        if (url.protocol === "http:" || url.protocol === "https:") {
          return url.href;
        }
      }
    } catch (error) {
      return "";
    }

    return "";
  }

  // Get one course from backend
  async function getCourse() {
    try {
      if (!id) {
        details.innerHTML = "<p>Course not found.</p>";
        return;
      }

      const response = await fetch(
        API_URL + "/" + encodeURIComponent(id),
        {
          credentials: "include"
        }
      );

      if (response.status === 401) {
        location.href = "/frontend/login.html";
        return;
      }

      if (!response.ok) {
        throw new Error("Course not found.");
      }

      const course = await response.json();
      const verifyLink = getVerifyLink(course.verificationUrl);

      // Display course details
      details.innerHTML = `
        <h2>${esc(course.name)}</h2>

        <p><strong>Course Provider:</strong> ${esc(course.provider)}</p>
        <p><strong>Category:</strong> ${esc(course.category)}</p>
        <p><strong>Level:</strong> ${esc(course.level)}</p>
        <p><strong>Completion Date:</strong> ${esc(course.completionDate)}</p>

        ${
          course.durationHours
            ? `<p><strong>Duration:</strong> ${esc(course.durationHours)} hours</p>`
            : ""
        }

        ${
          course.description
            ? `<p><strong>Description:</strong> ${esc(course.description)}</p>`
            : ""
        }

        ${
          course.certificateImage
            ? `<div>
                 <p><strong>Certificate:</strong></p>
                 <img src="${esc(course.certificateImage)}"
                      alt="Course certificate"
                      style="max-width: 100%; height: auto;">
               </div>`
            : "<p>No certificate image uploaded.</p>"
        }

        ${
          verifyLink
            ? `<p>
                 <a href="${esc(verifyLink)}"
                    target="_blank"
                    rel="noopener noreferrer">
                   Verify Certificate
                 </a>
               </p>`
            : ""
        }

        <div>
          <a class="btn btn-primary"
             href="courses.html?edit=${encodeURIComponent(course.id)}">
            Edit Course
          </a>

          <button class="btn btn-secondary"
                  type="button"
                  id="deleteCourseBtn">
            Delete Course
          </button>
        </div>
      `;

      // Delete course
      const deleteButton = document.getElementById("deleteCourseBtn");

      deleteButton.addEventListener("click", async () => {
        const confirmed = confirm(
          "Are you sure you want to delete this course?"
        );

        if (!confirmed) {
          return;
        }

        try {
          const response = await fetch(
            API_URL + "/" + encodeURIComponent(id),
            {
              method: "DELETE",
              credentials: "include"
            }
          );

          if (response.status === 401) {
            location.href = "/frontend/login.html";
            return;
          }

          if (!response.ok) {
            throw new Error("Failed to delete course.");
          }

          location.href = "my_course.html";

        } catch (error) {
          message.textContent = error.message;
        }
      });

    } catch (error) {
      details.innerHTML = "<p>Could not load course details.</p>";
      console.error(error);
    }
  }

  getCourse();
});
