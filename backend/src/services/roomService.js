const Room = require("../models/Room");
const generateRoomCode = require("../utils/generateRoomCode");

// Room is closed after being empty for 30 minutes
const INACTIVITY_TIMEOUT = 30 * 1000;

// Create a new room
const createRoom = async () => {
  let roomCode;
  let existingRoom;

  // Generate a unique room code
  do {
    roomCode = generateRoomCode();

    existingRoom = await Room.findOne({
      roomCode,
      status: "active",
    });
  } while (existingRoom);

  const now = new Date();

  const room = await Room.create({
    roomCode,
    createdAt: now,
    lastActivityAt: now,
    emptySince: now,
    status: "active",
  });

  return room;
};

// Join an existing room
const joinRoom = async (roomCode) => {
  const normalizedRoomCode = roomCode.toUpperCase().trim();

  const room = await Room.findOne({
    roomCode: normalizedRoomCode,
    status: "active",
  });

  if (!room) {
    throw new Error("Room not found or already closed");
  }

  const now = new Date();

  // If the room has been empty for too long, close it
  if (
    room.emptySince &&
    now.getTime() - room.emptySince.getTime() >= INACTIVITY_TIMEOUT
  ) {
    room.status = "closed";
    await room.save();

    throw new Error("Room has expired due to inactivity");
  }

  // User is joining, so room is no longer empty
  room.emptySince = null;
  room.lastActivityAt = now;

  await room.save();

  return room;
};

// Update room activity
const touchRoomActivity = async (roomCode) => {
  const normalizedRoomCode = roomCode.toUpperCase().trim();

  await Room.findOneAndUpdate(
    {
      roomCode: normalizedRoomCode,
      status: "active",
    },
    {
      $set: {
        lastActivityAt: new Date(),
      },
    }
  );
};

// Mark room as empty
const markRoomEmpty = async (roomCode) => {
  const normalizedRoomCode = roomCode.toUpperCase().trim();

  const room = await Room.findOne({
    roomCode: normalizedRoomCode,
    status: "active",
  });

  if (!room) {
    return null;
  }

  // Only set emptySince if it isn't already set
  if (!room.emptySince) {
    room.emptySince = new Date();
    room.lastActivityAt = new Date();

    await room.save();
  }

  return room;
};

// Close a room
const closeRoom = async (roomCode) => {
  const normalizedRoomCode = roomCode.toUpperCase().trim();

  const room = await Room.findOneAndUpdate(
    {
      roomCode: normalizedRoomCode,
      status: "active",
    },
    {
      $set: {
        status: "closed",
      },
    },
    {
      new: true,
    }
  );

  return room;
};

module.exports = {
  createRoom,
  joinRoom,
  touchRoomActivity,
  markRoomEmpty,
  closeRoom,
  INACTIVITY_TIMEOUT,
};