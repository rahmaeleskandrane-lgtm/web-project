const fs = require("fs").promises;
const path = require("path");

const filePath = path.join(__dirname, "../data/trainings.json");

// Allowed text: letters (any language), numbers, spaces and a few symbols
const allowedText = /^[\p{L}\p{M}\p{N}\s.,;:!?&'"()\/+#%@_\u2019\u2013-]+$/u;

// Date format: YYYY-MM-DD
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

// Today's date as YYYY-MM-DD
function getToday() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return now.getFullYear() + "-" + month + "-" + day;
}

// Read all trainings
async function readTrainings() {
    const data = await fs.readFile(filePath, "utf8");
    return JSON.parse(data);
}

// Save trainings
async function saveTrainings(trainings) {
    await fs.writeFile(filePath, JSON.stringify(trainings, null, 2), "utf8");
}

// Is this training owned by the logged-in user?
function isMine(training, req) {
    return String(training.userId) === String(req.session.userId);
}

// Checks the data and returns either { error } or { record } (the clean record)
function validateRecord(body) {
    if (!body) {
        return { error: "No data" };
    }

    if (body.type !== "training" && body.type !== "internship") {
        return { error: "Invalid type" };
    }

    const record = { type: body.type };

    // Maximum length for each text field
    const limits = { title: 100, organization: 100, description: 500, skills: 200 };

    // Check every text field: must be text, not too long, only allowed characters
    for (const field in limits) {
        if (typeof body[field] !== "string") {
            return { error: "Invalid " + field };
        }

        const value = body[field].trim();

        if (value.length > limits[field]) {
            return { error: field + " is too long" };
        }

        if (value !== "" && !allowedText.test(value)) {
            return { error: "Characters not allowed in " + field };
        }

        record[field] = value;
    }

    if (record.title === "" || record.organization === "") {
        return { error: "Title and organization are required" };
    }

    if (!datePattern.test(body.startDate) || !datePattern.test(body.endDate)) {
        return { error: "Invalid date" };
    }

    if (body.startDate > getToday() || body.endDate > getToday()) {
        return { error: "Dates cannot be in the future" };
    }

    if (body.endDate < body.startDate) {
        return { error: "End date must be after start date" };
    }

    record.startDate = body.startDate;
    record.endDate = body.endDate;

    return { record: record };
}

// Get only the logged-in user's trainings
async function getAllTrainings(req, res) {
    try {
        const trainings = await readTrainings();
        const mine = trainings.filter(t => isMine(t, req));
        res.status(200).json(mine);
    } catch (error) {
        res.status(500).json({ message: "Failed to get trainings" });
    }
}

// Add new training
async function addTraining(req, res) {
    try {
        const result = validateRecord(req.body);

        if (result.error) {
            return res.status(400).json({ message: result.error });
        }

        const trainings = await readTrainings();

        const newTraining = result.record;
        newTraining.id = Date.now(); // unique id
        newTraining.userId = req.session.userId; // the owner

        trainings.push(newTraining);
        await saveTrainings(trainings);

        res.status(201).json(newTraining);
    } catch (error) {
        res.status(500).json({ message: "Failed to add training" });
    }
}

// Update training (only if it is mine)
async function updateTraining(req, res) {
    try {
        const result = validateRecord(req.body);

        if (result.error) {
            return res.status(400).json({ message: result.error });
        }

        const trainings = await readTrainings();
        const id = Number(req.params.id);
        const index = trainings.findIndex(t => t.id === id && isMine(t, req));

        if (index === -1) {
            return res.status(404).json({ message: "Training not found" });
        }

        trainings[index] = result.record;
        trainings[index].id = id;
        trainings[index].userId = req.session.userId;

        await saveTrainings(trainings);

        res.status(200).json(trainings[index]);
    } catch (error) {
        res.status(500).json({ message: "Failed to update training" });
    }
}

// Delete training (only if it is mine)
async function deleteTraining(req, res) {
    try {
        const trainings = await readTrainings();
        const id = Number(req.params.id);
        const remaining = trainings.filter(t => !(t.id === id && isMine(t, req)));

        if (remaining.length === trainings.length) {
            return res.status(404).json({ message: "Training not found" });
        }

        await saveTrainings(remaining);

        res.status(200).json({ message: "Deleted" });
    } catch (error) {
        res.status(500).json({ message: "Failed to delete training" });
    }
}

module.exports = {
    getAllTrainings,
    addTraining,
    updateTraining,
    deleteTraining
};