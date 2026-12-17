
const fs = require("fs");
const path = require("path");

const skillsFile = path.join(__dirname, "../data/skills.json");

// Read skills from JSON file
function readSkills() {
    return JSON.parse(fs.readFileSync(skillsFile, "utf8"));
}

// Save skills to JSON file
function saveSkills(skills) {
    fs.writeFileSync(skillsFile, JSON.stringify(skills, null, 2));
}

// Get logged-in user's skills
const getSkills = (req, res) => {
    const skills = readSkills();

    const userSkills = skills.filter(function (skill) {
        return String(skill.userId) === String(req.session.userId);
    });

    res.json(userSkills);
};

// Add new skill
const addSkill = (req, res) => {
    const skills = readSkills();

    const newSkill = {
        id: Date.now().toString(),
        userId: req.session.userId,
        name: req.body.name,
        type: req.body.type,
        level: req.body.level
    };

    skills.push(newSkill);
    saveSkills(skills);

    res.status(201).json({
        message: "Skill added successfully",
        skill: newSkill
    });
};

// Update skill
const updateSkill = (req, res) => {
    const skills = readSkills();

    const index = skills.findIndex(function (skill) {
        return skill.id === req.params.id &&
            String(skill.userId) === String(req.session.userId);
    });

    if (index === -1) {
        return res.status(404).json({
            message: "Skill not found"
        });
    }

    skills[index] = {
        ...skills[index],
        name: req.body.name,
        type: req.body.type,
        level: req.body.level
    };

    saveSkills(skills);

    res.json({
        message: "Skill updated successfully",
        skill: skills[index]
    });
};

// Delete skill
const deleteSkill = (req, res) => {
    const skills = readSkills();

    const index = skills.findIndex(function (skill) {
        return skill.id === req.params.id &&
            String(skill.userId) === String(req.session.userId);
    });

    if (index === -1) {
        return res.status(404).json({
            message: "Skill not found"
        });
    }

    skills.splice(index, 1);
    saveSkills(skills);

    res.json({
        message: "Skill deleted successfully"
    });
};

module.exports = {
    getSkills,
    addSkill,
    updateSkill,
    deleteSkill
};
