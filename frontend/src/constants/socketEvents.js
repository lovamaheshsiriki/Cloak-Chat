export const SOCKET_EVENTS = {
  CONNECT: "connect",
  DISCONNECT: "disconnect",

  JOIN_ROOM: "join-room",
  LEAVE_ROOM: "leave-room",

  ROOM_JOINED: "room-joined",
  ROOM_ERROR: "room-error",

  USER_JOINED: "user-joined",
  USER_LEFT: "user-left",

  ONLINE_COUNT: "online-count",

  SEND_MESSAGE: "send-message",
  NEW_MESSAGE: "new-message",
  REQUEST_MEDIA_UPLOAD: "request-media-upload",

  TYPING_START: "typing-start",
  TYPING_STOP: "typing-stop",

  USER_TYPING: "user-typing",
  USER_STOPPED_TYPING: "user-stopped-typing",

  MESSAGE_DELIVERED: "message-delivered",
  MESSAGE_DELIVERY_UPDATED: "message-delivery-updated",

  MESSAGE_READ: "message-read",
  MESSAGE_READ_UPDATED: "message-read-updated",
};