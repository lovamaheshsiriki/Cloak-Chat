const roomService = require("../services/roomService");

const createRoom = async (req, res) => {
    try {
        const room = await roomService.createRoom();

        res.status(201).json({
            success: true,
            message: "Room created successfully",
            room: {
                roomCode: room.roomCode,
                createdAt: room.createdAt,
                expiresAt: room.expiresAt,
                status: room.status,
            },
        });
    } catch (error) {
        console.error("Create room error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to create room",
        });
    }
};

const joinRoom = async (req, res) => {
    try {
        const { roomCode } = req.body;

        if (!roomCode) {
            return res.status(400).json({
                success: false,
                message: "Room code is required",
            });
        }

        const room = await roomService.joinRoom(roomCode);

        res.status(200).json({
            success: true,
            message: "Joined room successfully",
            room: {
                roomCode: room.roomCode,
                createdAt: room.createdAt,
                expiresAt: room.expiresAt,
                status: room.status,
            },
        });
    } catch (error) {
        console.error("Join room error:", error.message);

        res.status(404).json({
            success: false,
            message: error.message,
        });
    }
};

module.exports = {
    createRoom,
    joinRoom,
};