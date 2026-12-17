
const fs = require("fs").promises;
const path = require("path");
const { randomUUID } = require("crypto");

const filePath = path.join(__dirname, "../data/courses.json");

// Read all courses
async function readCourses() {
    const data = await fs.readFile(filePath, "utf8");
    return JSON.parse(data);
}

// Save courses
async function saveCourses(courses) {
    await fs.writeFile(
        filePath,
        JSON.stringify(courses, null, 2),
        "utf8"
    );
}

// Get all courses for logged-in user
async function getAllCourses(req, res) {
    try {
        const courses = await readCourses();

        const userCourses = courses.filter(
            course => course.userId === req.session.userId
        );

        res.status(200).json(userCourses);
    } catch (error) {
        res.status(500).json({ message: "Failed to get courses" });
    }
}

// Get one course for its owner
async function getCourseById(req, res) {
    try {
        const courses = await readCourses();

        const course = courses.find(
            c => c.id === req.params.id &&
                 c.userId === req.session.userId
        );

        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        res.status(200).json(course);
    } catch (error) {
        res.status(500).json({ message: "Failed to get course" });
    }
}

// Add new course
async function addCourse(req, res) {
    try {
        const {
            name,
            provider,
            category,
            level,
            completionDate,
            durationHours,
            description,
            certificateImage,
            verificationUrl
        } = req.body;

        if (!name || !provider || !category || !level || !completionDate) {
            return res.status(400).json({
                message: "Please provide all required course fields"
            });
        }

        const courses = await readCourses();

        const newCourse = {
            id: randomUUID(),
            userId: req.session.userId,
            name,
            provider,
            category,
            level,
            completionDate,
            durationHours: durationHours || "",
            description: description || "",
            certificateImage: certificateImage || "",
            verificationUrl: verificationUrl || ""
        };

        courses.push(newCourse);
        await saveCourses(courses);

        res.status(201).json({
            message: "Course added successfully",
            course: newCourse
        });
    } catch (error) {
        res.status(500).json({ message: "Failed to add course" });
    }
}

// Update course owned by logged-in user
async function updateCourse(req, res) {
    try {
        const courses = await readCourses();

        const index = courses.findIndex(
            c => c.id === req.params.id &&
                 c.userId === req.session.userId
        );

        if (index === -1) {
            return res.status(404).json({ message: "Course not found" });
        }

        const {
            id,
            userId,
            ...updatedData
        } = req.body;

        courses[index] = {
            ...courses[index],
            ...updatedData,
            id: courses[index].id,
            userId: courses[index].userId
        };

        await saveCourses(courses);

        res.status(200).json({
            message: "Course updated successfully",
            course: courses[index]
        });
    } catch (error) {
        res.status(500).json({ message: "Failed to update course" });
    }
}

// Delete course owned by logged-in user
async function deleteCourse(req, res) {
    try {
        const courses = await readCourses();

        const filteredCourses = courses.filter(
            c => !(c.id === req.params.id &&
                   c.userId === req.session.userId)
        );

        if (filteredCourses.length === courses.length) {
            return res.status(404).json({ message: "Course not found" });
        }

        await saveCourses(filteredCourses);

        res.status(200).json({ message: "Course deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: "Failed to delete course" });
    }
}

module.exports = {
    getAllCourses,
    getCourseById,
    addCourse,
    updateCourse,
    deleteCourse
};
