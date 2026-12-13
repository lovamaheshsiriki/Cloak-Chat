import { getUserId, saveUserId } from "../utils/storage";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

/**
 * Generic API request helper
 */
const apiRequest = async (endpoint, options = {}) => {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error("Invalid server response");
  }

  if (!response.ok || data.success === false) {
    const error = new Error(data.message || "Something went wrong");
    error.status = response.status;
    throw error;
  }

  return data;
};

/**
 * Create anonymous user
 */
export const createAnonymousUser = async () => {
  const data = await apiRequest("/users/anonymous", {
    method: "POST",
  });

  return data.user;
};

export const getOrCreateAnonymousUser = async () => {
  const existingUserId = getUserId();

  if (existingUserId) {
    return { userId: existingUserId };
  }

  const user = await createAnonymousUser();

  if (!user?.userId) {
    throw new Error("Unable to create anonymous user.");
  }

  saveUserId(user.userId);
  return user;
};

/**
 * Create room
 */
export const createRoom = async () => {
  const data = await apiRequest("/rooms", {
    method: "POST",
  });

  return data.room;
};

/**
 * Join room
 */
export const joinRoom = async (roomCode) => {
  const data = await apiRequest("/rooms/join", {
    method: "POST",
    body: JSON.stringify({
      roomCode: roomCode.trim().toUpperCase(),
    }),
  });

  return data.room;
};

/**
 * Get room messages
 */
export const getRoomMessages = async (roomCode) => {
  const data = await apiRequest(
    `/messages/${roomCode.toUpperCase()}`
  );

  return data.messages || [];
};

export const uploadMedia = async (file, capability, caption = "") => {
  const formData = new FormData();
  formData.append("file", file);

  if (caption.trim()) {
    formData.append("caption", caption.trim());
  }

  const response = await fetch(`${API_URL}/media/upload`, {
    method: "POST",
    headers: { "X-Upload-Capability": capability },
    body: formData,
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("Invalid server response");
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Upload failed");
  }

  return data.message;
};