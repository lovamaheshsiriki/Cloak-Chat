const assert = require("node:assert/strict");
const test = require("node:test");

const messageService = require("../src/services/messageService");
const roomService = require("../src/services/roomService");
const { registerChatSocket } = require("../src/socket/chatSocket");
const {
  MESSAGE_MAX_LENGTH,
  hasRoomMembership,
  isValidMessageId,
  isValidMessagePayload,
  normalizeRoomCode,
} = require("../src/utils/socketValidation");
const {
  MESSAGE_LIMIT,
  MESSAGE_WINDOW_MS,
  allowMessage,
  clearMessageLimit,
} = require("../src/utils/socketRateLimiter");

test("socket payload validation enforces room, content, type, and ID formats", () => {
  assert.equal(normalizeRoomCode("ab2cd3"), "AB2CD3");
  assert.equal(normalizeRoomCode("AIO123"), null);
  assert.equal(normalizeRoomCode("ABCDE"), null);

  assert.equal(isValidMessagePayload({ content: " hello " }), true);
  assert.equal(isValidMessagePayload({ content: " " }), false);
  assert.equal(isValidMessagePayload({ content: null }), false);
  assert.equal(isValidMessagePayload({ content: "hello", type: "unknown" }), false);
  assert.equal(
    isValidMessagePayload({ content: "x".repeat(MESSAGE_MAX_LENGTH + 1) }),
    false
  );
  assert.equal(isValidMessageId("507f1f77bcf86cd799439011"), true);
  assert.equal(isValidMessageId("not-a-message-id"), false);
});

test("room actions require the connected socket's actual room membership", () => {
  const socket = {
    connected: true,
    data: {
      userId: "anonymous-user",
      roomCode: "AB2CD3",
    },
    rooms: new Set(["socket-1", "AB2CD3"]),
  };

  assert.equal(hasRoomMembership(socket), true);
  socket.rooms.delete("AB2CD3");
  assert.equal(hasRoomMembership(socket), false);
});

test("chat handlers use socket identity and reject invalid/cross-room actions", async () => {
  const originalCreateMessage = messageService.createMessage;
  const originalTouchRoomActivity = roomService.touchRoomActivity;
  const originalMarkDelivered = messageService.markMessageDelivered;
  const originalMarkRead = messageService.markMessageRead;
  const handlers = new Map();
  const socketEvents = [];
  const broadcasts = [];
  const createdMessages = [];

  messageService.createMessage = async (message) => {
    createdMessages.push(message);
    return {
      ...message,
      _id: "507f1f77bcf86cd799439011",
      createdAt: new Date(),
    };
  };
  roomService.touchRoomActivity = async () => {};
  messageService.markMessageDelivered = async (...args) => args;
  messageService.markMessageRead = async (...args) => args;

  const socket = {
    id: "socket-security-test",
    connected: true,
    data: {
      userId: "trusted-user",
      roomCode: "AB2CD3",
      hasLeftRoom: false,
    },
    rooms: new Set(["socket-security-test", "AB2CD3"]),
    on: (event, handler) => handlers.set(event, handler),
    emit: (event, payload) => socketEvents.push({ event, payload }),
    to: (roomCode) => ({
      emit: (event, payload) => broadcasts.push({ roomCode, event, payload }),
    }),
  };
  const io = {
    to: (roomCode) => ({
      emit: (event, payload) => broadcasts.push({ roomCode, event, payload }),
    }),
  };

  try {
    registerChatSocket(io, socket);

    await handlers.get("send-message")({
      userId: "fake-user-id",
      roomCode: "AB2CD3",
      content: "hello",
    });
    assert.equal(createdMessages[0].senderId, "trusted-user");
    assert.equal(createdMessages[0].roomCode, "AB2CD3");

    await handlers.get("send-message")({
      roomCode: "GH4JK5",
      content: "cross-room",
    });
    await handlers.get("send-message")({ content: "   " });
    await handlers.get("send-message")({ content: 123 });
    assert.equal(createdMessages.length, 1);
    assert.equal(
      socketEvents.filter(({ event }) => event === "chat-error").length,
      3
    );

    await handlers.get("message-delivered")({
      messageId: "507f1f77bcf86cd799439011",
      roomCode: "GH4JK5",
    });
    await handlers.get("message-read")({ messageId: "invalid" });
    assert.equal(socketEvents.filter(({ event }) => event === "chat-error").length, 5);

    await handlers.get("message-delivered")({
      messageId: "507f1f77bcf86cd799439011",
    });
    assert.deepEqual(
      socketEvents.filter(({ event }) => event === "chat-error").length,
      5
    );
  } finally {
    clearMessageLimit(socket.id);
    messageService.createMessage = originalCreateMessage;
    roomService.touchRoomActivity = originalTouchRoomActivity;
    messageService.markMessageDelivered = originalMarkDelivered;
    messageService.markMessageRead = originalMarkRead;
  }
});

test("message rate limit allows ten messages and resets after ten seconds", () => {
  const socketId = "rate-limit-test";
  clearMessageLimit(socketId);

  for (let attempt = 0; attempt < MESSAGE_LIMIT; attempt += 1) {
    assert.equal(allowMessage(socketId, 1000 + attempt), true);
  }

  assert.equal(allowMessage(socketId, 1000 + MESSAGE_LIMIT), false);
  assert.equal(allowMessage(socketId, 1000 + MESSAGE_WINDOW_MS), true);
  clearMessageLimit(socketId);
});