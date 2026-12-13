const crypto = require("crypto");

const generateUserId = () => {
    return crypto.randomUUID();
};

module.exports = generateUserId;