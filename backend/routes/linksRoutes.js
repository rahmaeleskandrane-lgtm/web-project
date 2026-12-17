const express = require("express");
const router = express.Router();

const linksController = require("../controllers/linksController");
const requireAuth = require("../middleware/authMiddleware");

// Protect all links routes (user must be logged in)
router.use(requireAuth);

// Get allowed platforms
router.get("/platforms", linksController.getPlatforms);

// Get all links
router.get("/", linksController.getAllLinks);

// Get one link
router.get("/:id", linksController.getLinkById);

// Add new link
router.post("/", linksController.addLink);

// Update link
router.put("/:id", linksController.updateLink);

// Delete link
router.delete("/:id", linksController.deleteLink);

module.exports = router;