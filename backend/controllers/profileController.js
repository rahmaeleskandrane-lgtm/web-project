
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const {
    readJson,
    writeJson,
    withJsonLock
} = require("../utils/jsonStorage");

// ==========================================
// UPLOADS DIRECTORY
// ==========================================

const uploadDir = path.join(__dirname, "../uploads");

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// ==========================================
// MULTER CONFIGURATION
// ==========================================

const storage = multer.diskStorage({

    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },

    filename: (req, file, cb) => {

        const uniqueName =
            Date.now() + "-" + Math.round(Math.random() * 1E9);

        const extension = path.extname(file.originalname).toLowerCase();

        cb(null, uniqueName + extension);
    }
});

// Accept image files only
const fileFilter = (req, file, cb) => {

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Only JPG, PNG and WEBP images are allowed"));
    }
};

const upload = multer({

    storage: storage,
    fileFilter: fileFilter,

    limits: {
        fileSize: 5 * 1024 * 1024
    }
});


// ==========================================
// UPLOAD MIDDLEWARE Handle Multer errors
// ==========================================

const uploadProfileImage = (req, res, next) => {

    upload.single("profileImage")(req, res, (error) => {

        if (error) {
            return res.status(400).json({
                success: false,
                message: error.code === "LIMIT_FILE_SIZE"
                    ? "Image size must not exceed 5MB"
                    : error.message
            });
        }

        next();
    });
};


// ==========================================
// IMAGE CLEANUP
// ==========================================

async function removeUploadedImage(req) {

    if (req.file) {
        await fs.promises.unlink(req.file.path).catch(() => {});
    }
}
// Delete old profile image after successful update
async function removeOldImage(imagePath) {

    if (!imagePath || !imagePath.startsWith("uploads/")) {
        return;
    }

    const filename = path.basename(imagePath);
    const fullPath = path.join(uploadDir, filename);

    await fs.promises.unlink(fullPath).catch((error) => {
        console.error("Old image deletion error:", error.message);
    });
}

// ==========================================
// GET STUDENT PROFILE
// ==========================================

const getProfile = async (req, res) => {

    try {

        const userId = req.session.userId;

        const users = await readJson("users.json");
        const profiles = await readJson("student_profiles.json");

        const user = users.find(
            user => user.user_id === userId
        );

        const profile = profiles.find(
            profile => profile.user_id === userId
        );

        if (!user || !profile) {
            return res.status(404).json({
                success: false,
                message: "Student profile not found"
            });
        }

        const studentProfile = {
            email: user.email,
            full_name: profile.full_name,
            student_id: profile.student_id,
            faculty: profile.faculty,
            department: profile.department,
            academic_year: profile.academic_year,
            bio: profile.bio,
            profile_image: profile.profile_image,
            social_links: profile.social_links || {}
        };

        return res.status(200).json({
            success: true,
            profile: studentProfile
        });

    } catch (error) {

        console.error("Profile error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not retrieve profile"
        });
    }
};

// ==========================================
// UPDATE STUDENT PROFILE
// ==========================================

const updateProfile = async (req, res) => {

    try {

        const {
            full_name,
            student_id,
            department,
            academic_year,
            bio
        } = req.body;

        // Required fields validation
        if (
            !full_name ||
            !student_id ||
            !full_name.trim() ||
            !student_id.trim()
        ) {

            await removeUploadedImage(req);

            return res.status(400).json({
                success: false,
                message: "Full name and student ID are required"
            });
        }

        const userId = req.session.userId;

        const normalizedStudentId = student_id.trim();

        return await withJsonLock(async () => {

            const profiles = await readJson("student_profiles.json");

            const profileIndex = profiles.findIndex(
                profile => profile.user_id === userId
            );

            if (profileIndex === -1) {

                await removeUploadedImage(req);

                return res.status(404).json({
                    success: false,
                    message: "Student profile not found"
                });
            }

            // Check duplicate student ID
            const existingStudent = profiles.find(
                profile =>
                    profile.student_id === normalizedStudentId &&
                    profile.user_id !== userId
            );

            if (existingStudent) {

                await removeUploadedImage(req);

                return res.status(409).json({
                    success: false,
                    message: "Student ID is already used by another student"
                });
            }

            const currentProfile = profiles[profileIndex];

            // Keep current image if no new image was uploaded
            const newImage = req.file
                ? `uploads/${req.file.filename}`
                : currentProfile.profile_image;

            const updatedProfile = {

                ...currentProfile,

                full_name: full_name.trim(),

                student_id: normalizedStudentId,

                department: department?.trim() || null,

                academic_year: academic_year?.trim() || null,

                bio: bio?.trim() || null,

                profile_image: newImage,

                updated_at: new Date().toISOString()
            };

            profiles[profileIndex] = updatedProfile;

            try {

                await writeJson(
                    "student_profiles.json",
                    profiles
                );

            } catch (error) {

                await removeUploadedImage(req);

                throw error;
            }

            // Delete previous image after successful update
            if (
                req.file &&
                currentProfile.profile_image &&
                currentProfile.profile_image !== newImage
            ) {

                await removeOldImage(currentProfile.profile_image);
            }

            return res.status(200).json({
                success: true,
                message: "Profile updated successfully"
            });

        });

    } catch (error) {

        console.error("Profile update error:", error);

        await removeUploadedImage(req);

        return res.status(500).json({
            success: false,
            message: "Could not update profile"
        });
    }
};

module.exports = {
    getProfile,
    updateProfile,
    uploadProfileImage
};
