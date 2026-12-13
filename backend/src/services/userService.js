const generateUserId = require("../utils/generateUserId");

const createAnonymousUser = () => {
    const userId = generateUserId();

    return {
        userId,
        createdAt: new Date(),
    };
};

module.exports = {
    createAnonymousUser,
};