const MESSAGE_LIMIT = 10;
const MESSAGE_WINDOW_MS = 10 * 1000;
const messageWindows = new Map();

const allowMessage = (socketId, now = Date.now()) => {
  const currentWindow = messageWindows.get(socketId);

  if (!currentWindow || now - currentWindow.startedAt >= MESSAGE_WINDOW_MS) {
    messageWindows.set(socketId, {
      startedAt: now,
      count: 1,
    });

    return true;
  }

  if (currentWindow.count >= MESSAGE_LIMIT) {
    return false;
  }

  currentWindow.count += 1;
  return true;
};

const clearMessageLimit = (socketId) => {
  messageWindows.delete(socketId);
};

module.exports = {
  MESSAGE_LIMIT,
  MESSAGE_WINDOW_MS,
  allowMessage,
  clearMessageLimit,
};