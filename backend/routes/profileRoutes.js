
const express = require("express");
const router = express.Router();

const requireAuth = require("../middleware/authMiddleware");

const {
    getProfile,
    updateProfile,
    uploadProfileImage
} = require("../controllers/profileController");

// GET student profile
router.get("/", requireAuth, getProfile);

// UPDATE student profile
router.put(
    "/",
    requireAuth,
    uploadProfileImage,
    updateProfile
);

module.exports = router;


