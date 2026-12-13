const roomService = require("../services/roomService");
const presenceService = require("../services/presenceService");
const { clearMessageLimit } = require("../utils/socketRateLimiter");
const { revokeSocketCapabilities } = require("../services/mediaCapabilityService");
const {
  isRecord,
  isValidUserId,
  normalizeRoomCode,
} = require("../utils/socketValidation");

/*
 * Join a room
 */
const joinRoom = async (io, socket, data) => {
  try {
    if (!isRecord(data)) {
      socket.emit("room-error", {
        message: "Room code and user ID are required",
      });

      return;
    }

    const normalizedRoomCode = normalizeRoomCode(data.roomCode);
    const userId = data.userId;

    // Validate input
    if (!normalizedRoomCode || !isValidUserId(userId)) {
      socket.emit("room-error", {
        message: "A valid room code and user ID are required",
      });

      return;
    }

    if (
      socket.data.roomCode &&
      socket.data.hasLeftRoom !== true &&
      (socket.data.roomCode !== normalizedRoomCode ||
        socket.data.userId !== userId)
    ) {
      socket.emit("room-error", {
        message: "Leave the current room before joining another room",
      });

      return;
    }

    // Validate room
    const room = await roomService.joinRoom(normalizedRoomCode);
    const authorizedRoomCode = room.roomCode;

    // Store room/user information on socket
    socket.data.userId = userId;
    socket.data.roomCode = authorizedRoomCode;
    socket.data.hasLeftRoom = false;

    // Join Socket.IO room
    await socket.join(authorizedRoomCode);

    // Add user to presence system
    const onlineCount = presenceService.addUserToRoom(
      authorizedRoomCode,
      userId,
      socket.id
    );

    // Update room activity
    await roomService.touchRoomActivity(authorizedRoomCode);

    // Send confirmation to the user who joined
    socket.emit("room-joined", {
      success: true,
      roomCode: authorizedRoomCode,
      userId,
      onlineCount,
    });

    // Notify other users
    socket.to(authorizedRoomCode).emit("user-joined", {
      userId,
    });

    // Send updated online count to everyone
    io.to(authorizedRoomCode).emit("online-count", {
      count: onlineCount,
    });

    console.log(
      `User ${userId} joined room ${authorizedRoomCode}`
    );
  } catch (error) {
    console.error("Join room error:", error.message);

    socket.emit("room-error", {
      message: error.message,
    });
  }
};

/*
 * Leave a room
 */
const leaveRoom = async (io, socket) => {
  try {
    clearMessageLimit(socket.id);
    revokeSocketCapabilities(socket.id);

    // Prevent duplicate leave handling
    if (socket.data.hasLeftRoom) {
      return;
    }

    const { roomCode, userId } = socket.data;

    // Nothing to leave
    if (!roomCode || !userId) {
      return;
    }

    // Mark as left immediately
    socket.data.hasLeftRoom = true;

    // Remove socket/user from presence
    const onlineCount = presenceService.removeUserFromRoom(
      roomCode,
      userId,
      socket.id
    );

    // Leave Socket.IO room
    socket.leave(roomCode);

    // Update room activity
    await roomService.touchRoomActivity(roomCode);

    // If nobody is left in the room,
    // start the inactivity period.
    if (onlineCount === 0) {
      await roomService.markRoomEmpty(roomCode);

      console.log(
        `Room ${roomCode} is now empty. Inactivity timer started.`
      );
    }

    // Notify remaining users
    socket.to(roomCode).emit("user-left", {
      userId,
    });

    // Notify remaining users about online count
    io.to(roomCode).emit("online-count", {
      count: onlineCount,
    });

    console.log(
      `User ${userId} left room ${roomCode}. Online users: ${onlineCount}`
    );

    // Clear socket data
    socket.data.roomCode = null;
    socket.data.userId = null;
  } catch (error) {
    console.error("Leave room error:", error.message);
  }
};

/*
 * Register room-related Socket.IO events
 */
const registerRoomSocket = (io, socket) => {
  socket.on("join-room", async (data) => {
    await joinRoom(io, socket, data);
  });

  socket.on("leave-room", async () => {
    await leaveRoom(io, socket);
  });
};

module.exports = {
  registerRoomSocket,
  joinRoom,
  leaveRoom,
};