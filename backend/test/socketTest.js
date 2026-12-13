const { io } = require("socket.io-client");

const SERVER_URL = "http://localhost:5000";

const ROOM_CODE = "UHCDPN";

const userId =
  "test-user-" +
  Math.random().toString(36).substring(2, 7);

const socket = io(SERVER_URL);

console.log("User ID:", userId);
console.log("Room:", ROOM_CODE);

socket.on("connect", () => {
  console.log("\nConnected to server");
  console.log("Socket ID:", socket.id);

  // Join room
  socket.emit("join-room", {
    roomCode: ROOM_CODE,
    userId,
  });
});

// Room joined
socket.on("room-joined", (data) => {
  console.log("\nJoined room:");
  console.log(data);

  console.log(
    "Online count:",
    data.onlineCount?.onlineCount ?? data.onlineCount
  );

  // Start typing test
  setTimeout(() => {
    console.log("\nStarted typing...");
    socket.emit("typing-start");
  }, 1000);

  // Stop typing test
  setTimeout(() => {
    console.log("\nStopped typing...");
    socket.emit("typing-stop");
  }, 2500);

  // Send message test
  setTimeout(() => {
    console.log("\nSending message...");

    socket.emit("send-message", {
      content: "Hello from CloakChat 👋",
      type: "text",
    });
  }, 4000);
});

// New message
socket.on("new-message", (message) => {
  console.log("\nNew message received:");
  console.log(message);
});

// Chat errors
socket.on("chat-error", (data) => {
  console.log("\nChat error:", data);
});

// Another user joined
socket.on("user-joined", (data) => {
  console.log("\nAnother user joined:");
  console.log(data);
});

// User left
socket.on("user-left", (data) => {
  console.log("\nUser left:");
  console.log(data);
});

// Online count
socket.on("online-count", (data) => {
  console.log("\nOnline users:", data.count);
});

// Typing
socket.on("user-typing", (data) => {
  console.log("\nUser is typing:", data.userId);
});

// Stopped typing
socket.on("user-stopped-typing", (data) => {
  console.log("\nUser stopped typing:", data.userId);
});

// Connection error
socket.on("connect_error", (error) => {
  console.error("\nConnection error:", error.message);
});

// Disconnect
socket.on("disconnect", (reason) => {
  console.log("\nDisconnected:", reason);
});