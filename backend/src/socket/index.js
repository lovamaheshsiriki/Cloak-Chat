const { registerRoomSocket } = require("./roomSocket");
const { registerChatSocket } = require("./chatSocket");
const { clearSocketUploadLimit } = require("../services/mediaCapabilityService");

const registerSocketEvents = (io) => {
  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Register room events
    registerRoomSocket(io, socket);

    // Register chat events
    registerChatSocket(io, socket);

    // Handle disconnect
    socket.on("disconnect", async () => {
      console.log(`Socket disconnected: ${socket.id}`);

      // Leave room and update presence
      const { leaveRoom } = require("./roomSocket");

      await leaveRoom(io, socket);
      clearSocketUploadLimit(socket.id);
    });
  });
};

module.exports = registerSocketEvents;