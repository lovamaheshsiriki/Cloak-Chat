const messageService = require("../services/messageService");
const roomService = require("../services/roomService");

const getRoomMessages = async (req, res) => {
    try {
        const { roomCode } = req.params;

        if (!roomCode) {
            return res.status(400).json({
                success: false,
                message: "Room code is required",
            });
        }

        // Make sure the room exists and is active
        await roomService.joinRoom(roomCode);

        const messages = await messageService.getRoomMessages(
            roomCode
        );

        res.status(200).json({
            success: true,
            count: messages.length,
            messages,
        });
    } catch (error) {
        console.error(
            "Get room messages error:",
            error.message
        );

        res.status(404).json({
            success: false,
            message: error.message,
        });
    }
};

module.exports = {
    getRoomMessages,
};