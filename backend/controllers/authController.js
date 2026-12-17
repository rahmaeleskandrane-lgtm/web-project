
const bcrypt = require("bcrypt");

const {
    readJson,
    writeJson,
    withJsonLock
} = require("../utils/jsonStorage");

// ==========================================
// REGISTER
// ==========================================

const register = async (req, res) => {
    try {
        const {
            full_name,
            email,
            password,
            student_id,
            faculty,
            department,
            academic_year
        } = req.body;

        // Check required fields
        if (
            !full_name ||
            !email ||
            !password ||
            !student_id ||
            !faculty
        ) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all required fields"
            });
        }

        // Normalize inputs
        const normalizedEmail = email.trim().toLowerCase();
        const normalizedStudentId = student_id.trim();

// Validate university email
const emailRegex = /^[a-zA-Z0-9._%+-]+@eng\.psu\.edu\.eg$/;

if (!emailRegex.test(normalizedEmail)) {
    return res.status(400).json({
        success: false,
        message: "Please use a valid university email address"
    });
}

// Password validation
const passwordRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^])[A-Za-z\d@$!%*?&#^]{8,}$/;

if (!passwordRegex.test(password)) {
    return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character"
    });
}

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Create user and profile together
        return await withJsonLock(async () => {

            const users = await readJson("users.json");
            const profiles = await readJson("student_profiles.json");

            // Check duplicate email
            const existingUser = users.find(
                user => user.email.toLowerCase() === normalizedEmail
            );

            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: "Email already registered"
                });
            }

            // Check duplicate student ID
            const existingStudent = profiles.find(
                profile => profile.student_id === normalizedStudentId
            );

            if (existingStudent) {
                return res.status(409).json({
                    success: false,
                    message: "Student ID already registered"
                });
            }

            // Generate IDs
            const userId = users.reduce(
                (max, user) => Math.max(max, Number(user.user_id) || 0),
                0
            ) + 1;

            const profileId = profiles.reduce(
                (max, profile) => Math.max(max, Number(profile.profile_id) || 0),
                0
            ) + 1;

            const now = new Date().toISOString();

            // Create user object
            const newUser = {
                user_id: userId,
                email: normalizedEmail,
                password_hash: passwordHash,
                created_at: now,
                updated_at: now
            };

            // Create student profile object
            const newProfile = {
                profile_id: profileId,
                user_id: userId,
                student_id: normalizedStudentId,
                full_name: full_name.trim(),
                faculty: faculty.trim(),
                department: department?.trim() || null,
                academic_year: academic_year?.trim() || null,
                bio: null,
                profile_image: null,
                created_at: now,
                updated_at: now
            };

            // Save both files
            try {
                await writeJson("users.json", [...users, newUser]);

                await writeJson(
                    "student_profiles.json",
                    [...profiles, newProfile]
                );

            } catch (error) {

                // Rollback the first file if the second write fails
                try {
                    await writeJson("users.json", users);
                } catch (rollbackError) {
                    console.error("Registration rollback error:", rollbackError);
                }

                throw error;
            }

            return res.status(201).json({
                success: true,
                message: "Account created successfully!"
            });
        });

    } catch (error) {
        console.error("Registration error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Something went wrong during registration"
        });
    }
};


// ==========================================
// LOGIN
// ==========================================

const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check required fields
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        // Read users from JSON
        const users = await readJson("users.json");

        // Find user
        const user = users.find(
            user => user.email === email.trim().toLowerCase()
        );

        // Check if user exists
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Compare password
        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Regenerate session after successful login
        req.session.regenerate((error) => {

            if (error) {
                console.error("Session error:", error);

                return res.status(500).json({
                    success: false,
                    message: "Could not create session"
                });
            }

            // Save user information in session
            req.session.userId = user.user_id;
            req.session.email = user.email;

            // Save session
            req.session.save((error) => {

                if (error) {
                    console.error("Session save error:", error);

                    return res.status(500).json({
                        success: false,
                        message: "Could not save session"
                    });
                }

                return res.status(200).json({
                    success: true,
                    message: "Login successful!",
                    user: {
                        user_id: user.user_id,
                        email: user.email
                    }
                });
            });
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Something went wrong during login"
        });
    }
};


// ==========================================
// GET CURRENT USER
// ==========================================

// function getMe(req, res) {

//     if (!req.session || !req.session.userId) {
//         return res.status(401).json({
//             success: false,
//             message: "Not authenticated"
//         });
//     }

//     return res.status(200).json({
//         success: true,
//         user: {
//             user_id: req.session.userId,
//             email: req.session.email
//         }
//     });
// }
async function getMe(req, res) {
    try {
        if (!req.session || !req.session.userId) {
            return res.status(401).json({
                success: false,
                message: "Not authenticated"
            });
        }

        const profiles = await readJson("student_profiles.json");

        const profile = profiles.find(
            item => Number(item.user_id) === Number(req.session.userId)
        );

        return res.status(200).json({
            success: true,
            user: {
                user_id: req.session.userId,
                email: req.session.email,
                full_name: profile?.full_name || "Student"
            }
        });

    } catch (error) {
        console.error("Get current user error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to get user information"
        });
    }
}

// ==========================================
// LOGOUT
// ==========================================

function logout(req, res) {

    if (!req.session) {
        return res.status(200).json({
            success: true,
            message: "Logged out successfully"
        });
    }

    req.session.destroy((error) => {

        if (error) {
            console.error("Logout error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Could not logout"
            });
        }

        res.clearCookie("psu_student_session", {
            httpOnly: true,
            secure: false,
            sameSite: "lax"
        });

        return res.status(200).json({
            success: true,
            message: "Logged out successfully"
        });
    });
}


module.exports = {
    register,
    login,
    getMe,
    logout
};

//<<<<<<< HEAD

//=======
//>>>>>>> origin/member-3-integration
