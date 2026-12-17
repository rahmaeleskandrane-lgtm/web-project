
const express = require("express");
const router = express.Router();

const coursesController = require("../controllers/coursesController");
const requireAuth = require("../middleware/authMiddleware");

// All course routes require login
router.use(requireAuth);

// Get all courses
router.get("/", coursesController.getAllCourses);

// Get one course
router.get("/:id", coursesController.getCourseById);

// Add new course
router.post("/", coursesController.addCourse);

// Update course
router.put("/:id", coursesController.updateCourse);

// Delete course
router.delete("/:id", coursesController.deleteCourse);

module.exports = router;
