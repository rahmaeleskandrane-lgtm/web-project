
require("dotenv").config();

const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({
    crossOriginResourcePolicy: {
        policy: "cross-origin"
    }
}));

app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials: true
}));

const sessionMiddleware = require("./config/session");

const coursesRoutes = require("./routes/coursesRoutes");
const authRoutes = require("./routes/authRoutes");
const profileRoutes = require("./routes/profileRoutes");
const linksRoutes = require("./routes/linksRoutes");
const skillsRoutes = require("./routes/skillsRoutes");
const achievementsRoutes = require("./routes/achievementsRoutes");
const trainingRoutes = require("./routes/trainingRoutes");
const portfolioRoutes = require("./routes/portfolioRoutes");

// Middlewares
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(sessionMiddleware);

// API Routes
app.use("/api/courses", coursesRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/links", linksRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/trainings", trainingRoutes);
app.use("/api/skills", skillsRoutes);
app.use("/api/achievements", achievementsRoutes);
app.use("/api/portfolio", portfolioRoutes);

// Portfolio files are private.
// They must be accessed through the authenticated portfolio route.
app.use("/uploads/portfolio", (_req, res) => {
    res.sendStatus(404);
});

// Other existing uploads remain public
app.use("/uploads", express.static(
    path.join(__dirname, "uploads")
));

app.get("/", (_req, res) => {
    res.send("PSU Student Record Backend is running!");
});

// Error handler for upload and other API errors
app.use((error, req, res, next) => {
    console.error(error);

    if (res.headersSent) {
        return next(error);
    }

    if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
            success: false,
            message: "File size must not exceed 10 MB."
        });
    }

    if (error.message === "Unsupported file type.") {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    res.status(500).json({
        success: false,
        message: "Internal server error."
    });
});

app.listen(PORT, () => {
    console.log(`Server is running on http://127.0.0.1:${PORT}`);
});

// require("dotenv").config();

// const path = require("path");
// const express = require("express");
// const cors = require("cors");
// const helmet = require("helmet");

// const app = express();
// const PORT = 3000;

// // Security
// app.use(helmet({
//     crossOriginResourcePolicy: {
//         policy: "cross-origin"
//     }
// }));

// // Allow frontend requests
// app.use(cors({
//     origin: process.env.FRONTEND_URL,
//     credentials: true
// }));

// const sessionMiddleware = require("./config/session");
// // Routes
// const coursesRoutes = require("./routes/coursesRoutes");
// const authRoutes = require("./routes/authRoutes");
// const profileRoutes = require("./routes/profileRoutes");
// const linksRoutes = require("./routes/linksRoutes");
// const skillsRoutes = require("./routes/skillsRoutes");
// const achievementsRoutes = require("./routes/achievementsRoutes");
// const trainingRoutes = require("./routes/trainingRoutes");
// const portfolioRoutes = require("./routes/portfolioRoutes");

// // Read JSON data
// app.use(express.json({ limit: "1mb" }));
// app.use(express.urlencoded({ extended: true }));

// // Session Middleware
// // Must run before protected API routes
// app.use(sessionMiddleware);

// // API Routes
// app.use("/api/courses", coursesRoutes);
// app.use("/api/profile", profileRoutes);
// app.use("/api/links", linksRoutes);
// app.use("/api/auth", authRoutes);
// app.use("/api/trainings", trainingRoutes);
// app.use("/api/skills", skillsRoutes);
// app.use("/api/achievements", achievementsRoutes);
// app.use("/api/portfolio", portfolioRoutes);

// // Portfolio uploads are private and must only be served through /api/portfolio/files/:filename.
// app.use("/uploads/portfolio", (_req, res) => res.sendStatus(404));
// // Existing public uploads used by other project modules remain unchanged.
// app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// // Test Route
// app.get("/", (req, res) => {
//     res.send("PSU Student Record Backend is running!");
// });

// // Start Server
// app.listen(PORT, () => {
//     console.log(`Server is running on http://localhost:${PORT}`);
// });
