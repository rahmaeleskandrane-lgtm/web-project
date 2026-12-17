
const session = require("express-session");
const FileStore = require("session-file-store")(session);
const path = require("path");

require("dotenv").config();

const sessionStore = new FileStore({
    path: path.join(__dirname, "../sessions"),
    ttl: 7200,
    retries: 0
});

const sessionMiddleware = session({
    key: "psu_student_session",
    secret: process.env.SESSION_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        maxAge: 1000 * 60 * 60 * 2
    }
});

module.exports = sessionMiddleware;

