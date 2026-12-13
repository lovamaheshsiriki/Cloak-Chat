const ROOM_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/i;
const USER_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;
const MESSAGE_ID_PATTERN = /^[a-f\d]{24}$/i;
const MESSAGE_TYPES = new Set(["text", "image", "file", "system"]);
const MESSAGE_MAX_LENGTH = 2000;

const isRecord = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const normalizeRoomCode = (roomCode) => {
  if (typeof roomCode !== "string") {
    return null;
  }

  const normalizedRoomCode = roomCode.trim().toUpperCase();

  return ROOM_CODE_PATTERN.test(normalizedRoomCode)
    ? normalizedRoomCode
    : null;
};

const isValidUserId = (userId) =>
  typeof userId === "string" &&
  userId === userId.trim() &&
  USER_ID_PATTERN.test(userId);

const isValidMessagePayload = (data) => {
  if (!isRecord(data) || typeof data.content !== "string") {
    return false;
  }

  const content = data.content.trim();
  const type = data.type === undefined ? "text" : data.type;

  return (
    content.length > 0 &&
    content.length <= MESSAGE_MAX_LENGTH &&
    typeof type === "string" &&
    MESSAGE_TYPES.has(type)
  );
};

const isValidMessageId = (messageId) =>
  typeof messageId === "string" && MESSAGE_ID_PATTERN.test(messageId);

const hasRoomMembership = (socket) => {
  const { roomCode, userId, hasLeftRoom } = socket.data || {};
  const normalizedRoomCode = normalizeRoomCode(roomCode);

  return Boolean(
    socket.connected &&
      normalizedRoomCode &&
      userId &&
      hasLeftRoom !== true &&
      socket.rooms?.has(normalizedRoomCode)
  );
};

const payloadMatchesRoom = (data, roomCode) => {
  if (!isRecord(data) || !Object.hasOwn(data, "roomCode")) {
    return true;
  }

  return normalizeRoomCode(data.roomCode) === roomCode;
};

module.exports = {
  MESSAGE_MAX_LENGTH,
  hasRoomMembership,
  isRecord,
  isValidMessageId,
  isValidMessagePayload,
  isValidUserId,
  normalizeRoomCode,
  payloadMatchesRoom,
};