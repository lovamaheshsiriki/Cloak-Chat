const messageService = require("../services/messageService");
const roomService = require("../services/roomService");
const { allowMessage } = require("../utils/socketRateLimiter");
const mediaCapabilityService = require("../services/mediaCapabilityService");
const {
  hasRoomMembership,
  isRecord,
  isValidMessageId,
  isValidMessagePayload,
  payloadMatchesRoom,
} = require("../utils/socketValidation");

const emitRoomRequiredError = (socket) => {
  socket.emit("chat-error", {
    message: "You are not connected to a room",
  });
};

/*
 * Send a message
 */
const sendMessage = async (io, socket, data) => {
  try {
    const { roomCode, userId } = socket.data;

    if (!hasRoomMembership(socket)) {
      emitRoomRequiredError(socket);

      return;
    }

    if (!isRecord(data) || !payloadMatchesRoom(data, roomCode)) {
      socket.emit("chat-error", {
        message: "Invalid message or room",
      });

      return;
    }

    if (!isValidMessagePayload(data)) {
      socket.emit("chat-error", {
        message: "Message content or type is invalid",
      });

      return;
    }

    if (data.type && data.type !== "text") {
      socket.emit("chat-error", {
        message: "Media must be sent through the secure upload flow",
      });
      return;
    }

    if (!allowMessage(socket.id)) {
      socket.emit("chat-error", {
        message: "You're sending messages too quickly. Please slow down.",
      });

      return;
    }

    const { content, type = "text" } = data;

    // Create and save message
    const message = await messageService.createMessage({
      roomCode,
      senderId: userId,
      type,
      content: content.trim(),
    });

    // Update room activity
    await roomService.touchRoomActivity(roomCode);

    // Send message to everyone in the room
    io.to(roomCode).emit("new-message", messageService.toMessagePayload(message));

    console.log(
      `Message sent in ${roomCode} by ${userId}`
    );
  } catch (error) {
    console.error("Send message error:", error.message);

    socket.emit("chat-error", {
      message: "Failed to send message",
    });
  }
};

/*
 * Typing started
 */
const typingStart = (io, socket) => {
  const { roomCode, userId } = socket.data;

  if (!hasRoomMembership(socket)) {
    return;
  }

  socket.to(roomCode).emit("user-typing", {
    userId,
  });
};

/*
 * Typing stopped
 */
const typingStop = (io, socket) => {
  const { roomCode, userId } = socket.data;

  if (!hasRoomMembership(socket)) {
    return;
  }

  socket.to(roomCode).emit("user-stopped-typing", {
    userId,
  });
};

/*
 * Message delivered
 */
const messageDelivered = async (io, socket, data) => {
  try {
    const { roomCode, userId } = socket.data;

    if (!hasRoomMembership(socket)) {
      emitRoomRequiredError(socket);
      return;
    }

    if (
      !isRecord(data) ||
      !isValidMessageId(data.messageId) ||
      !payloadMatchesRoom(data, roomCode)
    ) {
      socket.emit("chat-error", {
        message: "Invalid message delivery request",
      });
      return;
    }

    const { messageId } = data;

    const message = await messageService.markMessageDelivered(
      messageId,
      userId,
      roomCode
    );

    if (!message) {
      socket.emit("chat-error", {
        message: "Message not found in this room",
      });
      return;
    }

    io.to(roomCode).emit("message-delivery-updated", {
      messageId,
      userId,
      deliveredTo: message.deliveredTo,
    });
  } catch (error) {
    console.error(
      "Message delivery error:",
      error.message
    );

    socket.emit("chat-error", {
      message: "Failed to update message delivery status",
    });
  }
};

/*
 * Message read
 */
const messageRead = async (io, socket, data) => {
  try {
    const { roomCode, userId } = socket.data;

    if (!hasRoomMembership(socket)) {
      emitRoomRequiredError(socket);
      return;
    }

    if (
      !isRecord(data) ||
      !isValidMessageId(data.messageId) ||
      !payloadMatchesRoom(data, roomCode)
    ) {
      socket.emit("chat-error", {
        message: "Invalid message read request",
      });
      return;
    }

    const { messageId } = data;

    const message = await messageService.markMessageRead(
      messageId,
      userId,
      roomCode
    );

    if (!message) {
      socket.emit("chat-error", {
        message: "Message not found in this room",
      });
      return;
    }

    io.to(roomCode).emit("message-read-updated", {
      messageId,
      userId,
      readBy: message.readBy,
    });
  } catch (error) {
    console.error(
      "Message read error:",
      error.message
    );

    socket.emit("chat-error", {
      message: "Failed to update message read status",
    });
  }
};

/*
 * Register chat-related Socket.IO events
 */
const registerChatSocket = (io, socket) => {
  socket.on("request-media-upload", (acknowledge) => {
    if (typeof acknowledge !== "function") return;

    try {
      acknowledge({ success: true, ...mediaCapabilityService.issueCapability(socket) });
    } catch (error) {
      acknowledge({ success: false, message: error.message });
    }
  });

  socket.on("send-message", async (data) => {
    await sendMessage(io, socket, data);
  });

  socket.on("typing-start", () => {
    typingStart(io, socket);
  });

  socket.on("typing-stop", () => {
    typingStop(io, socket);
  });

  socket.on("message-delivered", async (data) => {
    await messageDelivered(io, socket, data);
  });

  socket.on("message-read", async (data) => {
    await messageRead(io, socket, data);
  });
};

module.exports = {
  registerChatSocket,
  sendMessage,
  typingStart,
  typingStop,
  messageDelivered,
  messageRead,
};