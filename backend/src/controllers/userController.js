const userService = require("../services/userService");

const createAnonymousUser = (req, res) => {
    try {
        const user = userService.createAnonymousUser();

        res.status(201).json({
            success: true,
            message: "Anonymous user created successfully",
            user: {
                userId: user.userId,
                createdAt: user.createdAt,
            },
        });
    } catch (error) {
        console.error("Create anonymous user error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to create anonymous user",
        });
    }
};

module.exports = {
    createAnonymousUser,
};