require("dotenv").config();

const http = require("http");

const app = require("./app");
const connectDB = require("./config/database");

const { initializeSocket } = require("./socket/socketManager");
const registerSocketEvents = require("./socket");

const { startCleanupService } = require("./services/cleanupService");

const PORT = process.env.PORT || 5000;

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.IO
const io = initializeSocket(server);

const {
  configureCloudinary,
} = require("./config/cloudinary"); 

// Register Socket.IO events
registerSocketEvents(io);

// Start server
const startServer = async () => {
  try {
    configureCloudinary();
    // Connect to MongoDB
    await connectDB();

    // Start HTTP + Socket.IO server
    server.listen(PORT, () => {
      console.log(`CloakChat server running on port ${PORT}`);

      // Start room cleanup service
      startCleanupService();
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();

