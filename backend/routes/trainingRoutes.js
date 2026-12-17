const express = require("express");
const router = express.Router();

const trainingController = require("../controllers/trainingController");

// Only logged-in users can use the training routes
router.use((req, res, next) => {
    if (!req.session || !req.session.userId) {
        return res.status(401).json({ message: "Please log in first" });
    }
    next();
});

// Get my trainings and internships
router.get("/", trainingController.getAllTrainings);

// Add new training or internship
router.post("/", trainingController.addTraining);

// Update training or internship
router.put("/:id", trainingController.updateTraining);

// Delete training or internship
router.delete("/:id", trainingController.deleteTraining);

module.exports = router;