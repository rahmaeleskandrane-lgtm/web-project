
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

const DATA_FILE = path.join(__dirname, "../data/portfolio_items.json");
const UPLOAD_DIR = path.join(__dirname, "../uploads/portfolio");

fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const TYPES = new Set([
    "academic",
    "personal",
    "workshops",
    "seminars"
]);

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_MIME_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation"
]);

const storage = multer.diskStorage({
    destination: (_req, _file, callback) => {
        callback(null, UPLOAD_DIR);
    },

    filename: (_req, file, callback) => {
        const extension = path.extname(file.originalname || "")
            .toLowerCase()
            .slice(0, 12);

        callback(null, `${crypto.randomUUID()}${extension}`);
    }
});

const upload = multer({
    storage,
    limits: {
        fileSize: MAX_FILE_SIZE
    },
    fileFilter: (_req, file, callback) => {
        if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
            return callback(new Error("Unsupported file type."));
        }

        callback(null, true);
    }
});

// Read portfolio items from JSON
async function readItems() {
    try {
        const raw = await fs.promises.readFile(DATA_FILE, "utf8");
        const parsed = JSON.parse(raw);

        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        if (error.code === "ENOENT") {
            return [];
        }

        throw error;
    }
}

// Prevent simultaneous writes from overwriting each other
let writeQueue = Promise.resolve();

function updateItems(mutator) {
    const task = writeQueue.then(async () => {
        const items = await readItems();
        const result = await mutator(items);

        const temporaryFile =
            `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;

        await fs.promises.writeFile(
            temporaryFile,
            JSON.stringify(items, null, 2),
            "utf8"
        );

        await fs.promises.rename(temporaryFile, DATA_FILE);

        return result;
    });

    writeQueue = task.catch(() => {});

    return task;
}

// Get the logged-in user's ID from the main session
function authenticatedUserId(req) {
    return req.session && req.session.userId != null
        ? String(req.session.userId)
        : null;
}

// Protect all portfolio endpoints
function requireMainLogin(req, res, next) {
    const userId = authenticatedUserId(req);

    if (!userId) {
        return res.status(401).json({
            success: false,
            message: "Please login first."
        });
    }

    req.portfolioUserId = userId;
    next();
}

// Validate portfolio section
function validateType(req, res, next) {
    if (!TYPES.has(req.params.type)) {
        return res.status(400).json({
            success: false,
            message: "Invalid portfolio section."
        });
    }

    next();
}

// Return only the fields needed by the frontend
function publicItem(item) {
    return {
        id: item.id,
        user_id: item.user_id,
        type: item.type,
        title: item.title,
        description: item.description,
        experience: item.experience || "",
        fileName: item.fileName || "",
        originalFileName: item.originalFileName || "",
        mimeType: item.mimeType || "",
        createdAt: item.createdAt,

        fileUrl: item.fileName
            ? `/api/portfolio/files/${encodeURIComponent(item.fileName)}`
            : null
    };
}

// GET all items in a section for the logged-in user
async function listItems(req, res, next) {
    try {
        const items = await readItems();

        const ownItems = items
            .filter(item =>
                String(item.user_id) === req.portfolioUserId &&
                item.type === req.params.type
            )
            .sort((a, b) =>
                new Date(b.createdAt) - new Date(a.createdAt)
            );

        res.json({
            success: true,
            items: ownItems.map(publicItem)
        });
    } catch (error) {
        next(error);
    }
}

// POST a new portfolio item
async function createItem(req, res, next) {
    try {
        const title = String(req.body.title || "").trim();
        const description = String(req.body.description || "").trim();
        const experience = String(req.body.experience || "").trim();

        if (!title || !description) {
            if (req.file) {
                await fs.promises.unlink(req.file.path).catch(() => {});
            }

            return res.status(400).json({
                success: false,
                message: "Title and description are required."
            });
        }

        if (
            title.length > 160 ||
            description.length > 5000 ||
            experience.length > 5000
        ) {
            if (req.file) {
                await fs.promises.unlink(req.file.path).catch(() => {});
            }

            return res.status(400).json({
                success: false,
                message: "Some fields exceed the allowed length."
            });
        }

        const item = {
            id: crypto.randomUUID(),
            user_id: req.portfolioUserId,
            type: req.params.type,
            title,
            description,
            experience,

            fileName: req.file ? req.file.filename : "",
            originalFileName: req.file ? req.file.originalname : "",
            mimeType: req.file ? req.file.mimetype : "",

            createdAt: new Date().toISOString()
        };

        await updateItems(items => {
            items.push(item);
        });

        res.status(201).json({
            success: true,
            item: publicItem(item)
        });
    } catch (error) {
        if (req.file) {
            await fs.promises.unlink(req.file.path).catch(() => {});
        }

        next(error);
    }
}

// DELETE an item belonging to the logged-in user
async function deleteItem(req, res, next) {
    try {
        const removed = await updateItems(items => {
            const index = items.findIndex(item =>
                item.id === req.params.id &&
                String(item.user_id) === req.portfolioUserId
            );

            if (index === -1) {
                return null;
            }

            return items.splice(index, 1)[0];
        });

        if (!removed) {
            return res.status(404).json({
                success: false,
                message: "Item not found."
            });
        }

        if (removed.fileName) {
            const filePath = path.join(
                UPLOAD_DIR,
                path.basename(removed.fileName)
            );

            await fs.promises.unlink(filePath).catch(() => {});
        }

        res.json({
            success: true,
            message: "Item deleted."
        });
    } catch (error) {
        next(error);
    }
}

// GET a private attachment
async function getPrivateFile(req, res, next) {
    try {
        const items = await readItems();

        const item = items.find(record =>
            record.fileName === req.params.filename &&
            String(record.user_id) === req.portfolioUserId
        );

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "File not found."
            });
        }

        const filePath = path.join(
            UPLOAD_DIR,
            path.basename(item.fileName)
        );

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                message: "File not found."
            });
        }

        const originalName = item.originalFileName || "portfolio-file";

        const encodedName = encodeURIComponent(originalName)
            .replace(/['()*]/g, char =>
                `%${char.charCodeAt(0).toString(16).toUpperCase()}`
            );

        res.setHeader(
            "Content-Type",
            item.mimeType || "application/octet-stream"
        );

        res.setHeader(
            "Content-Disposition",
            `inline; filename*=UTF-8''${encodedName}`
        );

        res.sendFile(filePath);
    } catch (error) {
        next(error);
    }
}

module.exports = {
    requireMainLogin,
    validateType,
    upload,
    listItems,
    createItem,
    deleteItem,
    getPrivateFile
};



