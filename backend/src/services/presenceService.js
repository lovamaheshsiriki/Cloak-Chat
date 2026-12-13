const rooms = new Map();


const addUserToRoom = (
    roomCode,
    userId,
    socketId
) => {

    if (!rooms.has(roomCode)) {
        rooms.set(
            roomCode,
            new Map()
        );
    }

    const roomUsers =
        rooms.get(roomCode);

    if (!roomUsers.has(userId)) {
        roomUsers.set(
            userId,
            new Set()
        );
    }

    const userSockets =
        roomUsers.get(userId);

    userSockets.add(socketId);

    return getRoomPresence(roomCode);
};


const removeUserFromRoom = (
    roomCode,
    userId,
    socketId
) => {

    const roomUsers =
        rooms.get(roomCode);

    if (!roomUsers) {
        return {
            onlineCount: 0,
            userIds: [],
        };
    }

    const userSockets =
        roomUsers.get(userId);

    if (!userSockets) {
        return getRoomPresence(roomCode);
    }

    userSockets.delete(socketId);

    if (userSockets.size === 0) {
        roomUsers.delete(userId);
    }

    if (roomUsers.size === 0) {

        rooms.delete(roomCode);

        return {
            onlineCount: 0,
            userIds: [],
        };
    }

    return getRoomPresence(roomCode);
};


const getRoomPresence = (roomCode) => {

    const roomUsers =
        rooms.get(roomCode);

    if (!roomUsers) {
        return {
            onlineCount: 0,
            userIds: [],
        };
    }

    return {
        onlineCount: roomUsers.size,
        userIds: [
            ...roomUsers.keys()
        ],
    };
};


const isUserInRoom = (
    roomCode,
    userId
) => {

    const roomUsers =
        rooms.get(roomCode);

    if (!roomUsers) {
        return false;
    }

    return roomUsers.has(userId);
};


module.exports = {
    addUserToRoom,
    removeUserFromRoom,
    getRoomPresence,
    isUserInRoom,
};