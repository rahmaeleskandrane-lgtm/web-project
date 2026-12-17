const express = require("express");

const router = express.Router();

const {
    getSkills,
    addSkill,
    updateSkill,
    deleteSkill
} = require("../controllers/skillsController");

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

// Protect all skills routes
router.use(checkLogin);

// GET user's skills
router.get("/", getSkills);

// POST new skill
router.post("/", addSkill);

// PUT update skill
router.put("/:id", updateSkill);

// DELETE skill
router.delete("/:id", deleteSkill);

module.exports = router;