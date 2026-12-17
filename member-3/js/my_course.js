
document.addEventListener("DOMContentLoaded", async () => {

  const API_URL = "http://127.0.0.1:3000/api/courses";

  const list = document.getElementById("coursesList");

  // Search and Filter elements
  const courseSearch = document.getElementById("courseSearch");
  const categoryFilter = document.getElementById("categoryFilter");

  // Store all courses
  let allCourses = [];

  // Escape HTML to protect the page
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c =>
    ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[c]
  );

  // Display courses
  function displayCourses(courses) {

    if (!courses.length) {
      list.innerHTML = "<p>No matching courses found.</p>";
      return;
    }

    list.innerHTML = courses.map(course => `
      <article class="card">
        <h2>${esc(course.name)}</h2>
        <p><strong>Provider:</strong> ${esc(course.provider)}</p>
        <p><strong>Category:</strong> ${esc(course.category)}</p>
        <p><strong>Level:</strong> ${esc(course.level)}</p>
        <p><strong>Completion Date:</strong> ${esc(course.completionDate)}</p>
        <a class="btn btn-primary"
           href="course-details.html?id=${encodeURIComponent(course.id)}">
           View Details
        </a>
      </article>
    `).join("");
  }

  // Search and Filter courses
  function filterCourses() {

    const searchValue = courseSearch.value.trim().toLowerCase();
    const selectedCategory = categoryFilter.value;

    const filteredCourses = allCourses.filter(course => {

      const matchesName = String(course.name ?? "")
        .toLowerCase()
        .includes(searchValue);

      const matchesCategory =
        selectedCategory === "" ||
        course.category === selectedCategory;

      return matchesName && matchesCategory;
    });

    displayCourses(filteredCourses);
  }

  // Get courses from backend
  async function getCourses() {

    try {

      const response = await fetch(API_URL, {
        credentials: "include"
      });

      if (response.status === 401) {
        location.href = "/frontend/login.html";
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to load courses.");
      }

      const courses = await response.json();

      console.log("Saved Courses:", courses);

      allCourses = courses;

      if (!allCourses.length) {
        list.innerHTML =
          '<p>No courses added yet. Use "Add New Course" to get started.</p>';
        return;
      }

      // Display all courses initially
      displayCourses(allCourses);

    } catch (error) {

      console.error(error);

      list.innerHTML =
        "<p>Could not load courses. Please try again later.</p>";

    }
  }

  // Listen for search input
  courseSearch.addEventListener("input", filterCourses);

  // Listen for category selection
  categoryFilter.addEventListener("change", filterCourses);

  // Load courses
  getCourses();

});
