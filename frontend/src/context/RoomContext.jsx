import {
  createContext,
  useEffect,
  useState,
} from "react";

import socket, { disconnectSocket } from "../services/socket";
import {
  clearRoomSession,
  getRoomCode,
  getUserId,
  saveRoomCode,
} from "../utils/storage";

const RoomContext = createContext(null);

const normalizePresence = (data) => {
  if (!data) {
    return {
      count: 0,
      userIds: [],
    };
  }

  const nestedPresence =
    (data.onlineCount && typeof data.onlineCount === "object"
      ? data.onlineCount
      : null) ||
    (data.count && typeof data.count === "object"
      ? data.count
      : null);

  const count = [
    data.count,
    data.onlineCount,
    nestedPresence?.count,
    nestedPresence?.onlineCount,
  ].find((value) => typeof value === "number");

  if (count !== undefined) {
    return {
      count,
      userIds: Array.isArray(data.userIds)
        ? data.userIds
        : Array.isArray(nestedPresence?.userIds)
          ? nestedPresence.userIds
          : [],
    };
  }

  return {
    count: 0,
    userIds: [],
  };
};

export const RoomProvider = ({ children }) => {
  const [roomCode, setRoomCode] = useState(getRoomCode);
  const [userId, setUserId] = useState(getUserId);

  const [onlineCount, setOnlineCount] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState([]);

  const [roomError, setRoomError] = useState(null);

  const enterRoom = (room) => {
    const nextRoomCode = room?.roomCode?.toUpperCase() || null;
    const currentUserId = getUserId();

    setRoomCode(nextRoomCode);
    setUserId(currentUserId);

    if (nextRoomCode) {
      saveRoomCode(nextRoomCode);
    }

    setRoomError(null);
  };

  const leaveRoom = () => {
    if (socket.connected) {
      socket.emit("leave-room");
    }

    disconnectSocket();

    setRoomCode(null);
    clearRoomSession();
    setOnlineCount(0);
    setOnlineUsers([]);
    setRoomError(null);
  };

  useEffect(() => {
    const handleRoomJoined = (data) => {
      console.log("Room joined:", data);

      const presence = normalizePresence(data);

      setOnlineCount(presence.count);
      setOnlineUsers(presence.userIds);
      setRoomError(null);
    };

    const handleOnlineCount = (data) => {
      console.log("Online count:", data);

      const presence = normalizePresence(data);

      setOnlineCount(presence.count);

      if (presence.userIds.length > 0) {
        setOnlineUsers(presence.userIds);
      }
    };

    const handleUserJoined = (data) => {
      if (!data?.userId) {
        return;
      }

      setOnlineUsers((previous) => {
        if (previous.includes(data.userId)) {
          return previous;
        }

        return [...previous, data.userId];
      });
    };

    const handleUserLeft = (data) => {
      if (!data?.userId) {
        return;
      }

      setOnlineUsers((previous) =>
        previous.filter(
          (id) => id !== data.userId
        )
      );
    };

    const handleRoomError = (data) => {
      console.error("Room error:", data);

      setRoomError(
        data?.message ||
          "Unable to connect to the room"
      );
    };

    socket.on("room-joined", handleRoomJoined);
    socket.on("online-count", handleOnlineCount);
    socket.on("user-joined", handleUserJoined);
    socket.on("user-left", handleUserLeft);
    socket.on("room-error", handleRoomError);

    return () => {
      socket.off(
        "room-joined",
        handleRoomJoined
      );

      socket.off(
        "online-count",
        handleOnlineCount
      );

      socket.off(
        "user-joined",
        handleUserJoined
      );

      socket.off(
        "user-left",
        handleUserLeft
      );

      socket.off(
        "room-error",
        handleRoomError
      );
    };
  }, []);

  return (
    <RoomContext.Provider
      value={{
        roomCode,
        userId,

        onlineCount,
        onlineUsers,

        roomError,

        enterRoom,
        leaveRoom,

        setRoomCode,
        setUserId,
      }}
    >
      {children}
    </RoomContext.Provider>
  );
};

export default RoomContext;