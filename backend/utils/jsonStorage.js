
const fs = require("fs").promises;
const path = require("path");

const DATA_DIR = path.join(__dirname, "../data");

// Ensure data directory exists
async function ensureDataDirectory() {
    await fs.mkdir(DATA_DIR, { recursive: true });
}

// Read JSON file
async function readJson(filename) {
    await ensureDataDirectory();

    const filePath = path.join(DATA_DIR, filename);

    try {
        const data = await fs.readFile(filePath, "utf8");
        return JSON.parse(data);

    } catch (error) {
        if (error.code === "ENOENT") {
            await writeJson(filename, []);
            return [];
        }

        throw error;
    }
}

// Write JSON file safely using a temporary file
async function writeJson(filename, data) {
    await ensureDataDirectory();

    const filePath = path.join(DATA_DIR, filename);
    const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;

    try {
        await fs.writeFile(
            tempPath,
            JSON.stringify(data, null, 4),
            "utf8"
        );

        await fs.rename(tempPath, filePath);

    } catch (error) {
        await fs.unlink(tempPath).catch(() => {});
        throw error;
    }
}

// Serialize operations to avoid simultaneous writes
let writeQueue = Promise.resolve();

function withJsonLock(callback) {
    const operation = writeQueue.then(callback, callback);

    writeQueue = operation.catch(() => {});

    return operation;
}

module.exports = {
    readJson,
    writeJson,
    withJsonLock
};
