const express = require("express");

const router = express.Router();

const {
    getAchievements,
    addAchievement,
    updateAchievement,
    deleteAchievement
} = require("../controllers/achievementsController");

// Check if user is logged in
const checkLogin = (req, res, next) => {
    if (!req.session || !req.session.userId) {
        return res.status(401).json({
            success: false,
            message: "Please login first"
        });
    }

    next();
};

// Protect all achievement routes
router.use(checkLogin);

// GET user's achievements
router.get("/", getAchievements);

// POST new achievement
router.post("/", addAchievement);

// PUT update achievement
router.put("/:id", updateAchievement);

// DELETE achievement
router.delete("/:id", deleteAchievement);

module.exports = router;