
const requireAuth = (req, res, next) => {

    // Check if user is logged in
    if (!req.session || !req.session.userId) {
        return res.status(401).json({
            success: false,
            message: "Please login first"
        });
    }

    // User is authenticated
    next();
};

module.exports = requireAuth;
