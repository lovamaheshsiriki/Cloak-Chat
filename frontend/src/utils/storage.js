const USER_ID_KEY = "cloakchat_user_id";
const ROOM_CODE_KEY = "cloakchat_room_code";

export const saveUserId = (userId) => {
  sessionStorage.setItem(USER_ID_KEY, userId);
};

export const getUserId = () => {
  return sessionStorage.getItem(USER_ID_KEY);
};

export const saveRoomCode = (roomCode) => {
  localStorage.setItem(
    ROOM_CODE_KEY,
    roomCode.toUpperCase()
  );
};

export const getRoomCode = () => {
  return localStorage.getItem(ROOM_CODE_KEY);
};

export const clearRoomSession = () => {
  localStorage.removeItem(ROOM_CODE_KEY);
};