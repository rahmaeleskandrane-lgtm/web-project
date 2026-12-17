
const express = require("express");
const router = express.Router();

const {
    requireMainLogin,
    validateType,
    upload,
    listItems,
    createItem,
    deleteItem,
    getPrivateFile
} = require("../controllers/portfolioController");

// Open a private attachment
router.get("/files/:filename", requireMainLogin, getPrivateFile);

// Get all items in a section
router.get("/:type", requireMainLogin, validateType, listItems);

// Add a new item
router.post(
    "/:type",
    requireMainLogin,
    validateType,
    upload.single("file"),
    createItem
);

// Delete an item
router.delete(
    "/:type/:id",
    requireMainLogin,
    validateType,
    deleteItem
);

module.exports = router;

