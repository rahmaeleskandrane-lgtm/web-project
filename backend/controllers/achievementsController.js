
const fs = require("fs");
const path = require("path");

const achievementsFile = path.join(__dirname, "../data/achievements.json");

// Read achievements from JSON file
function readAchievements() {
    return JSON.parse(fs.readFileSync(achievementsFile, "utf8"));
}

// Save achievements to JSON file
function saveAchievements(achievements) {
    fs.writeFileSync(
        achievementsFile,
        JSON.stringify(achievements, null, 2)
    );
}

// Get achievements for the logged-in user
const getAchievements = (req, res) => {
    const achievements = readAchievements();

    const userAchievements = achievements.filter(
        achievement => String(achievement.userId) === String(req.session.userId)
    );

    res.json(userAchievements);
};

// Add new achievement
const addAchievement = (req, res) => {
    const achievements = readAchievements();

    const newAchievement = {
        id: Date.now().toString(),
        userId: req.session.userId,
        title: req.body.title,
        category: req.body.category,
        date: req.body.date,
        description: req.body.description
    };

    achievements.push(newAchievement);
    saveAchievements(achievements);

    res.status(201).json({
        message: "Achievement added successfully",
        achievement: newAchievement
    });
};

// Update achievement
const updateAchievement = (req, res) => {
    const achievements = readAchievements();

    const index = achievements.findIndex(
        achievement =>
            achievement.id === req.params.id &&
            String(achievement.userId) === String(req.session.userId)
    );

    if (index === -1) {
        return res.status(404).json({
            message: "Achievement not found"
        });
    }

    achievements[index] = {
        ...achievements[index],
        title: req.body.title,
        category: req.body.category,
        date: req.body.date,
        description: req.body.description
    };

    saveAchievements(achievements);

    res.json({
        message: "Achievement updated successfully",
        achievement: achievements[index]
    });
};

// Delete achievement
const deleteAchievement = (req, res) => {
    const achievements = readAchievements();

    const index = achievements.findIndex(
        achievement =>
            achievement.id === req.params.id &&
            String(achievement.userId) === String(req.session.userId)
    );

    if (index === -1) {
        return res.status(404).json({
            message: "Achievement not found"
        });
    }

    achievements.splice(index, 1);
    saveAchievements(achievements);

    res.json({
        message: "Achievement deleted successfully"
    });
};

module.exports = {
    getAchievements,
    addAchievement,
    updateAchievement,
    deleteAchievement
};
