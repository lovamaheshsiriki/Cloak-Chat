const crypto = require("node:crypto");

const { getIO } = require("../socket/socketManager");
const { hasRoomMembership } = require("../utils/socketValidation");
const { getMediaLimits } = require("../validators/mediaValidator");

const CAPABILITY_TTL_MS = 2 * 60 * 1000;
const UPLOAD_WINDOW_MS = 60 * 1000;
const DEFAULT_UPLOADS_PER_MINUTE = 5;
const capabilities = new Map();
const uploadWindows = new Map();

const getUploadLimit = () => {
  const configured = Number(process.env.MEDIA_UPLOADS_PER_MINUTE);
  return Number.isInteger(configured) && configured > 0
    ? configured
    : DEFAULT_UPLOADS_PER_MINUTE;
};

const allowUploadRequest = (socketId, now = Date.now()) => {
  const window = uploadWindows.get(socketId);

  if (!window || now - window.startedAt >= UPLOAD_WINDOW_MS) {
    uploadWindows.set(socketId, { startedAt: now, count: 1 });
    return true;
  }

  if (window.count >= getUploadLimit()) return false;
  window.count += 1;
  return true;
};

const issueCapability = (socket) => {
  for (const [token, capability] of capabilities) {
    if (capability.expiresAt <= Date.now()) capabilities.delete(token);
  }

  if (!hasRoomMembership(socket)) {
    throw new Error("You are not connected to a room");
  }

  if (!allowUploadRequest(socket.id)) {
    throw new Error("Upload limit reached. Please try again in a minute.");
  }

  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = Date.now() + CAPABILITY_TTL_MS;
  capabilities.set(token, {
    socketId: socket.id,
    userId: socket.data.userId,
    roomCode: socket.data.roomCode,
    expiresAt,
  });

  const limits = getMediaLimits();
  return {
    token,
    expiresAt,
    maxImageSizeBytes: limits.imageBytes,
    maxFileSizeBytes: limits.fileBytes,
  };
};

const revokeSocketCapabilities = (socketId) => {
  for (const [token, capability] of capabilities) {
    if (capability.socketId === socketId) capabilities.delete(token);
  }
};

const clearSocketUploadLimit = (socketId) => {
  uploadWindows.delete(socketId);
};

const consumeCapability = (token) => {
  if (typeof token !== "string" || token.length > 128) return null;

  const capability = capabilities.get(token);
  capabilities.delete(token);

  if (!capability || capability.expiresAt <= Date.now()) return null;

  const socket = getIO().sockets.sockets.get(capability.socketId);
  if (
    !hasRoomMembership(socket) ||
    socket.data.userId !== capability.userId ||
    socket.data.roomCode !== capability.roomCode
  ) {
    return null;
  }

  return {
    socketId: capability.socketId,
    userId: capability.userId,
    roomCode: capability.roomCode,
  };
};

const isCapabilitySocketActive = (capability) => {
  if (!capability) return false;

  const socket = getIO().sockets.sockets.get(capability.socketId);
  return Boolean(
    hasRoomMembership(socket) &&
      socket.data.userId === capability.userId &&
      socket.data.roomCode === capability.roomCode
  );
};

module.exports = {
  CAPABILITY_TTL_MS,
  UPLOAD_WINDOW_MS,
  allowUploadRequest,
  clearSocketUploadLimit,
  consumeCapability,
  isCapabilitySocketActive,
  issueCapability,
  revokeSocketCapabilities,
};