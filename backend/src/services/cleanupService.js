const Room = require("../models/Room");
const presenceService = require("./presenceService");

const INACTIVITY_TIMEOUT = 30 * 1000;

// Check every 1 minute
const CLEANUP_INTERVAL = 60 * 1000;

const cleanupInactiveRooms = async () => {
  try {
    const activeRooms = await Room.find({
      status: "active",
    });

    const now = new Date();

    for (const room of activeRooms) {
      const presence = presenceService.getRoomPresence(room.roomCode);

      // If nobody is currently connected
      if (presence.onlineCount === 0) {
        // If emptySince wasn't recorded for some reason,
        // record it now.
        if (!room.emptySince) {
          room.emptySince = now;
          await room.save();
          continue;
        }

        const inactiveTime =
          now.getTime() - room.emptySince.getTime();

        // Close room after 30 minutes of inactivity
        if (inactiveTime >= INACTIVITY_TIMEOUT) {
          room.status = "closed";

          await room.save();

          console.log(
            `Room ${room.roomCode} closed due to inactivity`
          );
        }
      }
    }
  } catch (error) {
    console.error(
      "Room cleanup failed:",
      error.message
    );
  }
};

const startCleanupService = () => {
  console.log("Room cleanup service started");

  // Run once immediately
  cleanupInactiveRooms();

  // Then run every minute
  setInterval(cleanupInactiveRooms, CLEANUP_INTERVAL);
};

module.exports = {
  startCleanupService,
  cleanupInactiveRooms,
};